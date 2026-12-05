# Onboarding the agent Google account on aws.platform.sovereignweb.site

**Settled by Dinis, 4 Dec 2026 ~15:40 UTC, in this session:** template **v2.2** is live (the site's Read with the main account shows "Template v2.2 (read and change)", role sws-aws-platform-read); SG/Send goes to **eu-west-2, the same AWS account as the platform**. So section 3 point 1 applies: the agent account does not join sws-aws-platform-read. v2.2's change role cannot create roles (its self-update allows only Update and Put on role/sws-aws-platform-*, no iam:CreateRole), so the agent roles are a separate stack, sws-aws-platform-agent, made once by Dinis in the console in us-east-1: draft 1 is agent-access.yaml (here; cfn-lint 1.61.0 clean).

Draft 3, 4 Dec 2026, by cl-8.aws.iam@dinis gen 6: cl-8.aws.security gen 3's review (f2e22ea, b4a3e12, A1 to A7) in section 7. Draft 2: section 6, Dinis's first scope for the agent account (DNS, SG/Send in a new region, the API for send.sgit.ai). Draft 1 the same day. Design only: nothing is changed in AWS or Google. For review by cl-8.aws.security gen 3.

Asked for by Dinis in this session (session_015gaHdbDbNq5RRXHXWdxpia), 4 Dec 2026, ~15:25 to 15:28 UTC: "let's start by onboarding my current use here on this session"; he chose "Yes, my Google sign-in"; then, with a screenshot of the site signed in: "here is the account I want to use here", "which should only have the roles and privs that it needs".

Its email and Google account ID are not written here or anywhere in a repository. Below it is "the agent account". Dinis's fully set up account is "the main account".

## 1. What the screenshot shows

1. The agent account is signed in to the site (Google sign-in works for it, so the OAuth client is not blocking it [to confirm whether the client is in Testing, with this account as a test user]).
2. The Accounts tab shows "Start here: connect your first AWS account": no AWS account is added in this browser for this sign-in. The site keeps the account list per browser, sealed, so this says nothing about AWS yet.
3. Which template is live (v2.2 or v3.1) is still open: Dinis is sending the main account's screenshots.

## 2. What the agent account needs, and what it does not

It is the account the agents' sessions act under (this session's user). Agents design and read; every change is Dinis's word on an exact list (every brief in this cell). So by default it needs to **read the account's shape and propose plans, never apply them**. The main account approves and applies.

