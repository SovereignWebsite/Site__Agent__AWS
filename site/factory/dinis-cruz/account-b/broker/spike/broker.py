"""The broker: the only place that holds AWS credentials. A Lambda handler in shape (function URL event in,
HTTP-like dict out), run locally against moto in the spike. No real AWS.

For each call: check the grant's signature, its time, the agent's proof of possession, that the call is
exactly what the grant names; consume the grant with a conditional write (so any instance, any number of
instances, sees it used once); assume a fixed execution role with a session policy of one action on one
resource; make the call; append a signed, hash-chained trail entry; return AWS's own HTTP response.
"""
import base64, hashlib, json, time

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

import grant as G

SKEW_S = 30  # clock leeway for nbf, exp and the agent's timestamp


# Which calls the broker knows, the IAM action each one needs, and how to name its resource from the
# boto3 parameters. Anything not here is refused: deny by default.
def _s3_bucket(p, region, account):
    return f"arn:aws:s3:::{p['Bucket']}"


def _s3_object(p, region, account):
    return f"arn:aws:s3:::{p['Bucket']}/{p['Key']}"


def _lambda_fn(p, region, account):
    return f"arn:aws:lambda:{region}:{account}:function:{p['FunctionName']}"


RULES = {
    ("s3", "CreateBucket"): ("s3:CreateBucket", _s3_bucket),
    ("s3", "PutObject"): ("s3:PutObject", _s3_object),
    ("s3", "GetObject"): ("s3:GetObject", _s3_object),
    ("s3", "ListObjectsV2"): ("s3:ListBucket", _s3_bucket),
    ("lambda", "GetFunction"): ("lambda:GetFunction", _lambda_fn),
}


# ---- the wire encoding of boto3 parameters (bytes and datetimes are not JSON) ----
def encode(v):
    if isinstance(v, (bytes, bytearray)):
        return {"__b64__": base64.b64encode(bytes(v)).decode()}
    if hasattr(v, "isoformat"):
        return {"__dt__": v.isoformat()}
    if isinstance(v, dict):
        return {k: encode(x) for k, x in v.items()}
    if isinstance(v, (list, tuple)):
        return [encode(x) for x in v]
    return v


def decode(v):
    if isinstance(v, dict):
        if set(v) == {"__b64__"}:
            return base64.b64decode(v["__b64__"])
        if set(v) == {"__dt__"}:
            from datetime import datetime
            return datetime.fromisoformat(v["__dt__"])
        return {k: decode(x) for k, x in v.items()}
    if isinstance(v, list):
        return [decode(x) for x in v]
    return v


class Trail:
    """Our own trail: every decision, hash-chained and signed by the broker. In the design it is written to
    S3 with Object Lock (compliance mode) and its head hash published; here it is a list."""

    def __init__(self, signer_key):
        self.key = signer_key
        self.entries = []

    def append(self, entry: dict) -> dict:
        prev = self.entries[-1]["hash"] if self.entries else "sha256:" + "0" * 64
        e = {"seq": len(self.entries), "prev": prev, "time": int(time.time()), **entry}
        e["hash"] = "sha256:" + hashlib.sha256(G.canonical(e)).hexdigest()
        e["sig"] = G.sign(self.key, e["hash"].encode())
        self.entries.append(e)
        return e

    @staticmethod
    def verify(entries, signer_pub_pem) -> tuple[bool, str]:
        prev = "sha256:" + "0" * 64
        for i, e in enumerate(entries):
            body = {k: v for k, v in e.items() if k not in ("hash", "sig")}
            if e["seq"] != i or e["prev"] != prev:
                return False, f"entry {i}: chain broken"
            if "sha256:" + hashlib.sha256(G.canonical(body)).hexdigest() != e["hash"]:
                return False, f"entry {i}: hash does not match its content"
            if not G.verify(signer_pub_pem, e["hash"].encode(), e["sig"]):
                return False, f"entry {i}: signature fails"
            prev = e["hash"]
        return True, f"{len(entries)} entries, chain and signatures hold"


