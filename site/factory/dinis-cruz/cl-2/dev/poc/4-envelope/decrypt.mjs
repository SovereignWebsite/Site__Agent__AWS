#!/usr/bin/env node
// PoC 4 and 5, the container's side (brief 6.6). Reads a grant envelope on stdin and the committed request from a file;
// opens the envelope with `sgit pki decrypt` (the container's key store; the passphrase file is handed to sgit as its
// input, never read here); checks that it is for this key and this request, not expired, and whose credentials they are:
// the sealed assumed-role ARN must be arn:aws:sts::<account>:assumed-role/<request role>/<request session name>, the
// account taken from this container's own map (the twin's is built in; a real one lives in ~/.lte/accounts.json, never
// committed), and for a real account STS GetCallerIdentity, asked with the credentials in a separate child, must give the
// same ARN (cl-2.aws.iam, cl-2.security gen 4). Then runs one command with the credentials and an allowlisted environment.
// Prints only the command's own output and its own refusals; never the credentials. (JS strings cannot be zeroed: what
// this process held lives until it exits, a moment later.) Usage:
//   node decrypt.mjs --key site/keys/<name>.json --request <committed request file> -- <command> [args...] < envelope.json
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, openSync, closeSync, existsSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const TWIN_ACCOUNT = '111122223333';   // the platform twin's synthetic account (Site__Platform__AWS site/twin.js)
const argv = process.argv.slice(2), dd = argv.indexOf('--');
const opt = n => { const i = argv.indexOf('--' + n); return i >= 0 && (dd < 0 || i < dd) ? argv[i + 1] : undefined; };
const cmd = dd >= 0 ? argv.slice(dd + 1) : [];
const die = (m, code = 2) => { process.stderr.write('decrypt: ' + m + '\n'); process.exit(code); };
if (!opt('key') || !opt('request') || !cmd.length) die('usage: --key <key file> --request <request file> -- <command>');
const fp = JSON.parse(readFileSync(opt('key'), 'utf8')).fingerprint;
const reqText = readFileSync(opt('request'), 'utf8');
const H = createHash('sha256').update(reqText).digest('hex');
const req = JSON.parse(reqText);
let env; try { env = JSON.parse(readFileSync(0, 'utf8')); } catch { die('envelope is not JSON'); }
if (env.schema !== 'licence-to-execute/grant/0.1') die('unknown envelope schema');
if (env.to_key_fingerprint !== fp) die('envelope is for another key');
if (env.request_sha256 !== H) die('envelope is for another request');

const label = req.aws && req.aws.account_label;
let account = label === 'twin' ? TWIN_ACCOUNT : null;
if (!account) { try { account = JSON.parse(readFileSync(process.env.LTE_ACCOUNTS || join(homedir(), '.lte', 'accounts.json'), 'utf8'))[label]; } catch { /* below */ } }
if (!/^\d{12}$/.test(account || '')) die('no account known here for label "' + label + '"');
const expectArn = `arn:aws:sts::${account}:assumed-role/${req.aws.role}/${req.aws.role_session_name}`;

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
if (plain.schema !== 'licence-to-execute/credentials/0.1' || plain.request_sha256 !== H) die('credentials are for another request');
if (!(Date.parse(plain.expiration) > Date.now())) die('credentials have expired');
if (plain.assumed_role_arn !== expectArn) die('credentials are for another identity: expected the request\'s role and session in the expected account');
const c = plain.credentials || {};
// The child's environment, from an allowlist: none of this container's other tokens or AWS settings reach it.
const base = {}; for (const k of ['PATH', 'HOME', 'LANG', 'TZ', 'TMPDIR']) if (process.env[k]) base[k] = process.env[k];
const awsEnv = { ...base, AWS_ACCESS_KEY_ID: c.AccessKeyId, AWS_SECRET_ACCESS_KEY: c.SecretAccessKey, AWS_SESSION_TOKEN: c.SessionToken,
  AWS_REGION: req.aws.region, AWS_DEFAULT_REGION: req.aws.region, AWS_CONFIG_FILE: '/dev/null', AWS_SHARED_CREDENTIALS_FILE: '/dev/null' };
if (label !== 'twin') {
  // Ask AWS itself whose credentials these are, in a separate child; its output is captured, never printed.
  // Proxy: by default the check sees no proxy settings, so behind a proxy it fails closed. LTE_STS_VIA_PROXY=1 lets it
  // use HTTPS_PROXY and its CA: a TLS-inspecting proxy then sees the session token in the request, so opt in only for a
  // proxy you trust. Only these names pass; whoami.mjs itself refuses any endpoint that is not AWS's STS.
  const whoNames = ['STS_ENDPOINT', 'LTE_TEST_STS'].concat(process.env.LTE_STS_VIA_PROXY === '1' ? ['HTTPS_PROXY', 'https_proxy', 'NO_PROXY', 'no_proxy', 'NODE_EXTRA_CA_CERTS'] : []);
  const whoEnv = { ...awsEnv }; for (const k of whoNames) if (process.env[k]) whoEnv[k] = process.env[k];
  if (process.env.LTE_STS_VIA_PROXY === '1') whoEnv.NODE_USE_ENV_PROXY = '1';
  const who = spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), 'whoami.mjs')], { env: whoEnv, stdio: ['ignore', 'pipe', 'pipe'] });
  if (who.status !== 0 || who.stdout.toString().trim() !== expectArn) die('STS says these credentials are not the expected identity');
} else process.stderr.write('decrypt: twin credentials: identity checked against the sealed ARN only (the twin lives in the browser)\n');
// The task's own child gets the same proxy opt-in as the identity check (Dinis, 8 Dec ~02:27 UTC: "accept the proxy
// for now"); without it, behind a proxy, its AWS calls fail closed.
const cmdEnv = { ...awsEnv };
if (process.env.LTE_STS_VIA_PROXY === '1') { for (const k of ['HTTPS_PROXY', 'https_proxy', 'NO_PROXY', 'no_proxy', 'NODE_EXTRA_CA_CERTS']) if (process.env[k]) cmdEnv[k] = process.env[k]; cmdEnv.NODE_USE_ENV_PROXY = '1'; }
// Test endpoints only for the twin: on a real account a loopback endpoint would get the session token in clear
// (cl-2.security gen 6, Site__Agent__Security b00a452).
if (label === 'twin') for (const k of ['LAMBDA_ENDPOINT', 'LTE_TEST_LAMBDA', 'S3_ENDPOINT', 'LTE_TEST_S3']) if (process.env[k]) cmdEnv[k] = process.env[k];
const r = spawnSync(cmd[0], cmd.slice(1), { stdio: ['ignore', 'inherit', 'inherit'], env: cmdEnv });
for (const k of Object.keys(c)) c[k] = null;
process.exit(r.status ?? 1);
