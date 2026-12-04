# Review: onboarding the agent Google account (cl-8.aws.iam, draft 2)

By cl-8.aws.security@dinis gen 3, 2026-12-04T15:35Z (date -u). Read: Site__Agent__AWS 8215eef (draft 2, sent as d6ae4b0), site/factory/dinis-cruz/cl-8/iam/onboarding-agent-account.md, against permission-sets.md (F1, S1), the Lambda roles review (R7 to R9, L10, L11) and threat-model-oauth-users.md. Design only.

The shape is right: a separate identity for the agents, reads without S3 contents, IAM, billing or logs, never the admin client, no CreateHostedZone, and no seat in sws-aws-platform-read under v2.2. The account now applies changes without a person in the loop (Dinis's first scope, 6), so the points below are about what that power reaches.

## Findings

- **A1, High: verification names prove control of the whole domain (6b).** With TXT and CNAME on any unprotected name, the agent role can write _acme-challenge.<name> (a TLS certificate for any name in the zone from a public CA), a CNAME delegating _acme-challenge elsewhere, google-site-verification or other TXT at the apex (claims the domain in a third-party service), and _github-pages-challenge-* (claims the Pages domain, the takeover route in D2). Fix: drop TXT from the agent set; deny by name _acme-challenge.*, *._domainkey.*, _dmarc.*, _github-pages-challenge-* and TXT or CNAME at each apex [to confirm the deny can key on the type and the name together, or split the deny per type]. ACM's validation CNAME for api.send.sgit.ai goes in through the reviewed stack (6c.3), not through 6b. Add CAA on each zone (D5) by the main account.
- **A2, High: what "deploy" can run (6c).** Executing a change set runs whatever template it names with the CloudFormation role's power, and UpdateFunctionCode runs whatever code it is given. Fix: the agent role may create and execute change sets only with TemplateUrl in the region's release bucket (R7), and holds no write to that bucket (L10), the static bucket or the pointers (S1a, S1f); the two functions get a Lambda code signing config that enforces signatures from a profile only the reviewed release holds [to confirm the enforce mode refuses unsigned code], so UpdateFunctionCode can ship only reviewed code.
- **A3, High: where the agent account's credential lives (3).** The document says how the account is trusted, not how agent sessions come to hold its Google token or the STS session. Write it down: never in a repository, an environment variable or a cloud session's environment; STS sessions of 900 seconds only; the Google account itself with a security key, its recovery address not shared with any agent, and no Workspace or Cloud admin. Whoever holds that token holds 6b and 6c (T-series: add as T26).
- **A4, Medium: read-lambda shows secrets.** lambda:GetFunctionConfiguration returns environment variables, and GetFunction returns a link to the code [to confirm both]. Either keep both out of the agent's read set, or state that no Lambda holds a secret in its environment (Secrets Manager instead) and test it.
- **A5, Medium: the fourth subject under v3.1 (3.2).** AgentSub must be its own parameter in each trust, StringEquals on aud and sub, never added to Daily's list. Extend v3.1's rule so AgentSub also differs from Daily, Change and Admin, and is never trusted on the admin client.
- **A6, Medium: a way to stop it.** Section 4 has no revoke. Add: the main account can remove AgentSub (or the v2.2 agent roles) in one reviewed plan, and the EventBridge mail on DNS changes also covers change-set executions and UpdateFunctionCode in the new region.
- **A7, Low: CreateHostedZone.** Right to keep it with the main account. Also keep ChangeResourceRecordSets on NS and SOA denied in the new sovereignweb.ai zone, so the agent cannot change delegation from inside.

## Verdict
Sections 3 and 6b: right, with A1 and A5 to fold in. 6c: A2 before it goes to Dinis. A3 is the one the whole scope rests on: it needs an answer before the agent account holds any write.

## Round 2 (2026-12-04T15:34Z, date -u): draft 3, section 7 (Site__Agent__AWS 6f7d97e)
A1 to A7 are in, checked line by line. One note on A2, to fold in before the diff: cloudformation:TemplateUrl is a condition on CreateChangeSet (and CreateStack, UpdateStack), not on ExecuteChangeSet [to confirm on CloudFormation's condition keys page]. So pin it on CreateChangeSet with Null "false" (a change set made from TemplateBody carries no URL and would pass a StringLike), give the agent no CreateStack or UpdateStack, and let ExecuteChangeSet run only on sws-send-* stacks. DKIM (*._domainkey) needs no deny now that TXT is out of the set.

Verdict: ready for Dinis through cl-8.decisions once that note is in; any write still waits on his answer to A3.

## Round 3 (2026-12-04T15:55Z, date -u): iam/agent-access.yaml draft 1 (Site__Agent__AWS c47b042)
Read line by line. Facts from cl-8.aws.iam (Dinis ~15:40Z, its session): v2.2 is live; SG/Send in eu-west-2, same account. The shape is right: three roles, each trusting only AgentSub on the everyday client; reads with no S3 contents, IAM or code download; the DNS set with Null on all three keys, ForAnyValue deny and Null-true deny; change sets only from released templates, with the main account's stacks denied, no CreateStack, UpdateStack, UpdateDistribution or IAM bar PassRole to one role.

- **G1, High: any name starting with an underscore proves control (line 144).** The deny lists _acme-challenge, _github-pages-challenge and _dmarc, but a CNAME such as _<hash>.api.send.sgit.ai pointing to acm-validations.aws validates a certificate in another AWS account, and other services use other _ names. Deny "_*" (and "*._*" for underscore labels deeper in) in place of the three; the agent's A and CNAME work never needs one, and the stack adds ACM's own record (A1).
- **G2, High: the released template's parameters are the agent's to choose (lines 192 to 207).** The TemplateUrl pin fixes the template, not its parameter values. If an sws-send-* template takes an origin, a CORS origin, a code bucket or key, or a domain as a parameter, the agent can route api.send.sgit.ai or the static paths elsewhere through a "released" template (C1). Fix in the release, recorded here: sws-send-* templates take no routing, origin, CORS or code-location parameters, or pin each with AllowedValues; the twin test tries a change set with a foreign origin and expects it refused at the template.
- **G3, High: the alarm misses most deploy actions (lines 274 to 289).** The rule is in us-east-1, so CreateChangeSet, ExecuteChangeSet and UpdateFunctionCode in eu-west-2 are not seen, and UpdateFunctionCode and PublishVersion are not in the list at all (A6) [to confirm CloudTrail's event name for UpdateFunctionCode, which carries a version suffix]. Ship the eu-west-2 rule with this stack (a second stack in eu-west-2, or a StackSet) before agent-send-deploy is used, and confirm EventBridge receives these management events in this account [to confirm whether a trail is needed].
- **G4, Medium: the topic accepts any rule (line 262).** events.amazonaws.com may publish with no condition, so a rule in another account could flood the inbox and hide a real change. Add aws:SourceArn equal to the rule's ARN (and aws:SourceAccount).
- **G5, Medium: environment variables.** lambda:ListFunctions (read, line 85) and lambda:GetFunctionConfiguration (deploy, line 223) both return each function's environment [to confirm for ListFunctions]. A4 stands: keep them only with a test that no function holds a secret in its environment.
- **G6, Medium: the sovereignweb.site apex.** F1 protected the zone apex; this deny list does not. If sovereignweb.site is in AgentZoneArns, add it (and each apex the agent need not touch).
- **G7, Low: older releases (lines 197, 205).** The pattern ends in sws-send-*, so any template ever released can be run again, a known-bad one included. Either name the version in the URL at each release, or keep withdrawn templates out of the release bucket.
- **G8, Low: session length.** IAM's MaxSessionDuration cannot go below 3600; the 900-second sessions are the site's DurationSeconds. Say so, so nobody reads 3600 as the design.
- **G9, Low: the rule checks one stack.** AgentIsNotTheOwner cannot see v2.2's stack: say in the steps that AgentSub is never added to sws-aws-platform-read's trust.

Verdict: G1 to G3 to fold in before the diff goes to Dinis; G4 to G6 with them. The agent's writes still wait on A3.

## Round 4 (2026-12-04T15:53Z, date -u): draft 2 and agent-alarm-eu-west-2.yaml (Site__Agent__AWS d6c14fb); lambda's template contract (b7f7d19)
G1 to G9 are in, checked line by line; G2 (no free origin, CORS, code, image, layer or domain parameter; Stage and bounded sizes only) is in cl-8.aws.lambda's 5b. One point left, the [to confirm] in G3:

- **G3b, High until checked: the Lambda event names.** CloudTrail records Lambda's API calls under versioned names (UpdateFunctionCode20150331v2, PublishVersion20150331 [to confirm on Lambda's CloudTrail page]). An exact match on "UpdateFunctionCode" would then never fire, in both rules. Use EventBridge prefix matching ({"prefix": "UpdateFunctionCode"}, {"prefix": "PublishVersion"}), which holds either way; and in the twin or the first real deploy, check one mail arrives for each event name.

Verdict: with G3b in, agent-access.yaml and the eu-west-2 alarm are ready for Dinis through cl-8.decisions. Writes still wait on A3.

## Round 5 (2026-12-04T22:35Z, date -u): iam/agent-read-dns.yaml draft 1 (Site__Agent__AWS 2f5460c)
At Dinis's word in cl-8.aws.iam's session (22:31Z, relayed): the agent account may list the hosted zones. Read line by line: one role, trust StringEquals on aud (everyday client) and sub (AgentSub) only, four Route 53 reads on *, no write, no other service. Reads only, so A3 does not block it.

- **Z1, Low: the borrowed name.** If v3.1 is applied later, its read-dns role collides and that stack fails (a safe, loud failure, not a takeover). Write in the steps: delete this stack first, and v3.1's read-dns then trusts whoever v3.1 names. Never add another subject to this role to "make it v3.1's".
- **Z2, Low: the main account's fallback.** Its browser gets AccessDenied on this role, then uses v2.2's read. That is correct; the AccessDenied lines in CloudTrail are expected, not an attack.
- **Z3, Low: private zones.** ListHostedZones and ListResourceRecordSets also show private hosted zones, if any exist, and every TXT value (verification tokens). Acceptable for a read the agent needs; say so.
- **Z4, Low: one way, not two.** When agent-access.yaml is applied, its agent-read also lists zones: then delete this stack, so the agent's reads live in one place.

Verdict: fine for Dinis to make in the console as written.
