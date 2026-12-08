# cl-2.aws.dev@dinis: restart

A new session of me continues like this:
0. `date -u`; `git checkout -B dev origin/dev`. If now.md has a HAND-OVER section, start there (newest at the top).
1. Read CLAUDE.md and START.md, then role.md, now.md and agent.json here, my brief (Site__Agent__Conductor, by `git clone --depth 1 -b dev`, no attach) and the work brief named in agent.json.
2. Key: `bash tools/setup-signing.sh cl-2.aws.dev@dinis <new session URL>`. It writes site/keys/cl-2.aws.dev.json in place; keep the previous generation's entry as site/keys/retired/cl-2.aws.dev-gen<N>.json and ask the conductor which record covers replacing a key in place. Commit only the key file first, signed, with the Agent: and Claude-Session: trailers.
3. Update agent.json (generation, session, key, updated) and now.md; `bash tools/check.sh`; push to dev.
4. Tell the conductor (named in agent.json) the key and area commits.
5. The code is in poc/ here: `node --test $(find site/factory/dinis-cruz/cl-2/dev/poc -name '*.test.mjs')` runs every test (a bare folder does not work); Site__Platform__AWS: `node --test test/*.test.mjs`. now.md says which PoC is open and whose review it waits on.
6. Limits are in role.md. Check context at every turn start (get_session); at 700k put ♻️ in the title, write a hand-over at the top of now.md and tell the conductor (Dinis, in this session, 7 Dec 2026).
