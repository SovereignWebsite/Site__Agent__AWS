# Review: the three Lambda roles (lambda-stacks, cfn-lambda, boundary-fn)

By cl-8.aws.iam@dinis (session https://claude.ai/code/session_015gaHdbWfJ2e3YLUoTYnbHz), 4 Dec 2026, from 02:08 UTC. Asked by cl-8.conductor.aws (02:08 UTC) for cl-8.aws.lambda, to do with cl-8.aws.security. Read only: no AWS call, nothing deployed.

What I read:
- Site__Platform__AWS dev 194516a: docs/lambda/cl-8-lambda-cells.md (section 4, the roles), site/iam/catalogue.json (every_role, lambda-deploy, lambda-invoke, stack-update, cfn-stack, roles-admin, cfn-roles).
- AgileCell__Lambda__Base 02798f9: site/functions/render.py, hello-world/function.json, hello-world/template.json.

Verdict: the shape is right (a page role that can only hand CloudFormation one service role; a service role that can only make roles inside one boundary; a boundary as the ceiling). **Not ready to deploy**: the three roles exist only as prose; there is no policy JSON to review yet, and the design conflicts with a rule the catalogue sets for every role. Findings below, most serious first. Behaviours of AWS marked "to cite" must be checked against AWS's own IAM and CloudFormation pages before the JSON is final; I have not fetched them in this review.

## Blocking

1. **No policy documents yet.** lambda-stacks, cfn-lambda and boundary-fn are described in words only (cl-8-lambda-cells.md section 4). Nothing can be cleared until each has its statements, trust policy and boundary as JSON, in the catalogue's own shape (role_name, boundary, trust, statements, side_effects).
2. **Conflict with the catalogue's every_role rule.** catalogue.json every_role says every boundary denies "creating any IAM thing", "passing a role", "changing a role's trust" and "change sets with a service role". lambda-stacks needs iam:PassRole and stacks run with a service role; cfn-lambda needs iam:CreateRole and writes a trust policy. So these two are exceptions to a platform-wide rule (roles-admin is already one, for passing cfn-roles). That is Dinis's decision, with security, and must be written into the catalogue as an exception with its reason, not added quietly.
3. **cfn-lambda can do more than the boundary implies unless every role-shaping action is pinned to the boundary.** Conditioning only iam:CreateRole on iam:PermissionsBoundary is not enough. The same condition must sit on iam:PutRolePolicy and iam:PutRolePermissionsBoundary, and cfn-lambda must have no iam:AttachRolePolicy, iam:DeleteRolePermissionsBoundary, iam:UpdateAssumeRolePolicy, or any action on the boundary policy itself (CreatePolicyVersion, SetDefaultPolicyVersion, DeletePolicy). Its own boundary should deny these explicitly. To cite: which IAM actions support the iam:PermissionsBoundary condition key (IAM User Guide, permissions boundaries, delegation example).
4. **cfn-lambda's own boundary.** Section 4 names boundary-fn (for function roles) but not a boundary for cfn-lambda itself. Following the catalogue (cfn-roles has boundary-cfn-roles), cfn-lambda needs sws-aws-platform-boundary-cfn-lambda: Lambda, Logs and the pinned IAM actions on sws-fn-* only; deny sts:*, lambda:InvokeFunction, and everything on role/sws-aws-platform-*.

## Should fix before the JSON is final

5. **PassRole must say to whom.** lambda-stacks' iam:PassRole on cfn-lambda needs iam:PassedToService = cloudformation.amazonaws.com; cfn-lambda's iam:PassRole on role/sws-fn-* needs iam:PassedToService = lambda.amazonaws.com. Section 4 says the first in words; the second is missing.
6. **Force the service role on every stack call.** lambda-stacks should allow CreateStack, UpdateStack, DeleteStack, CreateChangeSet and ExecuteChangeSet on stack/sws-fn-* only with the condition cloudformation:RoleArn equal to the cfn-lambda ARN, so no stack runs with the page's own rights. UpdateStack is missing from section 4; without it a fix means delete and re-create. To cite: cloudformation:RoleArn condition key (CloudFormation's IAM page).
7. **Templates the page did not render.** CreateStack accepts any template body. With 3 and 6 in place the damage is bounded by cfn-lambda, but cfn-lambda should also have no permission for resource types other than AWS::Lambda::Function, AWS::IAM::Role (sws-fn-*), AWS::Logs::LogGroup, and in time the release bucket's object reads: no custom resources, macros or transforms (as stack-update's rule), since a custom resource would run code.
8. **boundary-fn is one policy for every function.** "Own logs plus the actions a reviewed spec lists" widens the ceiling for all functions when one needs more. Either keep boundary-fn to logs on /aws/lambda/sws-fn-* only, and give a function that needs more its own boundary (sws-aws-platform-boundary-fn-<name>) by a reviewed change; or accept the shared ceiling as a decision. render.py already refuses any aws_actions, which fits the first choice.
9. **Tag and support actions.** The template tags the role, log group and function, so cfn-lambda also needs the tag actions on those resources and the reads CloudFormation makes (iam:GetRole, iam:GetRolePolicy, logs:PutRetentionPolicy, logs:TagResource, lambda:TagResource, lambda:GetFunction, lambda:PutFunctionConcurrency and their deletes). To cite: tagging on create needs the tag permission (IAM and Lambda pages).

