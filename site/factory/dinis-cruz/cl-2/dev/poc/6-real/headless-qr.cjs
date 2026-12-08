// PoC 5 and 6, headless on the grant page (working copy of Site__Platform__AWS served locally). Test-only stand-ins:
// Google's sign-in script and JWKS (a test key; nonce = request hash), the granter list (the test sub's hash), GitHub's
// API (a saved answer: this container is rate-limited), and the append lane (captures what the page appends).
// Modes (env): QRTEST=<qr picture> drops an agent's QR on the page; REALTEST=<session name> saves a test account on the
// page's device store and answers STS with a stand-in (no AWS call). cl-2.security gen 7 (Site__Agent__Security cf3679d):
// keep the crafted-QR stop in the tests: run once with a matching QR (expect "Delivered") and once with a QR naming a
// lane the request does not commit (expect "Stopped: the QR names a vault lane ...").
//   NODE_PATH=$(npm root -g) QRTEST=qr.gif node headless-qr.cjs "x#h=<request hash>" <saved commit API answer> <out prefix>
const { chromium } = require('playwright'); const fs = require('fs'); const crypto = require('crypto');
(async () => {
  const [, , link, commitFile, out, variant] = process.argv;
  const h = decodeURIComponent(link.match(/h=([0-9a-f]{64})/)[1]);
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'test', alg: 'RS256', use: 'sig' };
  const sub = 'test-granter-' + crypto.randomBytes(4).toString('hex'), subHash = crypto.createHash('sha256').update(sub).digest('hex');
  const b64u = o => Buffer.from(JSON.stringify(o)).toString('base64url'), now = Math.floor(Date.now() / 1000);
  const platform = '374618197906-2c9maqqsu96dc63pk3uhbjog157j4nom.apps.googleusercontent.com';
  const hd = b64u({ alg: 'RS256', kid: 'test', typ: 'JWT' }), pl = b64u({ iss: 'https://accounts.google.com', aud: platform, azp: platform, sub, iat: now - 5, exp: now + 3600, nonce: h });
  const token = hd + '.' + pl + '.' + crypto.createSign('RSA-SHA256').update(hd + '.' + pl).sign(privateKey).toString('base64url');
  const b = await chromium.launch(); const REALTEST = process.env.REALTEST; const QRTEST = process.env.QRTEST; let appended = null; const p = await b.newPage({ viewport: { width: +(process.env.W || 1440), height: 1000 }, deviceScaleFactor: 2, colorScheme: process.env.SCHEME || 'light' });
  await p.route('https://accounts.google.com/gsi/client', r => r.fulfill({ contentType: 'text/javascript', body: `window.google = { accounts: { id: { initialize: o => { window.__cb = o.callback; }, renderButton: () => {}, disableAutoSelect: () => {}, prompt: () => setTimeout(() => window.__cb({ credential: ${JSON.stringify(token)} }), 300) } } };` }));
  await p.route('https://www.googleapis.com/oauth2/v3/certs', r => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ keys: [jwk] }) }));
  const commit = fs.readFileSync(commitFile, 'utf8');
  await p.route('https://api.github.com/**', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: r.request().url().includes('/commits?') ? '[]' : commit }));
  // Local, not yet deployed: the changed page files are served from the working copy.
  const L = '/home/user/site__platform__aws/site/poc/';
  await p.route(u => u.origin === 'https://aws.platform.sovereignweb.site' && (u.pathname.startsWith('/poc/') || u.pathname.startsWith('/vendor/')) && u.pathname !== '/poc/grant/grant.js', r => { const u = new URL(r.request().url()); let f = u.pathname.startsWith('/vendor/') ? L + '../' + u.pathname.slice(1) : L + u.pathname.slice(5); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) return r.continue(); r.fulfill({ contentType: f.endsWith('.html') ? 'text/html' : 'text/javascript', body: fs.readFileSync(f, 'utf8') }); });
  await p.route('https://aws.platform.sovereignweb.site/poc/grant/grant.js', r => { let t = fs.readFileSync(L + 'grant/grant.js', 'utf8'); if (variant !== 'not-granter') t = t.replace(/const GRANTERS = \[[^\]]*\]/, `const GRANTERS = ['${subHash}']`); r.fulfill({ contentType: 'text/javascript', body: t }); });
  if (REALTEST) {
    await p.route('https://sts.amazonaws.com/', r => r.fulfill({ status: 200, contentType: 'text/xml', headers: { 'access-control-allow-origin': '*' }, body: '<AssumeRoleWithWebIdentityResponse><AssumeRoleWithWebIdentityResult><SubjectFromWebIdentityToken>' + sub + '</SubjectFromWebIdentityToken><AssumedRoleUser><Arn>arn:aws:sts::000000000000:assumed-role/sws-aws-platform-read-lambda/' + REALTEST + '</Arn></AssumedRoleUser><Credentials><AccessKeyId>' + ['AS', 'IA'].join('') + 'FAKE'.repeat(4) + '</AccessKeyId><SecretAccessKey>fakesecretfakesecretfakesecretfakesecret</SecretAccessKey><SessionToken>FAKETOKEN' + 'x'.repeat(300) + '</SessionToken><Expiration>' + new Date(Date.now() + 900000).toISOString() + '</Expiration></Credentials></AssumeRoleWithWebIdentityResult></AssumeRoleWithWebIdentityResponse>' }));
    await p.goto('https://aws.platform.sovereignweb.site/poc/grant/?example'); await p.waitForTimeout(800);
    await p.evaluate(() => SealedStore.seal('accounts', [{ id: '000000000000', label: 'test-real' }], Date.now() + 3600000));
  }
  await p.route('https://dev.send.sgraph.ai/api/vault/append/write/**', r => { appended = { url: r.request().url(), body: JSON.parse(r.request().postData()) }; r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"file_id":"test"}' }); });
  if (QRTEST) { await p.goto('https://aws.platform.sovereignweb.site/poc/grant/'); await p.waitForTimeout(1500); console.log('intake shown:', await p.isVisible('#intake')); await Promise.all([p.waitForNavigation().catch(() => {}), p.setInputFiles('#intakeFile', QRTEST)]); await p.waitForTimeout(9000); console.log('intake says:', await p.textContent('#intakeOut').catch(() => '')); console.log('hash has lane:', (await p.evaluate(() => location.hash)).includes('lane=')); }
  else { await p.goto(link); await p.reload(); await p.waitForTimeout(9000); }
  await p.screenshot({ path: out + '.1-signed-in.png', fullPage: true });
  if (await p.isVisible('#grant')) { await p.click('#grant'); await p.waitForTimeout(2500); }
  await p.screenshot({ path: out + '.2-granted.png', fullPage: true });
  await p.click('[data-node=keycommit]').catch(() => {}); await p.waitForTimeout(300);
  await (await p.$('#xp')).screenshot({ path: out + '.3-hood.png' });
  await p.click('[data-node=sts]').catch(() => {}); await p.waitForTimeout(300);
  await (await p.$('#xp')).screenshot({ path: out + '.4-sts.png' });
  await p.click('[data-filter=code]'); await p.waitForTimeout(200); const codeRows = await p.$$eval('.xr', e => e.map(x => x.querySelector('.xn').textContent)); console.log('code rows:', codeRows.join(' | '));
  await p.click('.xr.code >> nth=3').catch(() => {}); await p.waitForTimeout(200);
  await (await p.$('#xp')).screenshot({ path: out + '.5-code.png' });
  await p.click('[data-filter=all]'); await p.click('.xr[data-id] >> nth=2'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(200); console.log('arrow test:', await p.textContent('#xp-detail h3'), '| focused:', await p.evaluate(() => document.activeElement.textContent.slice(0, 40))); await p.hover('.l-hash'); await p.waitForTimeout(300);
  console.log('hover hash lights:', await p.$$eval('.check.hl', e => e.map(x => x.id).join(',')));
  await p.screenshot({ path: out + '.6-top.png', clip: { x: 0, y: 0, width: +(process.env.W || 1440), height: 1300 } });
  const html = await p.content(); console.log('real STS seen in DOM:', (await p.content()).includes('real AWS'), '| sub in DOM?', (await p.content()).includes(sub)); console.log('AWS key in DOM?', new RegExp('(' + ['AK', 'IA'].join('') + '|' + ['AS', 'IA'].join('') + ')[A-Z0-9]{12}').test(html) ? 'FOUND' : 'no'); console.log('detail has secret?', /eyJ[\w-]{10,}\./.test(await p.content()) ? 'TOKEN FOUND' : 'no token in page');
  console.log((await p.$$eval('.check', e => e.map(x => x.className.replace('check ','') + ' ' + x.id))).join(' | ')); console.log('twin:', await p.textContent('#twin')); console.log('flow:', await p.$$eval('#flow li', e => e.map(x => x.className).join(','))); console.log('out:', await p.textContent('#out'));
  const env = await p.inputValue('#envelope').catch(() => '');
  if (env) { fs.writeFileSync(out, env, { mode: 0o600 }); console.log('envelope written,', env.length, 'chars'); }
  console.log('KEY after hand-back:', await p.evaluate(() => typeof KEY === 'undefined' ? 'module-scoped' : KEY));
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  if (env) { await p.click('#copy'); await p.waitForTimeout(300); console.log('after copy: envelope', JSON.stringify(await p.inputValue('#envelope')), 'hidden', await p.$eval('#handback', e => e.hidden), '| out:', await p.textContent('#out')); }
  if (appended) { console.log('appended to:', appended.url, '| token ok:', appended.body.append_token === 'fake-token-123'); fs.writeFileSync(out + '.appended.json', Buffer.from(appended.body.payload, 'base64').toString(), { mode: 0o600 }); }
  console.log('delivery text:', await p.textContent('#delivery').catch(() => ''));
  await b.close();
})();
