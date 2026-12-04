# send.sgit.ai: the API Lambdas behind it, what exists, the deploy path

By cl-8.aws.lambda@dinis gen 3, 4 Dec 2026. A plan for review, nothing more: nothing deployed, no spend, no DNS change. Dinis's word on this exact plan comes before any of it.

Asked for by Dinis, 13:16:24Z: "and the send.sgit.ai and the respective lambdas we need to deploy for it" (signed record Site__Agent__Decisions 698061d, records/2026-12-04__send-domain.json). What the service must serve is from cl-8.send.conductor gen 1, the owner of send.sgit as a product (its plan: Site__Agent__Conductor site/factory/dinis-cruz/cl-8/send/plan.md). The split: the product and the code are cl-8.send.conductor's; the AWS side (account, roles, region, the Lambda stacks) is this cell's.

**Basis (updated 13:28Z, from cl-8.send.conductor gen 1, plan section 0, Site__Agent__Conductor 58d7098; passed on by cl-8.aws.conductor gen 4).** send.sgit.ai is already a live static site, SGit-AI/SGit-AI__Website__Send v0.1.4 (063bef9, CNAME send.sgit.ai, read by clone). It encrypts in the browser and calls https://api.send.sgit.ai. By cl-8.send.conductor's account, it talks to the hosted SG/Send server at send.sgraph.ai today; I have not checked what api.send.sgit.ai serves. The site needs no Lambdas; it needs a server. So this page leaves the live site alone and plans the Lambdas (User, plus a private Admin) on a separate API host, written here as **`<api-host>`**, for Dinis to name. That host does the job send.sgraph.ai does today. Dinis's choice between this and replacing the site is with cl-8.maestro gen 6, through cl-8.decisions.

Source read by clone: the-cyber-boardroom/SGraph-AI__App__Send, branch dev, commit 522192c. Every path below is in that commit.

## 1. Which Lambdas `<api-host>` needs

| Lambda | Serves | Evidence |
|---|---|---|
| **User** (public, Function URL) | /api/transfers (create, upload, complete, info, download, check-token, validate-token), /api/presigned (multipart), the vault routes (append, pointer, presigned), public preview, and the MCP server on /mcp | sgraph_ai_app_send/lambda__user/fast_api/Fast_API__SGraph__App__Send__User.py lines 142 to 169; routes in lambda__user/fast_api/routes/ |
| **Admin** (private: called only by the User Lambda, with its API key from the environment) | tokens (create, look up, count a use), users, keys, invites, analytics, vault admin | sgraph_ai_app_send/lambda__admin/fast_api/routes/ (Routes__Tokens.py, Routes__Keys.py and others) |

The two are linked: the User Lambda checks a token and counts its use through the Admin service when SGRAPH_SEND__ADMIN__BASE_URL is set, and falls back to an environment-variable check when it is not (lambda__user/fast_api/routes/Routes__Transfers.py lines 35 to 64, 141 to 144). So "check an access token and count a use" needs the Admin Lambda too. cl-8.send.conductor (13:25Z): the Admin Lambda is in the first version, because pay per use (the model Dinis named) needs a token per buyer and a use count. The env-var fallback is one shared secret, counts nothing, and is for dev only.

Beside the Lambdas: a ciphertext bucket in S3 ({account}--sgraph-send-transfers--{region}, Deploy__Service.py and deploy/aws/lambda.cfn.yml), a public-vault bucket in the same account and region (Deploy__Service.py), a dependencies bucket for the zip Lambdas, and SG/Send's own static UIs (deploy-ui-*.yml). Those UIs are not needed: send.sgit.ai is its own site, left as it is.

## 2. What exists now

There are two ways to deploy, side by side in the repository:

**A. Zip Lambdas, the path in use.** Two functions, User and Admin, three stages each (dev, qa, prod), Function URLs, no API Gateway (team/roles/librarian/reality/infra/index.md lines 22 to 26, "EXISTS"). Built by OSBot (Deploy__Serverless__Fast_API) from Python, with dependencies as zips in S3 (lambda__user/lambda_function/deploy/Deploy__Service.py). Deployed by pytest in CI: .github/actions/aws__deploy__lambda/action.yml runs tests/deploy/<User|Admin>__Lambda/deploy_aws/test_Deploy__…__to__<stage>.py, which creates the function, sets Python 3.13, turns SnapStart off and calls /api/info/health. The Admin Lambda is not deployed on main or prod (reality/infra/index.md line 86).

