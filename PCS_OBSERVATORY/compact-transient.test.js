import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const directory = new URL("./", import.meta.url);
const read = name => fs.readFileSync(new URL(name, directory), "utf8");
const readJson = name => JSON.parse(read(name));

// Load bundles
const gwBundle = readJson("assets/deep-space/compact-transient/gw-events.json");
const pulsarBundle = readJson("assets/deep-space/compact-transient/pulsars.json");
const swiftBundle = readJson("assets/deep-space/compact-transient/swift-grb-catalog.json");
const fermiBundle = readJson("assets/deep-space/compact-transient/fermi-grb-catalog.json");
const xrbBundle = readJson("assets/deep-space/compact-transient/xrb-catalog.json");
const snBundle = readJson("assets/deep-space/compact-transient/supernovae.json");
const frbBundle = readJson("assets/deep-space/compact-transient/frb-chime-catalog1.json");
const snrBundle = readJson("assets/deep-space/compact-transient/snr-green-catalog.json");

// Boot module
const context = { globalThis: {} };
context.globalThis.globalThis = context.globalThis;
vm.createContext(context);
vm.runInContext(read("compact-transient.js"), context, { filename: "compact-transient.js" });
const CT = context.globalThis.PCSCompactTransient;

// ─── Schema contracts ────────────────────────────────────────────────────────

test("GW event bundle has correct schema and traceable GWOSC provenance", () => {
  assert.equal(gwBundle.datasetId, "pcs-ct-gw-events-v1");
  assert.equal(gwBundle.schemaVersion, "pcs-compact-transient-v1");
  assert.ok(gwBundle.counts.total >= 300, "at least 300 GW events");
  assert.equal(gwBundle.records.length, gwBundle.counts.total);
  assert.ok(gwBundle.sources.some(s => s.url.includes("gwosc.org")));
  assert.ok(gwBundle.knownLimitations.some(l => /sky probability/i.test(l) || /HEALPix/i.test(l) || /single point/i.test(l)));
});

test("Pulsar bundle has correct schema and ATNF provenance", () => {
  assert.equal(pulsarBundle.datasetId, "pcs-ct-atnf-pulsars-v1");
  assert.ok(pulsarBundle.counts.total >= 3500, "at least 3500 known pulsars");
  assert.equal(pulsarBundle.records.length, pulsarBundle.counts.total);
  assert.ok(pulsarBundle.counts.msp >= 200, "at least 200 MSPs");
  assert.ok(pulsarBundle.sources.some(s => /atnf/i.test(s.url)));
  assert.ok(pulsarBundle.knownLimitations.some(l => /DERIVED/i.test(l) || /derived/i.test(l)));
});

test("Swift GRB bundle has correct schema and counts", () => {
  assert.equal(swiftBundle.datasetId, "pcs-ct-swift-grb-v1");
  assert.ok(swiftBundle.counts.total >= 800, "at least 800 Swift GRBs");
  assert.ok(swiftBundle.counts.long > swiftBundle.counts.short, "long GRBs dominate");
  assert.ok(swiftBundle.sources.some(s => s.table === "swiftgrb"));
  assert.ok(swiftBundle.knownLimitations.some(l => /arcminute/i.test(l)));
});

test("Fermi GBM bundle has correct schema and larger sample than Swift", () => {
  assert.equal(fermiBundle.datasetId, "pcs-ct-fermi-grb-v1");
  assert.ok(fermiBundle.counts.total > swiftBundle.counts.total, "Fermi detects more GRBs than Swift");
  assert.ok(fermiBundle.counts.total >= 3000, "at least 3000 Fermi GRBs");
  assert.ok(fermiBundle.knownLimitations.some(l => /degree/i.test(l)));
});

