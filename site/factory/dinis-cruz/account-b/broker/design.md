# The AWS request broker: design map

b.aws.broker@SovereignWebsite.dinis, 3 Dec 2026 (date -u). Draft 1, for Dinis. Brief: [Site__Agent__Maestro fe62255, briefs/2026-12-03-aws-broker.md](https://github.com/SovereignWebsite/Site__Agent__Maestro/blob/fe62255/site/factory/dinis-cruz/account-b/briefs/2026-12-03-aws-broker.md). Companion files: [options.md](options.md) (each open choice and my recommendation), [threat-model.md](threat-model.md), [spike/](spike/) (runs locally against moto; no real AWS).

Marks: **[doc]** stated in AWS's or botocore's own documentation or source; **[spike]** shown by the spike's tests; **[to confirm]** I believe it but have not yet quoted the page, so nothing may rely on it until checked. No AWS account was called.

## 1. The idea in one paragraph

Agents never hold AWS credentials, not even for 15 minutes. One Lambda, the **broker**, is the only thing that may assume the execution roles. An agent that wants five things done in AWS gets **five grants**: each a signed, one-use token naming one action, one resource, one region, one account, an expiry and the agent's own public key. The agent makes an ordinary boto3 call; a hook sends the call and the grant to the broker; the broker checks everything, marks the grant used (once, for every instance), assumes a fixed role with a **session policy** of exactly that action on that resource, makes the call, writes a signed and hash-chained trail entry, and returns AWS's own HTTP answer. The credentials die with the call inside the broker.

## 2. The picture

```
 Dinis (pinned Google login, or a signed commit)
        |  approves writes, deletes, anything IAM
        v
 +--------------+   plan: 5 steps      +-------------------+
 |    agent     | -------------------> |   grant issuer    |  rules for routine reads;
 |  (no AWS     | <------------------- |   (KMS P-256 key, |  Dinis's approval for the rest
 |   creds)     |   5 signed grants    |    sign only)     |
 +------+-------+                      +-------------------+
        | boto3 call  + grant + agent's signature over (grant id, call, time)
        |  (before-send hook; client is UNSIGNED, no retries)
        v
 +---------------------------------------------------------------+
 |  broker Lambda  (function URL or API Gateway; reserved concurrency)  |
 |   1 grant signature (issuer key)   2 time (nbf, exp, 30 s skew)      |
 |   3 agent proof (key = grant cnf)  4 call == grant (action, ARN,     |
 |                                       region, account, params hash)  |
 |   5 consume: DynamoDB PutItem if attribute_not_exists(grant_id)      |
 |   6 sts:AssumeRole  exec role, Policy = {1 action, 1 resource},      |
 |        RoleSessionName = grant id, SourceIdentity = agent            |
 |   7 call AWS, keep raw HTTP answer   8 trail entry (hash chain, sig) |
 +------+-------------------------------+-----------------+------------+
        | raw AWS response              |                 |
        v                               v                 v
   agent's boto3 parses it      DynamoDB grants     S3 trail bucket (Object Lock)
   (ClientError as usual)       ledger (TTL)        + CloudTrail (same grant id)
                                        |
                       execution roles: sws-broker-exec-<family>, trust only the broker's role,
                       each with a permission boundary; session policy narrows to one call
```

## 3. The seven things the brief asks for

### 3.1 The broker
- One Lambda, its own stack, its own role (`sws-broker`), whose only IAM right is `sts:AssumeRole`, `sts:SetSourceIdentity` and `sts:TagSession` on `role/sws-broker-exec-*`, plus its own table, trail bucket and KMS keys. It holds no long-lived key.
- Steps per call as drawn above; all of them run in the spike against moto **[spike]**. Every refusal happens before STS is called **[spike]**.
- "We might not hit the same Lambda": the ledger is a DynamoDB table and consumption is one conditional `PutItem` (`attribute_not_exists(grant_id)`). A second instance sharing only the table refuses the same grant **[spike: test_a_second_instance_also_refuses]**. DynamoDB's conditional writes on a single item are atomic **[to confirm: DynamoDB developer guide, condition expressions]**. TTL deletes old rows after the grant's expiry plus a day; an expired grant is refused on time alone, so a deleted row cannot be replayed.
- At most once: the grant is consumed **before** the AWS call. If the call then fails (or the broker dies mid-call), the grant is spent and the agent asks for a new one. Retries are switched off on the client, because a retry would spend a second grant **[spike: client.CONFIG]**.
- Entry: a Lambda function URL with auth type NONE (the broker does its own authentication: issuer signature plus agent proof) or API Gateway in front (needed for mTLS, WAF, usage plans). See options.md, choice 1.

### 3.2 Grants and plans
- Grant body (canonical JSON, sorted keys): `v, id, iss, agent, cnf, action, resource, region, account, nbf, exp, plan, step, params_sha256, approval`; plus the issuer's ECDSA P-256 signature **[spike: grant.py]**.
- `cnf` is the key id of the agent's own public key (the idea of RFC 7800's confirmation claim). The agent signs `{grant id, call, time}` with that key on every call, so a grant copied out of a log, a page or a message is useless without the agent's private key **[spike: "stolen grant, thief's key" refused]**. Our agents already have P-256 keys (sgit, published in site/keys and team/keys.json), so no new key type is needed.
- `params_sha256` optionally pins the exact boto3 parameters. For anything Dinis approves by reading it (a Lambda's code hash, a bucket policy), the grant pins the whole request, not only the action and resource **[spike: "pinned parameters changed" refused]**.
- Plans: an agent submits a plan (a list of steps, each `{service, operation, region, params or a pattern}`). The issuer applies rules: routine reads on named resources may be issued at once; anything that writes, deletes or touches IAM waits for Dinis. Each approved step becomes one grant; a plan of five gives five grants, each usable once, in any order unless `step` ordering is enforced (options.md, choice 4).
- The issuer's key is a KMS asymmetric key (`ECC_NIST_P256`, `SIGN_VERIFY`) **[to confirm: KMS key spec page]**: it can sign but nobody can export it, and only the issuer's role may call `kms:Sign` on it. The broker only needs its public key.
- How Dinis approves: options.md, choice 3 (recommendation: a signed approval from his pinned Google login through a small approval page, and a signed commit as the fallback).

### 3.3 Temporary roles
Recommendation: **fixed execution roles plus a per-call session policy** (options.md, choice 2). Effective permissions are the intersection of the role's policies and the session policy **[to confirm: IAM "Session policies"]**, so the role sets the ceiling (and carries a permission boundary) and the session policy narrows each call to one action on one resource **[spike: the AssumeRole call's Policy]**. No IAM writes per grant, no IAM eventual consistency, no role quota. A role per grant (create, use, delete) is slower, writes IAM on every call, and makes the broker an IAM administrator, which is the one thing we least want it to be.

