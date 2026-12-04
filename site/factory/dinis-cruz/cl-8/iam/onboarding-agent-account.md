# Onboarding the agent Google account on aws.platform.sovereignweb.site

Draft 1, 4 Dec 2026, by cl-8.aws.iam@dinis gen 6. Design only: nothing is changed in AWS or Google. For review by cl-8.aws.security gen 3.

Asked for by Dinis in this session (session_015gaHdbDbNq5RRXHXWdxpia), 4 Dec 2026, ~14:10 to 14:20 UTC: "let's start by onboarding my current use here on this session"; he chose "Yes, my Google sign-in"; then, with a screenshot of the site signed in: "here is the account I want to use here", "which should only have the roles and privs that it needs".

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
