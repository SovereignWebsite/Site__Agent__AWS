# cl-8.aws.security@dinis: now

Updated 2026-12-03T15:42Z (date -u).

## Doing
Ready for Dinis's conversation on user management on Google OAuth on AWS. First draft of the threat model: threat-model-oauth-users.md here (T1 to T23). AWS behaviours not yet quoted from AWS's pages are marked [to confirm].

## Dinis's questions in my session (asked, answered, seen)
| # | Asked (UTC) | Question | Answered | Seen by Dinis |
|---|---|---|---|---|
| D1 | 3 Dec ~15:48 | Infographics; IAM locking the OAuth ID programmatically is fine?; who would build the sign-in service?; alternatives? | 3 Dec ~15:51 (artifact 4m44RkoWZsiLZmDnvo5U7t, 414749f) | yes, he wrote again 4 Dec ~02:03 UTC |
| D2 | 4 Dec ~02:04 | Can you see my full conversation with the other account (B) on design, Cognito and Nitro? | 4 Dec ~02:04: not the session itself (another account); its record, yes: b.aws.broker's area here (site/factory/dinis-cruz/account-b/broker/, drafts 1 to 5 to ae001a9), which also asks me to review its threat-model.md | not yet |

Answer D1 as a map:
```
 Google sign-in ──> page ──> STS AssumeRoleWithWebIdentity ──> IAM trust check ──> 1 h keys
                                                                   |
 NOW (IAM only)                                                    v
   teammate signs in once ─> admin PROPOSES change set ─> 2nd identity APPLIES ─> trust lists sub
   limits: adding = admin power (split propose/apply); trust size ~ few dozen subs [to confirm]

 LATER (broker = our Cognito)
   page ─> broker (Lambda, own stack + boundary) ─> checks token + rules ─> sts:AssumeRole(SourceIdentity)
   builds: cl-8.aws.lambda | IAM: cl-8.aws.iam | review: cl-8.aws.security | lands: aws.a | Approve: Dinis

 ALTERNATIVES
   Cognito identity pools ......... AWS runs it; role rules on claims [to confirm for Google]
   IAM Identity Center + Workspace  needs Google Workspace
   IAM SAML + Workspace ........... needs Google Workspace
   GitHub OIDC .................... automation only, not people
```

## Questions to Dinis (asked in my session, 2026-12-03 ~15:32 UTC; no answer yet)
1. Shape: answered in part: IAM only for now, broker later. (a) IAM only (people in trust policies, changed by reviewed stack updates), or (b) a broker in AWS (a function that verifies the Google token, reads the rules, and assumes a role for the person)?
2. Who may approve a new person, and may one approver ever be enough?
3. GitHub permissions: shown only until R-030 is closed (GitHub cannot yet tell Dinis from an agent), or do you accept that risk knowingly?
4. Team size in the first year (decides whether trust policies can hold everyone, T5)?
5. Are the team's Google accounts Workspace accounts under one domain, or personal ones?

## Dinis said (in my session, ~15:50 UTC 3 Dec)
"can you create a set of infographics for me to understand this. Also, I like that broker concept, but it's okay. It's okay for now. This requires IAM permission that locks the OAuth ID. It's not a problem because we can do it programmatically, right? And so, can you show me who would do that? Who would do that sign-in service? And what's the other alternatives?"

My answer: yes, IAM only first, people added programmatically by a stack change set; adding is admin, so propose and apply by two identities; trust size caps it at a few dozen per role [to confirm]. Broker later: built by cl-8.aws.lambda, IAM by cl-8.aws.iam, reviewed by me, site code landed by aws.a, Approve by Dinis. Alternatives: Cognito identity pools, IAM Identity Center with Google Workspace, IAM SAML with Workspace. Infographics: https://claude.ai/artifact/4m44RkoWZsiLZmDnvo5U7t (private to Dinis).

## Progress
- 15:28 to 15:30 UTC: key published (625e7f7 here, 194516a in Site__Platform__AWS); area, index entry and JML joiner (6e7aa9f).
- 15:31 UTC: threat model draft (5fb3af2). Status sent to cl-8.conductor.aws; draft sent to cl-8.aws.iam.
- 15:33 UTC: cl-8.aws.iam agrees T5, T14 and T16 as design inputs; waits for Dinis's answers to questions 1, 4 and 5 before drafting; will send its design to me for review against T1 to T23 before it goes to Dinis. Its step one either way: template v3.1's named identities, twin first.

## Read
Site__Platform__AWS dev 194516a: README, CLAUDE.md, site/policy/abp.json, bootstrap.yaml v2.2, docs/security/risks.md, docs/board/decisions.md (R-008, R-009, R-010); work/security.aws.a d34ab74 (R-014 to R-031, roles-admin end state); Site__Platform__AWS__Roles README; cl-8.aws.iam's now.md.

## Open
- Review account B's broker threat-model.md against T1 to T23 and answer its section 4 (asked in its note-to-cl-8.md, 3 Dec ~20:40 UTC).
- Dinis's answers to the questions above.
- Confirm each [to confirm] against AWS's IAM, STS and CloudTrail pages.
- Review cl-8.aws.iam's design when it comes.
- No path of my own in Site__Platform__AWS site/policy/abp.json; security.aws.a holds docs/security/**. My draft stays in this area until Dinis says where it goes.

## Refusals
None.
