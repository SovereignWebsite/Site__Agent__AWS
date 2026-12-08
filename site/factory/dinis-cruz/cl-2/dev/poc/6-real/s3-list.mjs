#!/usr/bin/env node
// PoC 6's first real task (Dinis Cruz, 8 Dec 2026 ~03:00 UTC: "List S3 bucket names"): S3 ListBuckets with the granted
// credentials, printing bucket names and creation dates only. AWS SigV4 in plain node (no SDK, no CLI). Reads
// AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY and AWS_SESSION_TOKEN from its own environment (set by decrypt.mjs for this
// child only). Endpoint: https://s3.amazonaws.com/ only; with LTE_TEST_S3=1, also a loopback test server.
import { createHash, createHmac } from 'node:crypto';
const E = process.env, ep = E.S3_ENDPOINT || 'https://s3.amazonaws.com/';
if (ep !== 'https://s3.amazonaws.com/' && !(E.LTE_TEST_S3 === '1' && /^http:\/\/127\.0\.0\.1:\d{1,5}\/$/.test(ep))) {
  process.stderr.write('s3-list: refused: endpoint is not AWS S3\n'); process.exit(2);
}
const base = new URL(ep), region = 'us-east-1', service = 's3';
const date = new Date().toISOString().replace(/[:-]|\.\d{3}/g, ''), day = date.slice(0, 8);
const h = s => createHash('sha256').update(s).digest('hex'), mac = (k, s) => createHmac('sha256', k).update(s).digest();
const headers = { host: base.host, 'x-amz-content-sha256': h(''), 'x-amz-date': date };
if (E.AWS_SESSION_TOKEN) headers['x-amz-security-token'] = E.AWS_SESSION_TOKEN;
const names = Object.keys(headers).sort();
const canon = ['GET', '/', '', names.map(n => n + ':' + headers[n] + '\n').join(''), names.join(';'), h('')].join('\n');
const scope = `${day}/${region}/${service}/aws4_request`;
const toSign = ['AWS4-HMAC-SHA256', date, scope, h(canon)].join('\n');
const kSig = mac(mac(mac(mac('AWS4' + E.AWS_SECRET_ACCESS_KEY, day), region), service), 'aws4_request');
headers.authorization = `AWS4-HMAC-SHA256 Credential=${E.AWS_ACCESS_KEY_ID}/${scope}, SignedHeaders=${names.join(';')}, Signature=${createHmac('sha256', kSig).update(toSign).digest('hex')}`;
const r = await fetch(new URL('/', base), { headers });
const t = await r.text();
if (!r.ok) { const code = (t.match(/<Code>([^<]+)<\/Code>/) || [])[1] || ''; process.stderr.write('s3-list: AWS answered ' + r.status + (code ? ' ' + code : '') + '\n'); process.exit(1); }
const buckets = [...t.matchAll(/<Bucket>([\s\S]*?)<\/Bucket>/g)].map(m => ({ name: (m[1].match(/<Name>([^<]+)<\/Name>/) || [])[1], created: (m[1].match(/<CreationDate>([^<]+)<\/CreationDate>/) || [])[1] }));
process.stdout.write(JSON.stringify({ count: buckets.length, buckets }, null, 2) + '\n');
