// Headless run of poc/grant. api.github.com is answered from GitHub's own saved answer (this container is
// rate-limited): the commit for /commits/<sha>, an empty history for /commits?path= (a first publication).
// Variants tamper one input to show the right check stops it.
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [, , link, commitFile, variant] = process.argv;
  const commit = fs.readFileSync(commitFile, 'utf8');
  const b = await chromium.launch(); const p = await b.newPage();
  await p.route('https://api.github.com/**', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
    body: r.request().url().includes('/commits?') ? '[]' : commit }));
  if (variant === 'halt') await p.route('**/ledger.json', async r => { const res = await r.fetch(); const j = await res.json(); j.halt = { by: 'test' }; r.fulfill({ response: res, body: JSON.stringify(j) }); });
  if (variant === 'retired') await p.route('**/site/keys/cl-2.aws.dev.json', async r => { const res = await r.fetch(); const j = await res.json(); j.status = 'retired'; r.fulfill({ response: res, body: JSON.stringify(j) }); });
  const url = variant === 'changed' ? link.replace(/h=([0-9a-f])/, (m, c) => 'h=' + (c === '0' ? '1' : '0')) : link;
  await p.goto(url); await p.waitForTimeout(7000);
  console.log((await p.textContent('#checks')) + '\nout: ' + (await p.textContent('#out')));
  await b.close();
})();