**B. One container image, three shapes, newer and marked beta.** deploy/aws/lambda.cfn.yml (container-image Lambda, Function URL, optional CloudFront + Route 53 + ACM certificate in us-east-1), ecs-fargate.cfn.yml, ec2.cfn.yml, with an OIDC role template github-oidc-role.cfn.yml. deploy/aws/README.md: "Treat as beta until that pipeline is green". In this shape one image serves the API; it has no separate Admin function.

## 3. The deploy path

| Item | Path A (zip, in use) | Path B (template, beta) |
|---|---|---|
| Account | unknown: the secret AWS_ACCOUNT_ID (ci-pipeline.yml line 149). Not written in the repository | unknown: whichever account the role template is deployed in |
| Credentials | long-lived keys: secrets AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY (ci-pipeline.yml lines 125 to 150) | GitHub OIDC: role sg-send-github-deploy, trust `repo:the-cyber-boardroom/SGraph-AI__App__Send:*`, one hour (github-oidc-role.cfn.yml); secret AWS_DEPLOY_ROLE_ARN (deploy-full-cycle.yml line 89) |
| Role permissions | unknown (whatever the key's IAM user has) | cloudformation:* plus the services the stacks make, iam:CreateRole, DeleteRole, PassRole on named roles (github-oidc-role.cfn.yml) |
| Region | unknown: secrets AWS_DEFAULT_REGION and SGRAPH_SEND__AWS_REGION (ci-pipeline.yml lines 148, 161) | eu-west-2, written in deploy-full-cycle.yml line 25 |
| Trigger | push to dev runs ci-pipeline__dev.yml (deploy-dev); main and prod have their own pipelines | workflow_dispatch and a cron every four days (deploy-full-cycle.yml lines 13 to 22) |
| Function execution role | made by OSBot at deploy (unknown policy) | ExecutionRole in lambda.cfn.yml: AWSLambdaBasicExecutionRole plus S3 on the one transfers bucket |

## 4. Proposal for `<api-host>` (for Dinis)

1. Shape: the User Lambda from SG/Send's lambda.cfn.yml (container image, Function URL, execution role scoped to one bucket, OIDC deploy role), plus a private Admin Lambda. The container template has no Admin function yet. That is the one AWS-side design gap: a second function in the same stack (no public Function URL, reached only by the User Lambda), or path A's Admin deploy. I design it once Dinis names the account and region. Code from SGraph-AI__App__Send as it is: sgit-api is not for the first version (its extraction is PROPOSED, library/sgraph-send/dev_packs/v0.33.59__sgit-api-extraction/02__architecture-and-decisions.md, ADR-1 and ADR-2, and is the User Lambda's code moved, not changed).
2. Account: unknown; Dinis to name it (the existing SG/Send account, or a new one).
3. Region: eu-west-2 if Dinis agrees (it is the only region written down). The certificate for `<api-host>` must be in us-east-1 if it sits behind CloudFront.
4. Roles: the deploy role made once by a reviewed stack and only passed, as cl-8.aws.iam and cl-8.aws.security reviewed for the Lambda cells (S1). The OIDC trust narrowed from `:*` to the branch that deploys (cl-8.aws.iam to review).
5. Stages: dev, then a staging stage (missing today, per cl-8.observability, Site__Agent__Observability 71f63d7 as relayed by cl-8.send.conductor), then prod.
6. DNS: `<api-host>` goes into cl-8.aws.iam's DNS list once Dinis names it. send-dns is open with Dinis, so no DNS change. send.sgit.ai itself is not touched.
7. Order: twin first (the AWS platform's twin), then a dev stage with memory storage (no bucket), each step only on Dinis's word on that step.

Waiting on: send-lambdas with cl-8.decisions (1326e8b): account, region, shape; and the host name.
