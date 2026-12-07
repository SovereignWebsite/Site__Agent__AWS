#!/usr/bin/env node
// PoC 4, the container's side (brief 6.6). Reads a grant envelope on stdin, opens it with `sgit pki decrypt` (the
// container's own key store; the passphrase file is handed to sgit as its input, never read here), checks the request
// hash and expiry, and runs exactly one command with the credentials in that child's environment only.
// Prints only the command's own output; never the credentials. Usage:
//   node decrypt.mjs --key site/keys/<name>.json --h <request sha256> -- <command> [args...] < envelope.json
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, openSync, closeSync, existsSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join } from 'node:path';

const argv = process.argv.slice(2), dd = argv.indexOf('--');
const opt = n => { const i = argv.indexOf('--' + n); return i >= 0 && (dd < 0 || i < dd) ? argv[i + 1] : undefined; };
const cmd = dd >= 0 ? argv.slice(dd + 1) : [];
const die = (m, code = 2) => { process.stderr.write('decrypt: ' + m + '\n'); process.exit(code); };
if (!opt('key') || !/^[0-9a-f]{64}$/.test(opt('h') || '') || !cmd.length) die('usage: --key <key file> --h <sha256> -- <command>');
const fp = JSON.parse(readFileSync(opt('key'), 'utf8')).fingerprint;
let env; try { env = JSON.parse(readFileSync(0, 'utf8')); } catch { die('envelope is not JSON'); }
if (env.schema !== 'licence-to-execute/grant/0.1') die('unknown envelope schema');
if (env.to_key_fingerprint !== fp) die('envelope is for another key');
if (env.request_sha256 !== opt('h')) die('envelope is for another request');

const pass = process.env.SGIT_PASS_FILE || join(homedir(), '.sw-secret', 'sgit-pass');
if (!existsSync(pass)) die('no key passphrase file in this container');
const dir = mkdtempSync(join(tmpdir(), 'lte-'));   // mode 700
let out;
try {
  writeFileSync(join(dir, 'g.enc'), env.payload, { mode: 0o600 });
  const fd = openSync(pass, 'r');
  try { out = spawnSync('sgit', ['pki', 'decrypt', '--fingerprint', fp, '-o', '-', join(dir, 'g.enc')], { stdio: [fd, 'pipe', 'pipe'] }); }
  finally { closeSync(fd); }
} finally { rmSync(dir, { recursive: true, force: true }); }
if (!out || out.status !== 0) die('could not open the envelope with this container\'s key');
let plain; try { plain = JSON.parse(out.stdout.toString('utf8')); } catch { die('envelope did not decrypt to credentials'); }
out.stdout.fill(0);
if (plain.schema !== 'licence-to-execute/credentials/0.1' || plain.request_sha256 !== opt('h')) die('credentials are for another request');
if (!(Date.parse(plain.expiration) > Date.now())) die('credentials have expired');
const c = plain.credentials || {};
const childEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^AWS_/.test(k)));
Object.assign(childEnv, { AWS_ACCESS_KEY_ID: c.AccessKeyId, AWS_SECRET_ACCESS_KEY: c.SecretAccessKey, AWS_SESSION_TOKEN: c.SessionToken });
const r = spawnSync(cmd[0], cmd.slice(1), { stdio: ['ignore', 'inherit', 'inherit'], env: childEnv });
for (const k of Object.keys(c)) c[k] = null;
process.exit(r.status ?? 1);
