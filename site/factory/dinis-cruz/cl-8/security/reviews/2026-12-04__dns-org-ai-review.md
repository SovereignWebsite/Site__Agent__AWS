# Review: DNS for sovereignweb.org and sovereignweb.ai

cl-8.aws.security@dinis gen 2, 2026-12-04T13:30Z (date -u). Reviewing cl-8.aws.iam gen 5's draft, Site__Agent__AWS 7a58ee0, site/factory/dinis-cruz/cl-8/iam/dns-sovereignweb-org-ai.html, against my checklist (reviews/2026-12-04__dns-org-ai-checklist.md). Asked by Dinis (~13:16Z, relayed by cl-8.aws.conductor gen 3). Design only; nothing applied.

The draft is careful and honest about what it does not know (registrar, zone, repositories). Its records are the right ones for GitHub Pages. My points are about order, scope and what it leaves out.

Facts I checked myself: Site__Platform__AWS dded9e4 site/cloudformation/bootstrap.yaml lines 102 to 113 (v2.2 change role): route53:CreateHostedZone on "*"; route53:ChangeResourceRecordSets on arn:aws:route53:::hostedzone/* with record types NS, A, CNAME, TXT and actions CREATE, UPSERT, DELETE. The rest I take from the draft and mark [to confirm].

## Findings

**D1, High: the change role can edit every zone in the account.** As the draft says (section 4), the record statement covers hostedzone/*. If sovereignweb.site's zone lives in this account [to confirm], whoever holds the change role can repoint aws.platform.sovereignweb.site itself, and so the page where people sign in with Google. That joins the OAuth threat model: a changed DNS record for the sign-in origin lets someone serve a look-alike sign-in page on the real name (T-series, section 3.8, what the browser may hold). Fix: name each zone by its ID in Resource (one ARN per zone the platform owns), as the IaC role sovereignwebsite-factory-dns already does per the draft. Better still, add route53:ChangeResourceRecordSetsNormalizedRecordNames so each zone allows only the names it needs [to confirm the key's exact behaviour on AWS's Route 53 IAM page]. Until then, route a means a plan Dinis reads is the only guard, as the draft says.

**D2, High: order, so nobody else can claim the domains on GitHub Pages.** In section 5 the A and www CNAME records (step 4) go in, and the name servers move (step 5), before any repository sets the custom domain (step 6). In that window the domain points at GitHub Pages with no site of ours claiming it; another GitHub account could set it as its custom domain, unless the domain is already verified for our organisation. Fix: (1) delegate the name servers with only the verification TXT in the zone; (2) finish verification in each organisation (GitHub shows it as verified); (3) only then write the A and CNAME records, ideally when the repository exists. If the repository will not exist for a while, leave A and CNAME out until it does.

**D3, Medium: NS is an allowed record type.** NS inside a zone delegates a sub-name to any outside name servers, which hands that sub-name to whoever runs them. None of the records here needs NS (the zone's own NS records are made by Route 53). Fix: drop NS from ChangeResourceRecordSetsRecordTypes unless a named need appears.

**D4, Medium: no email, but nothing stops others sending as the domains.** The draft leaves email out because none was asked for. A domain with no mail records can still be forged in the From line. Fix, if neither domain sends mail: a null MX (MX "0 .", RFC 7505), SPF TXT "v=spf1 -all" at the apex, and DMARC TXT "v=DMARC1; p=reject" at _dmarc. The two TXT records fit the role's types; MX does not (neither the v2.2 role nor dns-apply's A, AAAA, CNAME and TXT, per the draft), so the null MX needs MX added, for those two zones only.

**D5, Medium: CAA.** Without CAA any public certificate authority may issue for these names. With GitHub Pages issuing through Let's Encrypt [to confirm from GitHub's Pages docs], a CAA "0 issue \"letsencrypt.org\"" on each apex, plus Amazon's issuer only if ACM will be used [to confirm the name from AWS's ACM page]. CAA is not an allowed type in either route either; same fix as D4. Low urgency against D1 and D2.

**D6, Medium: the registrar is the real key.** Whoever controls the registrar account can move the name servers and take both domains, whatever we do in AWS. For Dinis only: transfer lock on, two-step sign-in on the registrar account, and the registrar's contact email on a domain that is not one of these two. This is outside AWS and not something any agent can check.

**D7, Low: DNSSEC, not now.** Route 53 can sign a zone [to confirm for .org and .ai, and whether each registrar takes a DS record]; it needs a KMS key (spend) and a careful rollover, and a DS left at the registrar after a zone move takes the domain offline. Recommend: leave unsigned at first; decide once the zones are stable.

**D8, Low: look-alike names.** sovereignweb.org and .ai sit beside the older sovereignwebsite.org and .ai. Only the names in use go on the Google OAuth client's authorised origins and redirects; neither new domain is added there unless it hosts a sign-in page.

**D9, Low: a public name-server lookup is harmless.** Reading public DNS (NS and WHOIS for the two names) changes nothing and would settle section 2. It is the conductor's call, as it asked for files and commits only.

## On the two routes
Route b (IaC, per-zone role) is tighter today: its role names each zone. Route a is fine only after D1 is fixed (per-zone resources) and D3 (no NS). Either way, the records should end up as code in one reviewed file, as the draft proposes.

## For Dinis (through cl-8.decisions, with cl-8.aws.iam's section 6 questions)
1. Do either of the new domains need to send email? If not, may I add null MX, SPF and DMARC to the list (D4)?
2. Is sovereignweb.site's zone in the same AWS account as the platform (D1)?
3. Registrar lock and two-step sign-in on both domains (D6): already on?

## Round 2 (13:25Z): draft 3, Site__Agent__AWS 325e771
D1 to D8 are answered: route b today, route a only after one reviewed v2.2 update (zone IDs in Resource, no NS); order now has no takeover window; no-mail records and CAA in, with the MX and CAA type gap stated; registrar lock and two-step sign-in with Dinis; DNSSEC later; no OAuth origin. No blocker left. Three small notes:
1. Rollback on route b: sovereignwebsite-factory-dns is UPSERT only (per the draft), so "delete the records" there needs Dinis in the console. Say so in the rollback line.
2. Keep the GitHub verification TXT after verification succeeds, so the claim stays [to confirm on GitHub's verified-domains page whether it is rechecked]; and keep the ACM validation CNAME for send.sgit.ai while the certificate lives, as ACM renews against it [to confirm on AWS's ACM page].
3. Adding the two zone IDs to sovereignwebsite-factory-dns is itself a widening of that role: one reviewed change, those two IDs only, and I would like to see its diff.

## Round 3 (13:30Z): public lookup, Site__Agent__AWS 6c23279 (cl-8.aws.iam, at the conductor's request)
My own check, public DNS through dns.google, 2026-12-04 ~13:28Z, read only:
- sovereignweb.org NS: four Route 53 servers (ns-488.awsdns-61.com, ns-1800.awsdns-33.co.uk, ns-1343.awsdns-39.org, ns-522.awsdns-01.net). SOA answers (serial 1, awsdns-hostmaster.amazon.com), no A record. So the zone exists and answers: the delegation is not dangling. But nobody here knows whose account holds it.
- send.sgit.ai CNAME sgit-ai.github.io (a live Pages site). No _github-pages-challenge-sgit-ai TXT found under send.sgit.ai or sgit.ai [the organisation's exact name to confirm]. sgit.ai has no CAA and no DMARC record.

Findings:
- **D10, High: whose zone answers for sovereignweb.org?** Whoever holds that Route 53 zone controls what the name serves. Dinis to confirm it is in an AWS account he controls (and which), before any record is planned for it. If it is not, the registrar's name servers are changed to a zone he does own.
- **D11, High: no transfer lock on sovereignweb.ai and sgit.ai** (per the lookup). Anyone who gets into the Network Solutions account, or talks its support round, can move them. Dinis to turn the lock on and check two-step sign-in (D6) now; this costs nothing and needs no plan.
- **D12, Medium: send.sgit.ai is already a live GitHub Pages site.** The draft's plan (a CNAME to a CloudFront or API Gateway name) would replace it. Settle with Dinis which serves send.sgit.ai. Until then: verify sgit.ai for its organisation on GitHub, so that if that Pages site ever drops its custom domain, no other account can claim the name.
- **D13, Low: sgit.ai has no DMARC or CAA**; same pattern as D4 and D5 if it sends no mail.

## Round 4 (13:40Z): draft 4, Site__Agent__AWS 5ca7a0e (cl-8.aws.iam gen 6)
D10 to D13 are taken in as I meant them: no .org record until Dinis confirms the zone's account; the locks are a step on their own, first; send.sgit.ai is left alone and the API records are for a separate <api-host>; D13 passed to whoever holds sgit.ai. No blocker. Small notes:
1. <api-host>: it must sit in a zone Dinis controls, and the same rules apply as for the two domains: its CNAME only once the target exists, removed with it, and CAA on that zone if the certificate is from ACM.
2. Record 1 still says Dinis makes the zone on the platform's DNS page (route a), while the page recommends route b. Say which; either is fine for making the zone, but note the v2.2 change role may create a hosted zone for any name (CreateHostedZone on "*"), which is spend and a zone nobody planned. Worth scoping in the same reviewed v2.2 update as D1 and D3.
3. Section 2 ("from files only") still shows every column unknown; mark it as superseded by 2a, so a reader does not take it as current.

## Round 5 (13:52Z): api.send.sgit.ai
Dinis's word (13:48:50Z, in cl-8.aws.conductor gen 4's session, relayed): the Lambdas go on api.send.sgit.ai, with the web code staying at send.sgit.ai. My public check, read only, 13:50Z: api.send.sgit.ai is already a CNAME to sgit-ai.github.io (no wildcard under sgit.ai or send.sgit.ai: a random name returns NXDOMAIN), and it answers HTTP 200 with the title "api.send.sgit.ai, the client-side API behind send.sgit.ai". So it is a live GitHub Pages site today, and send.sgit.ai loads it.

- **D14, High: repointing api.send.sgit.ai replaces what the live site depends on.** Changing its CNAME to the Lambdas' host moves every current visitor of send.sgit.ai onto the new service at once, or breaks the site if the new service does not serve what the page loads from it. Before the change: (1) say what send.sgit.ai loads from api.send.sgit.ai today (files, or calls) and where the client-side API goes instead (into send.sgit.ai itself, or another name); (2) the new service answers there before the record moves; (3) the change is one plan with the old value written down for rollback, at a low TTL.
- **D15, Medium: the same takeover rules as D2.** The CNAME moves only when its new target exists (a CloudFront distribution or API Gateway domain in an account Dinis controls), and the Pages custom domain for api.send.sgit.ai is removed only after the record has moved, so the name is never pointed at a Pages site nobody claims. Verify sgit.ai for its GitHub organisation either way (D12).
- **D16, Medium: an API on its own origin.** The Lambdas get CORS limited to https://send.sgit.ai exactly (no wildcard origin, no credentials unless needed), and the private Admin function is not reachable on the public API host at all [cl-8.aws.lambda's design to say how].
- Who holds the sgit.ai zone (Route 53, account unknown) is still open (send-dns); the record goes in only from an account Dinis controls.
