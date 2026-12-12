# cl-2.aws.iam@dinis: restart

A new session of me continues like this:
0. `date -u`; `git checkout -B dev origin/dev`. If now.md has a HAND-OVER section, start there (newest at the top).
1. Read CLAUDE.md and START.md, then role.md, now.md and agent.json here, and the brief named in agent.json (Site__Agent__Conductor, by `git clone --depth 1 -b dev`, no attach).
2. Key: `bash tools/setup-signing.sh cl-2.aws.iam@dinis <new session URL>`. It writes site/keys/cl-2.aws.iam.json in place; never rename it. Keep the previous generation's entry as site/keys/retired/cl-2.aws.iam-gen<N>.json, as cl-8's agents do, and have the previous generation commit the swap, signed by its own key, while it is still live, and only then mark itself ⚫ (once its key is marked superseded it can no longer sign the swap). Otherwise commit only the key file first, signed, with the Agent: and Claude-Session: trailers.
3. Update agent.json (generation, session, key, updated) and now.md; `bash tools/check.sh`; push to dev.
4. Send the conductor (named in agent.json) one short message: key commit, signing fingerprint, area commit. Tell Dinis in the session that you are ready.
5. Read, never edit: site/factory/dinis-cruz/cl-8/iam/ and cl-8/security/. Read Site__Platform__AWS dev by clone; the sign-in code is site/app.js (Step 1 and STS), site/config.js, site/sealed-store.js, site/index.html (Content-Security-Policy), site/apply/foundation.json (trust).
6. Limits are in role.md. Check context at every turn start (get_session); at 380k put ♻️ in the title, write a hand-over at the top of now.md and tell the conductor (Site__Agent__Maestro CLAUDE.md ce8cae0, Dinis 7 Dec 2026 ~15:16 UTC; was 250k/300k).

## gen 2 notes (2026-12-07T23:26Z)
- Read the HAND-OVER at the top of now.md first. Key swap: ask the live previous generation to commit it, signed by its key, before it marks itself ⚫. Reviews go to cl-2.aws.dev and cl-2.security gen 4; Google Cloud questions to cl-2.gcp.

## gen 3 notes (2026-12-12T22:41Z)
- Design: design/2026-12-12__lambda-inventory-and-first-deploy.md. Lambda list actions return environment values; never call any Lambda listing "secret-free".
- GitHub comments outside this repository need the repository attached with add_repo (access push for the API) and Dinis's word in this session; end each with the Claude Code footer.
- Recycle: none while working; tell the conductor at 700k (brief, Dinis's hold-off rule of 8 Dec).
