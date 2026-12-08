// PoC 6: the agent's S3 bucket-listing tool. Dummy values only; a loopback server stands in for S3.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const tool = join(dirname(fileURLToPath(import.meta.url)), 's3-list.mjs');
const rnd = n => Array.from({ length: n }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ234567'[Math.floor(Math.random() * 30)]).join('');
const creds = { AWS_ACCESS_KEY_ID: 'ASIA' + rnd(16), AWS_SECRET_ACCESS_KEY: rnd(40), AWS_SESSION_TOKEN: rnd(120) };
const run = env => new Promise(res => { const c = spawn(process.execPath, [tool], { env: { PATH: process.env.PATH, ...env } }); let o = '', e = ''; c.stdout.on('data', d => o += d); c.stderr.on('data', d => e += d); c.on('close', status => res({ status, out: o, err: e })); });

test('lists bucket names and creation dates only, with a SigV4-signed GET', async () => {
  let seen = null;
  const srv = createServer((q, s) => { seen = { url: q.url, auth: q.headers.authorization, sha: q.headers['x-amz-content-sha256'], token: q.headers['x-amz-security-token'] };
    s.writeHead(200, { 'content-type': 'application/xml' });
    s.end('<ListAllMyBucketsResult><Owner><ID>owner-id-not-printed</ID></Owner><Buckets><Bucket><Name>b-one</Name><CreationDate>2026-01-02T03:04:05.000Z</CreationDate><BucketRegion>eu-west-2</BucketRegion></Bucket><Bucket><Name>b-two</Name><CreationDate>2025-05-06T07:08:09.000Z</CreationDate></Bucket></Buckets></ListAllMyBucketsResult>'); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const r = await run({ ...creds, S3_ENDPOINT: `http://127.0.0.1:${srv.address().port}/`, LTE_TEST_S3: '1' });
  srv.close();
  assert.equal(r.status, 0, r.err);
  assert.deepEqual(JSON.parse(r.out), { count: 2, buckets: [{ name: 'b-one', created: '2026-01-02T03:04:05.000Z' }, { name: 'b-two', created: '2025-05-06T07:08:09.000Z' }] });
  assert.ok(!r.out.includes('owner-id-not-printed'), 'the owner id was printed');
  assert.equal(seen.url, '/');
  assert.match(seen.auth, /^AWS4-HMAC-SHA256 Credential=ASIA\w+\/\d{8}\/us-east-1\/s3\/aws4_request, SignedHeaders=host;x-amz-content-sha256;x-amz-date;x-amz-security-token, Signature=[0-9a-f]{64}$/);
  assert.equal(seen.sha, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(seen.token, creds.AWS_SESSION_TOKEN);
  for (const v of Object.values(creds)) assert.ok(!(r.out + r.err).includes(v), 'a credential reached the output');
});
test('refuses any endpoint but AWS S3, and a test server without the flag', async () => {
  for (const ep of ['https://evil.example/', 'https://s3.amazonaws.com.evil.example/', 'http://s3.amazonaws.com/', 'https://s3.eu-west-2.amazonaws.com/', 'http://127.0.0.1:9/']) {
    const r = await run({ ...creds, S3_ENDPOINT: ep }); assert.equal(r.status, 2, ep); assert.match(r.err, /refused/);
  }
});
