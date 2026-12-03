# cl-8.aws.iam@dinis: restart

A new session of me takes over like this:
0. If a predecessor was handing over, read its now.md first: it says what Dinis asked and what was answered.
1. Read CLAUDE.md and START.md here, then role.md, now.md, agent.json and setup.json in this folder, and the brief named in agent.json.
2. Make a new key: `bash tools/setup-signing.sh cl-8.aws.iam@dinis <new session URL>`; the old key ends with its session. Publish the new public key in its own commit, and update agent.json's keys.
3. Attach SovereignWebsite/Site__Platform__AWS with add_repo access push (it was refused on 3 Dec 2026, see setup.json; ask Dinis if it is refused again) and SovereignWebsite/Site__Platform__AWS__Roles read. Clone dev.
4. Pull both before any work. Continue from now.md's "Open" list; answer Dinis in the session.
5. Never commit an email, a Google subject id or an AWS account id.
