"""Grants: one signed, one-use permission pinned to one action on one resource in one region.

A grant is canonical JSON (sorted keys, no spaces) plus a P-256 ECDSA signature by the issuer.
In the spike the issuer key lives in memory; in the design it is a KMS asymmetric key that never
leaves KMS (kms:Sign), so nobody, the broker included, can mint a grant without that key.

The grant names the agent's public key (cnf, as in RFC 7800 "proof of possession"): the agent signs
each request with its own key, so a grant copied out of a log or a page is useless on its own.
"""
import base64, hashlib, json, secrets, time

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec

VERSION = "sws-grant/0"


def canonical(obj) -> bytes:
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()


def b64(b: bytes) -> str:
    return base64.urlsafe_b64encode(b).decode().rstrip("=")


def unb64(s: str) -> bytes:
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


def public_pem(key) -> str:
    pub = key.public_key() if hasattr(key, "public_key") else key
    return pub.public_bytes(serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo).decode()


def key_id(pem: str) -> str:
    return "sha256:" + hashlib.sha256(pem.encode()).hexdigest()[:16]


def sign(private_key, payload: bytes) -> str:
    return b64(private_key.sign(payload, ec.ECDSA(hashes.SHA256())))


def verify(public_pem_str: str, payload: bytes, sig: str) -> bool:
    pub = serialization.load_pem_public_key(public_pem_str.encode())
    try:
        pub.verify(unb64(sig), payload, ec.ECDSA(hashes.SHA256()))
        return True
    except Exception:
        return False


def params_digest(params: dict) -> str:
    """The hash of the exact boto3 parameters, for grants that pin the whole request."""
    return "sha256:" + hashlib.sha256(canonical(params)).hexdigest()


def issue(issuer_key, *, agent: str, agent_pub_pem: str, action: str, resource: str, region: str,
          account: str, ttl_s: int = 300, plan: str = "", step: int = 0, params_sha256: str = "",
          approval: str = "", now: float | None = None) -> dict:
    now = int(now if now is not None else time.time())
    body = {
        "v": VERSION,
        "id": "g-" + secrets.token_hex(16),
        "iss": key_id(public_pem(issuer_key)),
        "agent": agent,
        "cnf": key_id(agent_pub_pem),
        "action": action,
        "resource": resource,
        "region": region,
        "account": account,
        "nbf": now,
        "exp": now + ttl_s,
        "plan": plan,
        "step": step,
        "params_sha256": params_sha256,
        "approval": approval,
    }
    return {"grant": body, "sig": sign(issuer_key, canonical(body))}


def request_proof(agent_key, grant_id: str, call: dict, now: float | None = None) -> dict:
    """What the agent adds to each call: its signature over the grant id, the call and the time."""
    ts = int(now if now is not None else time.time())
    msg = canonical({"grant": grant_id, "call": call, "ts": ts})
    return {"ts": ts, "sig": sign(agent_key, msg), "pub": public_pem(agent_key)}
