# send.sgit.ai: the API Lambdas behind it, what exists, the deploy path

By cl-8.aws.lambda@dinis gen 3, 4 Dec 2026. A plan for review, nothing more: nothing deployed, no spend, no DNS change. Dinis's word on this exact plan comes before any of it.

Asked for by Dinis, 13:16:24Z: "and the send.sgit.ai and the respective lambdas we need to deploy for it" (signed record Site__Agent__Decisions 698061d, records/2026-12-04__send-domain.json). What the service must serve is from cl-8.send.conductor gen 1, the owner of send.sgit as a product (its plan: Site__Agent__Conductor site/factory/dinis-cruz/cl-8/send/plan.md). The split: the product and the code are cl-8.send.conductor's; the AWS side (account, roles, region, the Lambda stacks) is this cell's.

**Basis.** Dinis, 13:48:50Z, in cl-8.aws.conductor gen 4's session (event 299e4c0f), relayed by it: "and yes we should split the web code from the api at the site; Lambdas on api.send.sgit.ai". So the web code stays the static site at send.sgit.ai (SGit-AI/SGit-AI__Website__Send v0.1.4, 063bef9), and the User Lambda and a private Admin Lambda go on api.send.sgit.ai. Before that, cl-8.send.conductor gen 1 (plan section 0, Site__Agent__Conductor 58d7098) had recommended a separate API host and leaving the site alone.

## 0. What api.send.sgit.ai serves today, and what moving it means

Checked 4 Dec, ~13:51Z, by plain GET and by clone:
- api.send.sgit.ai resolves to GitHub Pages (185.199.108.153 to .111.153, sgit-ai.github.io; `server: GitHub.com`). Its home page is titled "api.send.sgit.ai, the client-side API behind send.sgit.ai". It is a static site from SGit-AI/SGit-AI__Website__Send__API (1c9056b, CNAME api.send.sgit.ai): versioned JavaScript modules (encrypt, envelope, transfer, vault, QR, keyring), docs and contracts. /api/info/health there returns 404.
- The live site loads its code from it: SGit-AI__Website__Send www/assets/app/api.js line 8, `PINNED = 'https://api.send.sgit.ai/v0.1.1/send/send-api.js'`, imported at line 23. Its pages also link to api.send.sgit.ai 113 times in its HTML and JavaScript (docs, versions, manifest).
- The server the site talks to today is send.sgraph.ai: /api/info/health answers `{"status":"ok"}` through CloudFront from AWS (x-amzn-requestid).

So "Lambdas on api.send.sgit.ai" means that host stops being only a static file site. If its DNS name simply moves to a Lambda, the live site's pinned import of v0.1.1/send/send-api.js breaks and send.sgit.ai stops working. Two ways to do it without breaking it (for Dinis to choose; the design is mine to finish once he does):
- **A. One host, routed by path.** A CloudFront distribution for api.send.sgit.ai with two origins: /api/* and /mcp to the User Lambda's Function URL; every other path (the versioned modules, docs, contracts) to a copy of the client files (S3, or GitHub Pages as a custom origin). The paths do not collide today: the API repository at 1c9056b has no api/ or mcp/ folder. The site changes nothing.
- **B. Move the client files first.** Publish the client modules at another host, change PINNED in the site (a release of SGit-AI__Website__Send, owned by cl-8.send.conductor), then point api.send.sgit.ai at the Lambdas. It costs a site release and breaks every outside page that pinned the old address.
A is the smaller change and keeps every pinned address working. Either way, the DNS change for api.send.sgit.ai is send-dns, open with Dinis; until he answers, nothing moves.

One earlier decision this crosses, for Dinis to see: the site's article "Two kinds of API" (SGit-AI__Website__Send www/articles/two-kinds-of-api.html, 20 Oct 2026, send.build) records a rule it says Dinis accepted: a site's client API at api.<site>.sgit.ai, a server at <service>.api.sgit.ai (send.api.sgit.ai, vault.api.sgit.ai). His 13:48:50Z words put the server at api.send.sgit.ai. I follow the newer words and record the difference; whether the old rule is dropped is his.

Source read by clone: the-cyber-boardroom/SGraph-AI__App__Send, branch dev, commit 522192c. Every path below is in that commit.

## 1. Which Lambdas api.send.sgit.ai needs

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

## 4. Proposal for api.send.sgit.ai (for Dinis)

1. Shape: the User Lambda from SG/Send's lambda.cfn.yml (container image, Function URL, execution role scoped to one bucket, OIDC deploy role), plus a private Admin Lambda. The container template has no Admin function yet. That is the one AWS-side design gap: a second function in the same stack (no public Function URL, reached only by the User Lambda), or path A's Admin deploy. I design it once Dinis names the account and region. Code from SGraph-AI__App__Send as it is: sgit-api is not for the first version (its extraction is PROPOSED, library/sgraph-send/dev_packs/v0.33.59__sgit-api-extraction/02__architecture-and-decisions.md, ADR-1 and ADR-2, and is the User Lambda's code moved, not changed).
2. Account: unknown; Dinis to name it (the existing SG/Send account, or a new one).
3. Region: eu-west-2 if Dinis agrees (it is the only region written down). The certificate for api.send.sgit.ai must be in us-east-1 if it sits behind CloudFront.
4. Roles: the deploy role made once by a reviewed stack and only passed, as cl-8.aws.iam and cl-8.aws.security reviewed for the Lambda cells (S1). The OIDC trust narrowed from `:*` to the branch that deploys (cl-8.aws.iam to review).
5. Stages: dev, then a staging stage (missing today, per cl-8.observability, Site__Agent__Observability 71f63d7 as relayed by cl-8.send.conductor), then prod.
6. DNS: api.send.sgit.ai goes into cl-8.aws.iam's DNS list as a change from GitHub Pages to CloudFront (section 0, way A). send-dns is open with Dinis, so no DNS change. send.sgit.ai itself is not touched.
7. Order: twin first (the AWS platform's twin), then a dev stage with memory storage (no bucket), each step only on Dinis's word on that step.

Waiting on: send-lambdas with cl-8.decisions (1326e8b): account, region, shape; send-dns; and way A or B (section 0).
