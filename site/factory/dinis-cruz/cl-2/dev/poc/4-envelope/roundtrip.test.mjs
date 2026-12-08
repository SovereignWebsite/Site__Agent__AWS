// PoC 4 and 5: dummy credentials sealed to this agent's published key (the browser's code, envelope.mjs) and opened in the
// container (decrypt.mjs, via sgit). The child sees them; nothing prints them; no file keeps them; credentials of another
// identity are refused, whether the sealed ARN says so (twin) or STS does (a real account, here a local stand-in for STS).
// Runs only where this agent's key store is (the container); elsewhere it is skipped.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, spawn } from 'node:child_process';
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { homedir, tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { randomBytes, createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { sealForAgent } from './envelope.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const keyFile = resolve(here, '../../../../../../keys/cl-2.aws.dev.json');
const key = JSON.parse(readFileSync(keyFile, 'utf8'));
const haveStore = existsSync(join(homedir(), '.sw-secret', 'sgit-pass'));
const work = mkdtempSync(join(tmpdir(), 'lte-test-'));
const ROLE = 'sws-aws-platform-read-lambda', SESSION = 'cl-2.aws.dev', TWIN = '111122223333', REAL = '444455556666', OTHER = '777788889999';
function requestFile(label) {
  const p = join(work, label + '.json');
  writeFileSync(p, JSON.stringify({ schema: 'licence-to-execute/request/0.1', agent: 'cl-2.aws.dev@dinis', aws: { account_label: label, role: ROLE, region: 'eu-west-2', role_session_name: SESSION, duration_seconds: 900 } }));
  return [p, createHash('sha256').update(readFileSync(p)).digest('hex')];
}
const accounts = join(work, 'accounts.json'); writeFileSync(accounts, JSON.stringify({ 'test-real': REAL }));
const arnOf = acct => `arn:aws:sts::${acct}:assumed-role/${ROLE}/${SESSION}`;
const dummy = () => ({ AccessKeyId: 'DUMMY' + randomBytes(6).toString('hex').toUpperCase(), SecretAccessKey: 'dummysecret' + randomBytes(12).toString('hex'),
  SessionToken: 'dummytoken' + randomBytes(16).toString('hex'), Expiration: new Date(Date.now() + 900e3).toISOString() });
const probe = ['node', '-e', "for (const k of ['AWS_ACCESS_KEY_ID','AWS_SECRET_ACCESS_KEY','AWS_SESSION_TOKEN','GH_TOKEN']) console.log(k, process.env[k] ? 'set, length ' + process.env[k].length : 'missing')"];
const run = (env, reqPath, extra = {}) => new Promise(done => {
  const p = spawn('node', [join(here, 'decrypt.mjs'), '--key', keyFile, '--request', reqPath, '--', ...probe], { env: { ...process.env, LTE_ACCOUNTS: accounts, GH_TOKEN: 'ghp_' + 'x'.repeat(10), ...extra } });
  let stdout = '', stderr = ''; p.stdout.on('data', d => stdout += d); p.stderr.on('data', d => stderr += d);
  p.on('close', status => done({ status, stdout, stderr })); p.stdin.end(JSON.stringify(env));
});
const seal = async (h, creds, arn) => sealForAgent({ encryptPem: key.bundle.encrypt, toFingerprint: key.fingerprint, requestSha256: h, credentials: creds, assumedRoleArn: arn });
function grepTree(dir, values, depth = 0) {
  let hits = [];
  if (depth > 6) return hits;
  for (const f of readdirSync(dir)) {
    const p = join(dir, f); let st; try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) { if (f !== '.git' && f !== 'node_modules') hits = hits.concat(grepTree(p, values, depth + 1)); }
    else if (st.isFile() && st.size < 2e6) { const s = readFileSync(p, 'latin1'); for (const v of values) if (s.includes(v)) hits.push(p); }
  }
  return hits;
}
// A local stand-in for STS: answers GetCallerIdentity with the ARN the test chooses.
let stsArn = '';
const sts = createServer((q, s) => { s.writeHead(200, { 'content-type': 'text/xml' }); s.end(`<GetCallerIdentityResponse><GetCallerIdentityResult><Arn>${stsArn}</Arn></GetCallerIdentityResult></GetCallerIdentityResponse>`); });
await new Promise(r => sts.listen(0, '127.0.0.1', r));
const STS = { STS_ENDPOINT: `http://127.0.0.1:${sts.address().port}/`, LTE_TEST_STS: '1', NO_PROXY: '127.0.0.1', no_proxy: '127.0.0.1' };
test.after(() => sts.close());

test('twin: round trip; the child gets the credentials and not GH_TOKEN; output and files never hold them', { skip: !haveStore && 'no key store here' }, async () => {
  const [p, h] = requestFile('twin'), d = dummy(), values = [d.AccessKeyId, d.SecretAccessKey, d.SessionToken];
  const env = await seal(h, d, arnOf(TWIN));
  for (const v of values) assert.ok(!JSON.stringify(env).includes(v), 'envelope holds a value in clear');
  const r = await run(env, p);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /AWS_ACCESS_KEY_ID set, length 17/); assert.match(r.stdout, /AWS_SESSION_TOKEN set, length 42/);
  assert.match(r.stdout, /GH_TOKEN missing/);
  for (const v of values) assert.ok(!(r.stdout + r.stderr).includes(v), 'a value reached the output');
  assert.deepEqual(grepTree(resolve(here, '../../../../../../..'), values), [], 'a value is in the repository');
  assert.deepEqual(grepTree(tmpdir(), values), [], 'a value is in the temporary folder');
});
test('twin: credentials sealed with another identity are refused', { skip: !haveStore && 'no key store here' }, async () => {
  const [p, h] = requestFile('twin');
  assert.match((await run(await seal(h, dummy(), arnOf(OTHER)), p)).stderr, /another identity/);
  assert.match((await run(await seal(h, dummy(), null), p)).stderr, /another identity/);
});
test('real account: STS agrees with the sealed identity: runs', { skip: !haveStore && 'no key store here' }, async () => {
  const [p, h] = requestFile('test-real'); stsArn = arnOf(REAL);
  const r = await run(await seal(h, dummy(), arnOf(REAL)), p, STS); assert.equal(r.status, 0, r.stderr);
});
test('real account: FOREIGN credentials (STS says another account) are refused before the command', { skip: !haveStore && 'no key store here' }, async () => {
  const [p, h] = requestFile('test-real'); stsArn = arnOf(OTHER);
  const r = await run(await seal(h, dummy(), arnOf(REAL)), p, STS);
  assert.notEqual(r.status, 0); assert.match(r.stderr, /STS says/); assert.doesNotMatch(r.stdout, /AWS_ACCESS_KEY_ID/);
});
test('an unknown account label is refused', { skip: !haveStore && 'no key store here' }, async () => {
  const [p, h] = requestFile('nowhere'); assert.match((await run(await seal(h, dummy(), arnOf(REAL)), p)).stderr, /no account known/);
});
test('another request, another key, tampering and expiry are refused', { skip: !haveStore && 'no key store here' }, async () => {
  const [p, h] = requestFile('twin'), [p2] = requestFile('test-real');
  assert.match((await run(await seal(h, dummy(), arnOf(TWIN)), p2)).stderr, /another request/);
  assert.match((await run({ ...(await seal(h, dummy(), arnOf(TWIN))), to_key_fingerprint: 'sha256:0' }, p)).stderr, /another key/);
  const e = await seal(h, dummy(), arnOf(TWIN)); const q = JSON.parse(atob(e.payload)); q.c = btoa('x') + q.c.slice(4); e.payload = btoa(JSON.stringify(q));
  assert.notEqual((await run(e, p)).status, 0);
  assert.match((await run(await seal(h, { ...dummy(), Expiration: new Date(Date.now() - 1000).toISOString() }, arnOf(TWIN)), p)).stderr, /expired/);
});

test('whoami refuses an endpoint that is not AWS STS, and a test server without the test flag', () => {
  const who = (ep, extra = {}) => spawnSync(process.execPath, [join(here, 'whoami.mjs')], { env: { PATH: process.env.PATH, STS_ENDPOINT: ep, ...extra } });
  for (const ep of ['https://sts.amazonaws.com.evil.example/', 'https://evil.example/', 'http://sts.amazonaws.com/', 'https://sts.amazonaws.com/x', STS.STS_ENDPOINT]) {
    const r = who(ep); assert.equal(r.status, 2, ep); assert.match(r.stderr.toString(), /not an AWS STS address/);
  }
  assert.equal(who('https://evil.example/', { LTE_TEST_STS: '1' }).status, 2, 'the test flag allows loopback only');
});
