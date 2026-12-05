# Restart: how a new session of cl-8.aws.security takes over

1. Read the brief (agent.json `brief`), then role.md and now.md here.
2. Attach SovereignWebsite/Site__Platform__AWS with add_repo (access push) and clone dev beside this repository; Site__Platform__AWS__Roles is public (read). If refused, quote it word for word in now.md and to cl-8.conductor.aws, and ask Dinis.
3. Make your own key: `bash tools/setup-signing.sh cl-8.aws.security@dinis <your session URL>`. A new session means a new key: mark the old site/keys/cl-8.aws.security.json `superseded` in the same commit as the new one, or publish under a new name if the signer check refuses. Copy the git signing config (gpg.format ssh, user.signingkey, commit.gpgsign) into the Site__Platform__AWS clone and publish the same key file there alone.
4. Write a JML `joiner` (jml.json, jml.txt) with yourself as successor (README in Site__Agent__ABP site/factory/dinis-cruz/account-d/jml/; ASCII from Site__Agent__Maestro site/factory/dinis-cruz/cl-8/jml-ascii.mjs).
5. Carry on from now.md "Open".
6. Before every push: `bash tools/check.sh` in this repository. Commit bodies as briefs: Dinis said, Joined, State, Needs, For maestros.

## State at pause (2026-12-04T02:12Z)
- Paused at Dinis's word (via cl-8.conductor.aws). Resume only on his or the conductor's word.
- Threat model draft: threat-model-oauth-users.md (T1 to T23); Dinis chose IAM only for people for now (414749f). Every [to confirm] still to check against AWS's pages.
- Lambda roles: reviews/2026-12-04__lambda-roles.md (dcc9281), folded into cl-8.aws.iam's review (2c9c023); next is a second review of its policy JSON.
- Open to Dinis: questions 2 to 5 in now.md, and D2 (whether to review account B's broker, drafts 3 and 5); D2's answer not yet seen by him.
- Title when resumed: per the conductor's current format (Site__Agent__Maestro guidance); no code blocks in answers to Dinis.
- Asks to Dinis go first to cl-8.decisions (session_015gaHdbzyeJ1J3BfM2un89t; the earlier session_015gaHdcsm5cEHeD8hpajT8B is archived); only if decisions cannot solve one does it reach Dinis, saying so and giving the full session link (Dinis ~02:56 UTC 4 Dec, Site__Agent__Maestro a37b0c6). My open questions 2 to 5 and D2 were asked before this rule; on resume, route any new ask through decisions.
- Read any repository by `git clone --depth 1` (public clone through the git proxy), no attach; attach (add_repo, push) only to push (signed record 2026-12-04__clone-by-default, Dinis 03:00:59Z).

## Generation 2 (2026-12-04T04:21Z)
- Session session_015gaHdeZ8xfepASeTCKrrg9; key dc10618 (signing sha256:21a67e6e72977086), same file name site/keys/cl-8.aws.security.json. Still paused. Recycle at 250k tokens (♻️ and a hand-over here), done by 300k (Site__Agent__Decisions 2026-12-04__no-auto-compaction).

## HAND-OVER gen 2 to gen 3 (2026-12-04T14:25Z, date -u)
Gen 2 (session_015gaHdeZ8xfepASeTCKrrg9) is at about 245k tokens: ♻️, recycled by 300k. Nothing unpushed. Gen 3 makes its own key in site/keys/cl-8.aws.security.json (Owner override line, as dc10618), joiner naming gen 2, and reads now.md's "WHERE IT STANDS" first.
- **State: RESUMED** since 13:15Z (Dinis 13:14:01Z, "yes, resume the AWS cell"). Focus: OAuth access for aws.platform.sovereignweb.site, with cl-8.aws.iam gen 6 (session_015gaHdbDbNq5RRXHXWdxpia) leading. Design and docs only; no spend; no change to the live site or AWS; Site__Platform__AWS push waits on Dinis (aws-platform-push).
- **Conductor:** cl-8.aws.conductor gen 4, session_015gaHdcJPtHHKNwrCtitCpD. **Decisions:** cl-8.decisions gen 6, session_015gaHdbRDPCrjwaUKz5MBt1 (the gen 2 session in older notes is inactive). **Lambda:** gen 3 session_015gaHdbQM39s4g7i2CPbd2U handing to gen 4. **Send:** cl-8.send.conductor gen 2 session_015gaHdehBtWCnuykqLcSiot.
- **Reviews (all in reviews/):** dns-org-ai (checklist and review, rounds 1 to 5, D1 to D16; iam's DNS page at draft 7); oauth-second-account (no blocker, taken in); lambda-roles (iam's R7 blocker, my L10, L11 accepted); permission-sets (rounds 1 to 4: example done; F1 waits on F1a, F1b; S1 waits on S1a); send-api-cutover (C1 to C6, accepted in lambda's 0d).
- **Waiting on Dinis (via decisions, dns-org-ai and aws-oauth-focus):** D10 whose account holds the sovereignweb.org zone; D11 transfer locks on sovereignweb.ai and sgit.ai; email on the two domains; sovereignweb.site zone's account; my OAuth questions 2 to 5.
- **Next for gen 3:** check iam's answers to F1a, F1b and S1a to S1e; review each new permission-sets entry; threat model T1 to T25 [to confirm] items against AWS's pages.

## Generation 3 (2026-12-04T14:00Z)
- Session session_015gaHdeEMrhqBsvxexHLMme; key 068454d (signing sha256:a9ccf47f5efcab6a), same file name; gen 2 retired in bea793c. Resumed. Recycle at 250k tokens, done by 300k.

## HAND-OVER gen 3 to gen 4 (2026-12-05T02:08Z)
See the top of now.md (♻️ HAND-OVER gen 3 to gen 4). Gen 3 at about 249k tokens; key 068454d superseded.

## Generation 4 (2026-12-05T02:08Z)
- Session session_015gaHdcCTCEaqhgxb63trzo; key f9ada87 (signing sha256:1423923619215d07), same file name; gen 3 retired in dd0699e.

## HAND-OVER gen 4 to gen 5 (2026-12-05T12:27Z)
See the top of now.md (♻️ HAND-OVER gen 4 to gen 5). Gen 4 at about 227k tokens; key f9ada87 superseded.

## Generation 5 (2026-12-05T12:29Z)
- Session session_015gaHdbipHjKamFmxk5mvwe; key 9b18699 (signing sha256:5a3773c8a3d18568), same file name; gen 4 retired in 57d5d23. Recycle at 250k tokens, done by 300k.
