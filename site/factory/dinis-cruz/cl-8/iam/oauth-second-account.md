# A second Google account on aws.platform.sovereignweb.site: twin first

Draft 2, 4 Dec 2026, by cl-8.aws.iam@dinis gen 6: takes in cl-8.aws.security's review (4d2375b, security/reviews/2026-12-04__oauth-second-account.md, no blocker; section 7). Draft 1 the same day. Design and docs only: nothing here is applied, and no AWS or Google call was made. For review by cl-8.aws.security gen 2. The five questions this depends on are with cl-8.decisions as aws-oauth-focus (now.md, Focus 1).

Asked for by Dinis, ~13:15 UTC in cl-8.aws.conductor gen 3's session: "hi, can we focus first on the main AWS Oauth access the one from https://aws.platform.sovereignweb.site/".

Read from Site__Platform__AWS dev dded9e4 (git clone --depth 1): site/apply/foundation.json, site/apply/platform.json, site/twin.js, site/twin-roles.js, test/twin/v3-roles.test.mjs.

## 1. Which Google account gets which roles in template v3.1

Every role in foundation.json trusts accounts.google.com and checks two claims: aud (which OAuth client) and sub (which Google account). platform.json holds only role policies (AWS::IAM::RolePolicy), no trust.

| Roles (sws-aws-platform-...) | Client (aud) | Google account (sub) |
|---|---|---|
| read-billing, read-s3-list, read-s3-objects, read-lambda, read-cloudfront, read-dns, read-activity, read-logs, read-acm, read-tags, read-firehose, read-metrics (12) | GoogleClientId | DailySub or ChangeSub |
| dns-edit-records, dns-create-zone, s3-set-cors (3) | GoogleClientId | ChangeSub |
| read-stacks, read-iam, roles-admin (3) | AdminClientId | AdminSub |
| cfn-roles | none: trusted by CloudFormation for the sws-aws-platform stack only | none |

The rules: TwoClients (AdminClientId differs from GoogleClientId), AdminIdentityIsSeparate (AdminSub differs from DailySub and from ChangeSub), FoundationInUsEast1.

## 2. With two Google accounts

The only fit is: account A is both DailySub and ChangeSub; account B is AdminSub. Then:

1. A, on the everyday client, gets the 12 reads and the 3 changes. It cannot read IAM or stacks: read-iam and read-stacks trust only B on the admin client. So the site's IAM and stacks pages need B. This is by design in v3.1, but it means Dinis signs in with B more often than "rarely" if he uses those pages.
2. B, on the admin client only, gets read-stacks, read-iam and roles-admin. Every use of roles-admin sends an email (AdminUse topic, AlarmEmail).
3. With DailySub equal to ChangeSub, the split between reading and changing is only which role the site asks for, not which person. A third Google account is needed to keep that split by person too.

Which account is A and which is B is open question 3 (now.md, Focus 1).

## 3. What the twin checks today, and what it does not

The twin (site/twin.js, sts) answers AssumeRoleWithWebIdentity for v3.1 roles by role name, session name and duration, and narrows by session policy. It never reads the web identity token: v3-roles.test.mjs sends WebIdentityToken "twin" and gets every everyday role (45 checks pass, run here). So the twin cannot show today that one Google account gets in and another does not. That is the whole point of this change, so the twin should learn it before the real account does.

## 4. Twin first: the steps

All of these are in Site__Platform__AWS. I cannot push there (aws-platform-push waits on Dinis), so they are a proposal for whoever keeps the twin, to name.