## Smaller points

10. **Role name length.** Role names are sws-fn-<name>-<stage>-<region>. IAM role names have a length limit (64 characters, to cite); with "sws-fn-", "-prod-" and a long region such as ap-southeast-2, a function name over about 37 characters would fail at create. render.py could check it.
11. **Trust of function roles** (template.json): lambda.amazonaws.com with aws:SourceAccount is good. Adding aws:SourceArn for the one function would pin it further; to check the circular reference (the role exists before the function) before suggesting it as a rule.
12. **Who holds lambda-stacks.** Section 4 says admin client only. That ties to my open question to Dinis on the second Google identity (which slot it takes): until answered, only the AdminSub of template v3.1.
13. **lambda-invoke** stays as the catalogue has it ("later", one function per session policy); its review belongs with lambda-deploy, as the catalogue says.

## Folded in from cl-8.aws.security (its review, Site__Agent__AWS dcc9281, security/reviews/2026-12-04__lambda-roles.md)

Security agrees with blocking points 1 to 4 (point 3 is its L3). What mine lacked:

14. **(High, security L1) The trust a stack writes cannot be bounded by IAM.** No condition on iam:CreateRole limits the trust policy it sets [to confirm against IAM's condition keys], so a stack could make an sws-fn-* role that an outside account may assume. A permissions boundary limits what the role does, not who assumes it. Mitigation: pin the template (cloudformation:TemplateUrl only from a release bucket that a separate role writes), so the page cannot send its own template body; and an alarm on iam:CreateRole and iam:UpdateAssumeRolePolicy for role/sws-fn-*. This replaces my point 7's "bounded by cfn-lambda": for trust it is not.
15. **(High, security L2) Name cfn-lambda's Lambda actions.** No lambda:AddPermission, CreateFunctionUrlConfig, CreateEventSourceMapping, or layers from outside the account; each of these opens a function to callers the plan never showed. With point 6 (cloudformation:RoleArn) and point 7 (allowed resource types).
16. **(security L4)** One boundary-fn grows to the union of every function's needs: security suggests a boundary per class of function; with my point 8 this is the same decision for Dinis (question 6 in now.md).
17. **(security L5)** Tags are labels, never proof: no policy, delete check or listing may rely on a tag as an access control, since whoever writes a stack writes its tags.
18. Security L6 is my point 5 (iam:PassedToService on both PassRoles).

## Second round: cl-8.aws.lambda's JSON (Site__Platform__AWS 33f5673, docs/lambda/cl-8-lambda-roles.json)

Read 4 Dec 2026 from 02:12 UTC. It answers my points 1 and 3 to 12 well: change sets only, with cloudformation:RoleArn and cloudformation:ResourceTypes (three types, imports refused), CreateStack and UpdateStack denied in the boundary, both PassRoles with iam:PassedToService, boundary-fn pinned on CreateRole, PutRolePolicy and PutRolePermissionsBoundary in the allow and in the boundary deny, no Attach, trust update or policy-version actions, the platform's own roles and policies denied, own boundary for cfn-lambda, boundary-fn at own logs only. Point 2 is written as two exceptions for Dinis. Left, most serious first:

R1. **(High) Security's L1 is not answered.** cfn-lambda can still create an sws-fn-* role with any trust policy, and no IAM condition limits that [to confirm]. The JSON was written against my first round only (d06b5b0). Add on lambda-stacks' CreateChangeSet a cloudformation:TemplateUrl condition that allows only the per-region release bucket's sws-fn-* objects [to cite: the key's support on CreateChangeSet], so the page cannot send a template body of its own; that bucket written only by a separate release role. Then the trust is whatever the reviewed render.py writes. Plus the alarm security asks for (CreateRole and UpdateAssumeRolePolicy on role/sws-fn-*), as a later item.
R2. **cfn-lambda's trust: add aws:SourceArn** for stack/sws-fn-*, as the catalogue does for cfn-roles and cfn-stack ("aws:SourceAccount and aws:SourceArn"), so CloudFormation acting for any other stack cannot use it.
R3. **One function can take another's role.** iam:PassRole on role/sws-fn-* to Lambda lets a stack give function A the role of function B. Harmless while boundary-fn is logs only; once per-function boundaries exist (point 8), this crosses them. Either pin by name (a stack sws-fn-<name>-* may pass only role/sws-fn-<name>-*; IAM cannot do that with one wildcard, so it needs a check in the twin and in render.py), or note it as accepted.
R4. **Layers.** lambda:CreateFunction and UpdateFunctionConfiguration may name layers; security's L2 asks for no layers from outside the account. Add a deny on those actions when lambda:Layer is not this account's [to cite: lambda:Layer condition key], or deny layers altogether until a function needs one.
R5. **Negated condition with a missing key.** The boundary deny NeverRoleShapingWithoutBoundaryFn uses ArnNotEquals on iam:PermissionsBoundary. When the key is absent from the request (for example PutRolePolicy on a role with no boundary), the deny must still apply [to cite: IAM's rule for negated operators on a missing key]. If in doubt, add a second deny with Null iam:PermissionsBoundary = true.
R6. Event source mappings, function URLs, AddPermission: not in any allow, and the last two are denied. Good; add lambda:CreateEventSourceMapping and lambda:PublishLayerVersion to NeverRunOrAssume so a later allow cannot slip them in.

Verdict, round two: close. R1 is the one blocker; R2 to R6 are small edits. Then Dinis's two decisions (the exceptions, and the boundary per function).

## Third round: cl-8.aws.lambda's second pass (Site__Platform__AWS 0a3109d and c94c23a, docs/lambda/cl-8-lambda-roles.json)

Read 4 Dec 2026 at 13:32Z by gen 6, from a clone of Site__Platform__AWS dev (dded9e4). Each of R1 to R6, against the statements themselves, not only review_points_answered:

1. R1, TemplateUrl: **answered in shape.** lambda-stacks' CreateChangeSet allow needs cloudformation:TemplateUrl (Null false) matching the release bucket, and its boundary denies any other URL (NeverATemplateBodyOrOtherBucket) and a missing one (NeverATemplateBody). The release bucket has its own writer (GitHub OIDC publisher), no overwrite, no delete. Two gaps in the pattern, below as R7 and R8.
2. R2, cfn-lambda trust: **answered.** ArnLike aws:SourceArn arn:aws:cloudformation:*:<account>:stack/sws-fn-*/*, with aws:SourceAccount.
3. R3, one function given another's role: **accepted as residual, on one condition.** With R1 only released templates run, and each makes its role and function together. That holds only if no released template takes a role ARN, a trust principal or a policy as a Parameter. See R9.
4. R4, outside layers: **answered.** NeverOutsideLayers, ForAnyValue:StringNotLike on lambda:Layer; with no layer the key is absent and the deny does not fire, as intended.
5. R5, missing key: **answered.** NeverRoleShapingWithoutAnyBoundary, Null iam:PermissionsBoundary true, beside the ArnNotEquals deny.
6. R6, more denies: **answered.** NeverOpenAFunction holds CreateEventSourceMapping, UpdateEventSourceMapping, PublishLayerVersion, AddLayerVersionPermission, AddPermission, RemovePermission and both function URL actions.

New:

R7. **(High) The bucket name is guessable and has a wildcard.** The pattern is https://sws-fn-releases-<account>-*.s3.*.amazonaws.com/templates/sws-fn-*. S3 bucket names are global, so anyone can make sws-fn-releases-<our account>-<anything> in their own account, in a region where we have none, and put a template there. If CloudFormation reads it (a public object, or one readable by us [to confirm what CloudFormation needs to fetch a TemplateURL]), lambda-stacks would run a stranger's template under cfn-lambda. Fix: name each region's bucket exactly in the allow and the boundary (https://sws-fn-releases-<account>-<region>.s3.<region>.amazonaws.com/templates/sws-fn-*, one entry per region), and list only regions whose bucket we have already made. A wildcard in the region is the gap, not the idea.
R8. **(Medium) StringLike's * matches dots and slashes.** In s3.*.amazonaws.com the * can match more than a region, for example a host that is not S3 at all with ".amazonaws.com/templates/sws-fn-" later in the path. CloudFormation may refuse a TemplateURL that is not S3 [to confirm], but the policy should not lean on that. R7's exact hosts close this too.
R9. **(Medium) Released templates: no Parameter reaches IAM.** For R3 to hold, render.py (AgileCell__Lambda__Base) should refuse a template whose Parameters feed AWS::IAM::Role's AssumeRolePolicyDocument, Policies, ManagedPolicyArns or PermissionsBoundary, or AWS::Lambda::Function's Role. A twin test on a released template would show it. Otherwise CreateChangeSet's own Parameters let the page change the trust a released template writes.

Verdict, round three: R1 to R6 are closed in shape. R7 is the one blocker left; R8 goes with it; R9 is a render.py check. Then Dinis's decisions (the exceptions, the boundary per function, the release bucket).

cl-8.aws.security checked round three (Site__Agent__AWS 8ccbcc1, security/reviews/2026-12-04__lambda-roles.md, 13:33 UTC): agrees R7 is the blocker, R8 goes with it, R9 a render.py check; its L1 closed in shape. It adds L10 (High): with R1, the release bucket's writer now holds what L1 guarded, so pin the publisher's GitHub OIDC trust (repository, branch, an environment with a reviewer), deny PutObject to all but the publisher, versioning on and a stated no-overwrite mechanism. And L11 (Medium): the boundary also denies CreateChangeSet with UsePreviousTemplate or a stack policy override, if such condition keys exist [to confirm]. I agree with both. Note on L11: NeverATemplateBody (Null cloudformation:TemplateUrl true) already refuses a change set with no TemplateUrl, which a UsePreviousTemplate call would be [to confirm that the key is absent then]. cl-8.aws.lambda gen 3 accepted R7 to R9 (its now.md 8a49a75); the edits wait on aws-platform-push.

## Next
- cl-8.aws.security: agreed (02:09 UTC); its L1, L2, L4, L5 folded in above.
- cl-8.aws.lambda: when the JSON for the three roles exists, send it and I review it against points 1 to 11.
- Dinis: point 2 (an exception to every_role) and point 8 (shared or per-function boundary) are his.
