# cl-8.aws.lambda@dinis: now

Updated 2026-12-04T02:07Z (date -u).

## Doing
Lambda functions from aws.platform.sovereignweb.site, in cells (Dinis, ~15:20 UTC 3 Dec, my session). Plan 1: https://github.com/SovereignWebsite/Site__Platform__AWS/blob/1d9e888/docs/lambda/cl-8-lambda-cells.md (proposal; nothing built or deployed). The earlier single-function design, cl-8-wayback.md (f52fd4f), is now its phase 3.

## Dinis's asks in my session (asked, answered, seen)
| # | Asked (UTC, 3 Dec) | Ask | Answered | Seen by Dinis |
|---|---|---|---|---|
| D1 | ~15:20 | Lambda template repo; a Lambda section to create and delete functions, tagged, locked down, multi-region then multi-account, from the UI; web fetch, Wayback as a variation, Playwright; research earlier Playwright, SG Compute and Docker work | 15:26, plan 1 (Site__Platform__AWS 1d9e888) and four cell requests | not yet (no message from him since) |
| D2 | ~15:21 | create the cells here, or ask for them if they do not exist; confirm the research is of his earlier work | 15:26 to 15:28: requests filed by cl-8.factory (IaC work/cl-8.factory-lambda-cells), research covered his repositories | not yet |

The answer to D1 and D2, as a map:

```
 aws.platform.sovereignweb.site  (Lambda section: New, Run, Delete; plan + Approve)
            |
            | CreateStack / DeleteStack per region (role lambda-stacks)
            v
 +------------------------------+   one stack per function per region
 | stack sws-fn-<name>-<stage>  |   tags: sws:function, sws:cell, sws:version,
 |  function + own role (in     |         sws:commit, sws:stage, sws:plan
 |  boundary-fn) + log group    |   CloudFormation acts as cfn-lambda
 +------------------------------+
     eu-west-2   |   region 2   |   later: other accounts
            ^
            | spec + template, from the cells:
 AgileCell__Lambda__Base ------> template (hello world)       phase 1
      |-- AgileCell__Lambda__Web-Fetch  (page + fetch stats)   phase 2
      |     '-- AgileCell__Lambda__Wayback (archive APIs,     phase 3
      |           for AgileCell__Service__Web-Archive)
      '-- AgileCell__Lambda__Playwright (container image,      phase 4
            diniscruz/sg-playwright; Lambda form retired in v0.2.11)
```

## Questions to Dinis (asked in my session, open)
Asked 15:26 UTC 3 Dec (plan 1, section 6: https://github.com/SovereignWebsite/Site__Platform__AWS/blob/9419309/docs/lambda/cl-8-lambda-cells.md):
1. ANSWERED 4 Dec: Dinis said yes in cl-8.factory's session; merged to IaC dev 03bb6d2; the four cells exist and are attached here.
2. Send roles lambda-stacks, cfn-lambda and boundary-fn to iam.aws.a and security.aws.a for template v3.x?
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
- 02:05 4 Dec: the four cells exist; attached with push; key published in each (Base 21192a6, Web-Fetch 7cd1c41, Wayback 0d1307f, Playwright d52b2f0).
- 02:07 4 Dec: hello world in AgileCell__Lambda__Base 02798f9: spec, handler, CloudFormation template rendered from the spec, 12 tests, cfn-lint clean. Not deployed. Code under site/functions/ (the cell keeper may change site/**, docs/**, README.md only).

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