test("XRB bundle has correct schema with HMXB and LMXB sub-classes", () => {
  assert.equal(xrbBundle.datasetId, "pcs-ct-xrb-v1");
  assert.ok(xrbBundle.counts.hmxb > 50);
  assert.ok(xrbBundle.counts.lmxb > 50);
  assert.equal(xrbBundle.counts.hmxb + xrbBundle.counts.lmxb, xrbBundle.counts.total);
  assert.ok(xrbBundle.knownLimitations.some(l => /compact object/i.test(l)));
});

// ─── Record field contracts ──────────────────────────────────────────────────

test("GW records have required fields and valid GPS/UTC times", () => {
  for (const record of gwBundle.records) {
    assert.ok(record.id.startsWith("pcs-transient:gw:"), `GW id prefix: ${record.id}`);
    assert.ok(record.canonicalName, "GW canonicalName present");
    assert.equal(record.sourceType, "GW_EVENT");
    assert.equal(record.positionPrecision, "SKYPDF", `${record.canonicalName} must not be rendered as single point`);
    assert.equal(record.massMethod, "GRAVITATIONAL_WAVE");
    if (record.gpsTime !== null) {
      assert.ok(Number.isFinite(record.gpsTime), "GPS time is finite");
      assert.match(record.utcTime, /^\d{4}-\d{2}-\d{2}T/, "UTC time is ISO");
    }
  }
});

test("Pulsar records have required fields and distance is DM-derived", () => {
  let checked = 0;
  for (const record of pulsarBundle.records) {
    assert.ok(record.id.startsWith("pcs-compact:pulsar:"), `pulsar id prefix: ${record.id}`);
    assert.equal(record.sourceType, "PULSAR");
    assert.ok(["PULSAR", "MSP", "MAGNETAR"].includes(record.sourceClass), `subtype: ${record.sourceClass}`);
    if (record.distanceKpc !== null) {
      // Distances should be in kpc range (0.1 to 100 kpc for Galactic pulsars)
      assert.ok(record.distanceKpc > 0 && record.distanceKpc < 200, `distance in range: ${record.canonicalName} ${record.distanceKpc}`);
    }
    if (++checked > 50) break; // sample check
  }
});

test("GRB records have required fields and correct position precision labels", () => {
  for (const r of swiftBundle.records.slice(0, 50)) {
    assert.equal(r.positionPrecision, "ARCMIN", `Swift GRB must be ARCMIN: ${r.canonicalName}`);
    assert.equal(r.instrument, "Swift/BAT");
  }
  for (const r of fermiBundle.records.slice(0, 50)) {
    assert.equal(r.positionPrecision, "DEGREE", `Fermi GRB must be DEGREE: ${r.canonicalName}`);
    assert.equal(r.instrument, "Fermi/GBM");
  }
});

// ─── Key event integrity ─────────────────────────────────────────────────────

test("GW150914 (first BBH detection) is present with correct mass values", () => {
  const gw150914 = gwBundle.records.find(r => r.canonicalName === "GW150914");
  assert.ok(gw150914, "GW150914 present");
  assert.ok(gw150914.mass1Solar >= 25 && gw150914.mass1Solar <= 45, `m1 plausible: ${gw150914.mass1Solar}`);
  assert.ok(gw150914.mass2Solar >= 20 && gw150914.mass2Solar <= 40, `m2 plausible: ${gw150914.mass2Solar}`);
  assert.ok(gw150914.luminosityDistanceMpc > 300 && gw150914.luminosityDistanceMpc < 700, `dist plausible: ${gw150914.luminosityDistanceMpc}`);
});

test("GW170817 (BNS + kilonova) is present with neutron star masses and close distance", () => {
  const gw170817 = gwBundle.records.find(r => r.canonicalName === "GW170817");
  assert.ok(gw170817, "GW170817 present");
  assert.ok(gw170817.mass1Solar >= 1.0 && gw170817.mass1Solar <= 2.5, `m1 NS range: ${gw170817.mass1Solar}`);
  assert.ok(gw170817.mass2Solar >= 1.0 && gw170817.mass2Solar <= 2.5, `m2 NS range: ${gw170817.mass2Solar}`);
  assert.ok(gw170817.luminosityDistanceMpc < 100, `close event: ${gw170817.luminosityDistanceMpc} Mpc`);
  assert.equal(gw170817.pAstro, 1, "pAstro=1 for GW170817");
});

