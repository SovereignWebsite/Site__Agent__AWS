// PoC 6: the agent's ListFunctions tool. Dummy values only; a loopback server stands in for Lambda.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), tool = join(here, 'lambda-list.mjs');
const rnd = n => Array.from({ length: n }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ234567'[Math.floor(Math.random() * 30)]).join('');
const creds = { AWS_ACCESS_KEY_ID: 'ASIA' + rnd(16), AWS_SECRET_ACCESS_KEY: rnd(40), AWS_SESSION_TOKEN: rnd(120), AWS_REGION: 'eu-west-2' };
const run = (env) => new Promise(res => { const c = spawn(process.execPath, [tool], { env: { PATH: process.env.PATH, ...env } }); let o = '', e = ''; c.stdout.on('data', d => o += d); c.stderr.on('data', d => e += d); c.on('close', status => res({ status, out: o, err: e })); });

test('lists names and runtimes only, with a SigV4-signed GET', async () => {
  let seen = null;
  const srv = createServer((q, s) => { seen = { url: q.url, auth: q.headers.authorization, token: q.headers['x-amz-security-token'] };
    s.writeHead(200, { 'content-type': 'application/json' }); s.end(JSON.stringify({ Functions: [{ FunctionName: 'f1', Runtime: 'nodejs22.x', Role: 'arn:aws:iam::000000000000:role/x', Environment: { Variables: { SECRET: 'nope' } } }, { FunctionName: 'f2', PackageType: 'Image' }] })); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const r = await run({ ...creds, LAMBDA_ENDPOINT: `http://127.0.0.1:${srv.address().port}/`, LTE_TEST_LAMBDA: '1' });
  srv.close();
  assert.equal(r.status, 0, r.err);
  const o = JSON.parse(r.out);
  assert.deepEqual(o.functions, [{ name: 'f1', runtime: 'nodejs22.x' }, { name: 'f2', runtime: '(container image)' }]);
  assert.ok(!r.out.includes('nope') && !r.out.includes('arn:aws'), 'more than names and runtimes printed');
  assert.equal(seen.url, '/2015-03-31/functions/');
  assert.match(seen.auth, /^AWS4-HMAC-SHA256 Credential=ASIA\w+\/\d{8}\/eu-west-2\/lambda\/aws4_request, SignedHeaders=host;x-amz-date;x-amz-security-token, Signature=[0-9a-f]{64}$/);
  assert.equal(seen.token, creds.AWS_SESSION_TOKEN);
  for (const v of [creds.AWS_SECRET_ACCESS_KEY, creds.AWS_SESSION_TOKEN, creds.AWS_ACCESS_KEY_ID]) assert.ok(!(r.out + r.err).includes(v), 'a credential reached the output');
});
test('refuses any endpoint but AWS Lambda in the region, and a test server without the flag', async () => {
  for (const ep of ['https://evil.example/', 'https://lambda.eu-west-2.amazonaws.com.evil.example/', 'http://lambda.eu-west-2.amazonaws.com/', 'https://lambda.us-east-1.amazonaws.com/', 'http://127.0.0.1:9/']) {
    const r = await run({ ...creds, LAMBDA_ENDPOINT: ep }); assert.equal(r.status, 2, ep); assert.match(r.err, /refused/);
  }
  const r = await run({ ...creds, AWS_REGION: 'nowhere' }); assert.equal(r.status, 2);
});
