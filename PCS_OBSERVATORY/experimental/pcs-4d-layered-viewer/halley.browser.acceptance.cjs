// Actual pinned JPL ephemerides only; failures are explicit HTTP/hash injections.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {createHash} = require('node:crypto');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '../../..');
const out = process.env.PCS_4D_HALLEY_EVIDENCE || '/workspace/pcs-4d-halley-verification/browser';
const id = 'sbdb:1000036';
const productPath = 'halley-source-v1/product.json';
const mime = {'.html':'text/html', '.mjs':'application/javascript', '.js':'application/javascript', '.css':'text/css', '.json':'application/json'};
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

(async () => {
  fs.mkdirSync(out, {recursive:true});
  const server = http.createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = path.resolve(root, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      response.writeHead(404); response.end(); return;
    }
    response.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).pipe(response);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = process.env.PCS_4D_ORIGIN || `http://127.0.0.1:${server.address().port}`;
  const url = origin + '/PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/';
  const browser = await chromium.launch({executablePath:'/usr/bin/chromium', headless:true, args:['--no-sandbox','--disable-dev-shm-usage']});
  const report = {url, checkedAt:new Date().toISOString(), mode:'Pinned Halley JPL state vectors; no synthetic ephemerides', tests:[], screenshots:[], errors:[]};
  const snapshot = page => page.evaluate(() => PCS4DDebug.snapshot());
  const bundle = page => page.evaluate(() => PCS4DDebug.exportBundle());
  async function openPage() {
    const page = await browser.newPage({viewport:{width:1440,height:1000}, acceptDownloads:true});
    page.setDefaultTimeout(60000);
    page.on('pageerror', error => report.errors.push(error.message));
    return page;
  }
  async function ready(page) {
    await page.goto(url, {waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => window.PCS4DDebug?.snapshot().ready && window.PCS4DArchiveDebug?.snapshot().ready);
  }
  try {
    const expected = JSON.parse(fs.readFileSync(path.join(__dirname, productPath), 'utf8'));
    assert.equal(expected.canonicalObjectId, id);
    assert.equal(expected.samples.length, 64);
    const page = await openPage(); await ready(page);
    assert.equal((await snapshot(page)).productCount, 17);
    const checkbox = page.locator(`[data-object="${id}"]`);
    assert.equal(await checkbox.count(), 1);
    assert.match(await checkbox.locator('..').textContent(), /1P\/Halley.*64 samples/);
    assert.equal((await snapshot(page)).pending.some(p => p.canonicalObjectId === id), false);
    const initialHash = await page.evaluate(() => PCS4DDebug.scientificFingerprint());

    await checkbox.check();
    await page.locator('[data-object="mars"]').uncheck();
    await page.locator('#object-a').selectOption('earth');
    await page.locator('#object-b').selectOption(id);
    let state = await snapshot(page);
    assert.deepEqual(new Set(state.selected), new Set(['earth', id]));
    assert.equal(state.analysisError, null);
    assert.equal(state.analysis.contract.objectB, id);
    assert.equal(state.analysis.temporal.commonSampleCount, 64);
    assert.equal(state.analysis.temporal.status, 'SAMPLED_TEMPORAL_ANALYSIS');
    assert.equal(state.analysis.geometric.status, 'SAMPLED_GEOMETRIC_MINIMUM');
    const selected = await bundle(page), halley = selected.scientific.products.find(p => p.canonicalObjectId === id);
    assert.deepEqual(halley.samples, expected.samples);
    assert.equal(halley.timeScale, 'UTC');
    assert.equal(halley.velocityTimeScale, 'TDB');
    assert.equal(halley.positionUnits, 'AU');
    assert.equal(halley.velocityUnits, 'AU/day');
    assert(halley.samples.every(s => s.velocity.length === 3 && s.velocity.every(Number.isFinite)));
    assert.notEqual(halley.dataLevel, 'SOURCE_MEASUREMENT');
    assert.equal(halley.sourceHash, expected.sourceHash);
    assert.equal(halley.source.retrievedAt, expected.source.retrievedAt);
    assert(halley.source.license && halley.uncertainty && halley.quality);
    assert(halley.limitations.length > 0);
    assert(state.analysis.temporal.samples[0].relativeVelocity !== null);
    assert(state.analysis.temporal.samples.slice(1).every(s => s.relativeVelocity === null));
    assert(state.camera.radius > 15, 'Physical framing includes Halley at more than 30 AU, not just the Earth scene');
    for (const sample of halley.samples) {
      assert(Math.hypot(...sample.position.map((x,i)=>x-state.camera.target[i])) <= state.camera.radius * (1+1e-12));
    }
    report.tests.push('Halley is selectable as the 17th source; all 64 stored position/velocity states and metadata match the pinned product; Earth/Halley has 64 exact common epochs');

    const cameraBefore = state.camera;
    for (const view of ['xy','xz','yz','free']) await page.locator(`[data-view="${view}"]`).click();
    await page.locator('#scene').scrollIntoViewIfNeeded(); await page.locator('#scene').focus();
    for (let i=0;i<44;i++) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowUp'); await page.keyboard.press('Shift+ArrowLeft'); await page.keyboard.press('+');
    assert.notDeepEqual((await snapshot(page)).camera, cameraBefore);
    assert.equal(await page.evaluate(() => PCS4DDebug.scientificFingerprint()), initialHash);
    assert.equal((await bundle(page)).scientificHash, selected.scientificHash);
    await page.locator('#epoch-select').selectOption('25');
    assert.equal((await snapshot(page)).epoch, expected.samples[25].epoch);
    const at25 = await bundle(page);
    assert(at25.render.commands.some(command => command.kind === 'arrow'));
    assert(at25.render.commands.some(command => command.kind === 'text' && command.text === '1P/Halley'));
    await page.locator('#frame-all').click();
    const framed = await bundle(page), label = framed.render.commands.find(command => command.kind === 'text' && command.text === '1P/Halley');
    assert(label.p.x >= 0 && label.p.x <= framed.display.viewport.width);
    assert(label.p.y >= 0 && label.p.y <= framed.display.viewport.height);
    assert.equal(await page.evaluate(() => PCS4DDebug.scientificFingerprint()), initialHash);
    report.tests.push('360-degree camera and stored-time navigation preserve source hashes; Halley label and velocity arrow render at a later stored epoch');

    await page.locator('[data-archive-search]').fill('Halley');
    await page.waitForFunction(() => PCS4DArchiveDebug.snapshot().matchedCount > 0);
    const entry = await page.evaluate(() => PCS4DArchiveDebug.entries().find(e => e.productId === 'pcs-cartography:orbit-map:1p-halley:phase-1:full'));
    assert(entry);
    await page.locator('[data-archive-products]').selectOption(entry.entryKey);
    await page.waitForFunction(key => !PCS4DArchiveDebug.snapshot().loading && PCS4DArchiveDebug.snapshot().selectedEntryKey === key, entry.entryKey);
    assert.equal(await page.locator('[data-archive-orbit]').isEnabled(), true);
    await checkbox.uncheck();
    await page.locator('[data-archive-orbit]').click();
    await page.waitForFunction(id => PCS4DDebug.snapshot().selected.includes(id), id);
    assert.equal((await snapshot(page)).analysis.contract.objectB, id);
    const reentered = (await bundle(page)).scientific.products.find(p => p.canonicalObjectId === id);
    assert.deepEqual(reentered.samples, expected.samples);
    assert.equal(await page.evaluate(() => PCS4DArchiveDebug.snapshot().entryCount), 218);
    report.tests.push('Archive Halley search and Load orbital comparison open the separately sourced time trajectory without assigning times to the static orbit or altering 218 archive entries');

    const downloadPromise = page.waitForEvent('download');
    await page.locator('[data-export="json"]').click();
    const download = await downloadPromise;
    await download.saveAs(path.join(out, 'halley-scientific-export.json'));
    const exported = JSON.parse(fs.readFileSync(path.join(out, 'halley-scientific-export.json'), 'utf8'));
    assert.deepEqual(exported.scientific.products.find(p => p.canonicalObjectId === id), reentered);
    assert.equal(exported.scientific.analysis.contract.objectB, id);
    assert.equal(exported.scientific.analysis.temporal.commonSampleCount, 64);
    report.tests.push('Downloaded Scientific JSON preserves all Halley source states, provenance, units, validity, uncertainties and pair-analysis results');

    await page.locator('#reset-camera').click(); await page.locator('#orbital-workspace').scrollIntoViewIfNeeded();
    await page.screenshot({path:path.join(out,'halley-desktop.png')}); report.screenshots.push('halley-desktop.png');
    await page.setViewportSize({width:390,height:844});
    assert.equal((await snapshot(page)).overflow,false);
    await checkbox.scrollIntoViewIfNeeded();
    await page.screenshot({path:path.join(out,'halley-mobile.png')}); report.screenshots.push('halley-mobile.png');
    assert.equal(await page.evaluate(() => PCS4DDebug.scientificFingerprint()), initialHash);
    await page.close();

    for (const fault of ['http', 'hash']) {
      const broken = await openPage();
      await broken.route('**/' + productPath, route => route.fulfill(fault === 'http'
        ? {status:503, body:'Explicit injected source failure'}
        : {contentType:'application/json', body:Buffer.concat([fs.readFileSync(path.join(__dirname,productPath)),Buffer.from(' ')])}));
      await ready(broken);
      const state = await snapshot(broken);
      assert.equal(state.productCount,16);
      assert.equal(await broken.locator(`[data-object="${id}"]`).count(),0);
      const pending = state.pending.find(p => p.canonicalObjectId === id);
      assert(pending);
      assert.equal(pending.status,'SOURCE_PENDING');
      assert.match(pending.reasons.join(' '),fault === 'http' ? /SOURCE_UNAVAILABLE/ : /SOURCE_HASH_MISMATCH/);
      assert.equal(state.analysis.temporal.commonSampleCount,64);
      assert.equal(state.analysis.geometric.minimum.distance,1.4198830974166603);
      await broken.close();
    }
    report.tests.push('Missing or hash-tampered Halley source leaves the original 16 sources and Earth/Mars results intact, with an explicit pending state and no substitute coordinates');
    assert.deepEqual(report.errors,[]);
    report.status='PASS';
    report.productFixtureSha256=sha(fs.readFileSync(path.join(__dirname,productPath)));
    console.log(JSON.stringify(report,null,2));
  } finally {
    fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
    await browser.close(); await new Promise(resolve=>server.close(resolve));
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