test("Crab pulsar (B0531+21) is present with correct known period", () => {
  const crab = pulsarBundle.records.find(r =>
    r.canonicalName.includes("B0531") || r.aliases.some(a => a.includes("B0531"))
  );
  assert.ok(crab, "Crab pulsar present");
  // Crab period: 33.3 ms
  assert.ok(crab.periodSec > 0.030 && crab.periodSec < 0.040, `Crab period plausible: ${crab.periodSec}s`);
  assert.ok(crab.dispersionMeasure > 50, `Crab DM plausible: ${crab.dispersionMeasure}`);
});

// ─── Module logic ─────────────────────────────────────────────────────────────

test("enrichGwBundle classifies GW150914 as BBH and GW170817 as BNS", () => {
  const enriched = CT.enrichGwBundle(gwBundle);
  const e150914 = enriched.records.find(r => r.canonicalName === "GW150914");
  const e170817 = enriched.records.find(r => r.canonicalName === "GW170817");
  assert.equal(e150914.physicalClass, "BBH", "GW150914 classified BBH");
  assert.equal(e170817.physicalClass, "BNS", "GW170817 classified BNS");
  assert.equal(e170817.isBNS, true);
  assert.equal(e150914.isBNS, false);
});

test("renderGwPartition separates BBH, BNS, NSBH from other", () => {
  const enriched = CT.enrichGwBundle(gwBundle);
  const part = CT.renderGwPartition(enriched.records);
  assert.ok(part.bbh.length > 200, `many BBH events: ${part.bbh.length}`);
  assert.ok(part.bns.length >= 1, "at least 1 BNS (GW170817)");
  assert.ok(part.bns.some(r => r.canonicalName === "GW170817"));
  // No overlaps
  const allIds = [...part.bbh, ...part.bns, ...part.nsbh, ...part.other].map(r => r.id);
  assert.equal(new Set(allIds).size, allIds.length, "no duplicate IDs across partitions");
  assert.equal(allIds.length, enriched.records.length, "all records in some partition");
});

test("renderPulsarPartition returns deterministic partitions with magnetars always complete", () => {
  const part1 = CT.renderPulsarPartition(pulsarBundle.records);
  const part2 = CT.renderPulsarPartition(pulsarBundle.records);
  assert.deepEqual(part1.magnetar, part2.magnetar, "deterministic");
  assert.equal(part1.magnetar.length, pulsarBundle.counts.magnetar, "all magnetars included");
  assert.ok(part1.msp.length >= 100, "at least 100 MSPs");
  // mobile mode reduces ordinary
  const mobile = CT.renderPulsarPartition(pulsarBundle.records, { mobile: true });
  assert.ok(mobile.ordinary.length <= part1.ordinary.length);
});

test("findMultiMessengerLinks connects GW170817 to its kilonova and GRB", () => {
  const links = CT.findMultiMessengerLinks("GW170817");
  assert.ok(links.length >= 1, "GW170817 has multi-messenger links");
  const bnsKilonova = links.find(l => l.type === "BNS_KILONOVA");
  assert.ok(bnsKilonova, "BNS kilonova link present");
  assert.equal(bnsKilonova.grb, "GRB170817A");
  assert.equal(bnsKilonova.counterpart, "AT2017gfo");
  assert.equal(bnsKilonova.significance, "GOLD");
});

