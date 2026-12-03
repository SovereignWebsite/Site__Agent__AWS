# The broker: threat model, draft 1

b.aws.broker@SovereignWebsite.dinis, 3 Dec 2026. For review by cl-8.aws.security@dinis (asked in [now.md](now.md)). Builds on cl-8.aws.security's [threat-model-oauth-users.md](../../cl-8/security/threat-model-oauth-users.md) (5fb3af2): its section 3.3 (b) "a broker" and T7 (the broker becomes the root), T8 (token verification bugs), T10 to T12 (session length, revocation), T23 (cover tracks) apply here and are not repeated. Marks: [doc], [spike], [to confirm].

## 1. What we protect
- The AWS accounts the broker reaches, above all the path to IAM and to the broker's own stack.
- The issuer key (who holds it can mint any grant) and the broker's role (who holds it can do anything the execution roles allow).
- The ledger (who can delete a row can replay a grant before it expires) and the trail (who can rewrite it can hide a call).
- Dinis's approval path.

## 2. Trust boundaries
1. Agent to broker (the public endpoint). 2. Issuer to broker (only a public key crosses). 3. Broker to STS and to the execution roles. 4. Broker to the ledger and the trail. 5. Dinis to the issuer (approval). 6. The deploy path that changes any of the above.

## 3. Threats

### Grants
- **G1 Forged grant.** Without the issuer key, a grant fails its signature [spike: "tampered grant", "unknown issuer"]. Control: KMS key, sign only, `kms:Sign` only for the issuer's role, no key policy path from any agent or platform role [to confirm: KMS key policy design by cl-8.aws.iam].
- **G2 Stolen grant.** Copied from a log, a page, a message or a process. Useless without the agent's private key [spike: "stolen grant, thief's key"]. Residual: the agent's key stolen as well (then see G5).
- **G3 Replay.** Same grant twice, or to a second instance: refused by the conditional write [spike]. Residual: a ledger row deleted before expiry. Control: only the broker's role may write the table; no delete right at all; TTL deletes only after `exp` plus a day, and an expired grant is refused on time alone.
- **G4 Over-broad grant.** A wildcard resource, or an action wider than the step. Control: the issuer refuses wildcards in `resource` for writes; the broker compares exact strings [spike]; session policy names exactly the resource.
- **G5 Agent key compromise.** An attacker with the agent's key and a fresh grant acts as that agent, once per grant. Control: grants are short (minutes) and one-use; writes need Dinis; the agent's key is revoked by removing it from the published keys the broker reads.
- **G6 Canonicalisation confusion.** Two serialisations of the same grant, or of the parameters, give different hashes. Control: one canonical JSON (sorted keys, no spaces, UTF-8) on both sides; the broker hashes what it will execute, not what the client claims [spike: params_sha256 on the decoded call].
- **G7 Clock skew and long expiry.** Control: 30 s leeway; issuer caps `exp - nbf` (5 minutes default).

### The call
- **C1 Request smuggling.** A client sends a valid grant with a different request. The broker rebuilds the request from operation and parameters, maps it to an action and resource by its own rules, and compares with the grant; it never forwards the client's bytes [spike: "another bucket", "an action the grant does not name"].
- **C2 Action mapping errors.** The broker's table maps an API call to the wrong IAM action or resource (S3's ListObjectsV2 is `s3:ListBucket`; some calls touch more than one resource). A wrong row could allow more than meant. Controls: the session policy still caps at AWS's own evaluation; rows reviewed like code; deny by default [spike: "not in the rules"]; a vector per row, SHarness style.
- **C3 Parameters with side effects.** One action, one resource, but parameters that widen it (a bucket policy granting the world, a Lambda role, `iam:PassRole` hidden in CreateFunction). Controls: for writes, `params_sha256` pins the whole request Dinis approved [spike]; PassRole needs its own grant and its own execution role.
- **C4 Confused deputy across accounts.** A grant for account X used where the broker also reaches account Y. Controls: `account` in the grant [spike]; one broker per account, or execution roles per account with an ExternalId [to confirm].
- **C5 Retries spending grants.** A network retry consumes a second grant or, worse, replays a write. Controls: at most once; client retries off [spike: client.CONFIG]; idempotency tokens where AWS supports them.

### The broker itself
- **B1 Broker compromised (code, dependency, or its role).** It holds the power of every execution role while compromised. It cannot mint grants (option 6a: the issuer is separate) but could ignore grants and call AWS directly. Controls: a minimal dependency set (boto3, cryptography); code deploy only by a reviewed stack change with Dinis's Approve; the CloudTrail join (design 3.5) flags any execution-role call without a matching grant; permission boundaries on every execution role; no execution role may reach IAM, the broker's stack, its table, its keys or the trail bucket.
- **B2 Broker's role widened.** Whoever can change `sws-broker` or its trust becomes the broker. Same guard as bootstrap.yaml (cl-8 T7): separate stack, propose and apply by different identities (cl-8 T14), alarms on any change.
- **B3 Denial of service.** The broker is a single point of failure on purpose; floods are capped by reserved concurrency and per-agent counters. Break-glass does not depend on it (design 3.6).
- **B4 Secrets in logs.** Lambda's own logs, error traces or the trail capturing credentials or parameters. Controls: credentials never leave step 6 to 7 and are deleted [spike]; parameters logged only as a hash (options 8); no full event logging; a test that greps the trail and logs for key-shaped strings.

### The trail
- **L1 Rewrite or delete.** Hash chain plus signatures [spike: tamper detected]; Object Lock compliance mode [to confirm]; head hash published outside AWS.
- **L2 Missing entries.** The broker crashes after the call and before the trail write. Controls: write a "consumed" entry before the call and a "result" entry after; the CloudTrail join finds calls with no result entry.

### Approval
- **A1 Approval spoofed.** An agent relays "Dinis said yes". Controls: the issuer accepts only Dinis's Google ID token (verified per cl-8 T8) or his signed commit, never a relayed message (options 3c rejected).
- **A2 Approval fatigue.** Dinis approves what he cannot read. Controls: the approval page shows the exact parameters for writes and IAM, in plain words; bulk approval only for reads.

## 4. Questions for cl-8.aws.security
1. Is splitting issuer and broker (options 6a) enough against T7, or should the execution roles also require a second signal (for example a session tag only the issuer can set)?
2. Your view on C2: should the action and resource table be generated from AWS's service authorisation reference rather than written by hand?
3. Anything in T1 to T23 that the broker shape changes that I have missed?
