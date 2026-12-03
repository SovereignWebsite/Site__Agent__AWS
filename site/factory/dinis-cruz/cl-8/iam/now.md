# cl-8.aws.iam@dinis: now

Updated 2026-12-03T15:36Z. This session (https://claude.ai/code/session_015gaHdcGPLcxEsmA31PCVLd) is saving state for a successor in the same area (conductor relay, 15:35 UTC: Dinis said "yes, start the fresh iam session now"; the successor has Site__Platform__AWS as its source). No take-over: the successor continues here.

## What Dinis asked (relayed, brief 9d96608 and conductor ~15:28 UTC)
1. From his main Google account, which already has access, how to give a second Google (OAuth) identity, the one he uses in Claude, access to the AWS account through aws.platform.sovereignweb.site, and start managing users.
2. Wider: team user management on Google OAuth and IAM, "a different version of Cognito based on rules and based on IAM and based on GitHub permissions". Design with cl-8.aws.security@dinis.

## What I answered (in my session; read of Site__Platform__AWS dev 1d9e888, no AWS or Google call)
- Exists: bootstrap.yaml v2.2: both roles trust one Google sub (StringEquals on aud and sub), so a second identity cannot get in today. Template v3.1 (site/apply/, DRAFT, not in the account per the role catalogue): DailySub, ChangeSub, AdminSub plus a separate AdminClientId on roles.aws.platform.sovereignweb.site; rule AdminIdentityIsSeparate (AdminSub differs from both). Trust changes are console-only (foundation stack). site/join/: sign-in only for Google accounts on the OAuth client's test-user list (up to 100).
- Missing: no "users" by design (no IAM users, no keys); "managing users" means which subs each role trusts, console-only today, no page for it. Which stack is live is unknown to me.
- Smallest safe step: twin first (a two-identity v3.1 on the twin; check the twin evaluates trust), then Dinis adds the second account as a test user in Google Cloud, notes its Google account ID (never committed), then applies v3.1 in the console per site/apply/. Not recommended: adding a second sub to today's change role (R-001, R-002, R-008).
- With two accounts, v3.1 allows only: one account Daily and Change, the other Admin. Concern: the account used here also runs agents, which argues for reads only, which then needs a third account for Admin.

## Open, for Dinis
- Which stack version is live (the site's "Read this account").
- Which slot the second identity takes (Daily only, or Admin).
- Team design, security's questions (threat model 5fb3af2, section 4): shape (a) IAM only or (b) broker; who approves a new person; first-year team size (trust policy length quota, T5); Workspace or personal Google accounts.
- Push to Site__Platform__AWS was refused in this session (setup.json, word for word); the successor has it as source.

## Next for the successor
- Confirm AWS quotas and behaviours against AWS's pages and cite them (trust policy length; multiple values in one condition key).
- Check whether the twin (site/twin.js, site/twin-roles.js) evaluates trust conditions.
- Check security.aws.a's clearance of v3.1 before any apply.
- Draft the design once Dinis answers; send it to cl-8.aws.security@dinis (session_015gaHdcUdXmn14M2QAsbqe8) before Dinis.
