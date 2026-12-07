# Design: signing with Google sign-in

Version 1.0, 7 Dec 2026, by cl-2.aws.iam@dinis gen 2 (session_01Kw9UwDzQokPAU3zCer7Eun), for Dinis Cruz. It writes up the conversation he had with gen 1 (questions and answers in ../now.md, 13:54Z to 14:44Z). Design only: nothing here is built. The build detail for the dev agent is in ../briefs/2026-12-07__licence-to-execute.md (v0.1); this document is the short version for decisions.

Every Google or AWS behaviour below is **[to confirm]** until its page is quoted (list at the end). Quoted on 2026-12-07: the nonce carried unchanged, sub never reused or changed, key rotation via Cache-Control, the 900 s minimum, revocation by aws:TokenIssueTime (brief v0.1, section 11a).

## 1. One mechanism

When a page asks Google to sign someone in, it may choose a `nonce`. Google puts that nonce, unchanged, inside the ID token it signs [doc: "The value of the nonce supplied by your app in the authentication request"; and shown live in PoC 1]. So if the nonce is the **hash of something**, Google's signature says: *this Google account (sub) signed in to this site (aud) at this time (iat), with this hash in hand*. That is a signature over the thing, made with nothing but a Google sign-in, wholly in the browser, checkable by anyone with Google's public keys.

```
 thing ──sha256──▶ h ──nonce──▶ Google sign-in ──▶ ID token {iss, aud, sub, iat, exp, nonce = h}
                                                         │ signed by Google
 checker: recompute h from the thing; check Google's signature, iss, aud, nonce == h, iat
```

Every use below is this one mechanism with a different "thing".

Rules that hold for all four:
- **Own page, own OAuth client.** Signing happens on a page whose OAuth client **no AWS role trusts**, so the token it produces opens nothing and may be handed over. The platform's sign-in token is a bearer key to AWS for its hour and never leaves the platform page.
- **Check the account id (sub), never the name.** Names can be edited; a different Google account gives a different sub and is refused.
- **Check within the hour, or keep Google's keys of that day.** Google rotates its keys [doc: "regularly rotated; examine the Cache-Control header"; how long an old key stays published is not stated]; a later check needs an archive of them.
- **What may be public.** Dinis's own Google account id and email may appear in a bundle (his decision, 7 Dec 2026 14:34Z). Commits in our repositories still hold only the account id and the bundle's hash. Anyone else's bundle is never committed.
- **No server.** The return path is the person: they paste the bundle (text, file or QR code) into the agent's session.

## 2. The four uses

### 2.1 QR key swap (the simplest; start here)
- **Thing:** the person's new public key, plus the receiver's key fingerprint and the date.
- **How:** the browser makes a key pair (private half kept in the browser, not extractable), signs in with nonce = hash of the above, and shows a QR code with the public key and the ID token (about 1 to 1.5 kB [to measure]).
- **Proves:** this public key belongs to that Google account. Checked once, within the hour; after that the receiver pins the key and trusts it, not Google.
- **Then:** the person can sign with that key and encrypt to the receiver's key. Use two keys if both signing and encryption are wanted, both in the nonce.
- **Limit:** the key is lost if the browser's storage is cleared; a new swap fixes it.

### 2.2 Messages to Dinis's published key
- **Set-up:** Dinis publishes his public key, with his Google account id, on his own site or another trusted site.
- **Sender's page:** fetches his key; hashes the message together with his key's fingerprint; signs in with nonce = that hash; encrypts the message and the ID token together to his key.
- **Proves, to Dinis only:** who sent it (Google account), that it was meant for him (his fingerprint is in the hash, so it cannot be passed on as if to someone else), and that it was not changed. Nobody in between learns who sent it. The sender needs no key of their own.

### 2.3 Licence to Execute (agent to human to agent)
- **Thing:** a statement the agent commits: what, for whom, which session, expiry.
- **How:** the agent sends a link to the sign page with the statement's commit and hash in the URL fragment (not sent to any server [doc: MDN and RFC 3986, section 3.5]). The page fetches the statement at that commit, recomputes the hash, **shows the text**, and Dinis signs in by a deliberate click with nonce = hash. He pastes the bundle (statement reference plus ID token) back.
- **Agent checks:** Google's signature, iss, aud (the sign page's client), nonce, issued within the last few minutes, and sub on the approvers list. It commits the sub, the hash of the bundle and the time, not the bundle.
- **Agents** issue a Licence to Execute with their own published key, as commits are signed today. One envelope, two kinds of signature.
- **With AWS access** (brief v0.1, Flow B): the same click on the platform page swaps his sign-in for AWS credentials cut to one task and the shortest life AWS allows (900 s [doc: "from 900 seconds (15 minutes)"]), encrypted to the agent's published key; the agent decrypts them in its container without printing them. That is what lets the environment's permanent AWS keys go.

### 2.4 Signing a Licence to Operate
- **Thing:** licence.json at its commit.
- **How:** as 2.3. Dinis's signature sits beside the issuing agent's key signature, so any agent can check that a licence carries his own approval.

## 3. Later: one binding, then no Google per signature
Dinis does 2.1 once for himself and publishes the key and the bundle in a place agents already trust. Everyday instructions are then signed with that key and checked against the pinned key, with no Google sign-in each time. A fresh Google sign-in is kept for critical acts, as proof he was present then.

## 4. What this does not give
- It proves the account signed in with that hash; it proves the person *saw* the true text only as far as the page's code is trusted. The statement names the page's version; deploys of the page need signed commits.
- It is as strong as the signer's Google sign-in, and there is no revocation of a signature already given.
- A static page cannot sign as the site; a dated countersignature (so later checks need no archive of Google's keys) needs a server. Not needed for a first version.
- It uses the ID token beyond its usual purpose; Google's terms on that are to check.
- Works with any OpenID Connect provider that signs ID tokens and keeps a nonce; GitHub's user sign-in issues none [to confirm].

## 5. Decisions for Dinis
1. Order: QR key swap first (2.1), then Licence to Execute (2.3), as the dev agent's PoC 1 and 2 already plan; or another order.
2. The sign page's origin and its Google OAuth client (his to make; trusted by no AWS role).
3. Where the sign and verify pages live (brief v0.1, section 13).
4. Where his own public key and account id are published, for 2.2 and 3.
5. Who else may sign (the approvers list): Dinis only, to start.
6. Whether this document goes to the release as it is.

## 6. To confirm, page quoted, before each is relied on
Quoted (brief v0.1, section 11a): the nonce carried unchanged; sub unique and never changed; key rotation (Cache-Control; how long old keys stay published is not stated); the 900 s minimum; revocation by aws:TokenIssueTime. Still to confirm: tokens issued only on the client's authorised origins; that sub is the same for every OAuth client (stated only as unique per account); Google's terms on ID tokens as evidence. Quoted since: the URL fragment is never sent to the server; authorised origins only as a set-up step.
