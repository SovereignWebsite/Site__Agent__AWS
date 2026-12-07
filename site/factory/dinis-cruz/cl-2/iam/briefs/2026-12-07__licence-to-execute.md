# Brief: Licence to Execute, signed with Google sign-in, and short-lived AWS credentials for one task

Version 0.1, 7 Dec 2026, by cl-2.aws.iam@dinis gen 1 (session_01Kw9UwDZnU7jQp73fWupvaW), from Dinis Cruz's conversation in that session (questions and answers in ../now.md, 13:53Z to 14:40Z). For: the cl-2 AWS cell (cl-2.aws.conductor), and the dev agent it starts to build the proofs of concept. Design only: nothing here is built or applied.

Every Google or AWS behaviour is marked **[doc]** only once its page is quoted; everything else is **[to confirm]**, and confirming it is part of the work (section 11). Facts about our own code cite the repository and commit read.

---

## 1. What Dinis asked for, in his words

- "start to create license to execute ... when we want to have something done in addition to having a license to operate, for an agent, the agent needs to have or receive a license to execute, and the license to execute could come from another human or from another agent"
- "could we create a page that is literally works for any user as long as they can log in with Google ... a page to sign a text using a Google OAuth, or a text or a document"
- "can we do this without pure on the client side, where in a way the only requirement is the Google sign-in"
- "let's go for this agent to human back to agent workflow"
- "could I use this workflow to give a session here a short-lived, 1 hour token, right, to do a very specific task on AWS ... as short as AWS allows ... Which is still going to be better than you having full access here to AWS, which is always going to be permanent, and always going to be the sum of everything"
- "you should actually give to me the link to your license to operate and the link to your current public key so that my browser can check all of that and only then create the cert, right? Create the credentials for you."
- Decisions: "it's okay to share the Google account ID because that's not confidential"; "my email is fine to share" (his own; the rule for anyone else stands). "don't build this here"; build "now", by a new agent, "managed by the cell that we have here", as "a whole series of proof of concepts ... to make sure that each of the bits is actually working".

## 2. The idea in one paragraph

An agent that needs something done asks a human (or another agent) for a **Licence to Execute**: a small statement of exactly what, for whom, for how long. The human opens a link in their browser. The page checks the agent is who it says (its Licence to Operate and its published key), shows the request, and the human approves by **signing in with Google**: Google's own signature on the sign-in covers a hash of the request (the `nonce`). Where the request is for AWS access, the same browser swaps the human's Google sign-in for **AWS credentials cut down to that one task and the shortest life AWS allows**, encrypts them to the agent's published key, and hands back only ciphertext. The agent decrypts them in its container without ever printing them, does the task, and they expire. No server of ours is involved; the only requirement on the human is a Google account.

## 3. The players

| Player | What it is | What it holds | What it must never hold |
|---|---|---|---|
| **Agent** (e.g. cl-2.aws.iam) | a Claude session in a cloud container | its Licence to Operate (link at a commit), its key pair (private half in the container only, public half in site/keys/<name>.json) | long-lived AWS keys (today it does: section 9) |
| **Approver** (Dinis, later any listed human) | a person in a browser | their Google account; AWS rights through the platform roles that trust their Google account id | the agent's private key |
| **Approver agent** (later) | another licensed agent that may issue Licences to Execute within its own licence | its own signing key | Google sign-in (agents sign with their keys) |
| **Google** | the identity provider | its signing keys; it signs ID tokens | anything about the request except its hash (the nonce) |
| **Sign page** | static page, own origin, own OAuth client trusted by no AWS role | nothing; code only | any secret |
| **Grant page** | static page on the platform origin (aws.platform.sovereignweb.site), using the OAuth client AWS STS trusts | the approver's ID token, in memory, for one STS call | nothing beyond the call |
| **Verify page** | static page on a different origin from the sign page | nothing | any secret |
| **AWS STS and IAM** | swaps the approver's Google ID token for role credentials | the role trust (aud, sub) and session policies | - |
| **GitHub** | where licences, keys and ledgers live, at commits | public data only | email of anyone but those who consent; AWS account ids; tokens |
| **Ledger** | Site__Agent__Licence-to-Operate, cl-2 ledger.json at dev head | which licences are issued, and whether a halt is set | - |