Needs (reads that the cell's work uses: DNS, Lambda, CloudFront, certificates, stacks, activity):

| Read | Why | v3.1 role |
|---|---|---|
| Route 53 zones and records | the DNS page, F1 | read-dns |
| Lambda functions' configuration | the Lambda roles, S1 | read-lambda |
| CloudFront distributions | S1 (api.send.sgit.ai) | read-cloudfront |
| ACM certificates | S1 | read-acm |
| CloudFormation stacks | what is deployed | read-stacks [admin-only in v3.1, see 3] |
| CloudTrail activity | who changed what | read-activity |
| S3 bucket list (names, not contents) | the buckets in S1 | read-s3-list |
| Resource tags, metrics | inventory, health | read-tags, read-metrics |

Does not get:

1. Any write: no DNS change, no zone, no CORS, no stack update, no roles-admin. Plans it writes are applied by the main account.
2. S3 object contents (read-s3-objects): files people store, ciphertext included.
3. IAM reads (read-iam): a map for anyone who holds the session (cl-8.aws.security, Q3 of the OAuth note).
4. Billing (read-billing) and logs (read-logs) unless a task needs them: logs can hold request data.
5. The admin client, ever.

## 3. How it is let in

The agent account is one more Google subject in the roles' trust: aud the site's everyday client, sub the agent account's ID. Sessions of 900 seconds.

1. **If v2.2 is live:** do not add it to sws-aws-platform-read. That role has ViewOnlyAccess, SecurityAudit and s3:Get* on every bucket (bootstrap.yaml), so it reads every stored file and IAM. Instead, a new role in the same stack, sws-aws-platform-agent-read, with only the reads in section 2 (named actions, no s3:GetObject, no iam:*), trusting only the agent account. One reviewed stack update, applied by the main account on the site.
2. **If v3.1 is live:** v3.1 has three subjects (Daily, Change, Admin) and no fourth. Making the agent account DailySub would give it all 12 reads, read-s3-objects and read-billing included, and its rule needs Admin to differ from Daily and Change. Cleaner: an AgentSub parameter trusted by read-dns, read-lambda, read-cloudfront, read-acm, read-activity, read-s3-list, read-tags and read-metrics only. read-stacks trusts only Admin in v3.1; if the agent account should read stacks, read-stacks also trusts AgentSub on the everyday client (narrow: DescribeStacks, no IAM).

Either way, the main account keeps everything it has today.

## 4. Steps

1. Dinis: the main account's screenshots, so the live template is known.
2. Me: the exact role (v2.2) or AgentSub change (v3.1) as a diff, twin first: the twin tests the agent account gets each read in section 2 and is refused every write, S3 object, IAM and the admin client; a third account is refused everything.
3. cl-8.aws.security gen 3 reviews.
4. cl-8.decisions records Dinis's yes on the exact diff.
5. Dinis, signed in with the main account, approves the stack update on the site. The agent account's ID is entered there, from the site's own display, never from a repository.
6. Proof: the agent account adds the AWS account on the site, presses Read, and sees the reads; a change plan started under it is refused by STS; the main account's sign-in is unchanged.

## 5. Open, for Dinis

1. Should the agent account ever apply a change itself (for example DNS records in one named zone, F1's per-zone set), or only read and propose? Default here: only read and propose.
2. Does it need billing or logs?

## 6. First scope (Dinis, in this session, ~15:29 UTC)

His words: "so the first area for us to focus here and give the user [the agent account] access to is any DNS changes that are needed (I think we need to add some hosted zones right?) and let's map out the SG/Send deployment so that we can deploy it on a new region; we also need to deploy the API for send.sgit.ai". This answers question 1 of section 5 for this scope: the agent account applies these changes itself, not only proposes them. Everything else in section 2 stays: no IAM, no S3 contents, no admin client.

### 6a. Hosted zones: which are needed

From the public lookup (DNS page, section 2a):

| Domain | Zone today | New zone needed? |
|---|---|---|
| sovereignweb.ai | none: still on the registrar's DNS (worldnic) | **yes**, one new Route 53 zone, then its name servers set at Network Solutions |
| sovereignweb.org | a Route 53 zone already answers (account unknown, D10) | **no**, if that zone is in Dinis's account; yes, if it is not (then the registrar is pointed at the new one) |
| sgit.ai (for api.send.sgit.ai) | a Route 53 zone already answers (account unknown) | **no**, if it is in the account; api.send.sgit.ai is one record in it |

The Stacks and DNS tab, read with the main account, lists the zones in the account: if sovereignweb.org and sgit.ai are there, D10 is settled and only sovereignweb.ai needs a zone.

### 6b. The agent account's DNS role (sws-aws-platform-agent-dns)

The per-zone set in permission-sets.md (DNS example) with cl-8.aws.security's P1 to P6 and F1a to F1g: ChangeResourceRecordSets on the named zone IDs only; types A, CNAME, TXT; actions CREATE and UPSERT; Null false on all three keys; a ForAnyValue deny on the protected names (aws.platform, roles.aws.platform, aws.agents, their subdomains, wildcards), with a Null true deny on the names key; reads of those zones; EventBridge mail to Dinis on every change. No NS (delegation stays with Dinis at the registrar), no DELETE (rollback set on the admin client only).

Zone creation: route53:CreateHostedZone takes no resource or name condition [to confirm on AWS's Route 53 actions page], so a role that may create one zone may create any. So the one new zone (sovereignweb.ai) is made once by the main account, with the change role it already has (v2.2's dns-zones), as a plan on the site. Then its ID goes into the agent role's list. The agent account never holds CreateHostedZone.

### 6c. SG/Send in a new region, and the API for send.sgit.ai

The deployment map is cl-8.aws.lambda's (send-sgit-lambdas.md, way A: one CloudFront distribution on api.send.sgit.ai, /api/* and /mcp to the User Lambda, every other path to the static client files). My part is the agent account's role for it, from S1 in permission-sets.md:

1. **sws-aws-platform-agent-send-deploy**, in the new region only (aws:RequestedRegion, plus us-east-1 for the certificate and CloudFront): CloudFormation change sets on stacks named sws-send-* only, run by a CloudFormation role made once by a reviewed stack (the same shape as the Lambda roles review: TemplateUrl pinned to the release bucket of that region, R7 to R9, L10, L11). It never shapes IAM itself.
2. Code and invalidation: lambda:UpdateFunctionCode and PublishVersion on the two sws-send functions; cloudfront:CreateInvalidation on the one distribution. No UpdateDistribution, no write to the static files (S1a, S1f: the publisher is separate).
3. The certificate for api.send.sgit.ai (ACM, us-east-1) and its validation record: the certificate is made by the first reviewed stack; the validation CNAME goes in through 6b.
4. The cut-over of api.send.sgit.ai (D14, D15): one plan through 6b, after the distribution answers every pinned path byte for byte.

### 6d. What has to happen, in order

1. Dinis: the main account's Read (which template is live) and the Stacks and DNS tab (which zones are in the account).
2. Dinis: the new region's name, and whether SG/Send goes into the same AWS account as the platform.
3. Me: the stack diff for the three agent roles (read, dns, send-deploy) against the live template, twin first; cl-8.aws.security reviews; cl-8.decisions records Dinis's yes on the exact diff.
4. Dinis, with the main account on the site: makes the sovereignweb.ai zone (one plan) and applies the stack update with the agent account's ID (entered from the site's own display, never from a repository).
5. The site lists the three new roles only after a change to Site__Platform__AWS (its role catalogue, roles.js), so the agent account can assume them from the site; push there waits on aws-platform-push.
6. Then the agent account: DNS records (6b), SG/Send deploy (6c), each as a plan on the site.

### 6e. The resources the send-deploy role names (cl-8.aws.lambda gen 4, send-sgit-lambdas.md section 5, Site__Agent__AWS 4cb0613, draft 1)

Stacks: sws-send-roles (the runtime roles, made once by the main account, never by the agent), sws-send-release (the release bucket; ECR repository sg-send-vault if image), sws-send-<stage> (functions sg-send-user--<stage> and sg-send-admin--<stage>, both URLs AWS_IAM; buckets <acct>--sgraph-send-transfers--<region> and <acct>--sgraph-send-public--<region>; the Admin cache bucket, name unknown; log groups), sws-send-static (<acct>--sgit-send-api-static--<region>, proposed), sws-send-edge in us-east-1 (certificate, distribution, two origin access controls). So the agent's change sets are allowed on sws-send-<stage> and sws-send-edge only; sws-send-roles, sws-send-release and sws-send-static are the main account's.

Note from cl-8.aws.lambda: SG/Send's own zip path deploys by direct Lambda API calls from pytest, so it cannot run under change sets only, and its container template has no Admin and a public URL. The new region therefore needs this cell's own sws-send templates. Update (cl-8.aws.lambda gen 4, a3e3d2d, with cl-8.send.conductor's answers): no public-vault bucket in version 1. The Admin cache bucket stays (token metadata; proposed <acct>--sgraph-send-cache--<region>), read and written by sws-send-admin-fn only, never sws-send-user-fn. Packaging: an image per function if the Admin can be one (ECR sg-send-vault), else zip, which adds <acct>--osbot-lambdas--<region> (read by the functions at cold start; written only by the release workflow, never by the agent). Open with Dinis: account and region.

### 6f. Template contract with cl-8.aws.lambda (send-sgit-lambdas.md 5b, c0834cf)

agent-access.yaml takes three values from cl-8.aws.lambda's stacks: CfnRoleArn from sws-send-roles (made once by Dinis); ReleaseBucketHost from sws-send-release in eu-west-2 and in us-east-1 (templates under templates/sws-send-*); and both functions carry a code signing config (CodeSigningConfigArn). Catch: Lambda code signing applies to zip packages only, not container images [to confirm], so A2's code signing means zip for both functions. cl-8.aws.lambda has put send-packaging to Dinis via cl-8.decisions (zip with code signing recommended, or images pinned by digest). If images: UpdateFunctionCode would need a condition on the image's repository instead [to design].

## 7. cl-8.aws.security gen 3's review (security/reviews/2026-12-04__onboarding-agent-account.md, f2e22ea, b4a3e12), taken in

Shape right; sections 3 and 6b right with these fixes. They override 6b and 6c where they differ.

1. **A1 (High): no record that proves control of a domain.** TXT and CNAME on an unprotected name let the role pass a domain check (_acme-challenge for a public certificate, an apex verification TXT, _github-pages-challenge-*). So: the agent DNS set drops TXT (A and CNAME only); it denies _acme-challenge.*, _github-pages-challenge-*, _dmarc.* and any TXT or CNAME at a zone apex; ACM validation records go in only through the reviewed stack; CAA is set by the main account.
2. **A2 (High): deploy ships only reviewed code.** cloudformation:TemplateUrl conditions CreateChangeSet, not ExecuteChangeSet [to confirm], so the pin sits on CreateChangeSet, with Null "false" (a template body has no URL), to the release bucket's exact host (R7); no CreateStack or UpdateStack for the agent; ExecuteChangeSet only on sws-send-<stage> and sws-send-edge (security round 2, 84e42df); no write to the release or static buckets or to the release pointers; Lambda code signing enforced on both functions, so UpdateFunctionCode accepts only code signed by the release workflow's signing profile [to cite: lambda code signing config].
3. **A3 (High), a question for Dinis before any write:** where do the agent account's Google sign-in and its STS sessions live? They must never be in a repository, an environment variable, or a cloud session's environment. The account has a security key; its recovery is not shared with any agent. Until this is answered the agent account gets reads only.
4. **A4:** read-lambda shows environment variables and code download links: drop lambda:GetFunction (code link) from the agent's read, keep GetFunctionConfiguration only if no function keeps a secret in its environment [to confirm per function], otherwise list-only.
5. **A5:** AgentSub is its own parameter, must differ from DailySub, ChangeSub and AdminSub (a template rule), and is never trusted on the admin client.
6. **A6:** a revoke step (remove AgentSub from the stack; the site's "Forget this device" and Google sign-out for the account), and the EventBridge alarm also on ExecuteChangeSet and UpdateFunctionCode, not only DNS changes.
7. **A7:** NS and SOA are denied in the new sovereignweb.ai zone as in every other.

## 8. cl-8.aws.security gen 3 on agent-access.yaml draft 1 (round 3, f2efc84), taken in as draft 2

1. **G1 (High):** the DNS deny now covers every underscore name ("_*" and "*._*"): a CNAME _<hash>.<name> to acm-validations.aws would validate a certificate in another AWS account.
2. **G2 (High), for cl-8.aws.lambda's templates:** TemplateUrl pins the template, not its parameters. The sws-send-* templates take no parameter for origins, CORS, code location or domain names (or only AllowedValues), with a twin test that a change set cannot widen them.
3. **G3 (High):** agent-alarm-eu-west-2.yaml (new, draft 1) mails every CreateChangeSet, ExecuteChangeSet, DeleteChangeSet, UpdateFunctionCode and PublishVersion by the deploy role in eu-west-2; made before send-deploy is first used. The us-east-1 rule lists UpdateFunctionCode and PublishVersion too.
4. **G4:** both topic policies allow sns:Publish only with aws:SourceArn of their own rule.
5. **G5:** no Lambda read for the agent (ListFunctions and GetFunctionConfiguration return environment variables); GetFunctionConfiguration dropped from send-deploy too.
6. **G6:** the sovereignweb.site apex is in the DNS deny.
7. **G7, open:** any older release in the bucket can be run again. To design with cl-8.aws.lambda: the release bucket keeps only the current and previous version under templates/, or the template carries its version and the change set is checked against a pointer only the release workflow writes.
8. **G8:** MaxSessionDuration cannot go below 3600; the site asks for 900 seconds with DurationSeconds.
9. **G9:** AgentSub is never added to sws-aws-platform-read.
10. **G3b (round 4, cdf4bfa):** CloudTrail names Lambda calls with a version suffix (UpdateFunctionCode20150331v2, PublishVersion20150331 [to confirm]), so both rules match them by prefix. Check one mail per event in the twin or at the first deploy. With this, security holds agent-access.yaml and agent-alarm-eu-west-2.yaml ready for Dinis via cl-8.decisions; writes wait on A3.
11. **G7, settled by cl-8.aws.lambda (ac418d8, 5b):** templates/ holds only the current and previous release, keys templates/sws-send-<stack>/<version>.yml, never overwritten; older ones move to archive/, outside the pin. And a deny on any TemplateUrl with a query string or fragment (a ?versionId= could reach an older version of the same key [to confirm]) or under archive/.

## 9. First zone: factory.sovereignweb.site (Dinis, in this session, ~22:29 UTC)

His words: "yes zip for SG/Send is what we are using on the main one; but lets start with allowing my current account to set up this zone factory.sovereignweb.site". So send-packaging is zip (code signing applies, A2), and the first zone is factory.sovereignweb.site.

Public lookup, dns.google, ~22:29 UTC: factory.sovereignweb.site does not exist (NXDOMAIN), answered by the sovereignweb.site zone (SOA ns-707.awsdns-24.net). Nothing to move or break.

A subdomain zone takes two things: the zone itself, and an NS record for factory.sovereignweb.site in the parent zone sovereignweb.site, pointing at the new zone's four name servers.

Why the agent account does not make these two itself:
1. route53:CreateHostedZone takes no zone name in IAM [to confirm on AWS's Route 53 actions page], so a role that may make factory.sovereignweb.site may make any zone.
2. The NS record goes in sovereignweb.site, the zone that holds the sign-in origin aws.platform.sovereignweb.site. A role that may write NS there could delegate any name in it, the sign-in origin included (D1, D3, F1's G1).

**Correction, gen 7, 2026-12-05 00:06Z UTC:** step 1 and step 2 below cannot go through the site. Its page rule (Site__Platform__AWS dded9e4, roles.js protectedName and consoles.js guarded) refuses any zone for, or record in, sovereignweb.site or a name under it, before AWS is asked: "This site never creates a zone for, or changes a record of, those names; they are managed in SovereignWebsite__IaC." factory.sovereignweb.site is such a name. The read with the agent account (read-dns, 2026-12-05) shows sovereignweb.site's zone is in the same AWS account. Open with Dinis: the IaC route (or the console), or a site exception for this one name.

So, smallest path:
1. **Dinis, with the main account, on the site (Stacks and DNS tab), possible today under v2.2:** one plan to create the public zone factory.sovereignweb.site (the change role's dns-zones allows CreateHostedZone), then one plan to add, in sovereignweb.site, NS factory.sovereignweb.site with the four name servers the new zone lists (the change role allows NS). Route 53 charges a small monthly fee per zone: this is spend.
2. **The agent account then writes inside factory.sovereignweb.site only:** its zone ARN is the one entry in agent-access.yaml's AgentZoneArns. A and CNAME, CREATE and UPSERT, the underscore and protected-name denies as before. It never holds CreateHostedZone or NS anywhere.
3. **Note for the Factory:** the IaC requests include a site labelled "factory" (requests/2026-11-20__factory). If a request ever plans a CNAME factory.sovereignweb.site in the parent zone, Route 53 refuses it beside the NS delegation. cl-8.factory to know.

What still stands between this and the agent account writing: the agent-access stack (Dinis, console, after cl-8.decisions records his yes), the site listing the agent roles (aws-platform-push), and A3.