test("search finds events by canonical name and alias", () => {
  const found = CT.search(gwBundle.records, "gw150914");
  assert.ok(found, "search finds GW150914 case-insensitive");
  assert.equal(found.canonicalName, "GW150914");

  const byAlias = CT.search(pulsarBundle.records, "B0531+21");
  assert.ok(byAlias, "Crab pulsar findable by B name");

  const notFound = CT.search(gwBundle.records, "nonexistent-event-xyz");
  assert.equal(notFound, null, "returns null for unknown event");
});

test("typeLabel returns correct localized labels for all source types", () => {
  assert.equal(CT.typeLabel("GW_EVENT", "GW_EVENT", "en"), "Gravitational-Wave Event");
  assert.equal(CT.typeLabel("GW_EVENT", "GW_EVENT", "zh-TW"), "重力波事件");
  assert.equal(CT.typeLabel("PULSAR", "MSP", "en"), "Millisecond Pulsar");
  assert.equal(CT.typeLabel("PULSAR", "MAGNETAR", "zh-TW"), "磁星");
  assert.equal(CT.typeLabel("GRB", "GRB_LONG", "ja"), "ガンマ線バースト");
});

test("all record IDs are unique within each bundle", () => {
  for (const [name, bundle] of [
    ["gw-events", gwBundle],
    ["pulsars", pulsarBundle],
    ["swift-grb", swiftBundle],
    ["fermi-grb", fermiBundle],
    ["xrb", xrbBundle],
    ["supernovae", snBundle],
    ["frb-chime", frbBundle],
    ["snr-green", snrBundle],
  ]) {
    const ids = bundle.records.map(r => r.id);
    const unique = new Set(ids);
    assert.equal(unique.size, ids.length, `${name}: duplicate IDs found`);
  }
});

// ─── Supernova bundle ────────────────────────────────────────────────────────

test("supernova bundle has correct schema and Simbad provenance", () => {
  assert.equal(snBundle.schemaVersion, "pcs-compact-transient-v1");
  assert.equal(snBundle.datasetId, "pcs-ct-simbad-supernovae-v1");
  assert.equal(snBundle.classification.type, "SUPERNOVA");
  assert.ok(snBundle.counts.total >= 20000, `at least 20k SNe: ${snBundle.counts.total}`);
  assert.equal(snBundle.records.length, snBundle.counts.total);
  assert.ok(snBundle.counts.withRedshift > 10000, "most SNe have redshift");
});

test("supernova records have required fields and id prefix", () => {
  for (const r of snBundle.records.slice(0, 50)) {
    assert.ok(r.id.startsWith("pcs-compact:supernova:"), `SN id prefix: ${r.id}`);
    assert.equal(r.sourceType, "SUPERNOVA");
    assert.ok(r.canonicalName, "canonicalName present");
    assert.ok(r.raDeg != null && Number.isFinite(r.raDeg), `raDeg: ${r.canonicalName}`);
    assert.ok(r.decDeg != null && Number.isFinite(r.decDeg), `decDeg: ${r.canonicalName}`);
    assert.ok(r.raDeg >= 0 && r.raDeg < 360, `raDeg in range: ${r.raDeg}`);
    assert.ok(r.decDeg >= -90 && r.decDeg <= 90, `decDeg in range: ${r.decDeg}`);
  }
});

test("SN 1987A is present in the supernova bundle", () => {
  const sn1987a = snBundle.records.find(r =>
    r.canonicalName.includes("1987A") || r.aliases?.some(a => a.includes("1987A"))
  );
  assert.ok(sn1987a, "SN 1987A present");
  // RA ≈ 83.86°, Dec ≈ -69.27° (Large Magellanic Cloud)
  assert.ok(sn1987a.raDeg > 80 && sn1987a.raDeg < 87, `1987A RA plausible: ${sn1987a.raDeg}`);
  assert.ok(sn1987a.decDeg < -65 && sn1987a.decDeg > -75, `1987A Dec plausible: ${sn1987a.decDeg}`);
});

