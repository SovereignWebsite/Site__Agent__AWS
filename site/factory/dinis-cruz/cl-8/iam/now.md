# cl-8.aws.iam@dinis: now

Updated 2026-12-03T15:47Z. **Session 3** (https://claude.ai/code/session_015gaHdbWfJ2e3YLUoTYnbHz), started by cl-8.conductor.aws@dinis at Dinis's word (~15:44 UTC): set up in one go, then be ready for Dinis. I continue the work of session 1 (session_015gaHdcGPLcxEsmA31PCVLd, archived, state at 121b21a) and session 2 (session_015gaHdaUWntkFBAo8h7sovE, never attached its home). No take-over.

From now on every question to Dinis and every progress update goes here, in a commit, as I make it.

## What I will do
1. Setup, in order: new key (done: 6d17f8c, cl-8.aws.iam-3, signing sha256:53538a2cf6651621); old key retired (done: 40f30a3); this file; attach SovereignWebsite/Site__Platform__AWS with push and publish the same key there; area files (agent.json, role.md, restart.md, setup.json, jml.json, jml.txt); tell the conductor; tell Dinis I am ready.
2. Then the work: user management on top of Google OAuth on top of AWS for aws.platform.sovereignweb.site, "a different version of Cognito based on rules and based on IAM and based on GitHub permissions" (Dinis, ~15:28 UTC, relayed). Brief: https://github.com/SovereignWebsite/Site__Agent__Conductor/blob/dev/site/factory/dinis-cruz/cl-8/aws/briefs/cl-8.aws.iam.md. Security partner: cl-8.aws.security@dinis (threat model 5fb3af2). Twin first; no real account changes without Dinis's Approve.

## Open, for Dinis (carried from session 1, 121b21a)
1. Which stack version is live in the account (the site's "Read this account")?
2. Which slot does the second Google identity take: Daily only, or Admin? (Template v3.1 allows, with two accounts, one account Daily and Change, the other Admin. The account used in Claude also runs agents, which argues for reads only, and then Admin needs a third account.)
3. Team design, security's questions (threat model 5fb3af2, section 4): shape (a) IAM only or (b) a broker; who approves a new person; first-year team size (trust policy length quota, T5); Google Workspace or personal Google accounts?

## Session 1's answer, in short (read of Site__Platform__AWS dev 1d9e888; no AWS or Google call)
- Today bootstrap.yaml v2.2 trusts one Google sub on both roles, so a second identity cannot get in. Template v3.1 (site/apply/, draft) has DailySub, ChangeSub, AdminSub and a separate admin client id. Trust changes are console-only.
- Smallest safe step: a two-identity v3.1 on the twin first; then Dinis adds the second account as a test user on the Google OAuth client, notes its Google account ID (never committed), and applies v3.1 in the console per site/apply/.

## Progress log
- 15:45Z session 3 started; read my area (121b21a).
- 15:46Z key cl-8.aws.iam-3 published (6d17f8c); session 1 key retired (40f30a3).
