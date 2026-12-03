"""The spike: one grant, issued, consumed once and refused the second time, with a boto3 call going through
the broker. AWS is moto, in memory: no real account is called. Run: python3 -m unittest -v test_spike
(from this folder; needs boto3, moto[s3,sts,iam,dynamodb], cryptography)."""
import json, os, sys, time, unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# Placeholder credentials for moto only, set before boto3 reads them; real ones are never present.
for k, v in {"AWS_ACCESS_KEY_ID": "testing", "AWS_SECRET_ACCESS_KEY": "testing", "AWS_SESSION_TOKEN": "testing",
             "AWS_DEFAULT_REGION": "eu-west-2"}.items():
    os.environ[k] = v
for k in ("AWS_PROFILE", "AWS_CONFIG_FILE", "AWS_SHARED_CREDENTIALS_FILE"):
    os.environ.pop(k, None)

import boto3
from botocore.exceptions import ClientError
from cryptography.hazmat.primitives.asymmetric import ec
from moto import mock_aws

import broker as B
import client as C
import grant as G

ACCOUNT = "123456789012"  # moto's default account, not a real one
REGION = "eu-west-2"
AGENT = "b.aws.broker@SovereignWebsite.dinis"
BUCKET = "sws-broker-spike-bucket"


class Spike(unittest.TestCase):
    def setUp(self):
        self.mock = mock_aws()
        self.mock.start()
        self.issuer = ec.generate_private_key(ec.SECP256R1())   # KMS asymmetric key, in the design
        self.agent_key = ec.generate_private_key(ec.SECP256R1())  # the agent's own key (sgit P-256)
        self.broker_key = ec.generate_private_key(ec.SECP256R1())  # signs the trail
        ddb = boto3.client("dynamodb", region_name=REGION)
        ddb.create_table(TableName="sws-broker-grants", BillingMode="PAY_PER_REQUEST",
                         KeySchema=[{"AttributeName": "grant_id", "KeyType": "HASH"}],
                         AttributeDefinitions=[{"AttributeName": "grant_id", "AttributeType": "S"}])
        iam = boto3.client("iam")
        trust = {"Version": "2012-10-17", "Statement": [{"Effect": "Allow",
                 "Principal": {"AWS": f"arn:aws:iam::{ACCOUNT}:role/sws-broker"},
                 "Action": ["sts:AssumeRole", "sts:SetSourceIdentity", "sts:TagSession"]}]}
        role = iam.create_role(RoleName="sws-broker-exec-s3", AssumeRolePolicyDocument=json.dumps(trust))["Role"]["Arn"]
        self.trail = B.Trail(self.broker_key)
        self.broker = B.Broker(issuers={G.key_id(G.public_pem(self.issuer)): G.public_pem(self.issuer)},
                               agents={AGENT: G.public_pem(self.agent_key)}, ledger_table="sws-broker-grants",
                               exec_roles={"s3": role}, account=ACCOUNT, trail=self.trail)
        self.assumed = []
        real = self.broker.sts.assume_role
        self.broker.sts.assume_role = lambda **kw: (self.assumed.append(kw), real(**kw))[1]

    def tearDown(self):
        self.mock.stop()

    # helpers
    def grant_for(self, action, resource, **kw):
        return G.issue(self.issuer, agent=AGENT, agent_pub_pem=G.public_pem(self.agent_key), action=action,
                       resource=resource, region=REGION, account=ACCOUNT, plan="spike-plan-1", **kw)

    def s3_via_broker(self, grants, key=None):
        s3 = boto3.client("s3", region_name=REGION, config=C.CONFIG)
        return C.attach(s3, agent=AGENT, agent_key=key or self.agent_key, grants=grants,
                        transport=self.broker.handler)

    # the spike
    def test_one_grant_used_once_then_refused(self):
        g = self.grant_for("s3:CreateBucket", f"arn:aws:s3:::{BUCKET}")
        s3 = self.s3_via_broker(lambda call: g)
        cfg = {"LocationConstraint": REGION}

        out = s3.create_bucket(Bucket=BUCKET, CreateBucketConfiguration=cfg)  # plain boto3
        self.assertEqual(out["ResponseMetadata"]["HTTPStatusCode"], 200)
        self.assertIn(BUCKET, [b["Name"] for b in boto3.client("s3", region_name=REGION).list_buckets()["Buckets"]])

        with self.assertRaises(C.BrokerRefused) as second:
            s3.create_bucket(Bucket=BUCKET, CreateBucketConfiguration=cfg)
        self.assertEqual(str(second.exception), "grant already used")

        # the credentials were narrowed to exactly that action and resource, and carried the grant id
        self.assertEqual(len(self.assumed), 1)
        a = self.assumed[0]
        self.assertEqual(a["RoleSessionName"], g["grant"]["id"])
        self.assertEqual(json.loads(a["Policy"])["Statement"],
                         [{"Effect": "Allow", "Action": "s3:CreateBucket", "Resource": f"arn:aws:s3:::{BUCKET}"}])
        self.assertEqual(a["DurationSeconds"], 900)

        ok, why = B.Trail.verify(self.trail.entries, G.public_pem(self.broker_key))
        self.assertTrue(ok, why)
        self.assertEqual([e["decision"] for e in self.trail.entries], ["allowed", "refused"])

    def test_aws_errors_come_back_as_boto3_errors(self):
        g = self.grant_for("s3:GetObject", f"arn:aws:s3:::{BUCKET}/missing.txt")
        s3 = self.s3_via_broker(lambda call: g)
        with self.assertRaises(ClientError) as e:  # no such bucket: AWS's error, parsed by botocore
            s3.get_object(Bucket=BUCKET, Key="missing.txt")
        self.assertEqual(e.exception.response["Error"]["Code"], "NoSuchBucket")

    def test_put_and_get_an_object_with_two_grants(self):
        boto3.client("s3", region_name=REGION).create_bucket(
            Bucket=BUCKET, CreateBucketConfiguration={"LocationConstraint": REGION})
        put = self.grant_for("s3:PutObject", f"arn:aws:s3:::{BUCKET}/note.txt")
        get = self.grant_for("s3:GetObject", f"arn:aws:s3:::{BUCKET}/note.txt")
        by_action = {"PutObject": put, "GetObject": get}
        s3 = self.s3_via_broker(lambda call: by_action[call["operation"]])
        s3.put_object(Bucket=BUCKET, Key="note.txt", Body=b"hello from the broker")
        self.assertEqual(s3.get_object(Bucket=BUCKET, Key="note.txt")["Body"].read(), b"hello from the broker")
        self.assertEqual([a["RoleSessionName"] for a in self.assumed], [put["grant"]["id"], get["grant"]["id"]])

    def test_a_second_instance_also_refuses(self):
        """'We might not hit the same Lambda': a fresh broker instance, sharing only the ledger table."""
        g = self.grant_for("s3:CreateBucket", f"arn:aws:s3:::{BUCKET}")
        cfg = {"LocationConstraint": REGION}
        self.s3_via_broker(lambda c: g).create_bucket(Bucket=BUCKET, CreateBucketConfiguration=cfg)
        other = B.Broker(issuers=self.broker.issuers, agents=self.broker.agents, ledger_table="sws-broker-grants",
                         exec_roles=self.broker.exec_roles, account=ACCOUNT, trail=B.Trail(self.broker_key))
        s3 = C.attach(boto3.client("s3", region_name=REGION, config=C.CONFIG), agent=AGENT,
                      agent_key=self.agent_key, grants=lambda c: g, transport=other.handler)
        with self.assertRaises(C.BrokerRefused) as e:
            s3.create_bucket(Bucket=BUCKET, CreateBucketConfiguration=cfg)
        self.assertEqual(str(e.exception), "grant already used")

    def test_refusals(self):
        bucket_arn = f"arn:aws:s3:::{BUCKET}"
        cfg = {"LocationConstraint": REGION}
        cases = []

        g = self.grant_for("s3:CreateBucket", bucket_arn)
        cases.append(("another bucket", lambda: self.s3_via_broker(lambda c: g).create_bucket(
            Bucket="someone-elses", CreateBucketConfiguration=cfg), "is not the grant's"))

        g2 = self.grant_for("s3:CreateBucket", bucket_arn)
        g2["grant"]["resource"] = "arn:aws:s3:::*"  # edited after signing
        cases.append(("tampered grant", lambda: self.s3_via_broker(lambda c: g2).create_bucket(
            Bucket=BUCKET, CreateBucketConfiguration=cfg), "signature fails"))

        g3 = self.grant_for("s3:CreateBucket", bucket_arn)
        thief = ec.generate_private_key(ec.SECP256R1())
        cases.append(("stolen grant, thief's key", lambda: self.s3_via_broker(lambda c: g3, key=thief).create_bucket(
            Bucket=BUCKET, CreateBucketConfiguration=cfg), "agent key"))

        g4 = self.grant_for("s3:CreateBucket", bucket_arn, ttl_s=60, now=time.time() - 600)
        cases.append(("expired", lambda: self.s3_via_broker(lambda c: g4).create_bucket(
            Bucket=BUCKET, CreateBucketConfiguration=cfg), "expired"))

        rogue = ec.generate_private_key(ec.SECP256R1())
        g5 = G.issue(rogue, agent=AGENT, agent_pub_pem=G.public_pem(self.agent_key), action="s3:CreateBucket",
                     resource=bucket_arn, region=REGION, account=ACCOUNT)
        cases.append(("unknown issuer", lambda: self.s3_via_broker(lambda c: g5).create_bucket(
            Bucket=BUCKET, CreateBucketConfiguration=cfg), "issuer unknown"))

        g6 = self.grant_for("s3:CreateBucket", bucket_arn)
        cases.append(("an action the grant does not name", lambda: self.s3_via_broker(lambda c: g6).list_objects_v2(
            Bucket=BUCKET), "is not the grant's"))

        g7 = self.grant_for("s3:CreateBucket", bucket_arn)
        cases.append(("not in the rules", lambda: self.s3_via_broker(lambda c: g7).delete_bucket(
            Bucket=BUCKET), "deny by default"))

        pinned = self.grant_for("s3:PutObject", f"{bucket_arn}/a.txt",
                                params_sha256=G.params_digest(B.encode({"Bucket": BUCKET, "Key": "a.txt", "Body": b"approved"})))
        cases.append(("pinned parameters changed", lambda: self.s3_via_broker(lambda c: pinned).put_object(
            Bucket=BUCKET, Key="a.txt", Body=b"something else"), "pins"))

        for name, run, expect in cases:
            with self.subTest(name):
                with self.assertRaises(C.BrokerRefused) as e:
                    run()
                self.assertIn(expect, str(e.exception))
        self.assertEqual(self.assumed, [])  # no refusal ever reached STS
        self.assertNotIn(BUCKET, [b["Name"] for b in boto3.client("s3", region_name=REGION).list_buckets()["Buckets"]])

    def test_trail_tamper_is_detected(self):
        g = self.grant_for("s3:CreateBucket", f"arn:aws:s3:::{BUCKET}")
        self.s3_via_broker(lambda c: g).create_bucket(Bucket=BUCKET, CreateBucketConfiguration={"LocationConstraint": REGION})
        self.trail.append({"kind": "note", "decision": "none"})
        entries = [dict(e) for e in self.trail.entries]
        entries[0]["resource"] = "arn:aws:s3:::something-else"
        ok, why = B.Trail.verify(entries, G.public_pem(self.broker_key))
        self.assertFalse(ok)
        self.assertIn("entry 0", why)
        del entries[0]
        ok, why = B.Trail.verify(entries, G.public_pem(self.broker_key))
        self.assertFalse(ok)


if __name__ == "__main__":
    unittest.main(verbosity=2)
