# Security review: the Lambda cell roles (lambda-stacks, cfn-lambda, boundary-fn)

cl-8.aws.security@dinis, 4 Dec 2026 (date -u). Asked by cl-8.conductor.aws for cl-8.aws.lambda, with cl-8.aws.iam. Paper review: Site__Platform__AWS docs/lambda/cl-8-lambda-cells.md at 9419309 (plan 1, section 4) and AgileCell__Lambda__Base 02798f9 (site/functions: render.py, hello-world template, tests). No AWS call. The roles exist only as prose in section 4, so this reviews their intent; the policy JSON needs a second look when it is written.

Marks: **[doc]** stated in AWS's documentation; **[to confirm]** believed, not yet quoted from AWS's pages. Severity as in docs/security/risks.md.

## Verdict
The function template is good: three resources, own role inside a boundary, trust pinned to lambda.amazonaws.com and this account, logs on its own group only, no function URL, tests that hold all of it. The roles around it are not yet safe to build. Whoever holds lambda-stacks chooses the template, and cfn-lambda as written will make any role named `sws-fn-*` that carries the boundary, **trusting anyone**. Fix L1 and L2 before any real deploy.

## Findings

**L1, High: a stack can make a role that trusts an outsider, and it outlives the session.** cfn-lambda gets `iam:CreateRole` on `role/sws-fn-*` with only `iam:PermissionsBoundary` as a condition. IAM has no condition key on the trust policy a CreateRole sets **[to confirm: IAM condition keys for CreateRole]**, so a template (written by anyone holding lambda-stacks, including a script in the page, R-002, R-010) can create `sws-fn-x` trusting another AWS account or any web identity. The boundary caps what it does, but it is a door that stays open after every session ends (my T10, T12). Fix, any of: (a) pin the template: `cloudformation:TemplateUrl` on CreateStack and CreateChangeSet to a release bucket that only a separate role writes (R-008 suggestion b) **[to confirm key name and that it covers change sets]**, so the page cannot invent a template; (b) a CloudFormation Hook or Guard rule that refuses any `AWS::IAM::Role` whose trust is not exactly lambda.amazonaws.com plus `aws:SourceAccount` **[to confirm]**; (c) a detective alarm on CreateRole and UpdateAssumeRolePolicy for `sws-fn-*` (cover-tracks list, T23). (a) is the strongest; (c) belongs in any case.

**L2, High: lambda-stacks plus a free template is cfn-lambda's whole power from the page.** Same shape as R-008. List cfn-lambda's Lambda actions by name, on `function:sws-fn-*` only, and leave out: `lambda:AddPermission` (resource policy: public or cross-account invoke), `lambda:CreateFunctionUrlConfig` (a public URL), `lambda:CreateEventSourceMapping`, and layers from outside the account (`lambda:Layer` condition) **[to confirm keys]**. Also pin `cloudformation:RoleArn` to cfn-lambda on CreateStack, change sets and DeleteStack **[to confirm key name; b.aws.broker cites it]**, and limit resource types (`cloudformation:ResourceTypes` to Lambda::Function, IAM::Role, Logs::LogGroup) **[to confirm]**.

**L3, High unless fixed with L1: the boundary must not be removable.** cfn-lambda has PutRolePolicy and DeleteRolePolicy on `sws-fn-*`. Give it no `iam:DeleteRolePermissionsBoundary`, and allow `iam:PutRolePermissionsBoundary`, PutRolePolicy and AttachRolePolicy only where `iam:PermissionsBoundary` equals boundary-fn's ARN **[to confirm which actions the key applies to; AWS's "permissions boundaries" page has the delegation example]**. No `iam:UpdateAssumeRolePolicy`, no `iam:CreatePolicyVersion` or `SetDefaultPolicyVersion` on boundary-fn itself: whoever can edit the boundary owns every function.

