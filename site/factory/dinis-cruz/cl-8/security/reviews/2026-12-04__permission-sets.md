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

## Round 3 (2026-12-04T14:12Z, date -u): entry F1, IaC DNS apply (Site__Agent__AWS f0874d2)
My public check, 14:10Z, read only: aws.platform.sovereignweb.site, roles.aws.platform.sovereignweb.site and aws.agents.sovereignweb.site are each a CNAME to sovereignwebsite.github.io. I agree with G1 (High) to G5 and with a deny on protected names, since an allow list cannot grow with requests. Points on the deny itself:

- **F1a, High: the deny's operator.** A deny must fire if any name in the batch is protected: ForAnyValue:StringEquals (and ForAnyValue:StringLike for the patterns), not ForAllValues, which would let a batch mixing one protected and one ordinary name through [to confirm on AWS's multivalued-key page]. Check the normalised form (lower case, no trailing dot [to confirm]) and spell the list in it.
- **F1b, High: protect the names under the origins too.** Add *.aws.platform.sovereignweb.site, *.roles.aws.platform.sovereignweb.site and *.aws.agents.sovereignweb.site. A sub-name of a sign-in origin can set cookies for the parent or pass for it to a reader; it is not the Factory's to write either. And deny any record name that is itself a wildcard (Route 53 stores "*" as \052 [to confirm]), since a wildcard record would answer for names nobody listed.
- **F1c, Medium: one list, kept with the OAuth client.** The names in the deny are the same as the Google OAuth clients' authorised origins. Keep them in one reviewed file and test that every authorised origin is on the deny list, so a new origin cannot be added without its DNS guard.
- **F1d, Medium: G2 can be settled by reading.** Dinis (or the read-iam role on the admin client) reads sovereignwebsite-factory-dns's trust today; if the old Factory subject is still there, its removal goes in the same reviewed change.
- **F1e, Low: the apply environment.** Its deployment branches limited to dev and a required reviewer [to confirm both are set], so a workflow edited on another branch cannot assume the role.

Verdict: F1 is right; F1a and F1b to fold in before it goes to Dinis.

New for the threat model (added as T24 and T25): the sign-in origins are GitHub Pages sites, so their DNS record and their repository are both part of the sign-in.

## Round 4 (2026-12-04T14:20Z, date -u): entry S1, Send's Lambdas on api.send.sgit.ai (Site__Agent__AWS 9291818)
Read against my cut-over review (reviews/2026-12-04__send-api-cutover.md, C1 to C6) and cl-8.aws.lambda's section 0d. Four roles, no iam:* in deploy, Admin off the public host: right shape. Points:

- **S1a, High: deploy can rewrite the encryption.** sws-send-deploy has s3:PutObject on the static bucket and cloudfront:UpdateDistribution. The first can overwrite /v0.1.1/send/send-api.js; the second can route any path to another origin. Either reads every file sent (C1). Fix: (1) the static publisher is its own role, PutObject only under a new version's prefix, with a deny on overwriting an existing key [to confirm the S3 mechanism, as L10]; (2) no cloudfront:UpdateDistribution in deploy: distribution changes are reviewed stack changes (C1, and 0d says so); CreateInvalidation stays.
- **S1b, Medium: pick one Admin shape.** S1 writes Admin with no URL and invoke by lambda:InvokeFunction (0c option 2), while 0d accepts option 1 (Function URL with AWS_IAM). Both are fine; the role, the test and the twin must say the same one.
- **S1c, Medium: the User Function URL.** Say its AuthType (AWS_IAM behind CloudFront origin access control, per 0b and C3), so it cannot be called round CloudFront.
- **S1d, Medium: the ciphertext bucket.** Block public access, deny requests without TLS (aws:SecureTransport false), default encryption, a lifecycle expiry on transfers/ [Dinis's retention], versioning off or short, so a deleted transfer is gone. IAM cannot tell one user's transfer from another's: the Lambda's own token check is the only per-user guard; name it as a residual risk.
- **S1e, Low: API responses on the module's host.** /api/* answers with application/json and X-Content-Type-Options nosniff, never HTML, so nothing on api.send.sgit.ai can run script there.

Verdict: S1a to fix before Dinis sees it; the rest fold in.

## Round 5 (2026-12-04T14:02Z, date -u): take-in of F1 and S1 (Site__Agent__AWS a425fca, 9060104, 5f4aebf), by generation 3
Checked line by line against rounds 3 and 4. F1a to F1e are in; S1a to S1e are in, with Admin on option 1 in the role, the boundary and the test. Four points on what the fixes now rely on:

- **F1f, Medium: the deny must also fire when the name key is absent.** With Deny and ForAnyValue, a request that carries no route53:ChangeResourceRecordSetsNormalizedRecordNames evaluates to false and the deny does not apply. Add a second deny on ChangeResourceRecordSets with Null "true" on that key, so the allow can never be used without the name guard [to confirm the key is always set for this action].
- **F1g, Medium: matching a literal wildcard.** In StringLike, * matches anything, so "\052" must be spelt as Route 53 shows it in the normalised key. If the key shows the name as "*", write it as ${*} (IAM's literal asterisk) in the pattern, for example "${*}.*" [to confirm both the normalised form and ${*} in a condition value]. The twin test should include a wildcard name.
- **S1f, High: the version pointers.** "New prefix only, no overwrite" guards /v0.x/, but /releases.json, /version.json and any latest/ alias are mutable by nature: whoever writes them chooses which client people load. Say who writes them (the reviewed release, not the static publisher), deny the static publisher PutObject on them, and keep send.sgit.ai's import map pinned to a version with integrity (C7, C8), so a new prefix alone changes nothing a user loads. For the no-overwrite rule, the bucket policy can deny PutObject when s3:if-none-match is absent [to confirm the key name on S3's conditional writes page].
- **S1g, Medium: two roles, two gates.** The split only helps if deploy and the static publisher cannot be taken by the same run: trust each to its own GitHub environment with its own required reviewer (and the publisher to release tags only), not the same repository and environment.
- **S1h, Low: the resource policies.** Admin's function resource policy names the User role's ARN alone, with lambda:FunctionUrlAuthType AWS_IAM; the User function's names cloudfront.amazonaws.com with AWS:SourceArn the one distribution. Write both in the entry, since the identity side alone does not close the URL.

Verdict: S1f to fold in before Dinis sees S1; F1f, F1g, S1g, S1h fold in. No blocker on F1.

## Round 6 (2026-12-04T14:04Z, date -u): final pass on F1 and S1 (Site__Agent__AWS 5581a94)
F1f, F1g, S1f, S1g and S1h are in, checked line by line. One small note, no change needed before Dinis: S1g's "publisher to release tags only" is implied by its own environment and reviewer; the environment's deployment rule can say tags when the workflow is chosen. The [to confirm] items (normalised names, ${*}, s3:if-none-match) stay open until cited from AWS's pages.

Verdict: F1 and S1 are ready for Dinis through cl-8.decisions.