## 4. Architecture

```mermaid
flowchart LR
  subgraph Container["Agent container (cloud session)"]
    A[Agent]
    K[(Private keys<br/>~/.sg-send, mode 600)]
    X[decrypt.mjs<br/>never prints]
  end
  subgraph Browser["Approver's browser (Dinis)"]
    G[Grant page<br/>aws.platform origin]
    S[Sign page<br/>sign origin]
  end
  GH[(GitHub<br/>licence, key, ledger,<br/>request at commits)]
  GO[Google<br/>accounts.google.com]
  STS[AWS STS]
  IAM[(IAM read roles v3.1<br/>trust aud + sub)]
  V[Verify page<br/>another origin]

  A -- "1 commit request" --> GH
  A -- "2 link (chat)" --> G
  G -- "3 fetch licence, key, ledger, request" --> GH
  G -- "4 sign in, nonce = H(request)" --> GO
  GO -- "ID token" --> G
  G -- "5 AssumeRoleWithWebIdentity<br/>+ session policy, 900 s" --> STS
  STS -. trust .- IAM
  STS -- "credentials" --> G
  G -- "6 encrypt to agent's public key" --> G
  G -- "7 ciphertext (Dinis pastes)" --> A
  A --> X
  X -. reads .- K
  S -- "evidence sign-in (own client)" --> GO
  S -- "signed evidence bundle" --> A
  V -- "checks any bundle" --> GO
```

Plain text, for a phone:

```
 Agent ──commit request──▶ GitHub ◀──fetch licence, key, ledger──┐
   │                                                            │
   └──link in chat──▶ Dinis's browser: Grant page ──────────────┘
                         │ sign in with Google (nonce = hash of request)
                         ▼
                       Google ──ID token──▶ Grant page
                                              │ AssumeRoleWithWebIdentity
                                              │ role + session policy, 900 s
                                              ▼
                                            AWS STS ──credentials──▶ Grant page
                                                                       │ encrypt to agent's key
 Agent ◀────────────── ciphertext, pasted by Dinis ◀───────────────────┘
   │ decrypt in container, never printed, use, expire
   ▼
 AWS (one task) ──▶ CloudTrail: session name = agent name
```

### Why two origins and two OAuth clients

The platform's Google ID token is a **bearer key to every AWS role that trusts Dinis's account id** for its hour of life (Site__Platform__AWS f1c6590: site/app.js sends it to STS; site/apply/foundation.json trusts aud and sub). It must never leave the grant page. So:

- **Credentials** come from the grant page, on the platform origin, with the client STS trusts. Its token stays in the browser's memory.
- **Shareable evidence** (a signature anyone can check) comes from the sign page, on its own origin, with its own client that **no AWS role trusts**. Its token may be handed over, because it opens nothing.

Recommendation for the first version: the grant page needs no shareable Google evidence. The record of who granted what is (a) the request committed by the agent, (b) CloudTrail's AssumeRoleWithWebIdentity event, which records the web identity subject and the session name [to confirm], and (c) optionally, a sign-page bundle over the same request hash (PoC 6). A later version can bind a browser key to Dinis's account once (section 6.4) and sign grant records with it, so one sign-in serves both.

## 5. Flow A: agent to human to agent, a signature only (the Licence to Execute, or a Licence to Operate)

```mermaid
sequenceDiagram
  autonumber
  participant Ag as Agent
  participant GH as GitHub
  participant D as Dinis (browser, sign page)
  participant Go as Google
  Ag->>GH: commit statement.json (what, for whom, expiry)
  Ag->>D: link: sign page #req=<commit>:<path>&h=<sha256>
  D->>GH: fetch statement at commit
  D->>D: recompute sha256, must equal h; show the text
  D->>Go: Sign in with Google, nonce = h (deliberate click)
  Go-->>D: ID token (iss, aud = sign client, sub, email, name, iat, exp, nonce)
  D-->>Ag: bundle {statement ref, h, id_token} (copy, file or QR; Dinis pastes)
  Ag->>Go: fetch Google's public keys (JWKS)
  Ag->>Ag: verify signature, iss, aud, nonce == h, iat within 10 min, sub in approvers list
  Ag->>GH: commit {h, sub, iat, bundle hash, verified_at} (not the bundle)
```

