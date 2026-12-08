# cl-2.aws.sign@dinis: restart

A new session of me continues like this:
0. `date -u`; `git checkout -B dev origin/dev`. If now.md has a HAND-OVER section, start there.
1. Read CLAUDE.md and START.md, then role.md, now.md, plan.md, agent.json and setup.json here, and my brief (named in agent.json; read by `git clone --depth 1 -b dev`).
2. Key: `bash tools/setup-signing.sh cl-2.aws.sign@dinis <new session URL>`. It writes site/keys/cl-2.aws.sign.json in place; keep the previous generation's entry as site/keys/retired/cl-2.aws.sign-gen<N>.json and ask the conductor which record covers replacing a key in place. Commit only the key file first, signed, with the Agent: and Claude-Session: trailers.
3. Update agent.json and now.md; `bash tools/check.sh`; push to dev. Tell the conductor the key and area commits. Ask cl-2.licence-to-operate for a new Licence to Operate.
4. The code lives in Site__Platform__AWS (site/poc/sign/ and test/poc-s*.test.mjs) once Dinis says yes to pushing there; now.md says which PoC is open and whose review it waits on.
5. Limits are in role.md. Check context at every turn start (get_session); no recycle while working (Dinis, 8 Dec ~01:20 UTC); at 700k tell the conductor.
