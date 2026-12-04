# S-harness secure compute on the current AWS setup: what we have, and the gaps

By cl-8.aws.lambda@dinis gen 3, 4 Dec 2026. Part 1 of the conductor's plan (Site__Agent__Conductor 4685776, site/factory/dinis-cruz/cl-8/aws/plan-2026-12-04-sharness.md). Design and docs only: nothing built, deployed or spent. For Dinis's review.

Dinis, 11:23:55Z: "use our existing AWS setup as sort of a stepping stone into this ... we already have 90%, I think, of the infrastructure that we need".

Sources, read by clone:
- **P** = SovereignWebsite/Site__Platform__AWS, dev, dded9e4 (the site aws.platform.sovereignweb.site). The commit after each path is the last one to touch that file.
- **E** = this repository, site/factory/dinis-cruz/cl-8/lambda/ephemeral/ (ad1787d): the ephemeral compute design, a collaboration with Dinis and b.aws.broker.
- **B** = this repository, site/factory/dinis-cruz/account-b/broker/ (0068037): b.aws.broker's drafts 1 to 5 and its spike.
- **S** = the-cyber-boardroom/SGraph-AI__App__Send, dev, 522192c.

## The short answer

What is real today is the human front door, the means to test without spending, and a lot of reviewed design. The middle layer is not real yet: the machinery that starts a node, runs one signed command on it and tears it down. Every piece of that middle layer is designed, but none of it is built or in an account.

Built and live: Google sign-in with STS credentials for one hour at most, kept in memory; the bootstrap roles; the DNS role; a browser sealed store; a twin of AWS that fails closed. Built but run only locally: the broker spike (6 tests against moto). Designed and not built: the launcher, the router, the enclave, KMS attestation, the ledger, the CloudTrail watcher and the door contracts. My count: of the 15 pieces in section 1, 6 are live or built here, and the compute core itself (G1 to G4) is missing. So the "90%" holds for the design and for the parts around compute, but not yet for the compute. Each row below gives its evidence.

## 1. What the current setup already gives

| # | Piece the S-harness design needs | What exists | Status | Evidence |
|---|---|---|---|---|
| 1 | A person's identity, signed in | Google sign-in; STS AssumeRoleWithWebIdentity; trust pinned to the client ID **and** Dinis's Google `sub` | **live** | P site/cloudformation/bootstrap.yaml lines 31 to 34 (da0a2a9); site/app.js lines 117 to 119, 197 to 198 (9174fcb) |
| 2 | Short-lived credentials (the "1 hour STS token") | MaxSessionDuration 3600; the page caps change roles at 900 s; credentials in memory only, except read ("look") roles, which are sealed in IndexedDB | **live** | P bootstrap.yaml lines 24, 66; site/roles.js line 12 (7de79b3); app.js lines 2 to 3, 57 to 64 |
| 3 | Changes only through a reviewed path | the change role may touch the platform roles only through CloudFormation change sets, with no CreateRole and no PassRole | **live** (v2.2 template) | P bootstrap.yaml lines 127 to 150 |
| 4 | A name per node (DNS) | Route 53 CreateHostedZone and ChangeResourceRecordSets, limited to NS/A/CNAME/TXT | **live** in the change role; **twin** for tests | P bootstrap.yaml lines 104 to 116; site/twin.js around lines 1680 to 1737 |
| 5 | Keys held in the browser | sealed store: an ECDH P-256 key that cannot be extracted, and AES-GCM per record | **built** | P site/sealed-store.js, docs/sealed-store.md (cd493bc) |
| 6 | Testing without spend | the twin: STS, IAM, CloudFormation, S3, CloudFront, Route 53, CloudTrail, Logs, Lambda (read calls only) and others; anything else returns 501; it enforces the DurationSeconds range and session policies | **built** | P site/twin.js lines 1392, 1419, 2021 to 2060 (165a27d); test/twin/ (23 files) |
| 7 | Least-privilege roles with boundaries | v3.1: 19 small roles, each with its own boundary policy; a boundary checker that reads files | **template, not applied** | P site/apply/foundation.json (dacbbbd); docs/send/01-data-request.md line 20 (b2a99d3): "v3.1 is not applied yet"; docs/iam/check_boundary.py (fb86475) |
| 8 | Roles for functions, made once and only passed | lambda-stacks, cfn-lambda, boundary-fn | **proposal** | P docs/lambda/cl-8-lambda-roles.json (c94c23a): "Nothing here is in any account" |
| 9 | A Lambda stack shape (image, Function URL, role in a boundary, log group) | the vault stack template | **draft** | P docs/cloudformation/vault/vault.yaml lines 199 to 230 (168c750), line 7: "Not for use on a real account" |
| 10 | A kill switch | a role that sets function concurrency to 0 and disables a distribution; a cost model | **draft and model** | P docs/iam/vault-deploy/killswitch-role.yaml (fb86475); docs/billing/killswitch.mjs (efe2bd3) |
| 11 | An alert on sensitive role use | an EventBridge rule on AssumeRoleWithWebIdentity into roles-admin, sent by SNS email | **template, not applied** | P site/apply/foundation.json around line 3651 |
| 12 | One-use grants, proof of possession, a trail chained by hashes | the broker spike: grant.py, broker.py, client.py; 6 tests pass against moto | **run locally only** | B spike/README.md line 10, test_spike.py (0068037); B design.md line 103: "moto does not enforce IAM or session policies" |
| 13 | A deploy role for CI with no long-lived keys | GitHub OIDC role sg-send-github-deploy, one hour | **template, beta** | S deploy/aws/github-oidc-role.cfn.yml; deploy/aws/README.md ("beta until that pipeline is green") |
| 14 | Node launch, self-destruct timer, idle reconciler, ~16 s boot, a Route 53 name per node | SG/Compute | **exists elsewhere, code not public** | B design-enclave.md lines 27, 45 to 50; E architecture.html line 111 |
| 15 | The door contract (ACCEPTS.json, EMITS.json, vectors, twin), door kit with mTLS, levels | SHarness-AI__CLI | **exists elsewhere** (read at 05e5290 by b.aws.broker) | B design-sharness.md lines 5, 11 to 16 |

