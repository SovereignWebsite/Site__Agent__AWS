// PoC 4 end to end on the live grant page: every check passes (GitHub's API answered from its saved answer; the licence
// given the agent_key it will carry once re-issued), the page seals DUMMY credentials, and the envelope is written to a file.
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [, , link, commitFile, out, keyUrl] = process.argv;
  const commit = fs.readFileSync(commitFile, 'utf8');
  const m = keyUrl.match(/^https:\/\/raw\.githubusercontent\.com\/([^/]+\/[^/]+)\/([0-9a-f]{40})\/(.+)$/);
  const b = await chromium.launch(); const p = await b.newPage();
  await p.route('https://api.github.com/**', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: r.request().url().includes('/commits?') ? '[]' : commit }));
  await p.route('**/licences/cl-2.aws.dev/gen1/licence.json', async r => { const res = await r.fetch(); const j = await res.json(); j.agent_key = { repository: m[1], commit: m[2], file: m[3] }; r.fulfill({ response: res, body: JSON.stringify(j) }); });
  await p.goto(link); await p.waitForTimeout(7000);
  console.log(await p.textContent('#checks')); console.log('out:', await p.textContent('#out'));
  if (await p.$eval('#seal', e => e.hidden)) { console.log('no seal button'); await b.close(); process.exit(1); }
  await p.click('#seal'); await p.waitForTimeout(3000);
  fs.writeFileSync(out, await p.inputValue('#envelope'), { mode: 0o600 });
  console.log('envelope written,', fs.statSync(out).size, 'bytes');
  await b.close();
})();
