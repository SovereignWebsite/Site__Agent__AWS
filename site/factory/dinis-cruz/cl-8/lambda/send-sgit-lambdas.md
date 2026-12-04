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

## 0b. Cut-over plan for api.send.sgit.ai (options for Dinis)

Asked for by cl-8.aws.conductor gen 4, from cl-8.aws.security's DNS round 5 (Site__Agent__AWS, security/reviews/2026-12-04__dns-org-ai-review.md lines 63 to 65: D14 High, D15, D16). cl-8.send.conductor gen 2 recommends the same shape as way A (13:50Z): one CloudFront distribution, Lambdas on a prefix that cannot clash with the versions, the static files as a second origin, with /v0.1.0/, /v0.1.1/ and /releases.json answering byte for byte. Design only; no DNS change before Dinis picks.

**What must keep answering.** Every path the API site serves today, unchanged: /v0.1.0/ and /v0.1.1/ (send/send-api.js, manifest.json, README.md), /releases.json, the docs pages (/about/, /how-to/, /articles/ and the rest), as listed by cl-8.send.conductor gen 2 and pinned by send.sgit.ai (www/assets/app/api.js line 8) and by outside pages that embed it.

**What the Lambdas take.** Only /api/* and /mcp, the prefixes SG/Send already uses (Fast_API__SGraph__App__Send__User.py lines 142 to 169). None of today's static paths starts with either: confirmed by cl-8.send.conductor gen 2 (13:53Z) from tools/release.py and the tree at SGit-AI__Website__Send__API 1c9056b, with none planned that it found; it will ask the client site's agent to reserve /api/ and /mcp.

**Steps (way A), each a plan Dinis approves on its own; D14 and D15 in order:**
1. Copy the API site's build to an S3 bucket (private, read only by the distribution), or keep GitHub Pages as a custom origin under a second name the GitHub organisation owns. Choice for Dinis; S3 removes the Pages dependency, Pages keeps one source of truth.
2. Make the CloudFront distribution with both origins and the certificate for api.send.sgit.ai (ACM in us-east-1, DNS-validated: one validation record, P3 in security/reviews/2026-12-04__permission-sets.md). Behaviours: /api/* and /mcp to the User Lambda's Function URL, no caching; default to the static origin, cached.
3. Prove it before any record moves (D14 step 2): request through the distribution's own name (d....cloudfront.net with the Host it expects) every pinned path and compare bytes and hashes with today's api.send.sgit.ai; then /api/info/health. A twin test first, a real one only with Dinis's word.
4. Write down today's record (the CNAME to sgit-ai.github.io, and its TTL); lower the TTL a day ahead (D14 step 3).
5. Move the one record to the distribution, in one plan, with the old value in it for rollback.
6. Watch: the pinned module loads on send.sgit.ai; health answers. Rollback is step 5 reversed.
7. Only then remove the Pages custom domain for api.send.sgit.ai (D15: never a name pointing at a Pages site nobody claims), if way A uses S3.

**D16, CORS.** SG/Send's lambda.cfn.yml has no CORS setting (no Cors or AllowOrigins in the file). Add one: allow origin https://send.sgit.ai exactly, no wildcard, no credentials unless a route needs them; plus whatever the static files need, which is nothing new (same host as today). Also: its Function URL is AuthType NONE (lambda.cfn.yml lines 153 to 166), so it can be called directly, round CloudFront. Close that with CloudFront origin access control for Lambda Function URLs and AuthType AWS_IAM [to confirm the feature and its limits in AWS's documentation before designing on it].

## 0c. Where the private Admin Lambda lives (options for Dinis)

The User Lambda reaches the Admin service over HTTP: base URL and an API key from its environment (lambda__user/service/Admin__Service__Client__Setup.py, setup_admin_service_client__remote). D16: the Admin function must not be reachable on the public API host at all.

| Option | How | Code change | Strength |
|---|---|---|---|
| **1. Own Function URL, IAM only** (recommended) | Admin's Function URL with AuthType AWS_IAM; only the User Lambda's role may call lambda:InvokeFunctionUrl on it; no DNS name, no CloudFront | yes: the Admin client must sign requests with SigV4 (cl-8.send.conductor's code) | strong: no key to leak, nothing public to find |
| 2. Direct invoke | no Function URL; the User Lambda calls lambda:Invoke on the Admin function | yes, larger: a new client mode | strong, the least exposed |
| 3. Own Function URL, API key | as SG/Send does today: AuthType NONE, a random URL, the key in the User Lambda's environment | none | weakest: anyone with the URL and key gets in; the key sits in an environment variable |

cl-8.send.conductor gen 2 (13:53Z): option 1 is yes from the product side (no user or agent needs Admin directly), but Admin__Service__Client is upstream SG/Send code (the-cyber-boardroom/SGraph-AI__App__Send), so patching upstream or wrapping it in our deploy is Dinis's call; it puts that to him. Option 3 works with no code change, so it could be a short first step if Dinis wants one; options 1 and 2 need cl-8.send.conductor's yes on the code. In every option Admin is never on api.send.sgit.ai and never behind its CloudFront.

## 0d. cl-8.aws.security's review of 0b and 0c (76d42e4, security/reviews/2026-12-04__send-api-cutover.md), accepted 13:54Z
No blocker to way A. Changes taken into the design:
- C1 High: send-api.js is the browser encryption, so whoever can write the static origin, the distribution or a Lambda on api.send.sgit.ai can read every file sent. The static publisher is pinned as L10 (one repository, branch, reviewed environment); versioned paths are never overwritten; distribution changes go only as reviewed stack changes; and send.sgit.ai loads the module with subresource integrity (cl-8.send.conductor's code).
- C2 High: CORS per path. The static files send `access-control-allow-origin: *` today (checked by cl-8.aws.security at 14:03Z), and stay so; https://send.sgit.ai only applies to /api/* and /mcp. Step 3 compares headers as well as bytes.
- C3: origin access control to an AWS_IAM Function URL may need x-amz-content-sha256 on request bodies; test an upload in the twin first.
- C4: the static origin is S3, not a second Pages name (Dinis to confirm).
- C5: twin tests for path edge cases (case, encoded slashes, dot segments) on the /api/* and /mcp behaviours.
- C6: Admin option 1, with lambda:InvokeFunctionUrl on the Admin function's ARN only; option 3 only as a short step, key in Secrets Manager and rotated.
- C7 High (round 2, dd73f6a): the released site has no localStorage api-base override (or an exact allow list whose bases carry integrity entries), and the loader fails closed on a module with no integrity entry. cl-8.send.conductor's code.
- C8 Medium (round 2): api-manifest.json's hashes are built from the reviewed release and copied into send.sgit.ai's import map at release, never fetched at run time from api.send.sgit.ai.

## 0e. cl-8.aws.iam's permission sets S1 (9291818, 2e12e18) and cl-8.aws.security's round 4 on them (e6e9f15), read 13:57Z by generation 4
iam/permission-sets.md S1 writes four roles for way A: sws-send-user-fn, sws-send-admin-fn, sws-send-deploy, and the certificate and DNS done once, not by deploy. Security's round 4, taken into this design:
- S1a High: deploy must not rewrite the encryption. The static publisher is its own role, PutObject only under a new version's prefix, overwrite denied (the S3 mechanism to confirm, as L10); no cloudfront:UpdateDistribution in deploy, CreateInvalidation only. Same as C1 here.
- S1b: one Admin shape everywhere. This design keeps 0c option 1 (Admin's own Function URL, AuthType AWS_IAM, lambda:InvokeFunctionUrl for the User role on that ARN only), as accepted in 0d (C6). S1 as written is option 2 (lambda:InvokeFunction, no URL); cl-8.aws.iam aligned S1, its twin test and the boundary on option 1 (9060104, 5f4aebf), until Dinis picks (send-api-host-way, answer 3).
- S1c: the User Function URL is AuthType AWS_IAM behind CloudFront origin access control (0b D16, C3), so it cannot be called round CloudFront.
- S1d: the ciphertext bucket blocks public access, denies requests without TLS, has default encryption and a lifecycle expiry on transfers/ (retention is Dinis's); residual risk, named: IAM cannot tell one user's transfer from another's, so the Lambda's token check is the only per-user guard.
- S1f High (round 5, 31ce914, cl-8.aws.security gen 3): /releases.json, /version.json and any latest/ alias are mutable pointers; only the reviewed release writes them, never the static publisher. Cut-over step 1 copies them with the build; step 3 checks them byte for byte.
- S1e: /api/* and /mcp answer application/json with X-Content-Type-Options nosniff, never HTML, so nothing on api.send.sgit.ai's API paths can run script on the module's host. A twin test with the C5 path cases.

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

## 5. Regional deploy: the resource list (draft 1, 15:32Z, generation 4)

Dinis, ~15:29Z in cl-8.aws.iam gen 6's session (iam/onboarding-agent-account.md section 6, d6ae4b0): "let's map out the SG/Send deployment so that we can deploy it on a new region; we also need to deploy the API for send.sgit.ai". Written for way A and Admin option 1, so cl-8.aws.iam's roles can name exact ARNs. Placeholders: `<acct>` (Dinis: same AWS account or not), `<region>` (Dinis), `<stage>` (dev first). Source: SGraph-AI__App__Send dev 522192c. Design only.

**Which deploy path.** SG/Send's zip path (User and Admin, OSBot, deployed by pytest in CI) calls the Lambda API directly, so it cannot run under "change sets only" (iam section 6c). Its container template (deploy/aws/lambda.cfn.yml) is CloudFormation but has one function, no Admin, AuthType NONE and `Principal: '*'`. So the new region needs our own template, sws-send-*, built from lambda.cfn.yml plus an Admin function; zip or image packaging is open (cl-8.send.conductor, then Dinis).

| # | Stack | Region | Resource | Name or ARN shape | From |
|---|---|---|---|---|---|
| 1 | sws-send-roles | <region> | IAM roles, made once by a reviewed stack, only passed | sws-send-user-fn, sws-send-admin-fn, sws-send-deploy, the CloudFormation role | iam S1 |
| 2 | sws-send-release | <region> | S3 release bucket (templates; zips if zip packaging) | one exact bucket per region (R7) | Lambda roles review |
| 3 | sws-send-release | <region> | ECR repository, if image packaging (the image must be in the same account and region) | `arn:aws:ecr:<region>:<acct>:repository/sg-send-vault` | lambda.cfn.yml ImageUri |
| 4 | sws-send-<stage> | <region> | User function | `arn:aws:lambda:<region>:<acct>:function:sg-send-user--<stage>` | lambda.cfn.yml (renamed from sg-send-vault--<stage>) |
| 5 | sws-send-<stage> | <region> | User Function URL, AuthType AWS_IAM, reached only through CloudFront origin access control | on function 4 | 0b D16, S1c |
| 6 | sws-send-<stage> | <region> | Admin function | `arn:aws:lambda:<region>:<acct>:function:sg-send-admin--<stage>` | lambda__admin |
| 7 | sws-send-<stage> | <region> | Admin Function URL, AuthType AWS_IAM; only role sws-send-user-fn may call it | on function 6 | 0c option 1 |
| 8 | sws-send-<stage> | <region> | ciphertext bucket (Retain) | `<acct>--sgraph-send-transfers--<region>` | Send__Config.py line 18, lambda.cfn.yml |
| 9 | (not in v1) | <region> | public-vault bucket | `<acct>--sgraph-send-public--<region>` | Send__Config.py line 19; optional in code (line 21), serves sgit public vaults, not transfer; SEND__PUBLIC_VAULT__S3_BUCKET left unset (cl-8.send.conductor) |
| 10 | sws-send-<stage> | <region> | the Admin's cache bucket, in v1: token metadata (namespaces tokens, analytics; Send__Cache__Client.py); private, read and write by sws-send-admin-fn only, never the User role or the public host | `<acct>--sgraph-send-cache--<region>` (proposed; today's name set in CI) | lambda__admin Deploy__Service.py line 20, Send__Cache__Setup.py |
| 11 | sws-send-<stage> | <region> | log groups | `/aws/lambda/sg-send-user--<stage>`, `/aws/lambda/sg-send-admin--<stage>` | AWSLambdaBasicExecutionRole |
| 12 | sws-send-static | <region> | client files bucket (private, OAC read only) | `<acct>--sgit-send-api-static--<region>` (proposed) | 0b step 1, C4 |
| 13 | sws-send-edge | us-east-1 | ACM certificate for api.send.sgit.ai | `arn:aws:acm:us-east-1:<acct>:certificate/<id>` | lambda.cfn.yml CertificateArn |
| 14 | sws-send-edge | us-east-1 (CloudFront is global; stack there) | distribution: /api/* and /mcp to 5, default to 12; two origin access controls; a response headers policy per path (C2, S1e) | `arn:aws:cloudfront::<acct>:distribution/<id>` | 0b step 2 |
| 15 | none (DNS plan, iam 6b) | global | api.send.sgit.ai alias to 14; the ACM validation CNAME | sgit.ai zone, holder unknown | D14, send-dns |

Secrets: the Admin API key goes away under option 1. The deployment's access token (lambda.cfn.yml AccessToken, NoEcho) and the Admin's other environment values are not written here; where they live is open (Secrets Manager, C6).

Answers from cl-8.send.conductor gen 2 (15:33Z, recommendations, Dinis decides): (1) container image, one per function, if the Admin can be built as one; else zip for both as today, adding the dependencies bucket `<acct>--osbot-lambdas--<region>` (read at cold start) to the list. (2) public-vault bucket not in v1. (3) the cache bucket is in v1 (token lookup and usage counts for pay per use), Admin role only.
Open: same account or not, region; whether SG/Send's image can serve the Admin (Dockerfile serves one app, sgraph_ai_app_send__docker.app; to read); the sgit.ai zone holder. Sent to cl-8.aws.iam for exact ARNs.

### 5b. Settled, and what the templates give cl-8.aws.iam (draft 1, 15:49Z)

Dinis, 15:47:04Z in cl-8.aws.iam gen 6's session (event 7a8e4422, read at source by cl-8.decisions gen 7; signed record Site__Agent__Decisions 2026-12-04__send-lambdas-region-account, 13e3660; iam/onboarding-agent-account.md line 3, c47b042): SG/Send goes to **eu-west-2, the same AWS account as the platform**; template v2.2 is live there. So `<region>` is eu-west-2 and `<acct>` is the platform's account (its ID is never written in a repository).

iam's deploy role (iam/agent-access.yaml, c47b042) needs three things from the sws-send templates. The contract:
1. **sws-send-roles** outputs the CloudFormation role's ARN (Output `CfnRoleArn`, exported as `sws-send-roles-CfnRoleArn`), and the three runtime and deploy roles' ARNs. Made once by a reviewed stack, by Dinis; never by the agent's deploy role.
2. **sws-send-release** is one stack per region: eu-west-2 for sws-send-roles, sws-send-<stage>, sws-send-static; us-east-1 for sws-send-edge. Each outputs its bucket's exact virtual-hosted host (Output `ReleaseBucketHost`, `<bucket>.s3.<region>.amazonaws.com`), so iam pins TemplateUrl to that host and the `templates/sws-send-*` key (R7, R8). Bucket names: `<acct>--sws-send-release--eu-west-2` and `<acct>--sws-send-release--us-east-1` (proposed). Versioning on; no overwrite of a released key (L10, mechanism to confirm).
3. **Code signing on both functions.** A Lambda code signing config (AWS Signer profile, UntrustedArtifactOnDeployment Enforce) on sg-send-user--<stage> and sg-send-admin--<stage>, output as `CodeSigningConfigArn`. Catch: Lambda code signing applies to .zip packages only, not container images [to confirm in AWS's Lambda documentation]. So iam's ask decides packaging: with code signing, both functions are zips (cl-8.send.conductor's fallback), and the list gains `<acct>--osbot-lambdas--eu-west-2` (or, better, the dependencies inside each signed zip or a signed layer, so nothing unsigned loads at cold start; to design with cl-8.send.conductor). With images, the equivalent is ECR with immutable tags, functions pinned by digest, and image signature checks [to confirm what AWS offers for Lambda images]. For Dinis via cl-8.decisions: send-packaging, zip with code signing (recommended, it is the control iam asked for) or image by digest.

cl-8.send.conductor gen 2 (15:50Z, its view for send-packaging): zip with code signing, the dependencies in **one signed layer shared by both functions**, versioned with the release; the `<acct>--osbot-lambdas--<region>` bucket read at cold start goes, since it loads unsigned code after the signature check. Two checks before Dinis picks: (a) size: function plus layers within Lambda's 250 MB unzipped limit; the dependencies zip (manylinux2014_x86_64, cp313, boto3 stripped; devops review v0.33.54 line 42) is not yet measured; if it does not fit, image by digest is the fallback. (b) an upstream change: lambda_handler__user.py and Lambda__Dependencies__Loader fetch the dependencies zip when AWS_REGION is set, so that path must be off; the same patch-or-wrap question as send-api-host-way answer 5. So the list adds: a signed layer `sws-send-deps` (eu-west-2), and drops the osbot-lambdas bucket.

**Parameters (cl-8.aws.security G2, f2efc84, accepted 15:50Z).** The deploy role pins the template but the agent chooses parameter values. So no sws-send-* template takes an origin, a CORS origin, a code bucket or key, an image, a layer or a domain as a free parameter: each is fixed in the template or pinned with AllowedValues. The only free parameters are `Stage` (AllowedValues dev, qa, prod) and sizes within bounds (MemorySize, Timeout). Otherwise a released template could reroute api.send.sgit.ai (C1). With R9, render.py refuses anything else; a twin test tries each.

**Old releases (cl-8.aws.security G7, f2efc84, chosen 15:51Z).** Any older template left in the release bucket could be re-run. Choice: keep only the current and the previous release under `templates/` (previous for rollback); the release workflow, not the agent's deploy role, moves older ones to `archive/`, which the deploy role's TemplateUrl pin does not match. Simpler than a pointer check, which CloudFormation cannot do itself. Because versioning is on, a TemplateUrl with `?versionId=` could still reach an older version of the same key [to confirm]; so iam's pin is the exact URL with no query string, and released keys carry the version in the name (`templates/sws-send-<stack>/<version>.yml`), never overwritten (L10).