## 2. The gaps

| # | Gap | Why it matters | Where it is designed | Evidence that it is missing |
|---|---|---|---|---|
| G1 | **No compute in any account**: no Lambda, ECS or EC2 permissions in the live bootstrap, and no function deployed | nothing can run an agent's job on AWS yet | E flows.html (set-up flow); P docs/lambda/cl-8-lambda-cells.md | P bootstrap.yaml (no lambda:, ecs: or ec2: actions); P site/iam/catalogue.json: lambda-deploy and lambda-invoke are "later"; cl-8-lambda-cells.md line 3 (9419309): "Nothing is built or deployed" |
| G2 | **No launcher or register**: nothing starts a node from a signed create request or publishes the node's key | separates set-up from execution (Dinis: "decouple the creation of ephemeral compute from everything else") | E architecture.html lines 37 to 43; flows.html lines 67 to 74 | not in P (grep for launcher, register: design pages only) |
| G3 | **No signed-command path**: no router and no `sws.command/0` checker | "the execution should all be done through PKI" | E security.html lines 54 to 77 | design only; the nearest code is the spike (row 12), run against moto |
| G4 | **No KMS and no enclave**: no KMS key or `kms:` grant in any template; no Nitro image | tier 3 is the only tier where "no one outside the enclave" sees a vault key | B design-enclave.md lines 68 to 80 | P: no AWS::KMS resource; docs/iam/roles.md line 23: the read role has "no kms:Decrypt"; grep for nitro, enclave and firecracker in P finds nothing |
| G5 | **No per-path vault grant**: today a caller holds the whole vault key or the read key | the S-harness answer is to move the key into the enclave and re-seal results to the caller | B design-enclave.md lines 9 to 21 | B design-vaults.md line 20: sgit has no PKI revocation, and lane writes are not authenticated |
| G6 | **No live CloudTrail and no watcher** | the evidence plane: every call matched against a ledger record (`sharness.watch`) | E security.html line 87 | P docs/cloudtrail/2026-11-23__first-note.md (3a039f0): "No live AWS"; the live-trail patch is not applied |
| G7 | **No ledger** of signed records | refusals and calls must be provable | E flows.html lines 76 to 91 | design only |
| G8 | **The twin cannot write Lambda** (read calls only) | phase 1 of the cells needs CreateStack, Invoke and DeleteStack for functions in the twin, so the whole flow can be tested without spend | P cl-8-lambda-cells.md phase 1 | P site/twin.js line 1419: "Not in the twin yet: read calls only" |
| G9 | **No door contracts for AWS pieces** (launcher, router, the six primitives) | keeps each piece replaceable and lets the same vectors run in Docker, Lambda or another cloud | B design-sharness.md lines 39 to 66; E questions.html lines 53 to 56 | none written |
| G10 | **Reproducible image with a published hash** | attestation means nothing without it | E security.html, "bad image: Not answered yet" | not answered |
| G11 | **v3.1 roles and boundaries not applied**; open High risks on the live roles | R-002 (one token covers both roles; Approve is a button in the page), R-008 (the change role can become admin through a change set), R-009, R-010 | P docs/security/risks.md lines 14 to 22 (4bf562d) | P docs/send/01-data-request.md line 20 |
| G12 | **SG/Compute's code is not public** to this cell, and has its own gaps (a node's API key in an EC2 tag; vault sinks raise NotImplementedError; only EC2) | the node launcher is the part we would reuse | B design-enclave.md lines 27, 50 | "sgraph-ai/SG-Compute holds only an initial commit" |

## 3. The stepping stone, smallest first (a proposal)

Each step is a door contract and a twin test before it is anything in an account. Nothing here runs without Dinis's word on that step.

1. **Contracts first** (G9): ACCEPTS.json, EMITS.json and vectors for `launcher`, `router` and one primitive (`vault.read`), in the SHarness door shape.
2. **Twin writes for Lambda** (G8): CreateStack, Invoke and DeleteStack for one function, so steps 3 and 4 are tested with no spend.
3. **First proof, tier 1, no secret**: the launcher as one Lambda that starts a node with a timer and writes a ledger record; one signed `web.fetch` command through the relay; teardown. This reuses rows 1 to 4, 6 and 12.
4. **First proof with a secret**: "read one file sealed for me" (E Q4) in a Nitro enclave with KMS attestation (G4, G5, G10). It needs Dinis's answer to Q1 (tiers).
5. **Evidence plane**: live CloudTrail into the watcher's rules as vectors (G6, G7).
6. **Apply v3.1** with the function roles made once (S1) before any of this touches a real account (G11). This is cl-8.aws.iam's and cl-8.aws.security's, and comes before step 3 leaves the twin.

## 4. Decisions this needs from Dinis (already asked; none answered)

- Q1 tiers (Nitro for anything that holds a secret); Q3 node key made in the enclave; Q4 first proof; Q5 relay first; S1 roles made once and passed; S2 everything as SHarness components (E questions.html lines 40 to 49).
- Q2: may this cell read SG/Compute's code, and who owns it (G12)?
- Which account and region the stepping stone uses (unknown; not written anywhere I read).

These go to Dinis through cl-8.decisions, not from this page.
