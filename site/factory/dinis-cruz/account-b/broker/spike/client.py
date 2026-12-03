"""The client side: plain boto3 with two event hooks. The agent holds no AWS credentials at all.

  s3 = boto3.client("s3", region_name="eu-west-2", config=client.CONFIG)
  client.attach(s3, agent=..., agent_key=..., grants=..., transport=...)
  s3.create_bucket(...)   # an ordinary boto3 call; the answer is AWS's own, parsed by botocore

- before-parameter-build keeps the call's parameters as the caller gave them;
- before-send (registered first, so nothing else answers) sends {grant, call, proof} to the broker instead of
  AWS, and turns the broker's reply back into the HTTP response botocore expects. Errors from AWS arrive as
  AWS's own error body, so botocore raises the usual ClientError.
"""
import base64, json

from botocore import UNSIGNED
from botocore.awsrequest import AWSResponse
from botocore.config import Config

import grant as G
from broker import encode

# No signing (the client has nothing to sign with), and no retries: a retry would spend a second grant.
CONFIG = Config(signature_version=UNSIGNED, retries={"total_max_attempts": 1})


class BrokerRefused(Exception):
    pass


class _Raw:
    """Enough of urllib3's response for botocore: read() and stream()."""

    def __init__(self, body: bytes):
        self._b, self._done = body, False

    def read(self, amt=None, **kw):
        if self._done:
            return b""
        self._done = True
        return self._b

    def stream(self, *a, **kw):
        yield self.read()


def attach(client, *, agent: str, agent_key, grants, transport):
    """grants(call) -> a signed grant for that call; transport(event) -> the broker's reply."""

    def keep_params(params, model, context, **kw):
        context["sws_call"] = {"service": model.service_model.service_name, "operation": model.name,
                               "params": encode(dict(params))}

    def to_broker(request, **kw):
        ctx = request.context
        call = dict(ctx["sws_call"], region=ctx["client_region"])
        signed = grants(call)
        proof = G.request_proof(agent_key, signed["grant"]["id"], call)
        reply = transport({"body": json.dumps({"grant": signed, "call": call, "proof": proof})})
        if reply.get("headers", {}).get("x-sws-broker") == "refused":
            raise BrokerRefused(json.loads(reply["body"])["refused"])
        body = base64.b64decode(reply["body"]) if reply.get("isBase64Encoded") else reply["body"].encode()
        return AWSResponse(request.url, reply["statusCode"], reply.get("headers", {}), _Raw(body))

    client.meta.events.register("before-parameter-build.*.*", keep_params)
    client.meta.events.register_first("before-send.*.*", to_broker)
    return client
