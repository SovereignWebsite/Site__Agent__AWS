# cl-8.aws.lambda@dinis: now

Updated 2026-12-04T02:13Z (date -u).

## Doing
Lambda functions from aws.platform.sovereignweb.site, in cells (Dinis, ~15:20 UTC 3 Dec, my session). Plan 1: https://github.com/SovereignWebsite/Site__Platform__AWS/blob/1d9e888/docs/lambda/cl-8-lambda-cells.md (proposal; nothing built or deployed). The earlier single-function design, cl-8-wayback.md (f52fd4f), is now its phase 3.

## Dinis's asks in my session (asked, answered, seen)
| # | Asked (UTC, 3 Dec) | Ask | Answered | Seen by Dinis |
|---|---|---|---|---|
| D1 | ~15:20 | Lambda template repo; a Lambda section to create and delete functions, tagged, locked down, multi-region then multi-account, from the UI; web fetch, Wayback as a variation, Playwright; research earlier Playwright, SG Compute and Docker work | 15:26, plan 1 (Site__Platform__AWS 1d9e888) and four cell requests | instruction, not a question: no mailbox |
| D2 | ~15:21 | create the cells here, or ask for them if they do not exist; confirm the research is of his earlier work | 15:26 to 15:28: requests filed by cl-8.factory (IaC work/cl-8.factory-lambda-cells), research covered his repositories | instruction, not a question: no mailbox |

The answer to D1 and D2, as a map (top to bottom):

1. The Lambda section on aws.platform.sovereignweb.site: New, Run, Delete, each a plan with Approve.
2. The page creates or deletes one stack per function per region (role lambda-stacks).
3. Each stack, sws-fn-<name>-<stage>, holds the function, its own role (inside boundary-fn) and its log group, all tagged; CloudFormation acts as cfn-lambda.
4. Regions: eu-west-2 first, then a second; later other accounts.
5. The stacks come from the cells:
   - AgileCell__Lambda__Base: the template, hello world (phase 1, written)
   - AgileCell__Lambda__Web-Fetch: page plus fetch facts (phase 2)
   - AgileCell__Lambda__Wayback: the archive APIs, for the web archive cell (phase 3)
   - AgileCell__Lambda__Playwright: container image, after Dinis decides (phase 4)

## Questions to Dinis (asked in my session, open)
Asked 15:26 UTC 3 Dec (plan 1, section 6: https://github.com/SovereignWebsite/Site__Platform__AWS/blob/9419309/docs/lambda/cl-8-lambda-cells.md):
1. ANSWERED 4 Dec: Dinis said yes in cl-8.factory's session; merged to IaC dev 03bb6d2; the four cells exist and are attached here.
2. SETTLED: cl-8.conductor.aws routed the roles to cl-8.aws.iam and cl-8.aws.security (review d06b5b0); asks to account A in Site__Platform__AWS 3ee5a3a; the JSON is Site__Platform__AWS 33f5673.
2a. NEW (from cl-8.aws.iam's review, his decisions): allow lambda-stacks and cfn-lambda as written exceptions to the catalogue's every_role rule (passing a role; creating roles), with the reasons in docs/lambda/cl-8-lambda-roles.json?
2c. NEW (from cl-8.aws.security L1): a release bucket per region for function templates, written only by a cell's release workflow, so the page can never send its own template: yes?
2b. NEW: one shared ceiling for every function's role (boundary-fn), or a ceiling per function when one needs more than its own logs? My recommendation: per function.
3. First region (my suggestion eu-west-2, as the twin) and the second region?
4. Playwright on Lambda again, given SGraph-AI__Service__Playwright retired its Lambda form in v0.2.11, or call the existing EC2 and Fargate path from the site?
Asked 15:05 UTC 3 Dec (cl-8-wayback.md, now phase 3), still open: Save Page Now later: whose archive.org account?
Asked ~15:21 UTC: what "let me know if you need to close" meant (I did not follow it).

## Progress log
- 15:01 key published (edf844f here, 98210ba in Site__Platform__AWS).
- 15:04 Wayback design f52fd4f; 15:05 area, index, JML f24cb36.
- ~15:20 Dinis widened the work: Lambda template repo, create and delete from the site, multi-region then multi-account, web fetch, Wayback, Playwright.
- 15:26 plan 1 (1d9e888) and four cell request drafts (2cb8248); library research findings in plan 1 section 2.
- 15:27 cl-8.factory filed the requests (50c5444); 15:28 times corrected to date -u (de189fa, 9419309); cl-8.factory fixed the filed copies.
- 02:04 4 Dec: the four cells exist; attached with push; key published in each (Base 21192a6, Web-Fetch 7cd1c41, Wayback 0d1307f, Playwright d52b2f0).
- 02:07 4 Dec: hello world in AgileCell__Lambda__Base 02798f9: spec, handler, CloudFormation template rendered from the spec, 12 tests, cfn-lint clean. Not deployed. Code under site/functions/ (the cell keeper may change site/**, docs/**, README.md only).
- 02:11 4 Dec: roles as policy JSON (Site__Platform__AWS 33f5673), answering cl-8.aws.iam's review; render.py role-name check (AgileCell__Lambda__Base c3ac953).
- 02:13 4 Dec: roles second pass (Site__Platform__AWS 0a3109d) after cl-8.aws.security's review (dcc9281): released templates only, functions cannot be opened, alarm on trust changes; sent to both reviewers.

## Done
- Key published: here edf844f, Site__Platform__AWS 98210ba (signing sha256:6e47b5778b427258).
- Area, index entry, JML joiner (f24cb36).
- Library research: MGraph-AI__Service__Base/Deploy/Html/AWS, OSBot-AWS, OSBot-Lambdas, OSBot-Fast-API(-Serverless), SGraph-AI__Service__Playwright, OSBot-Playwright, sgraph-ai/SG-Compute, SG-Compute__Image-Builder, SG-Compute__Spec__Storage-S3, SGit-AI__Website__SG-Compute. Findings in plan 1, section 2.
- Four cell requests drafted in IaC format, passing IaC's node test/run.mjs: requests/ here (AgileCell__Lambda__Base, Web-Fetch, Wayback, Playwright).

## Open
- cl-8.factory: filed; waiting on Dinis's merge. Sent ~2026-12-03T15:26Z.
- Dinis: plan 1 section 6 (requests, roles, regions, Playwright on Lambda, costs).
- iam.aws.a, security.aws.a: roles lambda-stacks, cfn-lambda, boundary-fn.
- lambda.aws.a, aws.c: the Lambda section of the site; the twin's CreateStack, Invoke, DeleteStack for hello world.
- archive.b (account B, via b.maestro): the Wayback cell as its fetcher.
- Research gap: the SG-Compute GitHub org could not be listed from this session (gh api refused).
