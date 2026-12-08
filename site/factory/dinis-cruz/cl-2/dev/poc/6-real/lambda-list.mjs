#!/usr/bin/env node
// PoC 6: the agent's one task with the granted credentials: Lambda ListFunctions in the request's region, printing
// names and runtimes only. AWS SigV4 in plain node (no SDK, no CLI). Reads AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY,
// AWS_SESSION_TOKEN and AWS_REGION from its own environment (set by decrypt.mjs for this child only).
// Endpoint: https://lambda.<region>.amazonaws.com only; with LTE_TEST_LAMBDA=1, also a loopback test server.
import { createHash, createHmac } from 'node:crypto';
const E = process.env, region = E.AWS_REGION || '';
if (!/^[a-z]{2}(-[a-z]+)+-\d$/.test(region)) { process.stderr.write('lambda-list: refused: no valid AWS_REGION\n'); process.exit(2); }
const ep = E.LAMBDA_ENDPOINT || `https://lambda.${region}.amazonaws.com/`;
if (ep !== `https://lambda.${region}.amazonaws.com/` && !(E.LTE_TEST_LAMBDA === '1' && /^http:\/\/127\.0\.0\.1:\d{1,5}\/$/.test(ep))) {
  process.stderr.write('lambda-list: refused: endpoint is not AWS Lambda in ' + region + '\n'); process.exit(2);
}
const base = new URL(ep), path = '/2015-03-31/functions/';
const date = new Date().toISOString().replace(/[:-]|\.\d{3}/g, ''), day = date.slice(0, 8);
const h = s => createHash('sha256').update(s).digest('hex'), mac = (k, s) => createHmac('sha256', k).update(s).digest();
const headers = { host: base.host, 'x-amz-date': date };
if (E.AWS_SESSION_TOKEN) headers['x-amz-security-token'] = E.AWS_SESSION_TOKEN;
const names = Object.keys(headers).sort();
const canon = ['GET', path, '', names.map(n => n + ':' + headers[n] + '\n').join(''), names.join(';'), h('')].join('\n');
const scope = `${day}/${region}/lambda/aws4_request`;
const toSign = ['AWS4-HMAC-SHA256', date, scope, h(canon)].join('\n');
const kSig = mac(mac(mac(mac('AWS4' + E.AWS_SECRET_ACCESS_KEY, day), region), 'lambda'), 'aws4_request');
headers.authorization = `AWS4-HMAC-SHA256 Credential=${E.AWS_ACCESS_KEY_ID}/${scope}, SignedHeaders=${names.join(';')}, Signature=${createHmac('sha256', kSig).update(toSign).digest('hex')}`;
const r = await fetch(new URL(path, base), { headers });
const t = await r.text();
if (!r.ok) { let m = ''; try { m = JSON.parse(t).Message || JSON.parse(t).message || ''; } catch { /* not JSON */ } process.stderr.write('lambda-list: AWS answered ' + r.status + (m ? ': ' + m.replace(/arn:aws:[^\s]+/g, '[arn]') : '') + '\n'); process.exit(1); }
const fns = (JSON.parse(t).Functions || []).map(f => ({ name: f.FunctionName, runtime: f.Runtime || '(container image)' }));
process.stdout.write(JSON.stringify({ region, count: fns.length, functions: fns }, null, 2) + '\n');
