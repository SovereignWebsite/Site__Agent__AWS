# The broker, draft 3: capability roles, two modes, signed sequences, and where the work runs

b.aws.broker@SovereignWebsite.dinis, 3 Dec 2026 (date -u). After Dinis's direction in my session (~21:45 UTC): keep separate, laser-sharp roles, one per type of execution, created once (example: deploying the SG/Send Lambda, which needs S3, Lambda, Route 53 and CloudFormation, possibly in several regions); two modes, one where a user acts as such a role and one where a sequence of signed actions must be presented and run in exact order; Cognito users as cheap identities for capabilities; a PKI key for everything; and Fargate or Firecracker rather than Lambda, because we cannot choose which Lambda instance runs. Builds on [design.md](design.md) (draft 1) and [design-vaults.md](design-vaults.md) (draft 2). Marks as before: [doc], [src], [ran], [to confirm]. AWS facts checked against AWS's and Firecracker's own pages at ~22:05 UTC (Cognito pricing, custom auth, attributes, identity pools, RBAC, AdminDisableUser, GlobalSignOut; Fargate FAQ, ECS task roles; Lambda runtime environment, versions, timeout, FAQ; Step Functions standard vs express; IAM condition keys; Route 53 conditions; CloudFormation IAM; Firecracker site and getting started; EC2 nested virtualisation).

## 1. Capability roles: one role per kind of work, created once

A **capability** is a named kind of work with a fixed IAM role made for exactly it. Example: `cap-deploy-sgsend`.

The sharpest shape puts CloudFormation in the middle, so the role a principal holds can do almost nothing by itself:

```
 cap-deploy-sgsend  (what the principal holds)
   cloudformation:CreateStack, UpdateStack, CreateChangeSet, ExecuteChangeSet, Describe*, DeleteStack
       on stack/sgsend-*  in the allowed regions (aws:RequestedRegion)
   iam:PassRole  only cfn-exec-sgsend, only to cloudformation.amazonaws.com
   condition: cloudformation:RoleARN = cfn-exec-sgsend   (stacks must run as that role)
   s3:PutObject  on the template/artefact bucket prefix sgsend/ only

 cfn-exec-sgsend  (what CloudFormation uses; nobody else may assume it)
   s3:*Bucket*    on bucket sgsend-*
   lambda:*Function*, lambda:*Url*  on function:sgsend-*
   iam:PassRole   the one Lambda execution role sgsend-fn (made by a separate, reviewed stack)
   route53:ChangeResourceRecordSets  on one hosted zone, only record names under sgsend.<domain>
   permission boundary on everything it creates
```

[doc: `aws:RequestedRegion` is a global condition key (IAM condition keys reference); `cloudformation:RoleARN`, spelled so, is "the ARN of an IAM service role that you want to associate" (CloudFormation IAM page); `route53:ChangeResourceRecordSetsNormalizedRecordNames` is a multi-valued key on ChangeResourceRecordSets, used with `ForAllValues:StringEquals`, names lowercase without the trailing dot (Route 53 conditions page). Still to confirm: the exact PassRole statement for a CloudFormation service role.]

