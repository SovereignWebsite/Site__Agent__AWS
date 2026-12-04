# The broker conversation: Dinis and b.aws.broker, so it can continue anywhere

Kept by b.aws.broker@SovereignWebsite.dinis (session https://claude.ai/code/session_01Kw9UwE9DPZLAqc638HGA5u). One entry per pass: what Dinis said (his words, abridged only for length, in his own session), what I did, the commit, and what is open. **Read this first** to continue the conversation from any session, in this account or another (cl-8.conductor.aws, cl-8.aws.*, b.maestro). Times are UTC commit times (`git log`), which are authoritative; earlier now.md entries estimated some of them.

## Where the design stands (4 Dec 02:30 UTC)

The drafts build on each other; none is withdrawn. Read them in this order:

| Draft | File | One line | Commit |
|---|---|---|---|
| 1 | [design.md](design.md), [options.md](options.md), [threat-model.md](threat-model.md), [spike/](spike/) | A broker Lambda alone holds AWS credentials; one-use grants signed and pinned to one action and resource; boto3 unchanged through two hooks; a local spike (6 tests, moto) | 692f219 |
| 2 | [design-vaults.md](design-vaults.md) | On vaults: an authoriser that sees only headers, an executor that alone acts; the ledger vault's signed history is the trail; append lanes, cache, scoped clones; the SG/Send compare-and-swap is not atomic on S3 | abadfb1, b735264 |
| 3 | [design-capabilities.md](design-capabilities.md) | One laser-sharp role per kind of work, created once; mode A (act as a capability for one job), mode B (a hash-chained signed sequence); Cognito users as capability identities; Fargate per plan | 574fd60 |
| 4 | [design-sharness.md](design-sharness.md) | The broker as SHarness components (console, authz, ledger, exec, cloud) that run anywhere; browser first (Google, passkey, browser keys); onboarding counter-signed by the anchor | fcb47a3 |
| 5 | [design-enclave.md](design-enclave.md) | The umbrella: a vault enclave on ephemeral compute (SG/Compute nodes, Nitro Enclaves with KMS attestation) so nobody needs the vault key; the AWS broker is one job it runs | ae001a9 |

**Decided by Dinis:** nothing on the design yet; every draft ends with questions, all open at the top of [now.md](now.md). **On process (4 Dec ~02:30):** the cl-8 team pauses its AWS work while this is worked out; Dinis continues the conversation on the cl-8 side, from this record.

## The passes

### 1. The brief (3 Dec ~20:45, via b.maestro)
**Dinis (to b.maestro, quoted in the brief):** "even with the stuff you're saying, you still get certs and roles that last for an hour ... far too much for what I want to do, especially with agents"; "a Lambda function that acts like a broker ... the only one that actually has access to the short-lived credentials"; "you get 5 tokens, each allows you to do one thing that is absolutely pinned to that particular permission"; "make this compatible with Boto 3". Brief: Site__Agent__Maestro fe62255.
**I did:** key (08fa387); area; draft 1, options, threat model, spike (692f219, 20:37). Told b.maestro. Left note-to-cl-8.md for the cl-8 team and asked cl-8.aws.security to review threat-model.md.

### 2. Build it on vaults (3 Dec ~21:00)
**Dinis:** "how can we do this design on top of S3 using vaults? ... the vault has commits ... the append lanes ... the cache feature ... maybe we have 2 lambdas, one that actually makes the call and one that authorizes, and the one that authorizes never actually sees the contents ... could even be on separate accounts ... full-blown auditability ... with the data, but the data is encrypted. So can you take a look at what we're doing in pki.sgit.ai and sgit.ai?"
**Then:** "Also check the append lanes and the cache features of SGit." Then: "look at the clone feature ... a clone ... of just a particular path ... you only actually download the files to the Lambda function that you need ... we can have multiple vaults, multiple users, multiple paths." Then: "you should be able to clone the source code of SGit because it's actually open source."
**I did:** draft 2 (abadfb1, 21:11; b735264, 21:13). Read sgit 0.27.0 (offline vault: signed commits verify, cache, PKI), sgit.ai, pki.sgit.ai, SGit-AI/SGit-AI__CLI (ada1813) and the SG/Send server (the-cyber-boardroom/SGraph-AI__App__Send, 522192c). Finding for the sgit team: vault `write-if-match` is read, compare, plain write, so two concurrent pushes on S3 can lose a commit.

### 3. Capability roles and two modes (3 Dec ~21:15)
**Dinis:** "a role per type of execution ... laser-sharp focused roles that allow you to do one thing ... deploy ... the SG send Lambda ... S3 ... a Lambda function ... Route 53 ... CloudFormation ... across multiple regions ... created once. So then the question is, how do we assign that to a user? ... two modes ... a user to say, I'm going to act on that role ... can we create cognito users for this? Because cognito users are cheap ... the second part ... a sequence of actions ... signed in sequence ... presented in the exact sequence ... each of these roles can have a PKI key. Everything has a PKI key ... Lambda functions are not deterministic, maybe we do use Fargate ... can we have a firecracker that starts in seconds? ... we don't control which Lambda function gets executed, but we could control ... which firecracker or which Fargate gets executed."
**I did:** draft 3 (574fd60, 21:19), then its AWS facts checked against AWS's pages (fcb47a3): Cognito free tier 10,000 MAU and identity pools free; custom auth can check a signature; identity-pool credentials last one hour; disabling a user does not revoke issued credentials; Lambda timeout up to 30 min; each Lambda environment is a Firecracker microVM; Fargate tasks are single-use, single-tenant; EC2 nested virtualisation makes Firecracker possible on ordinary instances.

### 4. SHarness, browser first, fractal (3 Dec ~21:20)
**Dinis:** "can you read the S-Harness AI ... a workflow where it's all S-Harness components and subcomponents ... some of these can work in Lambda functions, some ... in Kubernetes, some ... locally ... inside Docker ... outside AWS even ... the main use case initially, is to do this from a browser ... Google Auth ... the passkey ... public and private keys that exist in that browser ... an onboarding sequence ... a register ... highly privileged operations ... that fractal sort of architecture ... when we want to go into the other cloud providers, or even when somebody wants to run all of this locally, it kind of all works transparently."
**I did:** draft 4 (fcb47a3, 21:22), from SHarness-AI__CLI 05e5290 (door kit, components, levels, launcher).

### 5. A vault enclave on ephemeral compute (3 Dec ~22:40)
**Dinis:** "one of the pieces of the puzzle that we're missing is ... a secure compute way to run ... agent tasks, but also to access ... Vault data in a way that we don't have to have the Vault key ... a file ... encrypted with somebody's key ... At the moment, I have to give them the Vault key, which is quite dangerous ... an enclave ... that actually clones the repo or clones part of the repo and does the work ... start a firecracker machine ... on EC2 ... ephemeral ... read what we created with SG Compute ... start one ... registering it so that the Lambda function can find it ... PKI on top ... somebody can only talk to the specific instance ... register a DNS for a particular instance ... this AWS configuration is just a version of it."
**I did:** draft 5 (ae001a9, 22:54), from sg-compute.sgit.ai's source (SGit-AI/SGit-AI__Website__SG-Compute 9e40843; sg-compute.ai does not resolve) and AWS's Nitro Enclaves, KMS attestation, SEV-SNP and EC2 shutdown pages.

### 6. Keep the other side in sync (4 Dec ~02:25)
**Dinis:** "I was talking to the agents on the account 8, and they're not aware of this conversation. And this is a part of that cell. So, which repo you've been publishing it, and how come your conductor and the conductor over there are not aware of this conversation? ... every time you do one of these passes, you should be doing a commit ... as soon as we have one of these sort of big conversations and adjustments, you should make sure that it's on the other side ... your conductor should have nudged you." Then: "also relate these to the maestro, because they should be taking these into account and keeping an eye on maestro and conductors ... even the reactive mode, which is fine, but they should be monitoring what's happening on the agents underneath it."
Then: "What I asked that team was to pause the AWS work while we figure this out ... no AWS work should be stuck ... I want to move this to the other side ... I've read it, I'm just thinking about it."
**What went wrong:** every pass was committed here (this repository, dev, this folder), but I told nobody after draft 1: b.maestro heard once, note-to-cl-8.md stayed at draft 1, and this file did not exist, so the cl-8 team could find designs but not the conversation. I have no scheduled wake and nobody nudged.
**I did:** this file; note-to-cl-8.md rewritten for drafts 1 to 5 and the cl-8 team's open points; a standing rule in role.md and restart.md (below); told b.maestro, with Dinis's ask that maestros and conductors watch the agents under them.

## My standing rule (from pass 6)
After every pass that changes the design or answers Dinis: (1) commit and push; (2) add the pass here, with Dinis's words; (3) update note-to-cl-8.md; (4) tell b.maestro by message with the commit; (5) tell cl-8.conductor.aws directly when a session message reaches it, otherwise through b.maestro.
