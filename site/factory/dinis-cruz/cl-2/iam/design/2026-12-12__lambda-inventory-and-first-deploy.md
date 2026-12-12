# IAM design: Lambda inventory, the role collision, the first SG/Send User Lambda, and ChatGPT sessions

12 Dec 2026, cl-2.aws.iam@dinis gen 3 (session_01Kw9UwEibZy8zL89RsK8edx). Design only: no AWS call, no role, trust or policy change, nothing applied. Every change below needs Dinis's yes on the exact change set.

Read: Site__Platform__AWS dev 2b047f4 (site/cloudformation/bootstrap.yaml, site/apply/foundation.json, site/apply/platform.json, site/poc/lib/request-checks.mjs); AgileCell__Platform__AWS PR #1 head 511f76b; Site__Platform__AWS PR #1 head 53b3464 (both unchanged since gen 2's review, reviews/2026-12-12__cg-1-prs.md).

Dinis's direction (12 Dec ~22:37 UTC, conductor gen 3's session, relayed): no private Admin service, one User Lambda; deploy it in a US region first, then other regions, each with its own S3 bucket; the agent workflow receives information from the Lambda functions, and a UI maps it.

## (a) Read-only Lambda inventory for the agent workflow

**The problem with "list only".** Quoted from AWS:
- Service Authorization Reference (Lambda): ListFunctions "Grants permission to retrieve a list of AWS Lambda functions, with the version-specific configuration of each function", access level List, no resource type (so Resource "*").
- Lambda API reference, ListFunctions: the response holds FunctionConfiguration objects, and the response syntax includes `"Environment": { "Variables": { "string": "string" } }`.
- Lambda API reference, ListVersionsByFunction: "Versions ... Type: Array of FunctionConfiguration objects", so it carries the same field.

So lambda:ListFunctions, lambda:ListVersionsByFunction and lambda:GetFunctionConfiguration all hand environment variable values to whoever holds the grant. The SG/Send User Lambda will hold settings in environment variables (AgileCell send.md:36 and :65 name SEND__S3_BUCKET and API key settings). A "list only" grant is therefore not secret-free.

**Recommendation, in three steps:**