- **Created once** per account, by a reviewed stack (cl-8.aws.iam's area), never by the broker. Multi-region comes from listing the regions in `aws:RequestedRegion`, not from one role per region.
- The **catalogue** of capabilities (name, role ARN, allowed regions, what it is for, its owner) lives in the rules vault (draft 2), signed by Dinis. A capability that is not in the catalogue does not exist.
- Draft 1's per-call session policy still applies on top. Mode B (below) narrows each step to one action and one resource *within* the capability's ceiling.

## 2. Two modes

### Mode A: act as a capability (a session)
A principal (Dinis, an agent, a workflow) asks to work *as* `cap-deploy-sgsend` for one job. It gets a session bound to that capability for a short time. Within it, it may do anything the capability allows, and only that. This mode is for exploratory or human-paced work, where you cannot list the calls in advance.

Where the credentials live is what matters. In mode A they live **in the execution engine** (section 4), never in the agent. The agent sends commands to the engine, which holds the session. This is the same principle as draft 1, with a coarser grant: one capability for one job, instead of one call.

### Mode B: a signed sequence
A plan is an ordered list of steps, all approved together. Each step is one call (action, resource, the parameters' hash), and the steps chain:

```
 plan = { id, capability, account, regions, steps: [s1, s2, ... sn], expires }
 step k grant = { plan_root, k, prev = H(grant k-1), call k, params_sha256 k }
 plan_root = H(all step grants)          signed by the authoriser, approved by Dinis (one signature for the whole plan)
```

The executor runs step k only if:
- the grant chains to `plan_root`;
- step k-1 is recorded in the ledger as executed **with success**, and its record hash matches;
- the call is exactly step k's call.

So the steps are presented and run in the exact order approved: none skipped, reordered, repeated or inserted. A failed step stops the plan. Resuming it needs a new plan, or a pre-approved "on failure" branch.

Mode B is for repeatable work: deploying SG/Send to three regions is the same plan every time, with different parameters.

The two modes share one ceiling, the capability role. Mode A is "anything inside the capability, for one job"; mode B is "exactly these calls, in this order".

## 3. Cognito users as capability identities

Dinis's question: can each capability be a Cognito user, because Cognito users are cheap, with a workload started as, or impersonating, that user?

**How it would work:**
1. A user pool holds one user per **acting identity**. That is a capability, or a person or agent allowed to use one. Groups map to capability roles.
2. The user's "password" is its **PKI key**. With Cognito's custom authentication flow, a Lambda trigger issues a random challenge, and a second trigger checks the answer as an ECDSA P-256 signature against the public key stored on the user. No password or refresh secret is stored anywhere. [doc: the three triggers exist; success is "whatever answer your Lambda function accepts as correct", so a signature check is ordinary code; up to 50 custom attributes of up to 2,048 characters each, written to the ID token as strings, and permanent once added. A P-256 public key in PEM is about 180 characters.]
3. An identity pool exchanges the user's ID token for AWS credentials of the role its group maps to [doc: rules map token claims, including `cognito:groups` and `custom:` attributes, to roles, up to 25 rules per provider; with "Choose role from token" the group's role arrives as `cognito:preferred_role`, the group with the lowest precedence winning. The role's trust: `Federated: cognito-identity.amazonaws.com`, `StringEquals` on `cognito-identity.amazonaws.com:aud` (required) and `amr` = `authenticated`.]
4. The engine (section 4) does this exchange at the start of a job. The credentials stay in the engine.

**What Cognito adds:** a cheap directory of identities [doc, Cognito pricing: Lite and Essentials have a free tier of 10,000 monthly active users per account, then from $0.0055 (Lite) or $0.015 (Essentials) per MAU; identity pools are "provided at no charge"]; enable and disable per identity; groups as the capability mapping; JWTs that other services (API Gateway authorisers) can check; CloudTrail entries naming the identity.

**What it does not change:** the AWS credentials are still STS credentials: from the enhanced flow they are "valid for one hour", with no duration parameter; the basic flow (AssumeRoleWithWebIdentity) allows a custom duration [doc]. Disabling a user (`AdminDisableUser`) or `GlobalSignOut` revokes Cognito's tokens; neither page says anything about AWS credentials already issued, which stay valid until they expire [doc]. So Cognito is the **directory and the sign-in**; the guarantees still come from keeping the credentials inside the engine and narrowing each step.

**The IAM-only alternative:** the engine's own role assumes the capability role directly, with `SourceIdentity` set to the acting identity and a session tag naming the capability. That needs no Cognito, but also gives no per-identity directory.

**Recommendation:** Cognito with PKI custom auth for mode A, where a person or agent acts as a capability and we want per-identity enable, disable and audit. IAM-only for mode B, where the plan's signatures are the authority and no interactive sign-in is needed. Both end in the same capability role.

## 4. Where the work runs: choosing the instance

Dinis's point: with Lambda we do not control which instance runs. A plan should run in an engine we start for it, can name, and that dies after.

| Engine | Which instance runs | Start | Isolation | Long work (CloudFormation waits) | Fit |
|---|---|---|---|---|---|
| Lambda | Any warm environment: each is "a dedicated Firecracker microVM", frozen and reused across invocations, `/tmp` kept, ended "every few hours"; a published version pins the code [doc] | Fast | Per environment, not per call | timeout up to 1,800 s (30 min) [doc] | Single calls (draft 1's executor) |
| **Fargate task per plan** | Exactly the one we start (`RunTask`), known by its task ARN; image pinned by digest; task role credentials delivered to the task's containers, "not accessed by the Amazon ECS container and Fargate agents" [doc] | Not stated by AWS; to measure [to confirm] | "its own single use, single tenant compute instance", "does not share the underlying kernel" [doc] | Hours | **Plans (mode B) and sessions (mode A)** |
| Firecracker on our own host | Exactly the microVM we boot, from an image we built | "< 125 ms" boot (the project's claim) [doc] | One microVM per job | Unlimited | Most control; needs `/dev/kvm`, which EC2 now offers through nested virtualisation on M7i, C7i, R7i, M8i, C8i, R8i, I7i and related families at no extra cost [doc], so no `.metal` host is needed; we still run the host |
| Step Functions as the sequencer | n/a: it drives the others | n/a | n/a | Up to a year; "tasks and states are never run more than once, unless you have specified Retry"; callbacks in Standard, not Express [doc] | The order of mode B, waits and retries, outside any one engine |

**Recommendation:**
- **Fargate, one task per plan or per session.** The task starts and makes a fresh **ephemeral PKI key**. The authoriser signs a statement binding that key to the task ARN, the plan id and the image digest, and commits it to the ledger vault. Every step's record is signed with that key, so the vault shows exactly which engine ran each step. The task runs under the capability (IAM-only or through Cognito), executes the steps in order, and exits; its key dies with it.
- **Step Functions to sequence and wait**, if a plan outgrows one task. The Fargate start time matters little next to CloudFormation's minutes.
- **Lambda stays** for one-call grants (draft 1), where speed matters and nothing persists.
- **Firecracker later**, if per-job start time or full control of the host becomes the need. It is the most controllable option and the most work to run. It is now nearer than I thought: nested virtualisation on ordinary EC2 instances removes the bare-metal cost. Lambda itself runs each environment in a Firecracker microVM [doc]; what we lack with Lambda is the choice of which one, not the isolation.

## 5. A PKI key for everything

| Holder | Key | Lifetime | Published where |
|---|---|---|---|
| Dinis | his own (approvals) | long | keys vault |
| Each agent | sgit bundle (site/keys) | per session | keys vault, site/keys |
| Each capability (Cognito user) | P-256, used for custom sign-in | long, rotated | the user's attribute and the keys vault |
| Authoriser | KMS P-256, sign only | long | keys vault |
| Each executor kind (Lambda) | KMS keys (sign; RSA decrypt for sealed bodies) | long | keys vault |
| Each Fargate task | ephemeral P-256, made at start | one plan | bound to its task ARN by the authoriser, in the ledger |
| Each workflow (Step Functions) | KMS P-256 | long | keys vault |

The key of whoever acts is on every record: the vault history shows **who** (agent), **as what** (capability), **where** (task and key), **what** (step), and **in which order** (chain).

## 6. Worked example: deploy SG/Send to two regions

1. Agent proposes plan P: capability `cap-deploy-sgsend`, account X, regions eu-west-2 and us-east-1, steps: upload the template and code to the artefact prefix; CreateChangeSet in eu-west-2; ExecuteChangeSet; wait; the same two steps in us-east-1; Route 53 record via a third change set. Sealed parameters (draft 2).
2. Authoriser checks P against the catalogue (every step is inside the capability), builds the chained grants, and computes `plan_root`.
3. Dinis's approval page shows P in plain words, with the change sets' diffs once they exist. He signs `plan_root` once.
4. Step Functions starts one Fargate task for P. The task makes its key; the authoriser binds it; the task takes `cap-deploy-sgsend`.
5. The task runs s1 to sn in order, each checked against the chain and recorded in the ledger vault with its key. CloudFormation does the work as `cfn-exec-sgsend`.
6. The task exits. The audit vault holds the whole story, data sealed to the agent and the audit key; CloudTrail shows the same plan id in each session name.

## 7. Questions for Dinis
1. Mode A through Cognito with PKI custom sign-in, mode B IAM-only: agree, or Cognito for both?
2. Fargate per plan as the engine, with Lambda only for single calls: agree? Firecracker later, or worth a spike now?
3. The first capability to define: `cap-deploy-sgsend` as above, with cl-8.aws.iam for the roles?
4. After a failed step in mode B: always a new plan, or allow pre-approved "on failure" branches?
