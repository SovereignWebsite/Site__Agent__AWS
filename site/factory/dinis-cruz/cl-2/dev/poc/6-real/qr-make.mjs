#!/usr/bin/env node
// PoC 6: the agent's request QR (Dinis Cruz, 8 Dec 2026: a QR, not a link). Prints the QR's text and writes the QR as
// a GIF: 'sws-lte:' + base64url JSON { v: 1, repo, commit, path, h, lane: { endpoint, vault_id, append_token } }.
// The append token is write-only (anyone holding it can add to the lane, nobody can read it), so the QR may be shown.
// The agent's public key is not in the QR: the grant page takes it from the pinned, checked key file.
//   node qr-make.mjs --repo <owner/repo> --commit <40 hex> --path <request path> --lane <lane.json> --out <file.gif>
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import qrcode from './vendor/qrcode-generator/2.0.4/qrcode.mjs';
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
const repo = arg('repo'), commit = arg('commit'), path = arg('path'), out = arg('out');
if (!repo || !/^[0-9a-f]{40}$/.test(commit || '') || !path || !arg('lane') || !out) { process.stderr.write('usage: --repo --commit --path --lane --out\n'); process.exit(2); }
const l = JSON.parse(readFileSync(arg('lane'), 'utf8'));
const lane = { endpoint: l.endpoint, vault_id: l.vault_id, append_token: l.append_token };   // only these three leave
const h = createHash('sha256').update(readFileSync(path)).digest('hex');
// The request must name this same lane (cl-2.security gen 7, Q1); the page refuses a QR whose lane differs.
const req = JSON.parse(readFileSync(path, 'utf8'));
if (!req.lane || req.lane.endpoint !== lane.endpoint || req.lane.vault_id !== lane.vault_id) { process.stderr.write('qr-make: refused: the request does not name this lane\n'); process.exit(2); }
const text = 'sws-lte:' + Buffer.from(JSON.stringify({ v: 1, repo, commit, path, h, lane })).toString('base64url');
const qr = qrcode(0, 'M'); qr.addData(text, 'Byte'); qr.make();
writeFileSync(out, Buffer.from(qr.createDataURL(6, 16).split(',')[1], 'base64'));
process.stdout.write(text + '\n');