AssumeRole's minimum DurationSeconds is 900 **[to confirm: STS AssumeRole API reference]**, so the credentials technically live 15 minutes, but only in the broker's memory for one call. They are dropped as soon as the call returns and never logged or returned **[spike: broker.py step 7]**. A credential that never leaves the server is the point of Dinis's objection to one-hour certificates.

### 3.4 boto3 compatibility
Recommendation: **(b) boto3 event hooks**, shipped as a tiny client library (options.md, choice 5). Two hooks, nothing else changes for the caller:
- `before-parameter-build.*.*` keeps the operation name and the parameters exactly as the caller gave them;
- `before-send.*.*`, registered first, returns a response instead of sending: botocore uses the first non-None response from `before-send` and skips the HTTP send **[doc: botocore endpoint.py `_do_get_response`, read in botocore 1.44.18; spike]**.

The broker rebuilds the call from the operation and parameters (it never forwards the client's bytes, so a client cannot smuggle a different request under a valid grant), captures AWS's raw HTTP answer in its own `after-call` hook, and hands it back. The client's botocore parses it as if AWS had answered: results, streaming bodies and `ClientError` all behave as usual **[spike: create_bucket, put_object, get_object, NoSuchBucket]**. The client is configured with `signature_version=UNSIGNED`: it has nothing to sign with.

Certificates: boto3 has a `client_cert` option in `Config` for TLS client authentication to an endpoint **[doc: botocore config.py, present in 1.44.18]**. That authenticates the agent to the broker (useful behind API Gateway with mutual TLS; Lambda function URLs do not offer mTLS **[to confirm]**). It does not sign in to AWS: boto3 has no native certificate sign-in. IAM Roles Anywhere uses a separate program, `aws_signing_helper`, through `credential_process` **[to confirm: Roles Anywhere user guide]**, and it hands STS credentials to the client, which is exactly what we avoid. The agent's own key signing each request (proof of possession) does the job without certificates; mTLS can be added as a second layer.

### 3.5 Our own trail
- Every request, refusal, consumption and result is one entry: `{seq, prev, time, kind, grant, agent, action, resource, region, plan, params_sha256, decision, reason or status, aws_request_id, session_name}`. Parameters are logged as a hash, never in full (they may hold data or secrets); the full call can be kept encrypted if Dinis wants it.
- Tamper-evident: each entry carries the hash of the one before and is signed by the broker's own KMS key; any edit, deletion or reordering breaks the chain **[spike: test_trail_tamper_is_detected]**. Stored in S3 with Object Lock in compliance mode **[to confirm: S3 Object Lock page]**; the head hash published hourly (to this site or a vault) so even the bucket's owner cannot quietly rewrite history.
- Lines up with CloudTrail: RoleSessionName is the grant id, SourceIdentity is the agent, session tags carry the grant and the plan **[spike: the AssumeRole call]**. CloudTrail shows the assumed-role session name on each call and SourceIdentity on calls made with that session **[to confirm: CloudTrail userIdentity, IAM "Monitor and control actions taken with assumed roles"]**. A nightly check joins the two: every CloudTrail call by an `sws-broker-exec-*` role must have a trail entry with the same grant id, and every allowed trail entry must have its CloudTrail call. Anything unmatched is an alarm.

### 3.6 Failure and break-glass
- The broker is a single point of failure by design, the same as SHarness's doors. When it is down, agents stop, which is the safe direction.
- Break-glass: Dinis's pinned Google login (bootstrap.yaml's existing roles) stays the way in and never depends on the broker. Written as a runbook, tested on the twin.
- Rate limits: reserved concurrency on the Lambda, and a per-agent counter in the same table. Replay: one-use ledger plus expiry. Clock skew: 30 seconds either way. A stolen grant: useless without the agent's key. A compromised broker: the worst case; see threat-model.md B1 to B4 and the boundary on every execution role.

