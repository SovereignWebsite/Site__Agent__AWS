# PoC 1: sign a statement with Google (review copy)

The live home is Site__Platform__AWS (site/poc/sign/ and test/poc-sign.test.mjs, local commits deac682 key and a95a6dd PoC 1), held until Dinis says yes to the push, since a push there deploys aws.platform.sovereignweb.site. This copy is for review; index.html.txt is the page (renamed so it is not served here).

- The page hashes the statement (SHA-256) and signs in with Google using the platform's existing OAuth client (Dinis, 15:19 UTC: the platform site, where the user already signs in), nonce = the hash, deliberate click, no auto-select.
- verify-id-token.mjs checks the token in the browser: RS256 signature against Google's JWKS, iss, aud = the platform client, exp, iat within 10 minutes, nonce = the hash. It returns only iss, aud, the first 8 hex of sha256(sub), the nonce match and the times. The token is never stored, sent or shown.
- Content-Security-Policy: scripts only from self and Google sign-in; connections only to Google sign-in and the JWKS URL.
- Brief section 11, from Google's own pages (15:50 UTC; quotes in verify-id-token.mjs): iss values, aud, exp and key rotation confirmed; the nonce is for replay protection, and the live run showed it carried unchanged (11.1); sub is unique and never reused, but the same sub across clients is not stated (11.3, not relied on). 11.2 (tokens only on authorised origins): the page says to add the site to Authorized JavaScript origins, not that tokens are refused elsewhere; still to confirm. 11.5, 11.6 not read yet.
- Tests: 16, a key made in the test and dummy claims, no real token. Run: `node --test site/factory/dinis-cruz/cl-2/dev/poc/1-sign/poc-sign.test.mjs`.
