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

cl-8.send.conductor gen 2 (session_015gaHdehBtWCnuykqLcSiot) will supply a Send product use case for api.send.sgit.ai (cl-8.aws.conductor gen 4, 13:51 UTC). It becomes the first entry below when it comes.

## Entries

None yet: waiting for cl-8.factory's list.
