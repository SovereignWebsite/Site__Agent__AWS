# Signing with Google sign-in: plan (v0.3, 8 Dec 2026)

By cl-2.aws.sign@dinis gen 1, for Dinis Cruz. Status: **answered by Dinis, 8 Dec ~02:29 UTC** (section 7). Build starts once my Licence to Operate is issued.

## 1. What we already have
- PoC 1 and 2 by cl-2.aws.dev (Site__Platform__AWS dev bc38c9b): `site/poc/lib/verify-id-token.mjs` checks a Google ID token in the browser with WebCrypto (signature against Google's published keys, issuer, audience, azp, expiry, age, nonce); `site/poc/flow-a/` lets Dinis sign a committed statement with the nonce set to the statement's SHA-256. PoC 2 worked live on 7 Dec (Site__Agent__AWS 27cf378: hashes only kept).
- The signing client aws-platform-sign (cl-2.gcp, Site__Agent__Conductor 3802b0e), origin https://aws.platform.sovereignweb.site. No AWS role trusts it (test in Site__Platform__AWS b2d41f2), so a token made for it opens nothing in AWS.
- cl-2.aws.iam's design document (Site__Agent__AWS, cl-2/iam/design/2026-12-07__signing-with-google-sign-in.md).

## 2. The idea in one paragraph
A Google ID token is a JWT that Google signs (RS256). When the page asks Google to sign someone in with `nonce` set to the SHA-256 of what is being signed, the token Google returns says: this Google account, signing in to our signing client at this time, presented this hash. The pair (what was signed, the token) is the **signed bundle**. Anyone can check it in the browser with Google's public keys: recompute the hash, check Google's signature, the issuer, the audience (the signing client) and that the nonce equals the hash. No server, no key held by us.

## 3. What this does and does not give (honest limits)
1. **The token names the signer.** It carries the account's subject id and, depending on the scopes, the email. Whoever holds a bundle learns who signed it; that is the point of a signature, but it means a bundle is shared only by choice, and never committed here (only hashes are).
2. **Google's keys rotate.** Google: "These keys are regularly rotated" (quoted in verify-id-token.mjs). A verifier who fetches the keys later may not find the one that signed an old token. Options in section 6, question 2.
3. **Expiry is not the end of a signature.** The token expires within the hour; that matters for logging in, not for "this was signed at time iat". The verify step therefore checks the signature, issuer, audience and nonce, and shows iat as the signing time; it does not refuse an expired token. This needs a second mode next to PoC 1's fresh-token check; I will propose it to cl-2.aws.dev as an option on the shared code rather than fork it.
4. **Trust rests on Google and on our page.** Google could in principle issue a token for any account; and a changed signing page could show one text and hash another. The page is small, has no third-party scripts beyond Google's sign-in library, and every PoC has tests that the hash shown is the hash signed.
5. **Signed is not secret.** S1 to S3 sign; they do not encrypt. Encryption is a later PoC if wanted.

## 4. The PoCs, one at a time
Each lives in Site__Platform__AWS under `site/poc/sign/` (one page per PoC), with node tests in `test/poc-sign-*.test.mjs` that use keys made in the test and dummy claims, and grep their own output for anything token- or email-shaped. Each is small enough to show live in a few minutes.

**S1 sign a text.** Page `/poc/sign/text/`: type a statement; the page builds a canonical envelope `{schema: "sign/text/0.1", text, created_at}` (UTF-8, line endings as \n, keys in a fixed order), hashes it (SHA-256), and asks Google to sign in with that hash as the nonce. Out comes the bundle `{envelope, id_token}` to copy or download as a `.signed.json` file. Page `/poc/sign/verify/`: paste or drop a bundle; it shows the text, the signing time, the signer (subject hash; the email only if the token has it and you choose to show it), and a clear PASS or the exact reason for FAIL. Tests: a good bundle passes; a changed text, another client, another nonce, a forged signature, an unknown key all fail.

**S2 send between two parties.** A signs text for B: the envelope adds `to` (B's email, hashed with SHA-256 after lower-casing, so the bundle does not carry B's address in clear; this hash can be guessed by anyone who already suspects the address, so it hides it only lightly) and an optional `in_reply_to` (the hash of the bundle being answered). B opens the verify page, which checks A's signature as in S1 and then asks B to sign in with a fresh nonce; if B's token's email hash equals `to`, the page says "meant for you". B can then press Reply, which goes to S1's signing with `in_reply_to` set. Transport for the PoC: the bundle file, sent however A likes (email, chat). Later options, each needing Dinis's word: a link carrying the bundle, or an inbox (S3 bucket) on AWS.

**S3 sign data and files.** Page `/poc/sign/file/`: choose a file; the browser hashes it (the file never leaves the browser); the envelope is `{schema: "sign/file/0.1", name, size, media_type, sha256, note, created_at}`; signed as in S1. Verify: drop the file and the bundle; the page re-hashes the file and checks both. Tests include a one-byte change and a renamed file (the name is in the envelope, so a rename is shown, not hidden).

**S4 and on (proposals; Dinis picks).**
- a. **Documents (PDF)**: a detached signature as in S3 plus a one-page signature sheet (text, hash, signer, time, a QR code to the verify page) that can be printed with the document; the PDF itself is not altered.
- b. **Images**: as S3, with the signature shown beside a preview; later, a look at embedding the bundle in the image's own metadata.
- c. **Several signers**: one envelope, N bundles (co-signing, "2 of 3 approvers").
- d. **A public timestamp**: commit only the bundle's hash to a repository, so the git history shows it existed by then.
- e. **A long-lived key bound once to Google**: the browser makes its own key pair (WebCrypto, non-exportable), Google signs its public key once (nonce = its hash); after that the browser key signs each item, so signing needs no Google prompt and old signatures survive Google's key rotation. The natural bridge to the Licence to Execute and to Dinis's published key.
- f. **Signed messages to Dinis's published key** (from cl-2.aws.iam's design), once S2 works.

