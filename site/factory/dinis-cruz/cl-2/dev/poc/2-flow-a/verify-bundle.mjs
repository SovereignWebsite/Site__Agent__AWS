#!/usr/bin/env node
// Usage: node verify-bundle.mjs --client <sign client id> --approvers approvers.json [--jwks jwks.json] < bundle.json
// Reads the statement with git at the bundle's commit and path (run inside that repository's clone), fetches
// Google's keys unless --jwks is given, and prints only the record: never the token, email or sub.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { verifyBundle } from './bundle.mjs';
import { JWKS_URL } from './verify-id-token.mjs';
const arg = n => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : undefined; };
const input = readFileSync(0, 'utf8');
let b; try { b = JSON.parse(input); } catch { console.error('bundle is not JSON'); process.exit(2); }
if (!/^[0-9a-f]{40}$/.test(b.commit || '') || !/^[\w./-]+$/.test(b.path || '') || String(b.path).includes('..')) { console.error('bad commit or path'); process.exit(2); }
const statementText = execFileSync('git', ['show', `${b.commit}:${b.path}`], { encoding: 'utf8' });
const jwks = arg('jwks') ? JSON.parse(readFileSync(arg('jwks'), 'utf8')) : await (await fetch(JWKS_URL)).json();
const approvers = arg('approvers') ? JSON.parse(readFileSync(arg('approvers'), 'utf8')).sub_sha256 || [] : [];
const r = await verifyBundle(b, { statementText, jwks, clientId: arg('client'), approvers });
console.log(JSON.stringify(r.record ? { ok: r.ok, reason: r.reason, record: r.record } : { ok: false, reason: r.reason }, null, 2));
process.exit(r.ok ? 0 : 1);
