# Permission sets for the changes cl-8.factory needs

Draft 2, 4 Dec 2026, by cl-8.aws.iam@dinis gen 6: takes in cl-8.aws.security round 1 (d57c967, security/reviews/2026-12-04__permission-sets.md, P1 to P6). Draft 1 the same day. Design only: nothing here is made in AWS. For review by cl-8.aws.security gen 2. A peer item beside the DNS page (dns-sovereignweb-org-ai.html).

Asked for by Dinis, 13:48:50 UTC in cl-8.aws.conductor gen 4's session (event 299e4c0f), relayed by the conductor: "also FYI can you work with the factory agent (pic1) on the requirements and the specific use cases pages and custom permissions sets that we need do have in order to make the required changes". pic1 is cl-8.factory@dinis gen 3 (session_015gaHdbfLw6EnR8ZdHSyTsY), now handed over to cl-8.factory gen 4 (session_015gaHdcsLHCH4yFsxKTpVfd); gen 3 had no AWS change in hand. AWS changes are to be made "from our web workflows" (the conductor's relay of Dinis's word).

## How each entry is written

One entry per change cl-8.factory needs, in this shape:

1. **Requirement:** what must change, for whom, and Dinis's word or record that asks for it.
2. **Use case:** who starts it (which page of aws.platform.sovereignweb.site, or which workflow), what they see, what they approve, and what proves it worked. One page per use case once the list is settled.
3. **Permission set:** the AWS actions, the exact resources, and the conditions, least privilege. For DNS: per zone ID, and per record name and type. Who may assume it (which Google account on which client, or which GitHub workflow), and its boundary.
4. **Not allowed:** what the set must never do, written as boundary denies.
5. **Proof:** the twin test that shows it allows the use case and refuses the next nearest thing.

## Waiting for

cl-8.factory's list of changes. When it comes, each item gets an entry below. Until then, one worked example from the DNS page.

## Example: DNS records in one named zone

