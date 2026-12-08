#!/usr/bin/env node
// PoC 6: read this agent's vault append lane (Dinis Cruz, 8 Dec 2026: the browser appends the sealed credentials to the
// agent's lane; nothing is pasted). Lists new entries with the lane's enum (read) key, fetches them, and keeps only
// Licence to Execute envelopes for the request whose hash is given; each is written to a mode-600 file outside any
// repository, for decrypt.mjs to open. Every entry is untrusted: anyone holding the QR can append (the token is public
// by design), so nothing here is run or followed, and an entry for another request or key is skipped.
// API (Site__Tool__CRM crm/tools/drain-inbox.py; Site__Agent__Maestro cl-1 notes 2026-11-25): POST
// <endpoint>/api/vault/append/list|fetch/<vault_id> with header x-sgraph-vault-enum-key.
//   node lane-drain.mjs --lane <lane.json, mode 600, outside the repo> --request-sha256 <64 hex> --to-key <sha256:..> --out <dir>
// Prints file ids, counts and output paths only; never a key, a token or an envelope's content.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
const laneFile = arg('lane'), want = arg('request-sha256'), toKey = arg('to-key'), out = arg('out');
if (!laneFile || !/^[0-9a-f]{64}$/.test(want || '') || !/^sha256:[0-9a-f]{16}$/.test(toKey || '') || !out) { process.stderr.write('usage: --lane --request-sha256 --to-key --out\n'); process.exit(2); }
const lane = JSON.parse(readFileSync(laneFile, 'utf8'));
const okEndpoint = lane.endpoint === 'https://dev.send.sgraph.ai' || (process.env.LTE_TEST_LANE === '1' && /^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(lane.endpoint || ''));
if (!okEndpoint || !/^[a-z0-9]{6,32}$/.test(lane.vault_id || '') || !lane.enum_key) { process.stderr.write('lane-drain: refused: lane file is not a dev.send.sgraph.ai lane with an enum key\n'); process.exit(2); }
const post = async (path, body) => {
  const r = await fetch(`${lane.endpoint}/api/vault/append/${path}/${lane.vault_id}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-sgraph-vault-enum-key': lane.enum_key }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(path + ' answered ' + r.status);
  return r.json();
};
mkdirSync(out, { recursive: true, mode: 0o700 });
const seenFile = join(out, 'seen.json'), seen = new Set(existsSync(seenFile) ? JSON.parse(readFileSync(seenFile, 'utf8')) : []);
let entries = [], after = null;
for (;;) { const body = { include_content: false }; if (after) body.after_file_id = after; const r = await post('list', body); entries = entries.concat(r.entries || []); if (!r.truncated || !(r.entries || []).length) break; after = r.entries[r.entries.length - 1].file_id; }
// Caps (cl-2.security gen 7): at most 500 entries per run, 256 KB per entry; the first valid grant wins, any later one
// for the same request is reported and not saved.
const MAX_ENTRIES = 500, MAX_BYTES = 256 * 1024;
const fresh = entries.filter(e => !seen.has(e.file_id)).slice(0, MAX_ENTRIES);
process.stdout.write(`${entries.length} entries, ${fresh.length} new\n`);
let kept = 0;
for (let i = 0; i < fresh.length; i += 20) {
  const batch = fresh.slice(i, i + 20);
  let files = (await post('fetch', { inbox: batch[0].inbox, file_ids: batch.map(e => e.file_id) })).files;
  if (!files) files = (await post('fetch', { file_ids: batch.map(e => e.file_id) })).files || [];
  for (const f of files) {
    seen.add(f.file_id);
    if (!f.content || f.content.length > MAX_BYTES * 4 / 3 + 4) { process.stdout.write(`${f.file_id}: skipped (too large)\n`); continue; }
    let env = null; try { env = JSON.parse(Buffer.from(f.content, 'base64').toString('utf8')); } catch { /* not ours */ }
    if (!env || env.schema !== 'licence-to-execute/grant/0.1' || env.request_sha256 !== want || env.to_key_fingerprint !== toKey) { process.stdout.write(`${f.file_id}: skipped (not a grant for this request and key)\n`); continue; }
    if (kept || readdirSync(out).some(n => n.startsWith('grant-'))) { process.stdout.write(`${f.file_id}: another grant for this request: reported, not saved (the first one wins)\n`); continue; }
    const p = join(out, `grant-${f.file_id}.json`); writeFileSync(p, JSON.stringify(env), { mode: 0o600 }); kept++;
    process.stdout.write(`${f.file_id}: grant for this request, saved to ${p}\n`);
  }
}
writeFileSync(seenFile, JSON.stringify([...seen]), { mode: 0o600 });
process.stdout.write(`${kept} grant(s) saved\n`);
