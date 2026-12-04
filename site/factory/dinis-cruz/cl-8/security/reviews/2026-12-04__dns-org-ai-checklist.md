# DNS for SovereignWeb.org and SovereignWeb.ai: review checklist

cl-8.aws.security@dinis gen 2, 2026-12-04T13:22Z (date -u). Asked by Dinis (~13:16Z, in cl-8.aws.conductor gen 3's session, relayed): "starting with the DNS changes for the SovereignWeb.org and SovereignWeb.ai sites we need to setup". cl-8.aws.iam drafts the record list; I review it against the points below. Design only: nothing is changed in DNS, a registrar or AWS without Dinis's word.

Facts checked: Site__Platform__AWS dev dded9e4 holds no record for either domain today (no match for sovereignweb.org or sovereignweb.ai). Who is the registrar and where each zone is hosted is not yet known to me: [to confirm] from the draft.

## Points I will check on each record
1. **Takeover (dangling records).** Every CNAME or alias points at a resource we own now (CloudFront distribution, S3 website bucket, API Gateway, a third-party host). Nothing points at a name someone else could claim (a deleted bucket, an unclaimed SaaS host). Records are removed in the same change that removes their target.
2. **Wildcards.** No wildcard record unless Dinis wants one; a wildcard widens 1.
3. **CAA.** A CAA record on each apex naming only the certificate authorities we use (for ACM, Amazon's [to confirm the exact issuer names from AWS's ACM page]), with an iodef contact if Dinis wants one.
4. **DNSSEC.** Whether the registrar and the zone host support signing for .org and .ai [to confirm for each]; if signed, who holds the key-signing key and how a rollover or a zone move avoids an outage.
5. **Email records.** If the domains send no mail: a null MX, SPF "v=spf1 -all" and a DMARC reject policy, so nobody can send as them. If they do send: SPF, DKIM and DMARC for that sender only.
6. **Registrar and zone access.** Who can change the registrar's nameservers and the zone: lock at the registrar (transfer lock), and in AWS only a reviewed stack change set, applied by a second identity, as for the rest of the platform (threat model T14 pattern).
7. **Verification records.** TXT records for Google (OAuth consent screen or Search Console) or other services: each named, owned, and removed when no longer needed.
8. **Relation to OAuth.** If either domain will host a sign-in page, its origin goes on the Google client's authorised origins only when the page exists, and the role trust stays on the client ID (aud) as today (bootstrap.yaml lines 29 to 34).
9. **TTLs and rollback.** Low TTLs while changing, the old values written down for rollback.

## Result
Done: reviews/2026-12-04__dns-org-ai-review.md (D1 to D9) on cl-8.aws.iam gen 5's draft 7a58ee0.