Notes:
- The URL fragment (after `#`) is not sent to the page's host [doc: browsers do not send the fragment in HTTP requests; to quote].
- Different Google account, different `sub`, `email` and `name`: the agent refuses any `sub` not on the approvers list.
- Signing a **Licence to Operate** is the same flow with the statement being licence.json at its commit: Dinis's signature sits beside the issuing agent's key signature.
- An **approver agent** issues a Licence to Execute by signing the same statement with its own published key (as commits are signed today); one envelope, two kinds of signature (section 7).

## 6. Flow B: short-lived AWS credentials for one task

### 6.1 Sequence

```mermaid
sequenceDiagram
  autonumber
  participant Ag as Agent (container)
  participant GH as GitHub
  participant P as Grant page (Dinis's browser)
  participant Go as Google
  participant L as Ledger (GitHub, dev head)
  participant STS as AWS STS
  Ag->>GH: commit request.json (task, role, session policy, 900 s, licence ref, key ref)
  Ag->>P: link #req=<commit>:<path>&h=<sha256>
  P->>GH: fetch request at commit; sha256 == h
  P->>GH: fetch licence.json at the commit named in the request
  P->>L: fetch ledger.json at dev head
  P->>GH: fetch the agent's key file at the commit named
  P->>P: checks C1 to C9 (6.3); any failure: stop, say which
  P->>P: show Dinis: agent, licence, task, actions, account label, duration
  P->>Go: sign in (platform client), nonce = h
  Go-->>P: ID token (stays in memory)
  P->>STS: AssumeRoleWithWebIdentity(role, token, RoleSessionName = agent, Policy, DurationSeconds = 900)
  STS-->>P: AccessKeyId, SecretAccessKey, SessionToken, Expiration
  P->>P: encrypt credentials to the agent's encryption key (6.5); wipe token and credentials from memory
  P-->>Ag: envelope (ciphertext only; Dinis pastes it)
  Ag->>Ag: decrypt.mjs: decrypt into a child process's environment, run the one task, never print
  Ag->>GH: commit result summary and envelope hash (never the credentials)
```

### 6.2 The request (request.json, committed by the agent)

```json
{
  "schema": "licence-to-execute/request/0.1",
  "agent": "cl-2.aws.iam@dinis",
  "session": "https://claude.ai/code/session_...",
  "licence": "https://raw.githubusercontent.com/SovereignWebsite/Site__Agent__Licence-to-Operate/<commit>/site/factory/dinis-cruz/cl-2/licence-to-operate/licences/cl-2.aws.iam/gen1/licence.json",
  "key": "https://raw.githubusercontent.com/SovereignWebsite/Site__Agent__AWS/<commit>/site/keys/cl-2.aws.iam.json",
  "key_signing_fingerprint": "sha256:...",
  "task": "List the Lambda functions in eu-west-2, names and runtimes only, to review roles",
  "aws": {
    "account_label": "account B (chosen on Dinis's device; no account id here)",
    "role": "sws-aws-platform-read-lambda",
    "region": "eu-west-2",
    "session_policy": {
      "Version": "2012-10-17",
      "Statement": [{ "Effect": "Allow", "Action": ["lambda:ListFunctions"], "Resource": "*" }]
    },
    "duration_seconds": 900,
    "role_session_name": "cl-2.aws.iam"
  },
  "request_id": "random 128-bit, hex",
  "created_at": "2026-12-07T15:00Z",
  "expires_at": "2026-12-07T15:15Z"
}
```

