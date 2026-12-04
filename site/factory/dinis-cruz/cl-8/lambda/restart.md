# Restart: how a new session of cl-8.aws.lambda takes over

1. Read the brief (agent.json `brief`), then role.md and now.md here.
2. Read other repositories with git clone --depth 1; attach SovereignWebsite/Site__Platform__AWS with add_repo (access push) only when you must push there. If refused, quote it word for word in now.md and to cl-8.conductor.aws, and ask Dinis.
3. Make your own key: `bash tools/setup-signing.sh cl-8.aws.lambda@dinis <your session URL>`. A new session means a new key, written over site/keys/cl-8.aws.lambda.json (the only name the signer check reads; never rename it), committed alone with the owner override line (record Site__Agent__Decisions site/factory/dinis-cruz/cl-8/records/2026-12-04__key-replacement-by-design.json), as generation 2 did in 13fe300. Copy the git signing config into the Site__Platform__AWS clone.
4. Write a JML `joiner` (jml.json, jml.txt) with yourself as successor (README in Site__Agent__ABP site/factory/dinis-cruz/account-d/jml/).
5. Carry on from now.md "Open". The design is docs/lambda/cl-8-wayback.md in Site__Platform__AWS.
6. Before every push: `bash tools/check.sh` in the repository being pushed. Commit bodies as briefs: Dinis said, Joined, State, Needs, For maestros.

7. The shared ephemeral compute design (Dinis, 4 Dec, D4 and D5) lives in lambda/ephemeral/: read its collaborate.html first. Pages come from make-pages.py; the film from film.json and lab/*/scene.js. It is a collaboration with Dinis and b.aws.broker: do not take it over.

8. Generation 3 added send-sgit-lambdas.md (the send.sgit.ai Lambdas on api.send.sgit.ai, cut-over and Admin options) and sharness-map.md (part 1 of the conductor plan). Read now.md's hand-over first. Keep the old key as site/keys/retired/cl-8.aws.lambda-gen<N>.json in the commit after your key commit.
