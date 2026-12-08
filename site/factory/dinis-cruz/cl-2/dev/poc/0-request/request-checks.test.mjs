import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkRequest, sha256Hex, RAW, c5k, c7a, checkFormat } from './request-checks.mjs';

// Dummy values only: no real session, key, token or account.
const NOW = Date.parse('2026-12-07T15:05:00Z');
const AGENT = 'cl-2.aws.example@dinis', SESSION = 'https://claude.ai/code/session_TEST';
const FP = 'sha256:0000000000000000';
const base = () => ({
  schema: 'licence-to-execute/request/0.1', agent: AGENT, session: SESSION,
  licence: RAW + 'Site__Agent__Licence-to-Operate/' + 'a'.repeat(40) + '/site/factory/x/licences/example/gen1/licence.json',
  key: RAW + 'Site__Agent__AWS/' + 'b'.repeat(40) + '/site/keys/cl-2.aws.example.json',
  key_signing_fingerprint: FP, task: 'List the Lambda functions, names and runtimes only',
  aws: { account_label: 'twin', role: 'sws-aws-platform-read-lambda', region: 'eu-west-2',
    session_policy: { Version: '2012-10-17', Statement: [{ Effect: 'Allow', Action: ['lambda:ListFunctions'], Resource: '*' }] },
    duration_seconds: 900, role_session_name: 'cl-2.aws.example.abababab' },
  request_id: 'ab'.repeat(16), created_at: '2026-12-07T15:00:00Z', expires_at: '2026-12-07T15:15:00Z',
});
const licence = () => ({ agent: AGENT, session: SESSION, generation: 1, state: 'issued', result: 'licensed' });
const ledger = () => ({ halt: null, licences: [{ agent: AGENT, session: SESSION, generation: 1, state: 'issued' }] });
const key = () => ({ agent: AGENT, session: SESSION, status: 'active', signing_fingerprint: FP });

async function run(mut = {}) {
  const req = base(); mut.req?.(req);
  const text = mut.text ?? JSON.stringify(req, null, 2);
  const L = licence(), G = ledger(), K = key();
  mut.licence?.(L); mut.ledger?.(G); mut.key?.(K);
  const h = mut.h ?? await sha256Hex(text);
  return checkRequest({ text, h, licence: L, ledger: G, key: K, now: mut.now ?? NOW });
}
const failed = r => r.checks.filter(c => !c.ok).map(c => c.id);