| Step | Role (new name, one owner) | Allowed actions | Resource | What the agent sees |
|---|---|---|---|---|
| 1 | sws-aws-platform-read-lambda-names | tag:GetResources (ResourceTypeFilters lambda:function only, enforced by the page's session policy and request check), lambda:GetAccountSettings | "*" (GetAccountSettings has no resource type in the reference; tag:GetResources to confirm) | function ARNs, their tags, and the region's FunctionCount |
| 2 | same role, wider session policy | lambda:GetFunctionUrlConfig, lambda:ListAliases, lambda:GetPolicy (to confirm it holds no secrets for this function) | function ARNs of the known functions, never "*" | URL auth type, aliases, who may invoke |
| 3 | only after Dinis's yes | lambda:ListFunctions or GetFunctionConfiguration | as the reference allows | full configuration, environment values included |

Notes:
- tag:GetResources "Returns all the tagged or previously tagged resources" (Resource Groups Tagging API reference), so an untagged function is missed. Compare its count with GetAccountSettings' AccountUsage.FunctionCount per region and show a gap as "untagged functions: N", never silently.
- Step 3 needs one of: Dinis confirms there are no secrets in the functions' environment variables, or a trusted executor that drops Environment before anything reaches the agent (AgileCell access.md's projection), with a test that fails if Environment ever passes through. The filter must sit server-side, with the executor alone holding the credential: stripping Environment in the agent's container hides it from the page but not from a credential that can return it (cl-2.aws.dev, relaying security gen 7's T1, 12 Dec 22:41Z). Until then the agent never holds a credential whose actions return environment values. The executor is not specified yet (gen 2's review, point 2).
- Region: every grant names one region; the session policy adds `aws:RequestedRegion` StringEquals that region.
- Trust: the same as today: StringEquals on the grant client's aud and Dinis's exact sub; the signing client never trusted; 900 s grants; a permissions boundary equal to the step 3 ceiling.
- Do not reuse sws-aws-platform-read-lambda. v3.1 defines it with GetFunctionConfiguration and 15 other actions on "*" (foundation.json ReadLambdaBoundary, platform.json ReadLambdaPolicy), and the console pages (site/consoles.js, site/feedback.js) use it. A grant role must not share a name with a console role.
- request-checks.mjs: add the new role to DEFAULT_ALLOWLIST with exactly the step 1 actions; keep read-lambda twin-only.

## (b) Role-name collision: one owner per role

Confirmed on 2b047f4: sws-aws-platform-read-s3-list is named in bootstrap.yaml:177 (v2.3b, live since 8 Dec, s3:ListAllMyBuckets only, trust aud plus one sub), foundation.json:439 (v3.1, trust aud plus DailySub and ChangeSub, boundary :290) and platform.json:31 (inline policy by name, adds s3:GetBucket* and s3:ListBucket).

**BLOCK on applying v3.1** until all of these hold:
1. The live v2.3b role keeps its name and stays owned by the platform stack. It is the Licence to Execute grant role.
2. v3.1's broader role is renamed (suggested: sws-aws-platform-read-s3-detail), in foundation.json, platform.json, roles-data.js and access.js together. platform.json never attaches a policy to a role it does not create.
3. A test in build_v3.py's suite: every RoleName in foundation.json differs from every RoleName in bootstrap.yaml, and every RoleName in platform.json exists in foundation.json.
4. Dinis confirms that DailySub and ChangeSub are both his own Google accounts.
5. A change set preview against the live account shows Add for every v3.1 role and no Modify or Remove on the platform stack.

## (c) First SG/Send User Lambda: US region first, then each region with its bucket

Owner of the change: Dinis, through the Plans page, CloudFormation change sets only. No admin service, no Function URL with auth NONE unless Dinis says so.

Per region, one stack, created in this order (each a separate change set Dinis approves):
1. **Artefact bucket** (sws-send-release-<region>): versioned, encrypted, Block Public Access all on, bucket policy denying non-TLS. Lambda code must come from a bucket in the same region as the function (AWS Lambda API reference, FunctionCode, as quoted in AgileCell send.md:58 and :76), so each region needs its own.
2. **Data bucket** (convention `<account>--sgraph-send-transfers--<region>`, send.md:36): retained, encrypted, non-public, DeletionPolicy Retain.
3. **Execution role** (sws-send-user-exec-<region>): trust lambda.amazonaws.com only, with aws:SourceAccount; allows s3 object actions on the data bucket's prefix only, logs on its own log group; no iam:*, no sts:*.
4. **Deploy role** (sws-send-deploy): trusted like the other platform roles (aud plus Dinis's sub, 900 s), boundary; allows lambda:CreateFunction, UpdateFunctionCode, UpdateFunctionConfiguration, PublishVersion, CreateAlias, UpdateAlias on arn:aws:lambda:<region>:<account>:function:sg-send-user--* only; s3:GetObject on the artefact bucket; iam:PassRole on the exact execution role ARN with iam:PassedToService lambda.amazonaws.com; cloudformation actions on the sws-send-* stacks only. Regions limited by aws:RequestedRegion to the list Dinis approves.
5. **Function** sg-send-user--dev: from the artefact bucket by version id, with the hash recorded.

For the next region, steps 1 to 3 and 5 repeat; step 4 gains the region in its list (one reviewed change).

Which US region, and whether account B or a fresh account, are Dinis's choice (the 4 December record placed the send.sgit.ai Lambdas in eu-west-2 on the platform account; send.md:10).

## (d) Trust for ChatGPT sessions on the same workflow

A ChatGPT session gets exactly the checks a Claude session gets; grants are bound to an agent key, not a product. Before cg-1 can receive any grant:
1. **Published key**: site/keys/cg-1.aws.conductor.json in Site__Agent__AWS (request-checks.mjs KEY_REPOS is this repository only), first commit adding only that file, signed by that key (C5, C6).
2. **Licence to Operate** from cl-2.licence-to-operate naming that key in agent_key (C3, C5k).
3. **Session binding**: the request's session field must be a session URL the page can show Dinis, and the licence names it. ChatGPT session URLs have a different form; the check must accept a declared pattern per product, never "any URL".
4. Its commits signed by that key, or they cannot merge (both PRs are unsigned today).

No change to aud and sub pinning, no new OIDC provider, no widening of C3 to C9.