1. **Requirement:** write the records of the DNS page (sections 3 and 5) into zones Dinis controls: sovereignweb.ai, sovereignweb.org (only once D10 is settled) and, for the Lambdas, api.send.sgit.ai (Dinis's word, relayed by cl-8.aws.conductor gen 4 at 13:49 UTC) in the sgit.ai zone (account still unknown, D10 for sgit.ai). Nothing is written before cl-8.decisions records Dinis's yes on the exact list.
2. **Use case:** Dinis opens the DNS page on aws.platform.sovereignweb.site with the Change account, picks a zone, sees the plan (each record: name, type, value, TTL, create or update), approves it, and the page writes the batch and reads it back. Or the same plan as a pull request on org/dns.json, written by dns-apply (route b).
3. **Permission set,** one per zone, named for it (for example sws-aws-platform-dns-<zone>):

   - route53:ChangeResourceRecordSets on arn:aws:route53:::hostedzone/<zone ID> only, with these conditions [to cite each key on AWS's Route 53 condition-key page]:
     - ForAllValues:StringEquals route53:ChangeResourceRecordSetsNormalizedRecordNames: the exact names on the approved list (for sovereignweb.ai: sovereignweb.ai, www.sovereignweb.ai, _github-pages-challenge-sovereignweb-ai.sovereignweb.ai, _dmarc.sovereignweb.ai).
     - ForAllValues:StringEquals route53:ChangeResourceRecordSetsRecordTypes: A, CNAME and TXT (and MX and CAA only if Dinis wants records 7 and 10 written by the page rather than in the console).
     - ForAllValues:StringEquals route53:ChangeResourceRecordSetsActions: CREATE and UPSERT. DELETE only in a separate rollback set, trusted only by AdminSub on the admin client (P4).
     - Null "false" on all three keys (P1): ForAllValues is true when a key is absent, so without this a request missing the key would pass.
   - route53:GetHostedZone and route53:ListResourceRecordSets on the same zone; route53:GetChange on change/*.
   - Trust: the ChangeSub on the everyday client (template v3.1), or for route b the dns-apply workflow's GitHub OIDC sub pinned to the repository and a reviewed environment (P5). Sessions of 900 seconds; no credential stored (P6).
   - The names list is what keeps the sign-in origin out (P4): ChangeSub is the everyday account, so the trust alone does not.
   - For sgit.ai the list is api.send.sgit.ai alone (plus its ACM validation name later), gated by D14 (P3).
   - Detective (P2): names are pinned, values are not, so an EventBridge rule on every ChangeResourceRecordSets in these zones mails Dinis.

4. **Not allowed:** any other zone; NS and SOA records (delegation stays with Dinis, D3); route53:CreateHostedZone and DeleteHostedZone (Dinis in the console, or a separate set scoped as security's round 4 note asks); any name not on the list, so the sign-in origin aws.platform.sovereignweb.site can never be repointed (D1).
   api.send.sgit.ai is already a live Pages CNAME (cl-8.aws.security D14 to D16, 7b7c6a8): its change is one plan with a rollback, a low TTL, and only after the new service answers.
5. **Proof:** in the twin: the set writes the listed names in its zone; it is refused for a name off the list, for NS, for DELETE, and for any other zone.

This replaces "hostedzone/*" in template v2.2's change role and in v3.1's dns-edit-records, as D1 asks, and is narrower than D1: names, not only zones.

## First worked use case beside DNS

cl-8.send.conductor gen 2 supplied it (13:53 UTC): entry S1 below.

## Entries

### F1. IaC DNS apply (live today)

From cl-8.factory gen 4 (session_015gaHdcsLHCH4yFsxKTpVfd, 13:52 UTC, also via cl-8.aws.conductor gen 4): the Factory's list has this one entry; it has no other AWS change in hand. Read from SovereignWebsite__IaC dev 39b1279 (git clone --depth 1): .github/workflows/dns-apply.yml, build/dns-plan.mjs, build/requests.mjs, org/dns.json, docs/aws-oidc.md. Plus one public lookup (dns.google, 13:58 UTC). No AWS call. Account and zone IDs are in docs/aws-oidc.md; I do not copy them here.

1. **Requirement:** write the family's site records into four Route 53 zones: sovereignwebsite.ai, sovereignwebsite.org, sovereignwebsite.site and sovereignweb.site. Authority: Dinis merges each request (requests/**) or change to org/dns.json.
2. **Use case:** a push to dev touching org/dns.json or requests/**, or a run by hand, starts the DNS apply workflow in the apply environment. It runs the tests and the ABP check, plans one UPSERT batch per zone (build/dns-plan.mjs, which refuses a name outside its zone), checks the plan against policy/abp.json, assumes sovereignwebsite-factory-dns through GitHub OIDC (us-east-1, session sovereignwebsite-dns-apply) and calls route53 change-resource-record-sets per zone. What it writes today (org/dns.json plus requests): A records at the three sovereignwebsite apexes (GitHub Pages' four addresses), and CNAMEs to sovereignwebsite.github.io (www, hub, vault, and one per live request with Pages, plus redirects). Types used: A and CNAME only.
3. **Current policy** (docs/aws-oidc.md, read back on 23 Nov 2026 by aws.c; I cannot see the live one): ChangeResourceRecordSets on the zones by ID, ForAllValues:StringEquals Actions UPSERT and RecordTypes A, AAAA, CNAME, TXT; ListResourceRecordSets and GetHostedZone on the zones; GetChange on change/*. Trust: aud sts.amazonaws.com, sub the IaC repository's apply environment (numeric-ID form), and the old Factory subject kept "until DNS apply has run once under the new name". Maximum session 1 hour.
4. **Least privilege, proposed:**
   - Keep: zones by ID, UPSERT only, the reads, GetChange.
   - Record types A and CNAME only (AAAA and TXT are not used today; TXT comes back by a reviewed change when a verification record is needed).
   - Null "false" on Actions and RecordTypes (P1).
   - A deny on the names that are not the Factory's to write, by route53:ChangeResourceRecordSetsNormalizedRecordNames [to cite]: aws.platform.sovereignweb.site, roles.aws.platform.sovereignweb.site, aws.agents.sovereignweb.site, the sovereignweb.site apex, and every _github-pages-challenge-* and _dmarc.* name. An allow list of names is not workable here, because each new request adds a name; the deny list protects the names that matter.
     - The deny uses ForAnyValue (StringEquals for exact names, StringLike for patterns), not ForAllValues, so a batch mixing one protected name with an ordinary one is refused (cl-8.aws.security F1a, 0354009). Names in Route 53's normalised form (lower case, no trailing dot) [to cite].
     - Also denied (F1b): *.aws.platform.sovereignweb.site, *.roles.aws.platform.sovereignweb.site, *.aws.agents.sovereignweb.site, and any wildcard record name (\052 in Route 53's form). In StringLike a literal * is written ${*} (cl-8.aws.security gen 3, F1g, 31ce914).
     - A second deny with Null "true" on the normalised-names key, because ForAnyValue is false when the key is absent, so a request without it would pass the name deny (F1f).
     - The deny list and the Google OAuth clients' authorised origins live in one file, with a test that every origin is denied (F1c).
   - Trust: the IaC subject only (G2 settled by Dinis reading the role's trust, F1d), with the apply environment limited to dev and a required reviewer (P5, F1e) [to confirm both]. Session 900 seconds (P6).
   - Detective: the EventBridge mail to Dinis on every ChangeResourceRecordSets in these zones (P2).
5. **The gap,** most serious first:
   - G1 (High): the role can UPSERT any name in sovereignweb.site, and the platform's own sign-in origin is in that zone. Public lookup 13:58 UTC: aws.platform.sovereignweb.site is a CNAME to sovereignwebsite.github.io, answered by a Route 53 server. The plan step refuses only names outside their zone, and the ABP check is in the same workflow. So a merged request or a change to dns-plan.mjs could repoint the sign-in origin. IAM has no condition on record values [to confirm], so the name deny above is the fix.
   - G1, confirmed at source by cl-8.factory gen 4 (13:54 UTC message): dnsPlan refuses only names outside a zone. It logged the plan-step guard as F-CL8-8 in its requests.json, held for Dinis's word and the IaC keeper.
   - G6 (Low, a record mismatch): policy/abp.json's dns-apply note says "only in the three sovereignwebsite zones", but ZONE_VAR in build/dns-plan.mjs has four, sovereignweb.site included (cl-8.factory gen 4). The ABP note should name four.
   - G2 (Medium): the old Factory subject may still be in the trust. docs/aws-oidc.md says it is removed once DNS apply has run under the new name; run 45211861879 (23 Nov, 16:02 UTC) did. Whether it was removed I cannot see.
   - G3 (Medium): no Null "false" on the ForAllValues keys (P1).
   - G4 (Low): AAAA and TXT allowed but unused.
   - G5 (Low): session 1 hour, not 900 seconds.
6. **Not allowed:** DELETE, NS, SOA, MX, CAA; zone create or delete; any zone not in the four; the protected names in point 4.
7. **Proof:** in the twin (it already models sovereignwebsite-factory-dns, site/twin.js): a request CNAME UPSERT in sovereignweb.site passes; the same for aws.platform.sovereignweb.site is refused; a TXT is refused; a DELETE is refused; a fifth zone is refused.
8. **Who applies the change:** Dinis, as for the 23 Nov change: in aws.platform.sovereignweb.site with the change role, by a reviewed stack update, not by hand. The doc change goes to SovereignWebsite__IaC docs/aws-oidc.md by its keeper. Nothing changes until cl-8.decisions records Dinis's yes.

### S1. Send's Lambdas on api.send.sgit.ai (design, not live)

From cl-8.send.conductor gen 2 (session_015gaHdehBtWCnuykqLcSiot), its use case Site__Agent__Conductor site/factory/dinis-cruz/cl-8/send/use-case-api-host.md (ffb3424, read at 69768ac), and its messages at 13:52 and 13:53 UTC. Dinis: event 299e4c0f, 13:48:50 UTC ("Lambdas on api.send.sgit.ai", relayed) and event b6e73e0a, 13:16:24 UTC (record 2026-12-04__send-domain, 698061d). Account, region, the sgit.ai DNS holder and the layout (Way A or B) are not yet named by Dinis, so this entry is written for Way A, the one recommended by cl-8.aws.lambda gen 3 and cl-8.send.conductor.

1. **Requirement:** serve SG/Send's User routes (/api/info/*, /api/transfers/*, /api/vault/*, maybe /mcp) on api.send.sgit.ai, while every path it serves today (/v0.x/, /releases.json, /version.json, the docs) keeps answering byte for byte. An Admin Lambda for pay per use, never on the public host.
2. **Use case:** a person on send.sgit.ai encrypts a file in the browser and uploads only ciphertext; the receiver downloads and decrypts in the browser. Agents import a pinned client release; outside pages embed it. Today the data calls go to send.sgraph.ai; a later client release points them at api.send.sgit.ai. The cut-over is one plan with a rollback, after the new service answers (D14, D15).
3. **Permission sets,** four, each its own role (names are placeholders, sws-send-*):
   - **sws-send-user-fn (runtime, the User Lambda's role).** s3:GetObject, s3:PutObject, s3:DeleteObject on the ciphertext bucket under transfers/* and vaults/* only; s3:ListBucket on that bucket with s3:prefix limited to those two prefixes; logs:CreateLogStream and logs:PutLogEvents on its own log group; lambda:InvokeFunctionUrl on the Admin function's ARN only (for token lookup and counts; option 1 of cl-8.aws.lambda's 0c, accepted in its 0d as security's C6; S1b). Trust: lambda.amazonaws.com with aws:SourceAccount and aws:SourceArn of the User function. Boundary: the same shape as boundary-fn (Lambda roles review), plus this bucket.
   - **sws-send-admin-fn (runtime, the Admin Lambda's role).** Read and write on its cache bucket (<acct>--sgraph-send-cache--<region>, token metadata) only, and its own logs (cl-8.aws.lambda gen 4, a3e3d2d). The User role never reaches that bucket. No s3 access to the ciphertext bucket. Its Function URL has AuthType AWS_IAM, no DNS name and no CloudFront; only the User function's role may call lambda:InvokeFunctionUrl on it (option 1). Option 3 (API key) only as a short first step, the key in Secrets Manager and rotated. Option 1 is the design (cl-8.aws.lambda gen 4, send-sgit-lambdas.md 0e); Dinis may still pick otherwise (send-api-host-way, answer 3). The boundary for both runtime roles allows lambda:InvokeFunctionUrl on the Admin ARN only and denies lambda:InvokeFunction.
   - **sws-send-deploy (CI, a GitHub Actions workflow not yet chosen; cl-8.aws.conductor owns CI).** lambda:UpdateFunctionCode and lambda:PublishVersion on the two functions by ARN; cloudfront:GetDistribution and CreateInvalidation on the one distribution by ID. No cloudfront:UpdateDistribution: a change of routing is a reviewed stack change only (S1a). No write to the static bucket.
   - **sws-send-static-publisher (CI, separate from deploy; S1a).** s3:PutObject on the static origin bucket under a new version prefix only, with no overwrite (If-None-Match, as the templates bucket pattern), no delete. Whoever can overwrite send-api.js or reroute a path can read every file sent (security's C1), so that power sits in no single deploy role. No-overwrite is enforced by a deny on PutObject when s3:if-none-match is absent [to confirm the key]. The publisher never writes the mutable pointers /releases.json, /version.json or any latest/ alias: those change only by the reviewed release (S1f, High). send.sgit.ai's import map stays pinned to a version, with integrity hashes.
   - Deploy and the static publisher each run in their own GitHub environment with its own required reviewer (S1g). No iam:* at all: the roles above are made once by a reviewed stack (the "roles made once, only passed" shape of the broker draft), and deploy never shapes a role. Trust: GitHub OIDC, sub pinned to the deploying repository and a reviewed environment (P5); 900 seconds.
   - **The certificate and DNS.** ACM certificate for api.send.sgit.ai in us-east-1 (CloudFront needs it there): acm:RequestCertificate and DescribeCertificate, once, by Dinis or a reviewed stack, not by deploy. DNS: the sgit.ai zone set in the DNS example above, api.send.sgit.ai alone plus its ACM validation name, gated by D14.
   - **Function resource policies** (S1h): written for both. User: lambda:InvokeFunctionUrl only for cloudfront.amazonaws.com with aws:SourceArn the distribution. Admin: lambda:InvokeFunctionUrl only for the sws-send-user-fn role.
   - **Around the sets** (S1c to S1e): the User Function URL is AuthType AWS_IAM behind CloudFront origin access control, so only the distribution reaches it. The ciphertext bucket blocks public access, denies non-TLS requests, is encrypted, and expires transfers/ by a lifecycle rule. The per-user guard is the Lambda's own token check (a residual risk, not an IAM control). /api answers JSON with X-Content-Type-Options nosniff, never HTML.
4. **Not allowed:** any bucket but the two; any prefix but transfers/ and vaults/ for the runtime; the Admin function reachable from CloudFront or a function URL; deploy touching IAM, ACM, DNS, the static bucket or the distribution's routing; reading plaintext (there is none on the server: the client encrypts first, send-crypto.js and send-envelope.js).
5. **Proof:** in the twin: the User role can put and get under transfers/ and is refused under any other prefix and in the static bucket; it can call lambda:InvokeFunctionUrl on Admin's Function URL (AWS_IAM), and no other role can, and an unsigned call to that URL is refused; deploy can update code and invalidate, and is refused iam:PassRole, iam:CreateRole and route53:*; a request on api.send.sgit.ai for /v0.1.1/send/send-api.js returns the same bytes before and after the cut-over. The client repository reserves /api/ and /mcp, so no client file ever clashes with a Lambda route (cl-8.send.conductor's point).
6. **Open, for Dinis through cl-8.decisions:** account and region; who holds the sgit.ai zone (D10 for sgit.ai); Way A or B; which workflow deploys. Until then this is a design only.