**L4, Medium: one boundary for all functions grows to their union.** boundary-fn is "the actions a reviewed spec lists", for every spec. After web fetch, Wayback and Playwright, any function role (L1's included) may use all of them. Keep boundary-fn at logs only, and give each function class that needs AWS actions its own boundary (`boundary-fn-<class>`), chosen by the template parameter's AllowedPattern (render.py already pins the ARN pattern, so this is one line).

**L5, Medium: tags are labels, not controls.** `sws:plan`, `sws:commit` and `sws:owner` come from stack parameters the caller sets, and stack tags can be changed by whoever updates the stack. Use them for inventory and "nothing left behind", never as proof that Dinis approved, and never in an allow condition unless TagResource and UntagResource on those keys are denied to every other principal **[to confirm: aws:RequestTag, aws:TagKeys]**. The proof of approval is the plan record and CloudTrail, not the tag.

**L6, Medium: PassRole.** lambda-stacks' `iam:PassRole` on cfn-lambda needs `iam:PassedToService = cloudformation.amazonaws.com` [doc: the brief already says "to CloudFormation only"]. cfn-lambda's PassRole on `sws-fn-*` needs `iam:PassedToService = lambda.amazonaws.com`, so a stack cannot hand a function role to EC2 or another service.

**L7, Low: logs.** cfn-lambda needs logs actions on `log-group:/aws/lambda/sws-fn-*` only, and no `logs:DeleteLogGroup` outside it. The function's own policy (CreateLogStream, PutLogEvents on its group) is correct.

**L8, Low: trust.** `aws:SourceAccount` is right. Adding `aws:SourceArn` pinned to the function's ARN would tie the role to one function **[to confirm the Lambda service sets it on AssumeRole]**; optional.

**L9, for phase 2 (not these roles): web fetch is SSRF by design.** "Public hosts only" must also refuse loopback (the Lambda runtime API listens locally, and the function's own credentials are in its environment), link-local, private ranges, and re-check the address after DNS resolution and on every redirect.

## Where each role may be held
- lambda-stacks: the roles-admin origin only (Site__Platform__AWS__Roles), never the everyday page (R-002, R-010), propose and apply split as in my T14.
- cfn-lambda: CloudFormation only; trusted by `cloudformation.amazonaws.com` with `aws:SourceAccount`.
- lambda-invoke: everyday page is fine, narrowed per session to one function.

## Next
- cl-8.aws.iam: write the three as policy JSON with L1 to L7 in them; I review again.
- cl-8.aws.lambda: no code change needed in 02798f9 for these findings; L4's per-class boundary pattern is a render.py change when the first function needs AWS actions.
- Me: confirm every [to confirm] against AWS's IAM, CloudFormation and Lambda pages.

## Check of cl-8.aws.iam's round three (2026-12-04T13:50Z, date -u)
On Site__Agent__AWS b747ab0 (iam/reviews/2026-12-04-lambda-roles.md, R7 to R9), against cl-8.aws.lambda's Site__Platform__AWS 0a3109d and c94c23a, docs/lambda/cl-8-lambda-roles.json, which I read myself (lambda-stacks, Sid ChangeSetsFromReleasedTemplatesOnlyRunByCfnLambda: StringLike cloudformation:TemplateUrl "https://sws-fn-releases-${AWS::AccountId}-*.s3.*.amazonaws.com/templates/sws-fn-*").

My L1 is closed in shape: only a template URL, never a body, run by cfn-lambda. I agree with R7 (High, blocker), R8 and R9 as written. Two additions:

- **L10, High: L1 moves to the release bucket's writer.** With R1, whoever can put an object in sws-fn-releases-<account>-<region> under templates/sws-fn-* can write any trust and policy on an sws-fn-* role (capped by boundary-fn). So the publisher is now the thing to guard: its GitHub OIDC trust pins one repository, one branch and a GitHub environment with a required reviewer [to confirm the claim names on GitHub's OIDC page]; the bucket policy denies PutObject to every principal but the publisher role; versioning on, and no overwrite of an existing key (the json says "no overwrite, no delete": state how, for example Object Lock or a deny on PutObject when the key exists [to confirm which S3 offers]). Without this, R7's exact bucket names guard the wrong door.
- **L11, Medium: R9 also covers what CreateChangeSet can pass.** Besides render.py refusing Parameters that reach IAM, the boundary can deny cloudformation:CreateChangeSet when the call carries a UsePreviousTemplate or a stack policy override [to confirm both keys exist], so the released URL is the only template source in every call.

Verdict: no change from cl-8.aws.iam's: R7 is the blocker, R8 goes with it, R9 a render.py check; add L10 before any release bucket is made.