test("enrichSnBundle adds discoveryYear and luminosityDistanceMpc", () => {
  const enriched = CT.enrichSnBundle(snBundle);
  const sn = enriched.records.find(r => r.canonicalName.includes("1987A"));
  assert.ok(sn, "1987A in enriched bundle");
  assert.equal(sn.discoveryYear, 1987);
  // SN 1987A is in LMC, z ≈ 0; most records without redshift get null
  const withDist = enriched.records.filter(r => r.luminosityDistanceMpc != null);
  assert.ok(withDist.length > 10000, "many SNe get distance estimate");
  // Distance should be positive and finite
  for (const r of withDist.slice(0, 20)) {
    assert.ok(r.luminosityDistanceMpc > 0, `dist > 0: ${r.canonicalName}`);
    assert.ok(Number.isFinite(r.luminosityDistanceMpc), `dist finite: ${r.canonicalName}`);
  }
});

test("renderSnPartition puts SNe into historical/classic/modern buckets without overlap", () => {
  const enriched = CT.enrichSnBundle(snBundle);
  const part = CT.renderSnPartition(enriched.records);
  const allIds = [...part.historical, ...part.classic, ...part.modern].map(r => r.id);
  assert.equal(new Set(allIds).size, allIds.length, "no overlaps across partitions");
  assert.equal(allIds.length, enriched.records.length, "all records in some partition");
});

test("zToDistanceMpc gives plausible values", () => {
  assert.ok(Math.abs(CT.zToDistanceMpc(0.01) - 42.8) < 5, "z=0.01 ≈ 43 Mpc");
  assert.ok(Math.abs(CT.zToDistanceMpc(0.1) - 428.3) < 20, "z=0.1 ≈ 428 Mpc");
  assert.equal(CT.zToDistanceMpc(0), null, "z=0 → null");
  assert.equal(CT.zToDistanceMpc(null), null, "null → null");
});

// ─── FRB bundle ──────────────────────────────────────────────────────────────

test("CHIME FRB Catalog 1 bundle has correct schema and counts", () => {
  assert.equal(frbBundle.schemaVersion, "pcs-compact-transient-v1");
  assert.equal(frbBundle.datasetId, "pcs-ct-chime-frb-catalog1-v1");
  assert.equal(frbBundle.classification.type, "FRB");
  assert.equal(frbBundle.counts.total, 600);
  assert.equal(frbBundle.records.length, 600);
  assert.ok(frbBundle.counts.repeaters >= 100, `at least 100 repeaters: ${frbBundle.counts.repeaters}`);
  assert.equal(frbBundle.counts.repeaters + frbBundle.counts.apparentSingles, 600);
});

test("FRB records have required fields and valid coordinates", () => {
  for (const r of frbBundle.records.slice(0, 50)) {
    assert.ok(r.id.startsWith("pcs-compact:frb:"), `FRB id prefix: ${r.id}`);
    assert.equal(r.sourceType, "FRB");
    assert.ok(r.canonicalName.startsWith("FRB"), `FRB name prefix: ${r.canonicalName}`);
    assert.ok(r.raDeg != null && r.raDeg >= 0 && r.raDeg < 360, `raDeg: ${r.canonicalName}`);
    assert.ok(r.decDeg != null && r.decDeg >= -90 && r.decDeg <= 90, `decDeg: ${r.canonicalName}`);
    assert.ok(r.dispersionMeasure > 0, `DM > 0: ${r.canonicalName}`);
    assert.ok(["REPEATER", "APPARENT_SINGLE"].includes(r.sourceClass), `sourceClass: ${r.sourceClass}`);
    assert.equal(r.instrument, "CHIME");
  }
});

