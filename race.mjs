const { launchBrowser, ...rest } = await import('file://' + process.argv[2]);
const exe = process.env.MVL_BROWSER ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const LAB = 'https://planetarycommonstate.org/PCS_OBSERVATORY/experimental/mathematical-verification/';
const browser = await launchBrowser(exe), n = Number(process.argv[3]), errors = { old: [], new: [] }, end = Date.now() + 70_000;
const ready = 'document.documentElement.dataset.ready !== undefined';
const ways = {
  old: async (p) => { await p.click('a[data-i18n="axis.link"]'); await p.waitFor(ready, 'ready', 15000); await p.goto(`${LAB}research-axis/#HODGE`); await p.waitFor(ready, 'ready', 15000); },
  new: async (p) => { await p.goto(`${LAB}research-axis/#HODGE`); await p.waitFor(ready, 'ready', 15000); },
};
const runs = { old: 0, new: 0 };
for (let i = 0; i < n && Date.now() < end; i++) for (const way of ['old', 'new']) {
  const p = await browser.newPage(); 
  try { await p.goto(LAB); await ways[way](p); } catch (e) { errors[way].push(e.message.slice(0, 90)); }
  runs[way]++; await p.close();
}
for (const way of ['old', 'new']) console.log(way, `failed ${errors[way].length} of ${runs[way]}`, [...new Set(errors[way])]);
await browser.close();
