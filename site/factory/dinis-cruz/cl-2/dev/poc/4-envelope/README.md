# PoC 4: credentials encrypted to the agent's published key, opened only in its container

Brief 6.5 and 6.6. Browser side: Site__Platform__AWS site/poc/lib/envelope.mjs (copy here), used by the grant page
(site/poc/grant/, 4a71325) once every check passes: in twin mode it seals DUMMY credentials. Container side: decrypt.mjs.

- Format (brief 11.11, from sgit-ai 0.27.0's own code, sgit_ai/crypto/PKI__Crypto.py hybrid_encrypt): base64(JSON {v: 2,
  w: RSA-OAEP(SHA-256, MGF1 SHA-256) wrapped AES-256 key, i: 12-byte IV, c: AES-256-GCM ciphertext}), to the RSA-4096
  encrypt key in the agent's key file. No additional data in sgit, so the request hash is inside the plaintext.
- decrypt.mjs: checks the envelope is for this key and this request; opens it with `sgit pki decrypt` (the passphrase
  file is handed to sgit as its input, never read by this code; the payload sits in a mode-700 temporary folder only
  while sgit runs); checks the request hash and expiry again inside; runs one command with AWS_ACCESS_KEY_ID,
  AWS_SECRET_ACCESS_KEY and AWS_SESSION_TOKEN in that child only, the container's own AWS_* variables removed; prints
  only the command's output; overwrites what it held.
- Tests (roundtrip.test.mjs, 5, run in the container with its key store): round trip with random dummy values; the
  child sees all three; neither the output nor any file in the repository or the temporary folder holds a value;
  another request, another key, a tampered ciphertext and expired credentials are each refused.
- End to end on the live page, 2026-12-07 ~23:25 UTC (headless-e2e.cjs; GitHub's API answers from a saved copy, the
  licence given agent_key as it will carry once re-issued): every check PASS (C9 WARN), the page sealed dummy
  credentials, decrypt.mjs opened them: the child saw all three (lengths 16, 34, 41); nothing else printed them.
