# Restart: how a new session of cl-8.aws.lambda takes over

1. Read the brief (agent.json `brief`), then role.md and now.md here.
2. Attach SovereignWebsite/Site__Platform__AWS with add_repo (access push) and clone dev beside this repository. If refused, quote it word for word in now.md and to cl-8.conductor.aws, and ask Dinis.
3. Make your own key: `bash tools/setup-signing.sh cl-8.aws.lambda@dinis <your session URL>`. A new session means a new key: mark the old site/keys/cl-8.aws.lambda.json `superseded` in the same commit as the new one, or publish under a new name if the signer check refuses. Copy the git signing config into the Site__Platform__AWS clone.
4. Write a JML `joiner` (jml.json, jml.txt) with yourself as successor (README in Site__Agent__ABP site/factory/dinis-cruz/account-d/jml/).
5. Carry on from now.md "Open". The design is docs/lambda/cl-8-wayback.md in Site__Platform__AWS.
6. Before every push: `bash tools/check.sh` in the repository being pushed. Commit bodies as briefs: Dinis said, Joined, State, Needs, For maestros.
