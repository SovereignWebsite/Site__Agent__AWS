// PoC 4: dummy credentials sealed to this agent's published key (the browser's code, envelope.mjs) and opened in the
// container (decrypt.mjs, via sgit). The child command sees them; nothing prints them; no file keeps them.
// Runs only where this agent's key store is (the container); elsewhere it is skipped.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { homedir, tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { randomBytes, createHash } from 'node:crypto';
import { sealForAgent } from './envelope.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const keyFile = resolve(here, '../../../../../../keys/cl-2.aws.dev.json');
const key = JSON.parse(readFileSync(keyFile, 'utf8'));
const haveStore = existsSync(join(homedir(), '.sw-secret', 'sgit-pass'));
const H = createHash('sha256').update('a dummy request').digest('hex');
const dummy = { AccessKeyId: 'DUMMY' + randomBytes(6).toString('hex').toUpperCase(), SecretAccessKey: 'dummysecret' + randomBytes(12).toString('hex'),
  SessionToken: 'dummytoken' + randomBytes(16).toString('hex'), Expiration: new Date(Date.now() + 900e3).toISOString() };
const values = [dummy.AccessKeyId, dummy.SecretAccessKey, dummy.SessionToken];
// The child reports only whether each variable is set and its length, never the value.
const probe = ['node', '-e', "for (const k of ['AWS_ACCESS_KEY_ID','AWS_SECRET_ACCESS_KEY','AWS_SESSION_TOKEN']) console.log(k, process.env[k] ? 'set, length ' + process.env[k].length : 'missing')"];
const run = (env, h = H) => spawnSync('node', [join(here, 'decrypt.mjs'), '--key', keyFile, '--h', h, '--', ...probe], { input: JSON.stringify(env), encoding: 'utf8' });
function grepTree(dir, depth = 0) {
  let hits = [];
  if (depth > 6) return hits;
  for (const f of readdirSync(dir)) {
    const p = join(dir, f); let st; try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) { if (f !== '.git' && f !== 'node_modules') hits = hits.concat(grepTree(p, depth + 1)); }
    else if (st.isFile() && st.size < 2e6) { const s = readFileSync(p, 'latin1'); for (const v of values) if (s.includes(v)) hits.push(p); }
  }
  return hits;
}

test('round trip: the child gets the credentials; output and files never hold them', { skip: !haveStore && 'no key store here' }, async () => {
  const env = await sealForAgent({ encryptPem: key.bundle.encrypt, toFingerprint: key.fingerprint, requestSha256: H, credentials: dummy });
  for (const v of values) assert.ok(!JSON.stringify(env).includes(v), 'envelope holds a value in clear');
  const r = run(env);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /AWS_ACCESS_KEY_ID set, length 17/);
  assert.match(r.stdout, /AWS_SECRET_ACCESS_KEY set, length 35/);
  assert.match(r.stdout, /AWS_SESSION_TOKEN set, length 42/);
  for (const v of values) assert.ok(!(r.stdout + r.stderr).includes(v), 'a value reached the output');
  assert.deepEqual(grepTree(resolve(here, '../../../../../../..')), [], 'a value is in the repository');
  assert.deepEqual(grepTree(tmpdir()), [], 'a value is in the temporary folder');
});
test('another request hash is refused', { skip: !haveStore && 'no key store here' }, async () => {
  const env = await sealForAgent({ encryptPem: key.bundle.encrypt, toFingerprint: key.fingerprint, requestSha256: H, credentials: dummy });
  const r = run(env, '0'.repeat(64)); assert.notEqual(r.status, 0); assert.match(r.stderr, /another request/);
});
test('an envelope for another key is refused', { skip: !haveStore && 'no key store here' }, async () => {
  const env = await sealForAgent({ encryptPem: key.bundle.encrypt, toFingerprint: 'sha256:0000000000000000', requestSha256: H, credentials: dummy });
  assert.match(run(env).stderr, /another key/);
});
test('a tampered ciphertext is refused', { skip: !haveStore && 'no key store here' }, async () => {
  const env = await sealForAgent({ encryptPem: key.bundle.encrypt, toFingerprint: key.fingerprint, requestSha256: H, credentials: dummy });
  const p = JSON.parse(atob(env.payload)); p.c = btoa('x') + p.c.slice(4); env.payload = btoa(JSON.stringify(p));
  const r = run(env); assert.notEqual(r.status, 0); for (const v of values) assert.ok(!(r.stdout + r.stderr).includes(v));
});
test('expired credentials are refused', { skip: !haveStore && 'no key store here' }, async () => {
  const env = await sealForAgent({ encryptPem: key.bundle.encrypt, toFingerprint: key.fingerprint, requestSha256: H, credentials: { ...dummy, Expiration: new Date(Date.now() - 1000).toISOString() } });
  assert.match(run(env).stderr, /expired/);
});