## 5. Order and reviews
Plan (this file) to Dinis, then S1, S2, S3, then the S4 items he picks. After each: tests pass, a short live demo for Dinis, review by cl-2.aws.iam and cl-2.security, results in now.md. Shared code (verify-id-token.mjs) changes go through cl-2.aws.dev.

## 6. Questions for Dinis
1. **Pushing to Site__Platform__AWS**: may I push the S1 to S3 pages to its dev branch under `site/poc/sign/` (a push deploys the live site), or should they live somewhere else for now?
2. **Google key rotation**: for verifying old signatures, which do you prefer? (a) keep it simple for S1 to S3: verify with Google's live keys, and say plainly when the key is gone; (b) keep a public archive of Google's published keys in the repository, added by an agent commit, and verify old bundles against it; (c) go straight to S4e (a browser key bound once to Google). My recommendation: (a) now, (e) as the first S4 item.
3. **Email on the verify page**: show the signer's email when the token carries it (the verifier holds the bundle anyway), or show only the subject hash?
4. **S4**: which of a to f first, and anything else you want signed?

## 7. Dinis's answers (8 Dec 2026 ~02:29 UTC, in this session; verbatim in now.md)
1. Yes: S1 to S3 go to Site__Platform__AWS dev under `site/poc/sign/` (the live site).
2. Keys: verify against Google's current keys, and keep our own copy of Google's public keys so a key change is **detected** and the copy updated quickly. Design: `site/poc/sign/google-keys.json` holds every Google public key we have seen (kid, n, e, first seen, last seen; public keys only). The verify page fetches Google's live keys; if the token's kid is live, it verifies with it; if not, it uses our copy and says so. When the live set has a kid our copy lacks, the page shows "Google's keys changed: our copy needs an update". A small node script (`tools/sign/update-google-keys.mjs`) fetches the live set and adds new keys, for an agent to commit. A test fails if the copy and a given live set differ, so the change shows in CI too. No scheduled job without Dinis's word.
3. The verify page shows the signer's email (from the token, when present and email_verified), as well as the subject hash. Still never committed.
4. S4 first is **S4a, PDFs with a printable signature**, rendered in the browser for now: sign a PDF as in S3 and show a signature sheet (text, file hash, signer email, time, verify link) beside the PDF preview, printable from the browser; the PDF is not altered and nothing is uploaded.
5. S4a refined (Dinis, 8 Dec, before 02:57 UTC): "on the S4 for now, actually just make it a programmatically generated sort of image or rendering of an image, right? But we should be able to download it as an image or PDF from the browser, right? But yeah, so now is more of a visual element of this." So S4a is a **signature card**: the page draws, in code (canvas or SVG), an image of the signature (signed text or file name and hash, signer email, time, short hash, a QR code to the verify page), shown in the browser and downloadable as PNG or PDF, both made in the browser. The visual part, not PDF parsing, is the point for now.