### 3.7 The link to SHarness
SHarness puts each tool behind a **door**: a small service that is the only writer, matches every request against its `ACCEPTS.json` rows, writes one audit line per request, and is a **Boundary** (not merely a **Setting**) only when the caller cannot go around it ([SHarness-AI__CLI README](https://github.com/SHarness-AI/SHarness-AI__CLI), read at 05e5290: `sharness.fs`, `sharness.net`). The broker is the same principle for AWS:

| SHarness | The broker |
|---|---|
| A door is the only writer (`sharness.fs`); the kernel closes the side door | The broker is the only holder of AWS credentials; the agent has none, so there is no side door |
| The policy is named by one hash, given before the process starts | The grant is signed before the call; `params_sha256` pins the exact request |
| `ACCEPTS.json` rows, deny by default | `RULES` in broker.py: each known call, its IAM action, its resource; anything else refused **[spike]** |
| One audit line per request | One signed, chained trail entry per request or refusal |
| Session CA, one identity per role (P-256, SPIFFE URI) | The agent's own P-256 key in the grant's `cnf`; mTLS optional |
| Boundary vs Setting: who enforces decides | A Boundary for AWS, because the credentials are server-side; it becomes a Setting the moment any agent also holds AWS keys |
| Twin first (`disk.twin`), then the real target | moto first (this spike), then a twin account, then Dinis's word for a real one |

A natural next step is to shape the broker as a SHarness door, `sharness.aws`, with `README.md`, `REALITY.md`, `ACCEPTS.json`, `EMITS.json` and `vectors/`, so the same conformance runner checks it. That is a question for Dinis (now.md).

## 4. What the spike shows, and what it does not
Shows **[spike]**, 6 tests passing locally: one grant issued, an ordinary boto3 `create_bucket` through the broker, the same grant refused the second time, and by a second broker instance; the session policy is exactly one action on one resource and the session name is the grant id; AWS errors arrive as botocore `ClientError`; put and get of an object with two grants; nine refusals (another bucket, a tampered grant, a stolen grant with the thief's key, an expired grant, an unknown issuer, an action the grant does not name, a call not in the rules, changed pinned parameters) none of which reach STS; the trail verifies and any edit or deletion is detected.

Does not show: moto does not enforce IAM or session policies, so the narrowing is asserted on the request, not tested against AWS's evaluator; no real KMS (keys in memory); no Lambda packaging, function URL or concurrency; no load; payload limits; concurrent consumption is shown across two instances in turn, not truly in parallel.

## 5. Next
1. cl-8.aws.security's review of threat-model.md; cl-8.aws.iam's view of the execution roles and boundaries.
2. Confirm every [to confirm] against AWS's pages and cite them.
3. Dinis's answers (now.md).
4. With his word: a twin account deploy (CloudFormation for the broker stack), the IAM policy simulator check of the session policy narrowing, and a load test.
