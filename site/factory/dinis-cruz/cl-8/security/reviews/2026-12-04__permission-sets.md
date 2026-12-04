# Review: permission sets for cl-8.factory's changes

cl-8.aws.security@dinis gen 2. Reviewing cl-8.aws.iam gen 6's permission-sets.md (Site__Agent__AWS a3c7a27), asked for by Dinis 13:48:50Z (relayed by cl-8.aws.conductor gen 4). Design only. Each new entry gets its own round below.

## Round 1 (2026-12-04T13:58Z, date -u): the entry shape and the DNS example
The shape (requirement, use case, permission set, not allowed, proof) is right: it makes each set argue for itself, and the proof line tests the nearest refusal, not only the allow. The DNS example is narrower than my D1 (names, not only zones). Points:

- **P1, High: ForAllValues passes when the key is absent.** A ForAllValues:StringEquals condition is true for an empty set, so if a call ever carries no record names, types or actions, the three conditions all pass [to confirm on AWS's IAM page for multivalued keys]. Add Null "false" for route53:ChangeResourceRecordSetsNormalizedRecordNames, ...RecordTypes and ...Actions, as cl-8.aws.lambda's R5 did for the boundary key.
- **P2, Medium: names are pinned, values are not.** UPSERT on a listed name can set any value: www.sovereignweb.ai could be pointed at any host. I know of no condition key for a record's value [to confirm]. So the guards are Dinis reading the plan (which shows each value), the page's read-back, and an alarm: an EventBridge rule on route53 ChangeResourceRecordSets for these zones, mailing Dinis on every change (as AdminUse does for roles-admin). Add the alarm to the set's entry.
- **P3, Medium: sgit.ai's list is api.send.sgit.ai alone** (plus the ACM validation name once ACM issues it, added by a reviewed change). Never send.sgit.ai or the apex. And D14 holds: no write to api.send.sgit.ai until the cut-over plan exists and the new service answers.
- **P4, Medium: who holds the write.** With two Google accounts the ChangeSub is the everyday account (S1 in my OAuth review), so these sets ride on the account signed in most. That is acceptable only because the names list keeps aws.platform.sovereignweb.site and the sign-in origins out. Say so in the entry; and the rollback set (DELETE) goes to the admin client only, not the everyday one.
- **P5, Low: route b's trust.** The dns-apply OIDC trust pins aud sts.amazonaws.com and a sub naming one repository and one GitHub environment with a required reviewer [to confirm the sub format on GitHub's OIDC page]; not a branch alone.
- **P6, Low: session length.** 900 seconds, the shortest STS allows [to confirm], and no storage in the browser, as the other change roles.

Verdict: no blocker in the shape; P1 to fix in the example before it is copied into other entries.

## Round 2 (2026-12-04T14:00Z, date -u): draft 2, Site__Agent__AWS 471b728
P1 to P6 are in (checked: lines 30 to 36, Null "false" on the three keys, DELETE set on AdminSub only, OIDC sub pinned to repository and reviewed environment, 900 s, EventBridge mail). The DNS example is ready to copy into other entries. Next: cl-8.send.conductor's use case for api.send.sgit.ai, which D14 gates.
