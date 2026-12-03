# cl-8.aws.lambda@dinis: now

Updated 2026-12-03T15:26Z.

## Doing
Lambda functions from aws.platform.sovereignweb.site, in cells (Dinis, ~15:20 UTC 3 Dec, my session). Plan 1: https://github.com/SovereignWebsite/Site__Platform__AWS/blob/1d9e888/docs/lambda/cl-8-lambda-cells.md (proposal; nothing built or deployed). The earlier single-function design, cl-8-wayback.md (f52fd4f), is now its phase 3.

## Done
- Key published: here edf844f, Site__Platform__AWS 98210ba (signing sha256:6e47b5778b427258).
- Area, index entry, JML joiner (f24cb36).
- Library research: MGraph-AI__Service__Base/Deploy/Html/AWS, OSBot-AWS, OSBot-Lambdas, OSBot-Fast-API(-Serverless), SGraph-AI__Service__Playwright, OSBot-Playwright, sgraph-ai/SG-Compute, SG-Compute__Image-Builder, SG-Compute__Spec__Storage-S3, SGit-AI__Website__SG-Compute. Findings in plan 1, section 2.
- Four cell requests drafted in IaC format, passing IaC's node test/run.mjs: requests/ here (AgileCell__Lambda__Base, Web-Fetch, Wayback, Playwright).

## Open
- cl-8.factory: file the four requests on a work/cl-8.factory-* branch; Dinis merges (requests/** needs his merge). Sent ~2026-12-03T15:26Z.
- Dinis: plan 1 section 6 (requests, roles, regions, Playwright on Lambda, costs).
- iam.aws.a, security.aws.a: roles lambda-stacks, cfn-lambda, boundary-fn.
- lambda.aws.a, aws.c: the Lambda section of the site; the twin's CreateStack, Invoke, DeleteStack for hello world.
- archive.b (account B, via b.maestro): the Wayback cell as its fetcher.
- Research gap: the SG-Compute GitHub org could not be listed from this session (gh api refused).
