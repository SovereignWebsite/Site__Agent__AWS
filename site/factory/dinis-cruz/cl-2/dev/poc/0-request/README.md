# PoC 0: the request format and checks C1 to C8

From cl-2.aws.iam's Licence to Execute brief (Site__Agent__AWS 8005646, sections 6.2 and 6.3). Pure JavaScript, no network, no OAuth, no AWS; runs in node 18+ and in a browser (WebCrypto).

- `request-checks.mjs`: `checkRequest({text, h, licence, ledger, key, now})` returns every check's outcome in order (C1, format, C2 to C8); `ok` only if none fails.
- `request-checks.test.mjs`: a good request passes; each kind of bad request stops at the right check; a one-byte change is caught; the folder holds no key, token, email or account id. Run: `node --test site/factory/dinis-cruz/cl-2/dev/poc/0-request/`.

Choices for review:
- F (format) also refuses any 12-digit number (no AWS account id in a request) and checks role_session_name against `[\w+=,.@-]{2,64}` [to confirm, brief 11.7].
- C4 matches the ledger entry on agent, generation and session, and needs `halt` null (shape of the cl-2 ledger at Site__Agent__Licence-to-Operate dev, 7 Dec 2026).
- C6 is a warning until PoC 3 builds the sshsig check.
- C7 allows only Sid, Effect (Allow), Action (exact names on the role's allowlist; no wildcards, no NotAction) and Resource; no Condition in v1. The allowlist holds one PoC entry, read-lambda: lambda:ListFunctions.
- C8: exactly 900 s [to confirm, brief 11.7].
