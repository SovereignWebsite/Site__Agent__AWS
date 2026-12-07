// PoC 2: the agent's side of Flow A, with a key made here and dummy claims (no real token).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createSign } from 'node:crypto';
import { statement, link, verifyBundle } from './bundle.mjs';
import { sha256Hex } from './verify-id-token.mjs';

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwks = { keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256' }] };
const NOW = Date.parse('2026-12-07T16:00:00Z'), T = NOW / 1000;
const SIGN = 'sign-client.example', PLATFORM = 'platform-client.example';
const b64u = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const idToken = c => { const h = b64u({ alg: 'RS256', kid: 'k1' }), p = b64u({ iss: 'https://accounts.google.com', sub: 'dummy-sub', email: 'someone' + String.fromCharCode(64) + 'example.invalid', iat: T - 20, exp: T + 3600, ...c });
  return h + '.' + p + '.' + createSign('RSA-SHA256').update(h + '.' + p).sign(privateKey).toString('base64url'); };
const text = statement({ agent: 'cl-2.aws.example@dinis', session: 'https://claude.ai/code/session_TEST', licence: 'x', key: 'y',
  key_signing_fingerprint: 'sha256:0000000000000000', text: 'Test: approve PoC 2', now: NOW, id: 'ab'.repeat(16) });
let H, SUBH;
const bundle = (c = {}) => ({ schema: 'licence-to-execute/bundle/0.1', repo: 'SovereignWebsite/Site__Agent__AWS', commit: 'c'.repeat(40), path: 'p.json', h: H, id_token: idToken({ aud: SIGN, nonce: H, ...c }) });
const run = (b, o = {}) => verifyBundle(b, { statementText: text, jwks, clientId: SIGN, approvers: [SUBH], now: NOW, ...o });

test('setup', async () => { H = await sha256Hex(text); SUBH = await sha256Hex('dummy-sub'); });
test('statement is 15 minutes, schema 0.1', () => { const s = JSON.parse(text); assert.equal(s.schema, 'licence-to-execute/statement/0.1'); assert.equal(Date.parse(s.expires_at) - Date.parse(s.created_at), 900000); });
test('link carries repo, commit, path and hash in the fragment', () => {
  const u = new URL(link({ repo: 'SovereignWebsite/Site__Agent__AWS', commit: 'c'.repeat(40), path: 'a/b.json', h: 'f'.repeat(64) }));
  assert.equal(u.origin + u.pathname, 'https://aws.platform.sovereignweb.site/poc/flow-a/');
  assert.equal(new URLSearchParams(u.hash.slice(1)).get('h'), 'f'.repeat(64));
});
test('a good bundle from an approver gives a record of hashes only', async () => {
  const r = await run(bundle());
  assert.equal(r.ok, true, r.reason);
  const s = JSON.stringify(r.record);
  for (const leak of ['dummy-sub', 'someone@', 'eyJ']) assert.ok(!s.includes(leak), 'record holds ' + leak);
  assert.equal(r.record.signer_sub_sha256, SUBH);
});
test('a signer not on the list is recorded but not ok', async () => { const r = await run(bundle(), { approvers: [] }); assert.equal(r.ok, false); assert.match(r.reason, /approvers/); });
test('refuses a bundle for another statement', async () => { const b = bundle(); b.h = '0'.repeat(64); assert.equal((await run(b)).ok, false); });
test('refuses a token whose nonce is another statement', async () => { const r = await run(bundle({ nonce: '1'.repeat(64) })); assert.match(r.reason, /nonce/); });
test('refuses a token from the platform client (opens AWS)', async () => { const r = await run(bundle({ aud: PLATFORM })); assert.match(r.reason, /another client/); });
test('refuses a token signed elsewhere', async () => { const b = bundle(); b.id_token = b.id_token.slice(0, -4) + 'AAAA'; assert.match((await run(b)).reason, /signature|threw/); });
test('refuses a stale token', async () => { const r = await run(bundle(), { now: NOW + 11 * 60000 }); assert.match(r.reason, /10 minutes/); });
test('refuses a signature made after the statement lapsed', async () => { const r = await run(bundle({ iat: T + 16 * 60 }), { now: NOW + 17 * 60000 }); assert.match(r.reason, /window|expired/); });
test('refuses a signature made before the statement', async () => { const r = await run(bundle({ iat: T - 5 * 60 })); assert.match(r.reason, /window/); });
test('refuses a replay after the statement expired', async () => { const r = await run(bundle({ iat: T + 14 * 60 }), { now: NOW + 15 * 60000 + 30000 }); assert.match(r.reason, /expired/); });
test('refuses junk', async () => { assert.equal((await run('{nope')).ok, false); assert.equal((await run({ schema: 'x' })).ok, false); });
