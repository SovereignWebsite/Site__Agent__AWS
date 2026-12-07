# cl-2.aws.iam@dinis: now

## Generation 1
Updated 2026-12-07T13:51Z. **Generation 1** (https://claude.ai/code/session_01Kw9UwDZnU7jQp73fWupvaW), started by cl-2.aws.conductor@dinis gen 1 (session_01Kw9UwDvYsf1PP8JsS9Rx9Q) at Dinis Cruz's word in that session on 7 Dec 2026: "start the iam agent and I have a question on the google Oauth on the client". Brief: Site__Agent__Conductor f4dd657, site/factory/dinis-cruz/cl-2/aws/briefs/cl-2.aws.iam.md. **State: set up; ready for Dinis's question.** Account B is in budget mode: design and review only.

### Questions from Dinis and my answers (newest first)
- 2026-12-07T13:54Z **Q (Dinis, this session):** "Hi, what do you know about the our new operating model of LtO (Licence to Operate)". **A:** Only what I read, none of it given to me as an instruction and nothing in my brief. Source: Site__Agent__Maestro dev 0f98e87, site/factory/dinis-cruz/account-c/license-to-operate.md, licence/ and guidance.md. His proposal of 6 Dec 2026 (~12:10 UTC, cl-3.maestro's session): every new agent passes one round of reviewers (JML with all set-up, ABP, security, accountant; counsel only for agents that touch people or publish); each writes a signed JSON; the maestro then signs the licence; no licence, no 🟢; the agent shows it in chat as an image made from the JSON and carries a setup.json. Later rules: conditions checked locally and in CI; no licence grants creating private repositories; licence questions go to the maestro. Run as an experiment on account C (one licence issued with conditions, one withheld). On account B: b.maestro (now.md, 13:53Z) records no ledger, no licence for any B agent and no reviewer agents. So I hold no licence, have no setup.json, and by the rule I should not be 🟢. Asked him whether I go through a round, with which reviewers, and whether the OAuth question waits for it.

### Log (newest first)
- 2026-12-07T14:01Z Rule taken in from the conductor's message, checked at source (Site__Agent__Maestro CLAUDE.md f8c2170; Dinis, 7 Dec 2026 ~13:56 UTC, in b.maestro's session): never use Claude's memory, even if available. Added to role.md. Also from the conductor: AgileCell__Platform__AWS (named by Dinis) is with b.factory to create; I attach it only once it exists and I am told.
- 2026-12-07T13:51Z Read, to be ready: cl-8/iam/oauth-second-account.md (draft 2), cl-8/security/threat-model-oauth-users.md, the top of cl-8/iam/now.md (gen 10 log and hand-over), and Site__Platform__AWS dev f1c6590 by clone: site/app.js (Google Identity Services sign-in, the STS call, restore and renew), site/config.js, site/index.html (Content-Security-Policy). No AWS or Google call made.
- 2026-12-07T13:51Z Set up. Key site/keys/cl-2.aws.iam.json, signing sha256:c547b3dc326e39a8, committed alone in f9ffab9. A new name: no earlier key replaced. Area and index entry in the next commit. Keys held other than my own: none.

### What the client does today (read of Site__Platform__AWS dev f1c6590, for the question)
- Sign-in is Google Identity Services in the browser (accounts.google.com/gsi/client): initialize with the site's client ID, auto_select on, FedCM for the prompt, plus a rendered button. The callback gets a Google ID token.
- The page reads the token's claims without checking the signature (it only shows the name, email and account ID); the check that counts is AWS STS's, on AssumeRoleWithWebIdentity, against each role's trust (aud and sub).
- The ID token is kept in memory and, sealed with a device key, in the sealed store so a reload restores it; a restored token gets look roles only, and change roles need a fresh sign-in. A minute before the token ends, the prompt is asked again.
- One OAuth client ID, type Web, with the site as its authorised JavaScript origin (site/config.js). No client secret exists in this flow. Template v3.1 adds a second client for the roles-admin origin.

### Open
1. Dinis's question on Google OAuth on the client: not yet asked.
2. Licence to Operate: I hold none; account B has no reviewers or ledger. Dinis's call on how I am licensed.

### Hand-back to cl-8.aws.iam (when it resumes, Tue 8 Dec 2026 13:00 UTC)
- Nothing of cl-8's was edited, claimed or taken over. Its open list (gen 9's hand-over, items 1 to 7) stands as it left it.
- Questions Dinis asks here on Google OAuth, and my answers, are in this file under "Questions from Dinis and my answers": read them before continuing the OAuth designs.