class Broker:
    def __init__(self, *, issuers: dict, agents: dict, ledger_table: str, exec_roles: dict, account: str,
                 trail: Trail, session: boto3.Session | None = None):
        self.issuers = issuers        # issuer key id -> public PEM (published keys; KMS public key in the design)
        self.agents = agents          # agent name -> public PEM (site/keys, team/keys.json)
        self.ledger_table = ledger_table
        self.exec_roles = exec_roles  # boto3 service name -> execution role ARN
        self.account = account
        self.trail = trail
        self.session = session or boto3.Session()
        self.ddb = self.session.client("dynamodb", region_name="eu-west-2")
        self.sts = self.session.client("sts", region_name="eu-west-2")

    # The Lambda entry point (function URL event shape).
    def handler(self, event, context=None):
        try:
            req = json.loads(event["body"])
        except Exception:
            return self._refuse(None, None, "body is not JSON")
        signed, call, proof = req.get("grant") or {}, req.get("call") or {}, req.get("proof") or {}
        g = signed.get("grant") or {}
        gid = g.get("id")

        # 1. the grant: a known issuer's signature over exactly this body
        pem = self.issuers.get(g.get("iss"))
        if not pem or not G.verify(pem, G.canonical(g), signed.get("sig", "")):
            return self._refuse(g, call, "grant signature fails or issuer unknown")
        if g.get("v") != G.VERSION:
            return self._refuse(g, call, "grant version unknown")

        # 2. time
        now = time.time()
        if now + SKEW_S < g["nbf"]:
            return self._refuse(g, call, "grant not yet valid")
        if now - SKEW_S > g["exp"]:
            return self._refuse(g, call, "grant expired")

        # 3. the agent: named in the grant, its published key is the grant's cnf, and it signed this call now
        agent_pem = self.agents.get(g["agent"])
        if not agent_pem or G.key_id(agent_pem) != g["cnf"] or proof.get("pub") != agent_pem:
            return self._refuse(g, call, "agent key is not the one the grant is bound to")
        msg = G.canonical({"grant": gid, "call": call, "ts": proof.get("ts")})
        if not G.verify(agent_pem, msg, proof.get("sig", "")):
            return self._refuse(g, call, "agent proof of possession fails")
        if abs(now - int(proof.get("ts", 0))) > SKEW_S:
            return self._refuse(g, call, "agent proof is stale")

        # 4. the call is exactly what the grant names
        rule = RULES.get((call.get("service"), call.get("operation")))
        if not rule:
            return self._refuse(g, call, "call not in the broker's rules (deny by default)")
        action, resource_of = rule
        params = decode(call.get("params") or {})
        try:
            resource = resource_of(params, call.get("region"), self.account)
        except KeyError as e:
            return self._refuse(g, call, f"parameter missing for the resource: {e}")
        if action != g["action"]:
            return self._refuse(g, call, f"action {action} is not the grant's {g['action']}")
        if resource != g["resource"]:
            return self._refuse(g, call, f"resource {resource} is not the grant's {g['resource']}")
        if call.get("region") != g["region"] or g["account"] != self.account:
            return self._refuse(g, call, "region or account is not the grant's")
        if g.get("params_sha256") and G.params_digest(call.get("params") or {}) != g["params_sha256"]:
            return self._refuse(g, call, "parameters are not the ones the grant pins")

        # 5. consume, once, for every instance: a conditional write is the single point of truth
        try:
            self.ddb.put_item(
                TableName=self.ledger_table,
                Item={"grant_id": {"S": gid}, "agent": {"S": g["agent"]}, "action": {"S": action},
                      "resource": {"S": resource}, "state": {"S": "consumed"},
                      "used_at": {"N": str(int(now))}, "expires_at": {"N": str(int(g["exp"]) + 86400)}},
                ConditionExpression="attribute_not_exists(grant_id)",
            )
        except ClientError as e:
            if e.response["Error"]["Code"] == "ConditionalCheckFailedException":
                return self._refuse(g, call, "grant already used")
            raise

        # 6. credentials for this one call: a fixed role, narrowed by a session policy to one action on one resource
        role = self.exec_roles.get(call["service"])
        if not role:
            return self._refuse(g, call, "no execution role for this service", consumed=True)
        policy = {"Version": "2012-10-17",
                  "Statement": [{"Effect": "Allow", "Action": action, "Resource": resource}]}
        creds = self.sts.assume_role(
            RoleArn=role, RoleSessionName=gid, DurationSeconds=900, Policy=json.dumps(policy),
            SourceIdentity=g["agent"].replace("@", "_at_")[:64],
            Tags=[{"Key": "sws-grant", "Value": gid}, {"Key": "sws-plan", "Value": g.get("plan") or "none"}],
        )["Credentials"]

        # 7. the call, made by the broker; we keep AWS's raw HTTP answer and hand it back unchanged
        aws = boto3.client(call["service"], region_name=call["region"],
                           aws_access_key_id=creds["AccessKeyId"], aws_secret_access_key=creds["SecretAccessKey"],
                           aws_session_token=creds["SessionToken"],
                           config=Config(retries={"total_max_attempts": 1}))
        captured = {}
        aws.meta.events.register("after-call.*.*", lambda http_response, **kw: captured.setdefault("http", http_response))
        try:
            getattr(aws, _snake(call["operation"]))(**params)
        except ClientError:
            pass  # the error is in the raw response, returned as AWS sent it
        del creds, aws  # gone with this call; never returned, never logged
        http = captured["http"]
        body = http.content or b""
        status = http.status_code

        self.trail.append({"kind": "call", "grant": gid, "agent": g["agent"], "action": action,
                           "resource": resource, "region": call["region"], "plan": g.get("plan"),
                           "params_sha256": G.params_digest(call.get("params") or {}),
                           "decision": "allowed", "status": status,
                           "aws_request_id": http.headers.get("x-amz-request-id") or http.headers.get("x-amzn-requestid", ""),
                           "session_name": gid})
        return {"statusCode": status,
                "headers": {k: v for k, v in http.headers.items()},
                "body": base64.b64encode(body).decode(), "isBase64Encoded": True}

    def _refuse(self, g, call, reason, consumed=False):
        g = g or {}
        self.trail.append({"kind": "refusal", "grant": g.get("id"), "agent": g.get("agent"),
                           "action": g.get("action"), "resource": g.get("resource"),
                           "call": {"service": (call or {}).get("service"), "operation": (call or {}).get("operation")},
                           "decision": "refused", "reason": reason, "consumed": consumed})
        return {"statusCode": 403, "headers": {"content-type": "application/json", "x-sws-broker": "refused"},
                "body": json.dumps({"refused": reason, "grant": g.get("id")}), "isBase64Encoded": False}


def _snake(name: str) -> str:
    out = ""
    for i, c in enumerate(name):
        if c.isupper() and i and (not name[i - 1].isupper() or (i + 1 < len(name) and name[i + 1].islower())):
            out += "_"
        out += c.lower()
    return out