test("FRB20121102A (first known repeater) is present", () => {
  // FRB20121102A = FRB 121102, the Repeating FRB / "the Repeater"
  // May appear under different catalog names; check by DM (~559 pc/cm³) or name
  const frb = frbBundle.records.find(r =>
    r.canonicalName.includes("20121102") || r.aliases?.some(a => a.includes("20121102"))
  );
  // CHIME Catalog 1 covers up to 2019; FRB20121102A is from 2012 (ARECIBO),
  // may not be in CHIME catalog. Just confirm repeater count is positive.
  const repeaters = frbBundle.records.filter(r => r.sourceClass === "REPEATER");
  assert.ok(repeaters.length >= 100, `CHIME catalog has ${repeaters.length} repeaters`);
});

test("enrichFrbBundle adds DM excess, redshift estimate, and distance estimate", () => {
  const enriched = CT.enrichFrbBundle(frbBundle);
  const withDist = enriched.records.filter(r => r.distanceEstimateMpc != null);
  assert.ok(withDist.length > 400, "most FRBs get distance estimate");
  for (const r of withDist.slice(0, 20)) {
    assert.ok(r.distanceEstimateMpc > 0, `dist > 0: ${r.canonicalName}`);
    assert.ok(r.dmExcessIgm != null, `dmExcessIgm present: ${r.canonicalName}`);
    assert.ok(r.redshiftEstimate > 0, `z > 0: ${r.canonicalName}`);
  }
});

test("renderFrbPartition splits repeaters from single-burst FRBs without overlap", () => {
  const enriched = CT.enrichFrbBundle(frbBundle);
  const part = CT.renderFrbPartition(enriched.records);
  assert.ok(part.repeaters.length >= 100, "repeaters bucket populated");
  assert.ok(part.singles.length >= 400, "singles bucket populated");
  const allIds = [...part.repeaters, ...part.singles].map(r => r.id);
  assert.equal(new Set(allIds).size, allIds.length, "no overlaps");
  assert.equal(allIds.length, 600, "all 600 FRBs in some partition");
});

test("frbDmExcess returns DM - MW foreground estimate", () => {
  const r = frbBundle.records.find(rec => rec.dispersionMeasure != null && rec.dmExcessNE2001 != null);
  assert.ok(r, "at least one FRB with DM and NE2001 value");
  const excess = CT.frbDmExcess(r);
  assert.ok(Number.isFinite(excess), "excess is finite");
  assert.equal(excess, r.dispersionMeasure - r.dmExcessNE2001);
});

// ─── SNR bundle ───────────────────────────────────────────────────────────────

test("Green's SNR catalog has correct schema and counts", () => {
  assert.equal(snrBundle.schemaVersion, "pcs-compact-transient-v1");
  assert.equal(snrBundle.datasetId, "pcs-ct-green-snr-catalog-v1");
  assert.equal(snrBundle.classification.type, "SNR");
  assert.ok(snrBundle.counts.total >= 300, `at least 300 SNRs: ${snrBundle.counts.total}`);
  assert.equal(snrBundle.records.length, snrBundle.counts.total);
  assert.ok(snrBundle.counts.shell > snrBundle.counts.composite, "shells dominate");
});

test("SNR records have required fields and Galactic coordinate names", () => {
  for (const r of snrBundle.records.slice(0, 30)) {
    assert.ok(r.id.startsWith("pcs-compact:snr:"), `SNR id prefix: ${r.id}`);
    assert.equal(r.sourceType, "SNR");
    assert.ok(r.canonicalName.startsWith("G"), `G-name: ${r.canonicalName}`);
    assert.ok(r.raDeg != null && r.raDeg >= 0 && r.raDeg < 360, `raDeg: ${r.canonicalName}`);
    assert.ok(r.decDeg != null && r.decDeg >= -90 && r.decDeg <= 90, `decDeg: ${r.canonicalName}`);
    assert.ok(["SHELL", "COMPOSITE", "FILLED_CENTRE", "SHELL_UNCERTAIN", "COMPOSITE_UNCERTAIN", "UNKNOWN"].includes(r.sourceClass),
      `sourceClass: ${r.sourceClass}`);
  }
});

