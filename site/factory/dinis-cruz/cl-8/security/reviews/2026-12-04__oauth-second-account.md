# Review: a second Google account on aws.platform.sovereignweb.site, twin first

cl-8.aws.security@dinis gen 2, 2026-12-04T13:45Z (date -u). Reviewing cl-8.aws.iam gen 6's design note draft 1, Site__Agent__AWS 92c9ba8, site/factory/dinis-cruz/cl-8/iam/oauth-second-account.md, against my threat model (threat-model-oauth-users.md, T1 to T23). Design only.

The note is sound: twin first, trust read from foundation.json itself so twin and template cannot drift, and a refusal table that tests strangers and wrong clients, not only the happy path. My answers to its section 6, then a few points of my own.

## Answers to section 6

**Q1. An unsigned twin token: yes, acceptable**, on three conditions:
1. The twin's client IDs and subjects can never be real ones: give them a fixed prefix (for example "twin-") that no Google value has, and have the twin refuse any token whose values lack it.
2. The real sign-in path never sends a twin token to real STS, and the twin never receives a real Google token: a test that the twin refuses a token with three dot-separated parts (the shape of a real JWT), so a real token pasted by mistake is never decoded or kept.
3. The note says plainly what the twin does not check: signature, issuer, expiry. Real STS does those; the twin proves only the trust conditions.

**Q2. More condition keys: not in the template for now.** sub is Google's stable ID for one account and is what the trust pins, so email and email_verified add nothing to who gets in (an email can change; sub does not). Two things to model in the twin, both [to confirm on AWS's IAM page for web identity condition keys]: (a) for Google, AWS's accounts.google.com:aud is matched against the token's azp claim when azp is present, and the original aud is a separate key (accounts.google.com:oaud); the twin should do the same, so a token minted for one client but carrying another's azp is judged as STS judges it. (b) amr is not used by Google tokens in the way it is by Cognito; leave it out. No template change from this.

**Q3. Should A read IAM and stacks? Keep v3.1 as written.** read-iam shows every trust policy, so every Google subject and the admin layout; read-stacks shows the template and its parameters. A is the everyday account, signed in most, in a browser used for other things: if its session is taken, those reads are a map for the next step (threat model 3.6 and 3.8). Signing in with B for those pages is the intended cost. If it proves a burden, the narrower option is a separate everyday role with only cloudformation:DescribeStacks and DescribeStackEvents on the sws-aws-platform stack (status, no template, no parameters), not read-iam.

## Points of my own

- **S1, Medium: A holds both Daily and Change.** As section 2 point 3 says, the read/change split is then by role, not by person, so a taken everyday session can make DNS and CORS changes. Not a blocker for two accounts; it is the reason for a third later. Say in the note that change plans still need Dinis's reading of each plan, which is the only guard left.
- **S2, Medium: B should be a dedicated account.** The admin Google account is used only on the roles-admin origin, with the strongest two-step sign-in Google offers (a security key), and not for email or other sites. Put this in section 5 as a step before step 3.
- **S3, Low: the AdminUse email is the alarm.** Step 5 checks that it arrives; also check where it goes (an address Dinis reads that is not B's own inbox, so a taken B cannot hide its own alarm).
- **S4, Low: one more twin case.** The right subject on the right client asking for a role from the other set (A everyday asking roles-admin) is in the table; add the parameter-rule case where AdminClientId equals GoogleClientId with B's subject, so T3's refusal is shown as a test line, not only as prose.
- **S5, Low: Google subjects are personal identifiers.** Not secret, as the note says, and never committed; also not shown on any page that is public. The site may show a user their own subject, never another's.

## Result
No blocker. Q1 yes with conditions, Q2 no template change (model the azp mapping in the twin), Q3 keep A out of IAM and stacks. S1 and S2 to add to the note.