- No AWS account id in the request (our rule): the grant page resolves the label from the accounts kept on Dinis's device (the site already keeps them in its sealed store: Site__Platform__AWS f1c6590, site/app.js, "Accounts, on this device only").
- `role` is one of the existing cookie-cutter roles (template v3.1 has 12 reads: read-billing, read-s3-list, read-s3-objects, read-lambda, read-cloudfront, read-dns, read-activity, read-logs, read-acm, read-tags, read-firehose, read-metrics; cl-8/iam/oauth-second-account.md section 1). **No new role per task**: the session policy is the per-task cut. The effective permissions are the intersection of the role's policy and the session policy [to confirm: STS "Session policies"].
- `duration_seconds`: the shortest AWS allows; I believe 900 [to confirm: AssumeRoleWithWebIdentity, DurationSeconds].
- `role_session_name` shows in CloudTrail; allowed characters and length [to confirm: RoleSessionName pattern]. Whether SourceIdentity can be set on AssumeRoleWithWebIdentity [to confirm]; if so, set it to the agent name too.

### 6.3 What the browser checks before it asks AWS for anything

| # | Check | Fails when |
|---|---|---|
| C1 | sha256 of the fetched request equals `h` in the link | the request was changed |
| C2 | `expires_at` is in the future and no more than 15 min after `created_at` | stale or long-lived request |
| C3 | licence.json fetched at the named commit: `agent` and `session` equal the request's; `state` "issued"; `result` "licensed" | wrong agent, or no licence |
| C4 | ledger.json at dev head: this licence listed as issued and `halt` null (the licence's own "check" field says so) | licence withdrawn or all halted |
| C5 | key file at the named commit: `agent` equals the request's; `status` "active"; `signing_fingerprint` equals the request's | wrong or retired key |
| C6 | the key file's commit is signed by that key (or a live Factory key), checked in the browser (sshsig over the commit object) [to build in PoC 3; until then: rely on the Signers CI of that repository and show a warning] | key planted by someone else |
| C7 | role in the allowed list; session policy only uses actions on the page's allowlist for that role (reads only in v1) | a request for more than reads |
| C8 | `duration_seconds` equals 900 | longer than needed |
| C9 | the signed-in Google `sub` is one the account's roles trust (the site already warns on a wrong account: app.js `wrongGoogle`) | wrong Google account |

The page shows the outcome of each check, then the request in plain words, and only then the sign-in button. A failure stops the flow and names the check.

### 6.4 Signing the request (the Licence to Execute) at the same time

The grant page passes `nonce = h` in its Google sign-in, so the ID token used for STS also covers the request hash. That token cannot be shared (section 4), so it proves nothing to anyone else. Three ways to give the agent a shareable proof, in order of build:

1. **v1:** no extra proof; the agent's committed request plus CloudTrail's event are the record.
2. **v2:** the grant page opens the sign page (other origin) for a second sign-in over the same `h`; that bundle is shareable (Flow A).
3. **v3:** Dinis binds a browser key to his Google account once (sign page: nonce = hash of the public key; the bundle is published beside his key on a site he trusts). The grant page signs each grant record `{h, sub, granted_at, expiration}` with that non-extractable key (WebCrypto ECDSA P-256). Anyone checks it against the published key. One sign-in per grant.

### 6.5 Encrypting the credentials to the agent

Today's agent key files (site/keys/<name>.json, made by tools/setup-signing.sh) publish two public keys in `bundle`: `sign` (used for git, as `ssh`) and `encrypt` (an RSA public key in PEM, from sgit pki). The private halves stay in the container (~/.sg-send/keys/..., passphrase in ~/.sw-secret, mode 600).

Design:
- The grant page imports `bundle.encrypt` with WebCrypto RSA-OAEP (SHA-256), generates a random AES-256-GCM key, encrypts the credentials JSON with it, and wraps the AES key with RSA-OAEP.
- **Before relying on it, confirm sgit pki's encrypt key type and padding** (key size, OAEP hash) so the container can unwrap with the same parameters [to confirm in sgit-ai 0.27.0]. If they do not match, the agent publishes a separate X25519 or P-256 ECDH public key for this purpose (PoC 4 decides).
- Envelope:

```json
{
  "schema": "licence-to-execute/grant/0.1",
  "request_sha256": "h",
  "to_key_fingerprint": "sha256:... (the encrypt key)",
  "alg": "RSA-OAEP-256+A256GCM",
  "wrapped_key": "base64url",
  "iv": "base64url (96 bits)",
  "ciphertext": "base64url (AES-GCM; additional data = request_sha256)",
  "expiration": "credentials expiry, ISO time (not secret)",
  "granted_by_sub_sha256_8": "first 8 hex of sha256(sub), as in the access map"
}
```

- AES-GCM additional data is the request hash, so an envelope cannot be replayed against another request.
- The envelope is a few hundred bytes of ciphertext plus a 512-byte wrapped key: it fits a paste and, at a push, a dense QR code.

### 6.6 In the container

`decrypt.mjs` (to be written in PoC 4):
- reads the envelope from stdin; unwraps with the private key (passphrase from the file, never echoed); decrypts; checks the request hash and expiry;
- runs exactly one command (for example `aws lambda list-functions --query 'Functions[].[FunctionName,Runtime]'`) with `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN` set **only in that child process**, with the container's own AWS variables unset for it;
- prints only the command's output; never the credentials; overwrites its buffers; exits.
- The transcript holds only ciphertext and the task's output.

### 6.7 Simplest of all, for reads

For reads, the agent needs no credentials: Dinis runs the read in the platform site and pastes the result. Flow B is for when the agent must act itself (automation, larger reads, later changes).

## 7. One envelope for every kind of licence

| Kind | Issued by | Signed with | Checked by |
|---|---|---|---|
| Licence to Operate | cl-2.licence-to-operate (agent) after four reviews | agent key (signed commit) | anyone, against site/keys and the ledger |
| Licence to Operate, countersigned | Dinis | Google sign-in, nonce = hash of licence.json (Flow A) | anyone, against Google's keys |
| Licence to Execute (a task) | Dinis, or a licensed approver agent | Google sign-in (human) or agent key | the agent before it acts; anyone after |
| Licence to Execute with AWS credentials | Dinis | Google sign-in on the platform client, credentials encrypted to the agent | the browser before it asks STS; the agent on receipt; CloudTrail after |

Who may approve what: a list signed by Dinis (Google account id or its 8-hex hash for humans; agent name and key for agents; and per entry the kinds and roles they may approve). Start: Dinis only.

## 8. Trust and threats

| Threat | Control |
|---|---|
| A look-alike page collects Dinis's token | Google only issues a token for a client to its authorised origins [to confirm]; the grant page is on the platform origin, guarded already (cl-8/security threat model T24, T25: DNS and who can deploy) |
| The request is changed after Dinis sees it | hash in the link, fetched at a commit, checked (C1); nonce = hash |
| An agent without a licence, or with a halted one, asks | C3, C4 |
| Someone plants a key under the agent's name | C5, C6; the Signers check in each repository |
| Credentials read in the transcript | encrypted to the agent's key; decrypted only in a child process; never printed |
| The envelope is replayed | AES-GCM additional data = request hash; request expires in 15 min; credentials in 15 min |
| Wider access than the task | one read role plus a session policy of named actions; reads only in v1 |
| Credentials outlive the need | 900 s; no recall of single STS credentials [to confirm], so revocation is a deny on aws:TokenIssueTime for the role [to confirm: "Revoking IAM role temporary security credentials"] |
| Dinis signs in with the wrong account | C9; the page names the account before the button |
| Google keys rotate, old signatures uncheckable | checks are done within minutes; v2 bundles archived with the JWKS of that day |
| The sign client's tokens open AWS | the sign client is trusted by no AWS role, ever (a CI check on foundation.json) |
| Email or account id in public places | only Dinis's may appear (his decision); others' bundles are never committed; commits hold hashes |
| The page's code is changed | the page pins its version in what it shows and signs; deploys need signed commits (R-009, R-031) and a strict Content-Security-Policy with exact connect-src |

## 9. What changes in our environment when this works

Today this container's environment carries a permanent AWS access key pair and a gcloud token (names only seen; cl-2.security's open item "environment least access"). Once Flow B works for the cell's tasks, those can be removed from the environment, leaving agents with no standing AWS access at all: every AWS act is a Licence to Execute with 15-minute credentials, signed by Dinis. That change is Dinis's and b.maestro's to make.

