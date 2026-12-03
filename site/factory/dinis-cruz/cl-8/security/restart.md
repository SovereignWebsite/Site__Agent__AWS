# Restart: how a new session of cl-8.aws.security takes over

1. Read the brief (agent.json `brief`), then role.md and now.md here.
2. Attach SovereignWebsite/Site__Platform__AWS with add_repo (access push) and clone dev beside this repository; Site__Platform__AWS__Roles is public (read). If refused, quote it word for word in now.md and to cl-8.conductor.aws, and ask Dinis.
3. Make your own key: `bash tools/setup-signing.sh cl-8.aws.security@dinis <your session URL>`. A new session means a new key: mark the old site/keys/cl-8.aws.security.json `superseded` in the same commit as the new one, or publish under a new name if the signer check refuses. Copy the git signing config (gpg.format ssh, user.signingkey, commit.gpgsign) into the Site__Platform__AWS clone and publish the same key file there alone.
4. Write a JML `joiner` (jml.json, jml.txt) with yourself as successor (README in Site__Agent__ABP site/factory/dinis-cruz/account-d/jml/; ASCII from Site__Agent__Maestro site/factory/dinis-cruz/cl-8/jml-ascii.mjs).
5. Carry on from now.md "Open".
6. Before every push: `bash tools/check.sh` in this repository. Commit bodies as briefs: Dinis said, Joined, State, Needs, For maestros.
