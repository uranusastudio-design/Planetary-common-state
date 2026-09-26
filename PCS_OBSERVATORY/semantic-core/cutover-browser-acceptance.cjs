/**
 * cutover-browser-acceptance.cjs — Phase 3B Chromium acceptance through the real page.
 *
 *   PCS_BASE=http://127.0.0.1:8765/projects/Planetary-common-state/PCS_OBSERVATORY/ node cutover-browser-acceptance.cjs
 *
 * For each witness it uploads a .txt paper through the Research Workspace file input, presses the page's own
 * import and ANALYZE buttons, and reads what the Mathematical view and the sketch panel put on screen. Run it
 * against a pre-cutover checkout and the cutover checkout to get the visible A/B. Needs Playwright + Chromium.
 */
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const BASE = process.env.PCS_BASE || "http://127.0.0.1:8765/projects/Planetary-common-state/PCS_OBSERVATORY/";
const WITNESSES = [
  ["A nilpotent cone", "The nilpotent cone has dimension 2 and r = 3 and h = 4."],
  ["B S^3", "The manifold is homeomorphic to the three-sphere S^3."],
  ["C sphere 1 m", "A sphere of radius 1 m."],
  ["D right circular cone", "A right circular cone has radius 3 cm and height 4 cm."],
  ["E +x cone", "A cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (2, 0, 0)."],
  ["F 球體", "一個球體，直徑 1，中心在 (0, 0, 2.5)。"],
  ["unit sphere", "The theorem explicitly concerns a unit sphere and its surface topology."],
  ["solid sphere", "A solid sphere of radius 1."],
  ["round sphere", "A round sphere of radius 1."],
  ["solid ellipsoid", "A solid ellipsoid with semi-axes (2, 1, 1)."],
  ["ellipsoid surface", "An ellipsoid with semi-axes (2, 1, 1) is centered at (0, 0, 0)."],
  ["橢球體", "一個橢球體，半軸為 (3, 2, 1)。"],
  ["球面", "一個球面，半徑 1。"],
  ["manifold not simply connected", "Let M be a compact manifold with nontrivial fundamental group; M is not simply connected. A state trajectory x: [0,T] -> R^3 is continuous."],
];
(async () => {
  const browser = await chromium.launch();
  const out = [];
  for (const [name, text] of WITNESSES) {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e.message || e)));
    await page.goto(`${BASE}index.html?v=cutover-acceptance`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#research-paper-file", { state: "attached", timeout: 30000 });
    await page.setInputFiles("#research-paper-file", { name: "witness.txt", mimeType: "text/plain", buffer: Buffer.from(text, "utf8") });
    await page.evaluate(() => document.querySelector('[data-queue-reference="paper"]').click());
    await page.waitForFunction(() => !document.getElementById("compare-queue-analyze")?.disabled, null, { timeout: 30000 });
    await page.evaluate(() => document.getElementById("compare-queue-analyze").click());
    await page.waitForFunction(() => /ANALYZED/.test(document.getElementById("compare-queue-status")?.textContent || ""), null, { timeout: 60000 });
    await page.evaluate(() => document.querySelector('[data-gms-view="MATHEMATICAL"]')?.click());
    await page.waitForTimeout(1500);
    const seen = await page.evaluate(() => {
      const cards = [...document.querySelectorAll(".pcs-prim-card")].map((c) => `${c.dataset.drawn === "true" ? "DRAWN" : "NOT DRAWN"} · ${c.querySelector("h4")?.textContent}`);
      const status = document.getElementById("pcs-gms-math-status")?.textContent || "";
      const profileRenderer = /RENDERER ADAPTER ACTIVE/.test(status);
      const stage = Boolean(document.querySelector(".pcs-primitive-scene-host.is-stage"));
      const sketches = [...document.querySelectorAll("#mapping-pipeline-figures .pipeline-figure")].map((f) => f.dataset.representation);
      const withheld = document.querySelector("#mapping-pipeline-figures .pipeline-figures-withheld")?.textContent || "";
      return { cards, status, profileRenderer, stage, sketches, withheld };
    });
    out.push({ name, ...seen, pageErrors: errors });
    await context.close();
  }
  await browser.close();
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
