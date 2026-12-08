#!/usr/bin/env node
// STS GetCallerIdentity, signed with AWS SigV4 in plain node (no SDK, no CLI): prints only the caller's Arn.
// Reads AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_SESSION_TOKEN from its own environment (set by decrypt.mjs for this
// child only). Endpoint: AWS's STS only (https://sts.amazonaws.com/ or https://sts.<region>.amazonaws.com/); with
// LTE_TEST_STS=1, also a loopback test server (http://127.0.0.1:<port>/). Anything else is refused before a request.
import { createHash, createHmac } from 'node:crypto';
const E = process.env, ep = E.STS_ENDPOINT || 'https://sts.amazonaws.com/';
if (!/^https:\/\/sts(\.[a-z]{2}(-[a-z]+)+-\d)?\.amazonaws\.com\/$/.test(ep) && !(E.LTE_TEST_STS === '1' && /^http:\/\/127\.0\.0\.1:\d{1,5}\/$/.test(ep))) {
  process.stderr.write('whoami: refused: STS_ENDPOINT is not an AWS STS address\n'); process.exit(2);
}
const url = new URL(ep);
const body = 'Action=GetCallerIdentity&Version=2011-06-15', region = 'us-east-1', service = 'sts';
const date = new Date().toISOString().replace(/[:-]|\.\d{3}/g, ''), day = date.slice(0, 8);
const h = s => createHash('sha256').update(s).digest('hex'), mac = (k, s) => createHmac('sha256', k).update(s).digest();
const headers = { 'content-type': 'application/x-www-form-urlencoded; charset=utf-8', host: url.host, 'x-amz-date': date };
if (E.AWS_SESSION_TOKEN) headers['x-amz-security-token'] = E.AWS_SESSION_TOKEN;
const names = Object.keys(headers).sort();
const canon = ['POST', url.pathname, '', names.map(n => n + ':' + headers[n] + '\n').join(''), names.join(';'), h(body)].join('\n');
const scope = `${day}/${region}/${service}/aws4_request`;
const toSign = ['AWS4-HMAC-SHA256', date, scope, h(canon)].join('\n');
const kSig = mac(mac(mac(mac('AWS4' + E.AWS_SECRET_ACCESS_KEY, day), region), service), 'aws4_request');
headers.authorization = `AWS4-HMAC-SHA256 Credential=${E.AWS_ACCESS_KEY_ID}/${scope}, SignedHeaders=${names.join(';')}, Signature=${createHmac('sha256', kSig).update(toSign).digest('hex')}`;
const r = await fetch(url, { method: 'POST', headers, body });
const t = await r.text(), m = t.match(/<Arn>([^<]+)<\/Arn>/);
if (!r.ok || !m) { process.stderr.write('whoami: STS answered ' + r.status + '\n'); process.exit(1); }
process.stdout.write(m[1] + '\n');
