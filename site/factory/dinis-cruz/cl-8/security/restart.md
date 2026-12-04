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
