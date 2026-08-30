import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const directory = new URL("./", import.meta.url);
const read = name => fs.readFileSync(new URL(name, directory), "utf8");
const readJson = name => JSON.parse(read(name));

// ─── Minimal DOM mock ────────────────────────────────────────────────────────

function makeElement(tag) {
  const el = {
    _tag: tag,
    _children: [],
    _attrs: {},
    className: "",
    textContent: "",
    innerHTML: "",
    hidden: false,
    get ownerDocument() { return mockDocument; },
    classList: {
      _classes: new Set(),
      add(cls) { this._classes.add(cls); el.className = [...this._classes].join(" "); },
      remove(cls) { this._classes.delete(cls); el.className = [...this._classes].join(" "); },
      contains(cls) { return this._classes.has(cls); },
    },
    setAttribute(k, v) { this._attrs[k] = v; },
    getAttribute(k) { return this._attrs[k] ?? null; },
    append(...nodes) {
      for (const n of nodes) {
        if (typeof n === "string") {
          const t = makeElement("#text");
          t.textContent = n;
          this._children.push(t);
        } else {
          this._children.push(n);
        }
      }
      // keep textContent in sync for leaf nodes
      this._syncText();
    },
    _syncText() {
      if (this._children.length === 0) return;
      this.textContent = this._children.map(c => c.textContent || "").join("");
    },
    querySelector(sel) { return queryOne(this, sel); },
    querySelectorAll(sel) { return queryAll(this, sel); },
    replaceChildren() { this._children = []; this.textContent = ""; },
  };
  // sync className → classList._classes
  Object.defineProperty(el, "className", {
    get() { return [...el.classList._classes].join(" "); },
    set(v) {
      el.classList._classes.clear();
      for (const c of (v || "").split(/\s+/).filter(Boolean)) el.classList._classes.add(c);
    },
  });
  return el;
}

const mockDocument = {
  createElement: tag => makeElement(tag),
};

