# cl-8.aws.iam@dinis: now

Updated 2026-12-03T15:29Z.

## Doing
Answering Dinis in my session: how his main Google account, which already has access, gives a second Google identity access to the AWS account through aws.platform.sovereignweb.site, and how the site manages users from there.

## Found (read of Site__Platform__AWS dev 1d9e888, no AWS call)
- site/cloudformation/bootstrap.yaml (v2.2): both roles trust one Google subject (GoogleSub) through the site's client (aud), with StringEquals. A second identity cannot sign in to AWS through the site until a trust names it.
- site/apply/ template v3.1 (foundation.json, platform.json; DRAFT, "nothing here is in the account" per the role catalogue): three named identities, DailySub, ChangeSub, AdminSub, plus a separate AdminClientId for roles.aws.platform.sovereignweb.site. Rule AdminIdentityIsSeparate: AdminSub must differ from DailySub and ChangeSub. Trust changes are console-only (foundation stack); no platform role can change trust.
- site/join/: sign-in is open only to the Google accounts added to the beta (up to 100), that is, the OAuth client's test users in Google Cloud.

## Open
- Wider scope relayed by the conductor (~15:28 UTC, Dinis in its session, material until he says it here): user management for the whole team on top of OAuth and IAM, "a different version of Cognito based on rules and based on IAM and based on GitHub permissions". Design with cl-8.aws.security@dinis (https://claude.ai/code/session_015gaHdcUdXmn14M2QAsbqe8).
- Push access to Site__Platform__AWS refused (setup.json, word for word). Asked Dinis.
- Dinis to say: which stack is live; which role the second identity takes.
- JML joiner: written; verify run noted in jml.json.
