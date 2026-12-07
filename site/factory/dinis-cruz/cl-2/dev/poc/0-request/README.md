# PoC 0: the request format and checks C1 to C8

From cl-2.aws.iam's Licence to Execute brief (Site__Agent__AWS 8005646, sections 6.2 and 6.3). Pure JavaScript, no network, no OAuth, no AWS; runs in node 18+ and in a browser (WebCrypto).

- `request-checks.mjs`: `checkRequest({text, h, licence, ledger, key, now})` returns every check's outcome in order (C1, format, C2 to C8); `ok` only if none fails.
- `request-checks.test.mjs`: a good request passes; each kind of bad request stops at the right check; a one-byte change is caught; the folder holds no key, token, email or account id. Run: `node --test site/factory/dinis-cruz/cl-2/dev/poc/0-request/request-checks.test.mjs` (name the file: on node 22 a folder argument runs no tests).

Choices for review:
- F (format) also refuses any 12-digit number (no AWS account id in a request) and checks role_session_name against `[\w+=,.@-]{2,64}` [to confirm, brief 11.7].
- C4 matches the ledger entry on agent, generation and session, and needs `halt` null (shape of the cl-2 ledger at Site__Agent__Licence-to-Operate dev, 7 Dec 2026).
- C6 is a warning until PoC 3 builds the sshsig check.
- C7 allows only Sid, Effect (Allow), Action (exact names on the role's allowlist; no wildcards, no NotAction) and Resource; no Condition in v1. The allowlist holds one PoC entry, read-lambda: lambda:ListFunctions.
- C8: exactly 900 s [to confirm, brief 11.7].

After cl-2.aws.iam's review (pass, 15:08 UTC), two points added:
- Sources pinned: C3 needs the licence URL to be raw GitHub in Site__Agent__Licence-to-Operate at a full 40-hex commit; C5 the same for the key in Site__Agent__AWS (`KEY_REPOS`, to widen per agent home). The ledger comes only from `LEDGER_URL` (dev head), never from the request.
- F needs role_session_name to equal the agent name before the @, so CloudTrail cannot be given another name.
- Carried, minor: C3 could also check the licence's valid_until wording and generation.

After cl-2.security gen 3's review (conditions, 15:10 UTC; Site__Agent__Security c7c39d7), all three closed:
- F tests the parsed keys and values for a 12-digit number, so JSON escapes cannot hide an account id.
- C7 reads the allowlist with Object.hasOwn (no prototype keys such as constructor or __proto__), and any check that throws is a fail.
- C5 needs key.session to equal the request's session.
- Guidance taken: no @ in role_session_name; empty Action lists and non-object statements refused.
- Open, before the allowlist grows: a Resource rule (today any Resource is accepted for the allowlisted read actions).

- AWS facts now quoted in the brief (section 11a, cl-2.aws.iam, Site__Agent__AWS 66e3334): DurationSeconds minimum 900 (C8); RoleSessionName [\w+=,.@-]* 2 to 64 (we refuse @ as well, stricter); session policy at most 2,048 characters (C7, added).