// Minimal CSS selector matcher for class, data-attr, and tag selectors
function matchesSelector(el, sel) {
  if (!el || el._tag === "#text") return false;
  const parts = sel.trim().split(/(?=[.#\[])/).filter(Boolean);
  for (const p of parts) {
    if (p.startsWith(".")) {
      if (!el.classList._classes.has(p.slice(1))) return false;
    } else if (p.startsWith("[")) {
      const m = p.match(/^\[([^\]=]+)(?:="([^"]*)")?\]$/);
      if (!m) return false;
      const attrVal = el._attrs[m[1]];
      if (m[2] !== undefined) { if (attrVal !== m[2]) return false; }
      else if (attrVal == null) return false;
    } else if (p && !p.startsWith("#")) {
      if (el._tag !== p) return false;
    }
  }
  return true;
}

function queryOne(root, sel) {
  for (const c of root._children) {
    if (matchesSelector(c, sel)) return c;
    const found = queryOne(c, sel);
    if (found) return found;
  }
  return null;
}

function queryAll(root, sel) {
  const results = [];
  for (const c of root._children) {
    if (matchesSelector(c, sel)) results.push(c);
    results.push(...queryAll(c, sel));
  }
  return results;
}

// Build a mock Object Card section with [data-ds-info]
function makeSection() {
  const section = makeElement("section");
  section._attrs["data-object-card"] = "";
  const info = makeElement("div");
  info._attrs["data-ds-info"] = "";
  section.append(info);
  return section;
}

// ─── Boot module ─────────────────────────────────────────────────────────────

const context = { globalThis: {} };
context.globalThis.globalThis = context.globalThis;
// Provide a document global so the module can use it in extend()
context.globalThis.document = mockDocument;
vm.createContext(context);
vm.runInContext(read("kepler-object-card.js"), context, { filename: "kepler-object-card.js" });
const KOC = context.globalThis.PCSKeplerObjectCard;

// Load data
const k1Bundle = readJson("assets/deep-space/milky-way-kepler/kepler-k1.json");
const starsBundle = readJson("assets/deep-space/milky-way-kepler/kepler-observed-stars.json");
const stellarRecords = starsBundle.records;

function keplerStar(kepid) {
  return stellarRecords.find(r => String(r.kepid) === String(kepid));
}

// ─── Module shape ────────────────────────────────────────────────────────────

test("PCSKeplerObjectCard exposes required API", () => {
  assert.ok(KOC, "module loaded");
  assert.equal(typeof KOC.extend, "function");
  assert.equal(typeof KOC.searchK1, "function");
  assert.ok(KOC.COPY?.en, "English COPY present");
  assert.ok(KOC.COPY?.["zh-TW"], "zh-TW COPY present");
  assert.ok(KOC.COPY?.ja, "Japanese COPY present");
  assert.ok(KOC.COPY?.ko, "Korean COPY present");
});

test("COPY has required keys in all four languages", () => {
  const required = ["heading", "quarterCoverage", "disposition", "score", "period",
    "planetRadius", "equilibriumTemp", "insolation", "fpFlags", "tceData"];
  for (const lang of ["en", "zh-TW", "ja", "ko"]) {
    for (const key of required) {
      assert.ok(KOC.COPY[lang][key], `COPY.${lang}.${key} must be non-empty`);
    }
  }
});

// ─── K1 bundle sanity ────────────────────────────────────────────────────────

test("K1 bundle has expected structure", () => {
  assert.ok(k1Bundle.tceByKepid, "tceByKepid present");
  assert.ok(k1Bundle.koiByName, "koiByName present");
  assert.ok(k1Bundle.counts.totalTce > 30000, `totalTce: ${k1Bundle.counts.totalTce}`);
  assert.ok(k1Bundle.counts.koiConfirmed > 2000, `koiConfirmed: ${k1Bundle.counts.koiConfirmed}`);
});

test("Kepler-75 (KIC 757450) TCEs and KOI are correct in K1", () => {
  const tces = k1Bundle.tceByKepid["757450"];
  assert.ok(Array.isArray(tces) && tces.length >= 1, "TCEs present");
  const koi = k1Bundle.koiByName["K00889.01"];
  assert.ok(koi, "KOI K00889.01 present");
  assert.equal(koi.disposition, "CONFIRMED");
  assert.ok(koi.score >= 0.9, `Score plausible: ${koi.score}`);
  assert.ok(koi.periodDays > 8 && koi.periodDays < 10, `Period plausible: ${koi.periodDays}d`);
  assert.ok(koi.planetRadiusEarth > 5, `Radius plausible: ${koi.planetRadiusEarth} R⊕`);
  assert.deepEqual(koi.fpFlags, { notTransit: 0, stellarEclipse: 0, centroidOffset: 0, ephemMatch: 0 });
});

// ─── extend(): confirmed host ────────────────────────────────────────────────

test("extend() appends K1 heading to [data-ds-info]", () => {
  const star = keplerStar("757450");
  assert.ok(star, "Kepler-75 found");
  const section = makeSection();
  KOC.extend(section, star, k1Bundle, "en");
  const info = queryOne(section, "[data-ds-info]");
  const heading = queryOne(info, ".kepler-k1-heading");
  assert.ok(heading, "K1 heading appended");
  assert.equal(heading.textContent, KOC.COPY.en.heading);
});

test("extend() renders 17 quarter cells", () => {
  const star = keplerStar("757450");
  const section = makeSection();
  KOC.extend(section, star, k1Bundle, "en");
  const cells = queryAll(section, ".kepler-quarter-cell");
  assert.equal(cells.length, 17);
});

test("extend() marks all 17 quarters observed for Kepler-75", () => {
  const star = keplerStar("757450");
  // keplerQuarters should be '11111111111111111'
  assert.equal(star.keplerQuarters, "11111111111111111", "all quarters observed");
  const section = makeSection();
  KOC.extend(section, star, k1Bundle, "en");
  const obsCells = queryAll(section, ".kepler-quarter-cell--obs");
  assert.equal(obsCells.length, 17, "all 17 quarters observed");
});

test("extend() marks TCE signal quarters with --signal class", () => {
  const star = keplerStar("757450");
  const section = makeSection();
  KOC.extend(section, star, k1Bundle, "en");
  const signalCells = queryAll(section, ".kepler-quarter-cell--signal");
  // TCE for Kepler-75 has quarters='11111111111111111' so all 17 should have signal
  assert.ok(signalCells.length > 0, "signal cells present");
  assert.equal(signalCells.length, 17, "all 17 quarters have TCE signal");
});

test("extend() renders KOI card for confirmed planet K00889.01", () => {
  const star = keplerStar("757450");
  const section = makeSection();
  KOC.extend(section, star, k1Bundle, "en");
  const koiCards = queryAll(section, ".kepler-koi-card");
  assert.ok(koiCards.length >= 1, "at least one KOI card");
  const confirmedCards = queryAll(section, ".kepler-koi--confirmed");
  assert.ok(confirmedCards.length >= 1, "confirmed card present");
  // The card should mention Kepler-75 b and CONFIRMED
  const cardText = confirmedCards[0].textContent;
  assert.ok(cardText.includes("Kepler-75"), "Kepler name shown");
  assert.ok(cardText.includes("CONFIRMED"), "disposition shown");
});

test("extend() renders TCE #1 card for Kepler-75", () => {
  const star = keplerStar("757450");
  const section = makeSection();
  KOC.extend(section, star, k1Bundle, "en");
  const tceCards = queryAll(section, ".kepler-tce-card");
  assert.ok(tceCards.length >= 1, "at least one TCE card");
  const tce1 = tceCards[0];
  // Should contain period info
  const tce1Text = tce1.textContent;
  assert.ok(tce1Text.includes("d"), "period in days shown");
});

// ─── extend(): candidate host ─────────────────────────────────────────────────

test("extend() renders candidate section heading for candidate host", () => {
  const candidates = stellarRecords.filter(r => r.candidatePlanets?.length > 0);
  assert.ok(candidates.length > 0, "candidate hosts exist");
  const star = candidates[0];
  const section = makeSection();
  KOC.extend(section, star, k1Bundle, "en");
  const subheadings = queryAll(section, ".kepler-subsection-heading");
  const texts = subheadings.map(h => h.textContent);
  assert.ok(texts.some(t => t === KOC.COPY.en.koiCandidates), "KOI Candidates heading present");
});

// ─── extend(): false positive host ───────────────────────────────────────────

test("extend() renders false positive section heading for FP host", () => {
  const fpHosts = stellarRecords.filter(r => r.falsePositives?.length > 0);
  assert.ok(fpHosts.length > 0, "FP hosts exist");
  const star = fpHosts[0];
  const section = makeSection();
  KOC.extend(section, star, k1Bundle, "en");
  const subheadings = queryAll(section, ".kepler-subsection-heading");
  const texts = subheadings.map(h => h.textContent);
  assert.ok(texts.some(t => t === KOC.COPY.en.falsePositives), "False Positives heading present");
});

// ─── extend(): guard conditions ───────────────────────────────────────────────

test("extend() does nothing for non-Kepler record (no kepid)", () => {
  const section = makeSection();
  KOC.extend(section, { canonicalName: "Some Star" }, k1Bundle, "en");
  const heading = queryOne(section, ".kepler-k1-heading");
  assert.equal(heading, null, "no K1 heading for non-Kepler record");
});

test("extend() does nothing when k1Bundle is null", () => {
  const star = keplerStar("757450");
  const section = makeSection();
  KOC.extend(section, star, null, "en");
  const heading = queryOne(section, ".kepler-k1-heading");
  assert.equal(heading, null, "no K1 heading when bundle absent");
});

test("extend() does nothing when section is null", () => {
  const star = keplerStar("757450");
  assert.doesNotThrow(() => KOC.extend(null, star, k1Bundle, "en"), "null section doesn't throw");
});

// ─── extend(): i18n ──────────────────────────────────────────────────────────

test("extend() uses zh-TW labels", () => {
  const star = keplerStar("757450");
  const section = makeSection();
  KOC.extend(section, star, k1Bundle, "zh-TW");
  const heading = queryOne(section, ".kepler-k1-heading");
  assert.equal(heading.textContent, KOC.COPY["zh-TW"].heading);
});

test("extend() uses ja labels", () => {
  const star = keplerStar("757450");
  const section = makeSection();
  KOC.extend(section, star, k1Bundle, "ja");
  const heading = queryOne(section, ".kepler-k1-heading");
  assert.equal(heading.textContent, KOC.COPY.ja.heading);
});

test("extend() falls back to en for unknown language", () => {
  const star = keplerStar("757450");
  const section = makeSection();
  KOC.extend(section, star, k1Bundle, "fr");
  const heading = queryOne(section, ".kepler-k1-heading");
  assert.equal(heading.textContent, KOC.COPY.en.heading, "falls back to English");
});

// ─── FP flag text ────────────────────────────────────────────────────────────

test("KOI with no FP flags shows 'None raised'", () => {
  // K00889.01 has all flags 0
  const star = keplerStar("757450");
  const section = makeSection();
  KOC.extend(section, star, k1Bundle, "en");
  const cardText = queryAll(section, ".kepler-koi-card")[0].textContent;
  assert.ok(cardText.includes(KOC.COPY.en.fpNone), "no-flag text shown");
});

// ─── searchK1 ────────────────────────────────────────────────────────────────

test("searchK1 resolves standard KOI name K00889.01", () => {
  const result = KOC.searchK1("K00889.01", k1Bundle);
  assert.ok(result, "result found");
  assert.equal(result.kepid, "757450");
  assert.equal(result.koiName, "K00889.01");
});

test("searchK1 resolves abbreviated KOI name K889.01", () => {
  const result = KOC.searchK1("K889.01", k1Bundle);
  assert.ok(result, "abbreviated KOI resolved");
  assert.equal(result.kepid, "757450");
});

test("searchK1 resolves KIC ID 757450", () => {
  const result = KOC.searchK1("757450", k1Bundle);
  assert.ok(result, "KIC ID resolved");
  assert.equal(result.kepid, "757450");
});

test("searchK1 resolves KIC prefix KIC 757450", () => {
  const result = KOC.searchK1("KIC 757450", k1Bundle);
  assert.ok(result, "KIC prefix resolved");
  assert.equal(result.kepid, "757450");
});

test("searchK1 returns null for unknown KOI", () => {
  assert.equal(KOC.searchK1("K99999.99", k1Bundle), null);
});

test("searchK1 returns null for empty or null term", () => {
  assert.equal(KOC.searchK1("", k1Bundle), null);
  assert.equal(KOC.searchK1(null, k1Bundle), null);
});

test("searchK1 returns null when k1Bundle is null", () => {
  assert.equal(KOC.searchK1("K00889.01", null), null);
});

// ─── searchK1: additional KOI patterns ───────────────────────────────────────

test("searchK1 resolves a confirmed KOI from a known host (K00007.01 = Kepler-4 b)", () => {
  // Find first KOI in confirmed list
  const firstConfirmedKoi = Object.keys(k1Bundle.koiByName)
    .find(n => k1Bundle.koiByName[n].disposition === "CONFIRMED");
  assert.ok(firstConfirmedKoi, "confirmed KOI exists in bundle");
  const kepid = k1Bundle.koiByName[firstConfirmedKoi].kepid;
  const result = KOC.searchK1(firstConfirmedKoi, k1Bundle);
  assert.ok(result, `resolved ${firstConfirmedKoi}`);
  assert.equal(result.kepid, kepid);
  assert.equal(result.koiName, firstConfirmedKoi);
});

// ─── Multi-planet system ──────────────────────────────────────────────────────

test("Multi-planet system (if in catalog) renders multiple KOI and TCE cards", () => {
  const star = keplerStar("11442793"); // Kepler-90
  if (!star) return; // may not be in the subset
  const section = makeSection();
  KOC.extend(section, star, k1Bundle, "en");
  const tceCards = queryAll(section, ".kepler-tce-card");
  assert.ok(tceCards.length >= 4, `Kepler-90 has >= 4 TCE cards: ${tceCards.length}`);
  const koiCards = queryAll(section, ".kepler-koi-card");
  assert.ok(koiCards.length >= 4, `Kepler-90 has >= 4 KOI cards: ${koiCards.length}`);
});
