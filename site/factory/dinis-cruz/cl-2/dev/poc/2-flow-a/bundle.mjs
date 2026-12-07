// PoC 2, the agent's side of Flow A (Licence to Execute brief, section 5).
// statement(): the statement the agent commits. link(): the link it sends. verifyBundle(): checks the
// bundle handed back and returns a record to commit: hashes only, never the token, email or sub.
import { verifyIdToken, sha256Hex } from './verify-id-token.mjs';
export const PAGE = 'https://aws.platform.sovereignweb.site/poc/flow-a/';

export function statement({ agent, session, licence, key, key_signing_fingerprint, text, now = Date.now(), minutes = 15, id }) {
  return JSON.stringify({ schema: 'licence-to-execute/statement/0.1', agent, session, licence, key, key_signing_fingerprint, text,
    request_id: id, created_at: new Date(now).toISOString(), expires_at: new Date(now + minutes * 60000).toISOString() }, null, 2) + '\n';
}

export function link({ repo, commit, path, h }) {
  return PAGE + '#' + new URLSearchParams({ repo, commit, path, h }).toString();
}

// statementText: the file's bytes at the commit (git show <commit>:<path>); approvers: full sha256 hex of each allowed sub.
export async function verifyBundle(bundle, { statementText, jwks, clientId, approvers = [], now = Date.now() }) {
  let b; try { b = typeof bundle === 'string' ? JSON.parse(bundle) : bundle; } catch { return { ok: false, reason: 'bundle is not JSON' }; }
  if (!b || b.schema !== 'licence-to-execute/bundle/0.1') return { ok: false, reason: 'unknown bundle schema' };
  const h = await sha256Hex(statementText);
  if (b.h !== h) return { ok: false, reason: 'bundle is for another statement' };
  const v = await verifyIdToken(b.id_token, { jwks, clientId, nonce: h, now });
  if (!v.ok) return { ok: false, reason: v.reason };
  // Signed inside the statement's own window, and the statement still live (iam point 2, security guidance).
  let st; try { st = JSON.parse(statementText); } catch { return { ok: false, reason: 'statement is not JSON' }; }
  const iat = Date.parse(v.claims.iat), from = Date.parse(st.created_at), to = Date.parse(st.expires_at);
  if (!(iat >= from - 60000 && iat <= to)) return { ok: false, reason: 'signed outside the statement window' };
  if (!(now <= to)) return { ok: false, reason: 'statement has expired: an old bundle cannot be replayed' };
  const sub = JSON.parse(Buffer.from(b.id_token.split('.')[1], 'base64url').toString()).sub;
  const subHash = await sha256Hex(String(sub));
  const approver = approvers.includes(subHash);
  return { ok: approver, reason: approver ? undefined : 'signer is not on the approvers list', record: {
    schema: 'licence-to-execute/record/0.1', repo: b.repo, commit: b.commit, path: b.path, statement_sha256: h,
    signer_sub_sha256: subHash, approver, aud: v.claims.aud, iat: v.claims.iat,
    bundle_sha256: await sha256Hex(JSON.stringify(b)), verified_at: new Date(now).toISOString() } };
}
