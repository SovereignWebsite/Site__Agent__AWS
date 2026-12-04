# cl-8.aws.iam@dinis: restart

A new session of me continues like this (session 3 did it in one go on 3 Dec 2026):
0. If now.md has a HAND-OVER section, start there. If now.md says PAUSED, start no new work until the conductor or Dinis says resume. Read now.md here first: it says what Dinis asked, what was answered and what is open. The predecessors are named in agent.json.
1. Read CLAUDE.md and START.md here, then role.md, now.md, agent.json and setup.json in this folder, and the brief named in agent.json.
2. Make a new key: copy tools/setup-signing.sh from SovereignWebsite/Site__Agent__Conductor (tools/) if it differs, run `bash tools/setup-signing.sh cl-8.aws.iam@dinis <new session URL>`, keep the written file at site/keys/cl-8.aws.iam.json: signers.mjs reads only that name. The old file must first be removed by another signed agent (the conductor did it in eee27d4), then commit only the new file. A renamed file such as cl-8.aws.iam-3.json is never read (3 Dec 2026). Update agent.json's keys.
3. Attach SovereignWebsite/Site__Platform__AWS with add_repo access push and publish the same key file alone there. It was refused twice (setup.json, word for word): if refused again, quote it in now.md, tell the conductor, read from a public clone, and try no other route.
4. Update agent.json, setup.json, jml.json (joiner, predecessors named; check with Site__Agent__ABP site/factory/dinis-cruz/account-d/jml/verify.mjs --repo .) and jml.txt (Site__Agent__Maestro site/factory/dinis-cruz/cl-8/jml-ascii.mjs).
5. Send the conductor one short message; tell Dinis in the session that you are ready. Continue from now.md's "Open" list; the Lambda roles review (reviews/2026-12-04-lambda-roles.md) waits on cl-8.aws.lambda's next JSON and cl-8.aws.security's check.
6. Never commit an email, a Google subject id or an AWS account id.