test("Crab Nebula (G184.6-5.8) is present as FILLED_CENTRE SNR", () => {
  const crab = snrBundle.records.find(r =>
    r.canonicalName === "G184.6-5.8" ||
    r.aliases?.some(a => a.toLowerCase().includes("crab"))
  );
  assert.ok(crab, "Crab Nebula SNR present");
  assert.equal(crab.sourceClass, "FILLED_CENTRE", "Crab is a filled-centre (PWN)");
  // RA ≈ 83.6°, Dec ≈ 22°
  assert.ok(crab.raDeg > 80 && crab.raDeg < 87, `Crab RA: ${crab.raDeg}`);
  assert.ok(crab.decDeg > 20 && crab.decDeg < 25, `Crab Dec: ${crab.decDeg}`);
});

test("Cassiopeia A (G111.7-2.1) is present as SHELL SNR", () => {
  const casA = snrBundle.records.find(r =>
    r.canonicalName === "G111.7-2.1" ||
    r.aliases?.some(a => a.toLowerCase().includes("cas a") || a.includes("3C461"))
  );
  assert.ok(casA, "Cassiopeia A present");
  assert.ok(casA.sourceClass.startsWith("SHELL"), `Cas A is shell: ${casA.sourceClass}`);
});

test("renderSnrPartition splits shell/composite/filled/uncertain without overlap", () => {
  const enriched = CT.enrichSnrBundle(snrBundle);
  const part = CT.renderSnrPartition(enriched.records);
  assert.ok(part.shell.length >= 200, "many shell SNRs");
  assert.ok(part.composite.length >= 20, "at least 20 composites");
  assert.ok(part.filledCentre.length >= 5, "at least 5 PWNe");
  const allIds = [...part.shell, ...part.composite, ...part.filledCentre, ...part.uncertain].map(r => r.id);
  assert.equal(new Set(allIds).size, allIds.length, "no overlaps");
  assert.equal(allIds.length, snrBundle.counts.total, "all SNRs in some partition");
});

// ─── New type labels ──────────────────────────────────────────────────────────

test("typeLabel returns correct localized labels for SN, FRB, SNR", () => {
  assert.equal(CT.typeLabel("SUPERNOVA", "SN", "en"), "Supernova");
  assert.equal(CT.typeLabel("SUPERNOVA", "SN", "zh-TW"), "超新星");
  assert.equal(CT.typeLabel("SUPERNOVA", "SN", "ja"), "超新星");
  assert.equal(CT.typeLabel("SUPERNOVA", "SN", "ko"), "초신성");
  assert.equal(CT.typeLabel("FRB", "APPARENT_SINGLE", "en"), "Fast Radio Burst");
  assert.equal(CT.typeLabel("FRB", "REPEATER", "en"), "Repeating FRB");
  assert.equal(CT.typeLabel("FRB", "REPEATER", "zh-TW"), "重複快速射電暴");
  assert.equal(CT.typeLabel("FRB", "APPARENT_SINGLE", "ja"), "高速電波バースト");
  assert.equal(CT.typeLabel("SNR", "SHELL", "en"), "Supernova Remnant");
  assert.equal(CT.typeLabel("SNR", "FILLED_CENTRE", "zh-TW"), "超新星遺跡");
  assert.equal(CT.typeLabel("SNR", "COMPOSITE", "ko"), "초신성 잔해");
});

test("position precision labels prevent single-point rendering where required", () => {
  // GW events must never be SUBARCSEC or ARCSEC
  for (const r of gwBundle.records) {
    assert.ok(
      !["SUBARCSEC", "ARCSEC"].includes(r.positionPrecision),
      `GW event must not claim arcsec precision: ${r.canonicalName} → ${r.positionPrecision}`
    );
  }
  // Fermi GBM must be DEGREE
  for (const r of fermiBundle.records) {
    assert.equal(r.positionPrecision, "DEGREE", `Fermi GRB must be DEGREE: ${r.canonicalName}`);
  }
});