test('a good request passes every check, C6 as a warning', async () => {
  const r = await run();
  assert.equal(r.ok, true, JSON.stringify(r.checks));
  assert.deepEqual(r.checks.map(c => c.id), ['C1', 'F', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8']);
  assert.equal(r.checks.find(c => c.id === 'C6').level, 'warn');
});

const bad = {
  'C1 changed after hashing': [{ text: JSON.stringify(base()), h: '0'.repeat(64) }, 'C1'],
  'C1 malformed hash': [{ h: 'not-a-hash' }, 'C1'],
  'F not JSON': [{ text: '{nope' }, 'F'],
  'F missing field': [{ req: r => delete r.task }, 'F'],
  'F missing aws field': [{ req: r => delete r.aws.region }, 'F'],
  'F wrong schema': [{ req: r => r.schema = 'other/1' }, 'F'],
  'F bad request_id': [{ req: r => r.request_id = 'xyz' }, 'F'],
  'F account id in request': [{ req: r => r.aws.account_label = 'acct ' + '1'.repeat(12) }, 'F'],
  'F bad session name': [{ req: r => r.aws.role_session_name = 'has space' }, 'F'],
  'C2 expired': [{ now: Date.parse('2026-12-07T15:16:00Z') }, 'C2'],
  'C2 too long': [{ req: r => r.expires_at = '2026-12-07T15:30:00Z' }, 'C2'],
  'C2 from the future': [{ now: Date.parse('2026-12-07T14:50:00Z') }, 'C2'],
  'F session name not the agent': [{ req: r => r.aws.role_session_name = 'cl-2.aws.other.abababab' }, 'F'],
  'F session name not unique to the request': [{ req: r => r.aws.role_session_name = 'cl-2.aws.example' }, 'F'],
  'C3 licence on another host': [{ req: r => r.licence = 'https://example.invalid/licence.json' }, 'C3'],
  'C3 licence at a branch': [{ req: r => r.licence = r.licence.replace('a'.repeat(40), 'dev') }, 'C3'],
  'C3 licence in another repository': [{ req: r => r.licence = r.licence.replace('Site__Agent__Licence-to-Operate', 'Some__Repo') }, 'C3'],
  'C3 licence path climbs': [{ req: r => r.licence = r.licence.replace('/x/', '/../') }, 'C3'],
  'C5 key on another host': [{ req: r => r.key = 'https://example.invalid/key.json' }, 'C5'],
  'C5 key at a short commit': [{ req: r => r.key = r.key.replace('b'.repeat(40), 'b'.repeat(7)) }, 'C5'],
  'F account id hidden in JSON escapes': [{ text: JSON.stringify(base()).replace('"twin"', '"' + '\\u0031'.repeat(12) + '"') }, 'F'],
  'F @ in session name': [{ req: r => { r.agent = 'cl-2.aws.example@dinis'; r.aws.role_session_name = 'a@b'; } }, 'F'],
  'C5 other session': [{ key: k => k.session = 'https://claude.ai/code/session_OTHER' }, 'C5'],
  'C7 role constructor': [{ req: r => r.aws.role = 'constructor' }, 'C7'],
  'C7 role __proto__': [{ req: r => r.aws.role = '__proto__' }, 'C7'],
  'C7 role toString': [{ req: r => r.aws.role = 'toString' }, 'C7'],
  'C7 empty Action': [{ req: r => r.aws.session_policy.Statement[0].Action = [] }, 'C7'],
  'C7 null statement': [{ req: r => r.aws.session_policy.Statement = [null] }, 'C7'],
  'C3 other agent': [{ licence: l => l.agent = 'someone.else@dinis' }, 'C3'],
  'C3 other session': [{ licence: l => l.session = 'https://claude.ai/code/session_OTHER' }, 'C3'],
  'C3 not issued': [{ licence: l => l.state = 'suspended' }, 'C3'],
  'C4 halt set': [{ ledger: g => g.halt = { by: 'test' } }, 'C4'],
  'C4 withdrawn': [{ ledger: g => g.licences[0].state = 'revoked' }, 'C4'],
  'C4 not listed': [{ ledger: g => g.licences = [] }, 'C4'],
  'C5 retired key': [{ key: k => k.status = 'retired' }, 'C5'],
  'C5 other fingerprint': [{ key: k => k.signing_fingerprint = 'sha256:1111111111111111' }, 'C5'],
  'C5 other agent': [{ key: k => k.agent = 'someone.else@dinis' }, 'C5'],
  'C7 unknown role': [{ req: r => r.aws.role = 'sws-aws-platform-admin' }, 'C7'],
  'C7 write action': [{ req: r => r.aws.session_policy.Statement[0].Action = ['lambda:DeleteFunction'] }, 'C7'],
  'C7 wildcard': [{ req: r => r.aws.session_policy.Statement[0].Action = 'lambda:*' }, 'C7'],
  'C7 NotAction': [{ req: r => { const s = r.aws.session_policy.Statement[0]; delete s.Action; s.NotAction = ['iam:*']; } }, 'C7'],
  'C7 Deny': [{ req: r => r.aws.session_policy.Statement[0].Effect = 'Deny' }, 'C7'],
  'C7 Condition': [{ req: r => r.aws.session_policy.Statement[0].Condition = {} }, 'C7'],
  'C7 policy over 2,048 characters': [{ req: r => r.aws.session_policy.Statement[0].Sid = 'x'.repeat(2100) }, 'C7'],
  'C8 an hour': [{ req: r => r.aws.duration_seconds = 3600 }, 'C8'],
};
for (const [name, [mut, id]] of Object.entries(bad)) {
  test('stops: ' + name, async () => {
    const r = await run(mut);
    assert.equal(r.ok, false);
    assert.ok(failed(r).includes(id), `expected ${id} to fail, got ${failed(r)}`);
  });
}

test('changing one byte of the request is caught (C1)', async () => {
  const text = JSON.stringify(base());
  const h = await sha256Hex(text);
  const r = await run({ text: text.replace('names', 'Names'), h });
  assert.deepEqual(failed(r), ['C1']);
});

// Leak check: this folder holds no credential, key, token, email or account id.
test('no secrets or identifiers in this folder', () => {
  const dir = dirname(fileURLToPath(import.meta.url));
  const pats = [['(?:AKIA|ASIA)', '[A-Z0-9]{16}'], ['-----BEGIN [A-Z ]*', 'PRIVATE KEY'], ['eyJ[\\w-]{10,}', '\\.eyJ'],
    ['[\\w.+-]+@[\\w-]+', '\\.[a-z]{2,}'], ['(^|[^0-9])[0-9]{12}', '([^0-9]|$)']].map(p => new RegExp(p.join('')));
  for (const f of readdirSync(dir)) {
    if (!statSync(join(dir, f)).isFile()) continue;
    const s = readFileSync(join(dir, f), 'utf8');
    for (const p of pats) assert.ok(!p.test(s), `${f} matches ${p}`);
  }
});

const AK = { repository: 'SovereignWebsite/Site__Agent__AWS', file: 'site/keys/cl-2.aws.example.json', commit: 'b'.repeat(40) };
const KR = { key: RAW + 'Site__Agent__AWS/' + 'b'.repeat(40) + '/site/keys/cl-2.aws.example.json', aws: { account_label: 'twin' } };
test('C5k warns without agent_key (flow-a)', () => { const r = c5k({}, {}, KR); assert.equal(r.ok, true); assert.equal(r.level, 'warn'); });
test('C5k fails without agent_key when strict (grant page)', () => assert.equal(c5k({}, {}, KR, { strict: true }).ok, false));
test('C5k passes when the request points at the file and commit the licence names', () => assert.equal(c5k({ agent_key: AK }, {}, KR, { strict: true }).level, 'pass'));
test('C5k fails when the request points at another commit or file', () => { assert.equal(c5k({ agent_key: AK }, {}, { key: KR.key.replace('b'.repeat(40), 'c'.repeat(40)) }).ok, false); assert.equal(c5k({ agent_key: { ...AK, file: 'site/keys/other.json' } }, {}, KR).ok, false); });
test('C7a: known label passes, unknown fails', () => { assert.equal(c7a(KR).ok, true); assert.equal(c7a({ aws: { account_label: 'account-b' } }).ok, false); });

// cl-2.security gen 7, Q1: the vault lane is part of the hashed request; only endpoint and vault id, only the sgraph service.
test('F: a lane must be { endpoint: https://dev.send.sgraph.ai, vault_id } and nothing more', () => {
  const ok = l => checkFormat(JSON.stringify({ ...base(), lane: l }))[0].ok;
  assert.equal(ok({ endpoint: 'https://dev.send.sgraph.ai', vault_id: 'abcd1234' }), true);
  assert.equal(ok({ endpoint: 'https://evil.example', vault_id: 'abcd1234' }), false);
  assert.equal(ok({ endpoint: 'https://dev.send.sgraph.ai', vault_id: 'ABC' }), false);
  assert.equal(ok({ endpoint: 'https://dev.send.sgraph.ai', vault_id: 'abcd1234', append_token: 'x' }), false, 'the token must stay outside the request');
  assert.equal(ok([]), false);
  assert.equal(checkFormat(JSON.stringify(base()))[0].ok, true, 'no lane is still fine');
});