## 10. The proofs of concept, in order

Each PoC is small, has a test, runs on the twin first, and is reviewed by security before the next. No AWS spend: STS and a list call are not billed [to confirm], but any call on a real account still needs Dinis's yes on the exact call.

| PoC | What it proves | Where | Done when |
|---|---|---|---|
| 0 | the request format and checks C1 to C8 | a pure JS module plus node tests | tests pass on good and on each kind of bad request |
| 1 | Google sign-in with a chosen nonce; offline check of the token | sign page on a test origin; node verifier with Google's JWKS | Dinis signs a test statement; the verifier prints iss, aud, sub hash, nonce match |
| 2 | Flow A end to end, agent to human to agent | sign page plus a verify page on a second origin | an agent commits a statement, Dinis signs, the agent verifies and commits the record |
| 3 | the browser checks licence, ledger and key, including the sshsig on the key commit (C6) | grant page, twin mode | a good request passes; a retired key, a halted ledger, a changed request each stop with the right message |
| 4 | encryption to the agent's published key and decryption in the container, nothing printed | grant page plus decrypt.mjs | dummy credentials round-trip; a test greps the transcript and the files for them and finds nothing |
| 5 | STS with role, session policy and 900 s, on the twin | Site__Platform__AWS twin (site/twin.js) | the twin refuses anything outside the session policy; duration 900 |
| 6 | the same on a real account, one `lambda:ListFunctions` | account and role Dinis names | Dinis's yes on the exact call; CloudTrail shows the session name; credentials expire |
| 7 | revocation runbook | twin, then real | a deny on aws:TokenIssueTime stops a live grant |
| 8 | Dinis's browser key bound to his Google account (6.4 v3) | sign page | grant records signed in one sign-in; anyone checks them |

