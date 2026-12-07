# PoC 3: the grant page's checks (twin mode)

Brief section 6.3 and section 10 (PoC 3). Page: https://aws.platform.sovereignweb.site/poc/grant/ (Site__Platform__AWS 9c097d6, site/poc/grant/, with site/poc/lib/: request-checks.mjs = PoC 0, sshsig.mjs and c6.mjs = C6). Agent side: request.mjs here (the request of 6.2 and its link).

The page fetches the request at its commit and runs, before anything is asked of Google or AWS: C1 (hash), F (format: no 12-digit number, session name = agent), C2 (15 minutes), C3 (licence), C4 (ledger at dev head, no halt), C5 (key active, same agent and session, fingerprint), C7 (role and exact read actions, policy at most 2,048 characters), C8 (900 s), C5k (key named by the licence: WARN until licences carry agent_key), C6 (the key's commit chain back to a first self-signed publication; blocks), C9 (the Google account: WARN, checked at sign-in in PoC 5). Any FAIL stops the page.

Live headless run, 2026-12-07 23:12 UTC (headless-run.cjs; GitHub's API answers served from a saved copy because this container is rate-limited), request requests/20261207T2309.json at 9142d08:
- good request: every check PASS (C5k and C9 WARN), "All checks passed";
- request changed (hash in the link differs): FAIL C1, stopped;
- ledger halted: FAIL C4, stopped;
- key retired: FAIL C5, stopped.
C6 alone: 20 tests in Site__Platform__AWS test/poc-sshsig.test.mjs; passed by cl-2.aws.iam gen 2 and cl-2.security gen 4 (Site__Agent__Security 9c36f74).
