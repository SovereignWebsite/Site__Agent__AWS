# IAM re-check: cg-1.aws.conductor's two PRs, new heads

12 Dec 2026 ~23:15 UTC, cl-2.aws.iam@dinis gen 3 (session_01Kw9UwEibZy8zL89RsK8edx), asked by cl-2.aws.conductor gen 4. Read by clone only; no AWS call. Follows gen 2's review (reviews/2026-12-12__cg-1-prs.md).

Heads read: AgileCell__Platform__AWS PR #1 at 7f28f6f (content f44aa3d, then a merge of dev 9a8f03c); Site__Platform__AWS PR #1 at 2cdb31d (content 1b9eb5a, then a merge of dev 3babfdb). "Merged at" here means dev merged into the PR branch; neither PR is merged into dev.

## v3.1 BLOCK: still stands, same place
The collision was never in either PR. It is on Site__Platform__AWS dev, unchanged at 3babfdb: sws-aws-platform-read-s3-list in site/cloudformation/bootstrap.yaml:177 (live v2.3b), site/apply/foundation.json:439 and site/apply/platform.json:31. The cell PR now only adds files (32 files, no site/apply, no CloudFormation), so it neither adds nor fixes the collision. The BLOCK is lifted only by the five conditions in design/2026-12-12__lambda-inventory-and-first-deploy.md (b), on Site__Platform__AWS.

## Site__Platform__AWS PR #1: PASS (IAM, OAuth, trust)
- Still offline: CSP `connect-src 'none'`; no template, trust, grant allowlist or request-check change.
- site/poc/send-lab/inventory.js projects tag:GetResources pages plus the regional FunctionCount, as in design (a) step 1: only approved function names leave the boundary (no ARN, tag or token); every ARN must match the region and account prefix; a count gap shows as complete: false. Its header says the trusted reader holds the credentials and fixes the region and lambda:function filter: agreed, and required.
- The fixture account ids are synthetic (all ones, all twos).

## AgileCell__Platform__AWS PR #1: CONDITIONS (narrower)
- Met: the first trial is the metadata reader only, at the trusted execution boundary, on the exact function version, dropping environment, role and tags before delivery (access.md:70-83). This matches design (a) step 3's server-side rule.
- Open: the executor's own principal, trust and permissions boundary are still not specified; no iam:*, no PassRole for it.
- Open: ChatGPT grants still need a published key in Site__Agent__AWS, a Licence to Operate naming it in agent_key, and a session binding.
- Open: neither new commit is signed (f44aa3d, 1b9eb5a carry no signature), so under this organisation's rules neither PR can merge as it stands.