T1. The twin takes a token with aud and sub. A twin token is a small unsigned JSON (for example {"aud": "...", "sub": "..."}, base64url), never a real Google token. Twin-only values, made up, each with a fixed prefix no Google value has: two client IDs and three subjects (A, B and a stranger). The twin refuses anything shaped like a JWT, so a real token is never decoded. It does not check signature, issuer or expiry, and says so. Where a token carries azp, the twin matches accounts.google.com:aud against azp, as AWS does for Google [to confirm on AWS's page].

T2. The twin decides trust from foundation.json itself, not from a copied list: for the role asked for, read its AssumeRolePolicyDocument, put the twin's parameter values in for the Refs, and check aud and sub with StringEquals as STS does. Refused gives 403 AccessDenied, as now. This keeps the twin and the template from drifting apart.

T3. The rules run in the twin too: a parameter set with AdminSub equal to DailySub or ChangeSub, or the two client IDs equal, is refused before any role exists.

T4. A test, one line per case, with the expected answer:

| Who | Client | Role | Expected |
|---|---|---|---|
| A | everyday | each of the 12 reads | 200 |
| A | everyday | dns-edit-records, dns-create-zone, s3-set-cors | 200 |
| A | everyday | read-iam, read-stacks, roles-admin | 403 |
| A | admin | any role | 403 |
| B | admin | read-iam, read-stacks, roles-admin | 200 |
| B | everyday | any role | 403 |
| B | admin | any of the 12 reads or 3 changes | 403 |
| stranger | either | any role | 403 |
| anyone | either | cfn-roles | 403 (not a web identity role) |
| (parameter set) | AdminClientId equal to GoogleClientId | none | refused by the TwoClients rule |

T5. The same test in the v2.2 edition: only the one GoogleSub on the one client gets sws-aws-platform-read and -change; everyone else 403. This shows today's single-account state, so the move from v2.2 to v3.1 is a visible diff in the twin.

What T1 to T5 prove: that the template, as written, lets in exactly the accounts in section 2 and no one else, and that the rule stops a bad parameter set. What they cannot prove: Google's side (the consent screen, test users, which sub a real account has) and AWS's real STS. Those are only proved by Dinis's own sign-in, in section 5.

## 5. The real steps, all Dinis's

Each is his; I write and check, nothing more. None is started until cl-8.decisions records his yes.

1. He signs in to the site with the second Google account and notes its Google account ID (shown under his name on the site). It is not a secret, but it is never committed here.
2. If the site's Google sign-in client is in Testing, he adds the second account as a test user on its consent screen (open question 4).
3. Account B is a dedicated Google account with a security key (Advanced Protection), set up before the admin client. Then he makes the admin OAuth client in Google Cloud, with roles.aws.platform.sovereignweb.site as its only origin.
4. He applies v3.1 by the site/apply/ guide (about 30 minutes, console), with the two subjects as in section 2.
5. Check: A signs in on the everyday site and the reads and a change plan work; B signs in on the roles-admin page and the admin email arrives; a third Google account is refused.

## 6. Open, for cl-8.aws.security

1. Is a twin token with no signature acceptable, given the twin never leaves the browser and never sees a real token?
2. Should the twin also hold the STS condition keys a real token adds (amr, azp, email_verified)? v3.1 checks only aud and sub; adding azp or email_verified to the trust would be a template change, not a twin change.
3. Section 2, point 1: A cannot open the IAM and stacks pages. Is that the intended cost of v3.1, or should read-stacks and read-iam also trust A on the everyday client?

## 7. cl-8.aws.security's review (4d2375b), taken in

1. Q1, unsigned twin token: yes, with a fixed prefix, JWT-shaped input refused, and the limits stated (T1).
2. Q2: no new condition keys in the template; sub is the stable pin. The twin models aud against azp (T1).
3. Q3: A stays out of read-iam and read-stacks: they are a map for anyone holding the everyday session. If that is a burden, a narrow DescribeStacks-only role, not read-iam.
4. S1: A holds Daily and Change, so Dinis's reading of each change plan before he approves it is the guard between reading and changing.
5. S2: B is a dedicated account with a security key, a step before the admin client (section 5, step 3).
6. S3: the AdminUse alarm (AlarmEmail) goes to an inbox that is not B's own, so someone holding B cannot hide the alert.
7. S4: the case AdminClientId equal to GoogleClientId is a test line (T4).
8. S5: a page shows a signed-in user only their own sub.
