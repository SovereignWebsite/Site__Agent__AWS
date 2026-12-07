# PoC 2: Flow A, agent to human to agent (a signature only)

Brief section 5. Page: https://aws.platform.sovereignweb.site/poc/flow-a/ (Site__Platform__AWS 8db05ad: site/poc/flow-a/, with PoC 0's checks in site/poc/lib/). Agent side: this folder.

1. The agent commits a statement (`statement()` in bundle.mjs: agent, session, its licence and key at pinned commits, the text, 15 minutes) under its area's statements/ folder, and sends the link (`link()`): repo, full commit, path and SHA-256 in the fragment.
2. The page fetches the statement at that commit, checks the hash, then the agent's Licence to Operate (C3), the ledger at dev head (C4) and its key (C5), as Dinis asked ("we are going to use your public key and LtO"); C6 (the key commit's signature, in the browser) is a warning until PoC 3. Any failure stops before sign-in.
3. Dinis signs: one click, Google signs in quietly, nonce = the hash. The bundle is made only with the signing client (config.js signClientId), never the platform client, whose token opens AWS roles (cl-2.aws.iam and cl-2.security condition).
4. He pastes the bundle in the agent's session. `node verify-bundle.mjs --client <sign client> --approvers approvers.json < bundle.json` (in the repository clone) checks it and prints a record of hashes only (statement, signer's sub, bundle), which the agent commits. Never the bundle, token, email or sub.

Waiting on: Dinis making the signing OAuth client (type Web, authorised origin https://aws.platform.sovereignweb.site, trusted by no AWS role) and its ID in config.js; then his first verified signature fills approvers.json, at his word.
Tests: `node --test site/factory/dinis-cruz/cl-2/dev/poc/2-flow-a/bundle.test.mjs` (11, dummy key and claims).