## 11. To confirm before building (each with its page quoted in the PoC that needs it)

1. Google: the ID token carries the client's `nonce` unchanged; with Google Identity Services, how the nonce is passed.
2. Google: tokens for a client are issued only on its authorised JavaScript origins.
3. Google: `sub` is the same account id for every OAuth client.
4. Google: signing keys' rotation and how long an old key stays in the JWKS.
5. Google: publishing an app with only basic sign-in scopes needs no verification; the user cap in Testing.
6. Google: the terms on using ID tokens as evidence beyond sign-in.
7. AWS: AssumeRoleWithWebIdentity minimum DurationSeconds; session policy semantics and size limit; RoleSessionName pattern; SourceIdentity on this call.
8. AWS: CloudTrail records the web identity subject and session name on AssumeRoleWithWebIdentity.
9. AWS: revoking role sessions with aws:TokenIssueTime.
10. AWS: STS and lambda:ListFunctions are not billed.
11. sgit-ai 0.27.0: the encrypt key's type, size and padding.
12. Browsers: the URL fragment is never sent to the server.

### 11a. Confirmed from the vendors' pages (cl-2.aws.iam gen 2, read 2026-12-07 15:49 UTC)

| # | Status | Quote | Page |
|---|---|---|---|
| 1 | **[doc]** | ID token claim nonce: "The value of the nonce supplied by your app in the authentication request." GIS initialize: "nonce This field is a random string used by the ID token to prevent replay attacks"; "Nonce length is limited to the maximum JWT size supported by your environment". Also shown live in PoC 1 (nonce_match true). | developers.google.com/identity/openid-connect/openid-connect; developers.google.com/identity/gsi/web/reference/js-reference |
| 2 | partly **[doc]** | Set-up only: "Add the URI of your website to Authorized JavaScript origins. The URI includes the scheme and fully qualified hostname only." That Google refuses a token to a page outside them is not in one sentence; supporting wording (origin_mismatch in the implicit flow; FedCM migration: "the ID tokens are issued to the iframe's origin") in cl-2.gcp's quotes, Site__Agent__Conductor 5156f09, site/factory/dinis-cruz/cl-2/gcp/notes/2026-12-07__google-oauth-quotes.md. | developers.google.com/identity/gsi/web/guides/get-google-api-clientid |
| 3 | partly **[doc]** | sub: "An identifier for the user, unique among all Google Accounts and never reused. A Google Account can have multiple email addresses at different points in time, but the sub value is never changed." The pages do not say in words that sub is the same for every OAuth client (discovery lists subject_types_supported ["public"], so the same across clients is our OpenID Connect reading, per cl-2.gcp); Flow A does not rely on it (approvers come from the signing client's own tokens). | openid-connect |
| 4 | partly **[doc]** | "These keys are regularly rotated; examine the Cache-Control header in the response to determine when you should retrieve them again." How long an old key stays published: not stated. Issuer: "Always https://accounts.google.com or accounts.google.com for Google ID tokens." aud: "equal to one of your app's client IDs. This check is necessary to prevent ID tokens issued to a malicious app being used". | developers.google.com/identity/gsi/web/guides/verify-google-id-token; openid-connect |
| 5 | **[doc]** (via cl-2.gcp) | Non-sensitive scopes need no app verification, only brand verification for name and logo (support.google.com/cloud/answer/13463073); Testing caps test users at 100, but openid, email, profile and Sign in with Google are exempt (support.google.com/cloud/answer/15549945). Wording in cl-2.gcp's quotes, Site__Agent__Conductor 5156f09, site/factory/dinis-cruz/cl-2/gcp/notes/2026-12-07__google-oauth-quotes.md. | as named |
| 6 | not settled | No explicit wording on ID tokens as evidence; the User Data Policy requires use to match the published privacy policy, so name the signing use there (cl-2.gcp). | cl-2.gcp's quotes, Site__Agent__Conductor 5156f09, site/factory/dinis-cruz/cl-2/gcp/notes/2026-12-07__google-oauth-quotes.md |
| 7 | **[doc]** | DurationSeconds: "The value can range from 900 seconds (15 minutes) up to the maximum session duration setting for the role." Session policies: plain text up to "2,048 characters"; "The resulting session's permissions are the intersection of the role's identity-based policy and the session policies." RoleSessionName: "Minimum length of 2. Maximum length of 64. Pattern: [\w+=,.@-]*" (so cl-2.aws.iam fits). SourceIdentity on this call is "the value of the source identity that is returned in the JSON web token (JWT) from the identity provider", required through the sts:SourceIdentity condition key in the trust policy. | docs.aws.amazon.com/STS/latest/APIReference/API_AssumeRoleWithWebIdentity.html |
| 8 | partly **[doc]** | "CloudTrail also logs non-authenticated requests to the AWS STS actions, AssumeRoleWithSAML and AssumeRoleWithWebIdentity, and logs information provided by the identity provider"; the full responseElements except secretAccessKey are logged. Which exact fields (subject, session name): to quote from a sample event. | docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html |
| 9 | **[doc]** | "This policy denies all permissions when the value of aws:TokenIssueTime is earlier than the specified date and time. The value of aws:TokenIssueTime corresponds to the exact time at which the temporary security credentials were created." | docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_use_revoke-sessions.html |
| 10, 11 | to confirm | Not read yet (billing; sgit-ai key type). | |
| 12 | **[doc]** | The fragment "is not sent to the server when the URI is requested; it is processed by the client (e.g., the browser)"; RFC 3986 section 3.5: "dereferenced solely by the user agent, regardless of the URI scheme". | developer.mozilla.org/en-US/docs/Web/URI/Reference/Fragment; rfc-editor.org/rfc/rfc3986 |

## 12. Who does what

- **cl-2.aws.conductor**: owns this work for the cell; starts the dev agent at Dinis's word; orders the PoCs.
- **Dev agent** (to be started; name for the conductor, e.g. cl-2.aws.dev@dinis): builds PoC 0 to 8 in order; needs its own Licence to Operate first.
- **cl-2.aws.iam** (this agent, gen 2 onward): keeps this brief; reviews each PoC's IAM and OAuth parts; confirms the items in section 11.
- **cl-2.security**: reviews each PoC before the next.
- **Dinis**: makes the sign page's OAuth client in Google Cloud (and later adds the sign origin); names where the pages live; says yes to PoC 6's real call; decides section 9.

## 13. Decisions open for Dinis

1. Where the code lives: Site__Platform__AWS (grant page on the platform origin: a push attach needs his word), a new repository for the sign and verify pages (a new repository needs his yes; b.factory creates), or AgileCell__Platform__AWS once it exists.
2. The sign page's origin name and its OAuth client (his to make).
3. Which account and role for PoC 6.
4. Whether v1 ships without shareable evidence for grants (6.4), as recommended.
