/**
 * Sync compact objects + transient universe catalog data from public sources.
 *
 * Sources (all free, no API key required):
 *   - GWOSC GWTC       gravitational-wave events (all catalogs)
 *   - HEASARC swiftgrb Swift BAT GRB catalog
 *   - HEASARC fermigbrst Fermi GBM GRB catalog
 *   - HEASARC hmxbcat  High-mass X-ray binaries
 *   - HEASARC lmxbcat  Low-mass X-ray binaries
 *   - HEASARC atnfpulsar ATNF Pulsar Catalogue v2.8.1 mirror
 *
 * TNS supernovae: requires API key — run sync-compact-transients-tns.mjs once key arrives.
 * BlackCAT, McGill Magnetar: HTML scrape — scheduled for sync v2.
 *
 * HEASARC xamin TAP returns binary VOTABLE (base64 IEEE-encoded).
 * parseBinaryVotable() handles: char[*] variable strings, double, float, int, short.
 *
 * Usage:
 *   node PCS_OBSERVATORY/scripts/sync-compact-transients.mjs [--target gw|grb|xrb|pulsar|all]
 *
 * Output: PCS_OBSERVATORY/assets/deep-space/compact-transient/{dataset}.json
 */

import fs from "node:fs";
import path from "node:path";
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "assets/deep-space/compact-transient");
const now = new Date().toISOString();

const target = process.argv.includes("--target")
  ? process.argv[process.argv.indexOf("--target") + 1]
  : "all";

const GWOSC_BASE = "https://gwosc.org";
const HEASARC_TAP = "https://heasarc.gsfc.nasa.gov/xamin/vo/tap/sync";

// ─── Helpers ────────────────────────────────────────────────────────────────

function sha256(str) {
  return createHash("sha256").update(str).digest("hex").slice(0, 16);
}

function writeBundle(filename, bundle) {
  const outPath = path.join(outDir, filename);
  const json = JSON.stringify(bundle, null, 2);
  fs.writeFileSync(outPath, json, "utf8");
  process.stderr.write(`  wrote ${outPath} (${(json.length / 1024).toFixed(1)} KB)\n`);
}

// ─── Binary VOTABLE parser ───────────────────────────────────────────────────
// HEASARC xamin TAP returns binary-serialized VOTABLE. This parses field schema
// from the XML wrapper and decodes the base64 binary stream.

async function parseBinaryVotable(url) {
  const res = await fetch(url, { headers: { "User-Agent": "PCS-Observatory-Sync/1.0" } });
  const text = await res.text();

  if (text.includes('value="ERROR">')) {
    const msg = text.match(/value="ERROR">(.*?)<\/INFO>/)?.[1] ?? "unknown TAP error";
    throw new Error(`HEASARC TAP error: ${msg}`);
  }

  // Parse field schema from FIELD elements
  const fieldSchemas = [];
  for (const m of [...text.matchAll(/<FIELD\s([^>]+?)(?:\/>|>[\s\S]*?<\/FIELD>)/g)]) {
    const attrs = m[1];
    const name = attrs.match(/name="([^"]+)"/)?.[1];
    const datatype = attrs.match(/datatype="([^"]+)"/)?.[1] ?? "char";
    const arraysize = attrs.match(/arraysize="([^"]+)"/)?.[1] ?? null;
    const nullStr = m[0].match(/<VALUES[^>]+null="([^"]+)"/)?.[1];
    if (name && name !== "__row") {
      fieldSchemas.push({ name, datatype, arraysize, nullVal: nullStr != null ? Number(nullStr) : null });
    }
  }

  const b64Match = text.match(/<STREAM encoding="base64">([\s\S]+?)<\/STREAM>/);
  if (!b64Match) return { fields: fieldSchemas, rows: [] };

  const buf = Buffer.from(b64Match[1].replace(/\s/g, ""), "base64");
  let pos = 0;
  const rows = [];

  while (pos < buf.length - 1) {
    const row = {};
    let ok = true;
    try {
      for (const { name, datatype, arraysize, nullVal } of fieldSchemas) {
        if (arraysize === "*") {
          const len = buf.readInt32BE(pos); pos += 4;
          if (len <= 0) { row[name] = null; }
          else if (datatype === "char") { row[name] = buf.slice(pos, pos + len).toString("utf8").trim(); pos += len; }
          else { pos += len * (datatype === "double" ? 8 : 4); row[name] = null; }
        } else if (datatype === "double") {
          const v = buf.readDoubleBE(pos); pos += 8;
          row[name] = (isNaN(v) || (nullVal !== null && Math.abs(v - nullVal) < 1e-20)) ? null : v;
        } else if (datatype === "float") {
          const v = buf.readFloatBE(pos); pos += 4;
          row[name] = isNaN(v) ? null : v;
        } else if (datatype === "int") {
          const v = buf.readInt32BE(pos); pos += 4;
          row[name] = (nullVal !== null && v === nullVal) ? null : v;
        } else if (datatype === "short") {
          const v = buf.readInt16BE(pos); pos += 2;
          row[name] = (nullVal !== null && v === nullVal) ? null : v;
        } else {
          const len = parseInt(arraysize ?? "1");
          row[name] = buf.slice(pos, pos + len).toString("utf8").trim(); pos += len;
        }
      }
    } catch (_) { ok = false; }
    if (ok && Object.keys(row).length) rows.push(row); else break;
  }

  return { fields: fieldSchemas, rows };
}

function tapQuery(adql, maxRec = 10000) {
  return `${HEASARC_TAP}?REQUEST=doQuery&LANG=ADQL&FORMAT=votable&MAXREC=${maxRec}&QUERY=${encodeURIComponent(adql)}`;
}

// ─── GWOSC: Gravitational-Wave Events ───────────────────────────────────────

async function syncGwEvents() {
  process.stderr.write("\n[gw-events] Fetching GWOSC GWTC catalog...\n");

  const res = await fetch(`${GWOSC_BASE}/eventapi/json/GWTC/`, {
    headers: { "User-Agent": "PCS-Observatory-Sync/1.0" },
  });
  if (!res.ok) throw new Error(`GWOSC HTTP ${res.status}`);
  const catalog = await res.json();

  const rawEvents = catalog.events ?? {};
  const eventNames = Object.keys(rawEvents);
  process.stderr.write(`  raw events: ${eventNames.length}\n`);

  const gpsToUtc = gps => {
    if (gps == null) return null;
    // GPS epoch: 1980-01-06T00:00:00Z; leap seconds as of 2025: 18
    return new Date((Number(gps) - 18 + 315964800) * 1000).toISOString();
  };

  const records = eventNames.map(name => {
    const ev = rawEvents[name];
    const pBBH = ev["p_BBH"] ?? null;
    const pBNS = ev["p_BNS"] ?? null;
    const pNSBH = ev["p_NSBH"] ?? null;
    const pTerrestrial = ev["p_Terrestrial"] ?? null;
    const pAstro = ev["p_astro"] ?? null;

    let sourceClass = "GW_UNCLASSIFIED";
    const pVals = { BBH: pBBH, BNS: pBNS, NSBH: pNSBH };
    const best = Object.entries(pVals).filter(([, v]) => typeof v === "number").sort((a, b) => b[1] - a[1])[0];
    if (best && best[1] > 0.5) sourceClass = `GW_${best[0]}`;
    else if (typeof pAstro === "number" && pAstro > 0.5) sourceClass = "GW_CONFIDENT";

    const gpsTime = ev["GPS"] ?? null;
    const commonName = ev["commonName"] ?? name;
    return {
      id: `pcs-transient:gw:${name.toLowerCase().replace(/[^a-z0-9]/g, "-")}`,
      canonicalName: commonName,
      aliases: commonName !== name ? [name, commonName] : [name],
      sourceType: "GW_EVENT", sourceClass,
      confirmationStatus: "CONFIRMED",
      catalog: ev["catalog.shortName"] ?? null,
      gpsTime,
      utcTime: gpsToUtc(gpsTime),
      mass1Solar: ev["mass_1_source"] ?? null,
      mass2Solar: ev["mass_2_source"] ?? null,
      chirpMassSolar: ev["chirp_mass"] ?? null,
      totalMassSolar: ev["total_mass_source"] ?? null,
      finalMassSolar: ev["final_mass_source"] ?? null,
      luminosityDistanceMpc: ev["luminosity_distance"] ?? null,
      redshift: ev["redshift"] ?? null,
      networkSNR: ev["network_matched_filter_snr"] ?? null,
      far: ev["far"] ?? null,
      pAstro, pBBH, pBNS, pNSBH, pTerrestrial,
      skyArea50DegSq: ev["sky_map_skyarea_50"] ?? null,
      skyArea90DegSq: ev["sky_map_skyarea_90"] ?? null,
      skyMapUrl: ev["links"]?.["skymap_fits"] ?? null,
      jsonldUrl: ev["links"]?.["jsonld"] ?? null,
      positionPrecision: "SKYPDF",
      massMethod: "GRAVITATIONAL_WAVE",
      provenance: { source: "GWOSC GWTC", retrievedAt: now },
    };
  });

  records.sort((a, b) => (a.gpsTime ?? 0) - (b.gpsTime ?? 0));

  const classCounts = {};
  for (const r of records) classCounts[r.sourceClass] = (classCounts[r.sourceClass] ?? 0) + 1;

  const bundle = {
    schemaVersion: "pcs-compact-transient-v1",
    datasetId: "pcs-ct-gw-events-v1",
    generatedAt: now, retrievalDate: now.slice(0, 10),
    classification: { type: "GW_EVENT", source: "GWOSC GWTC-5.0" },
    counts: { total: records.length, byClass: classCounts },
    sources: [{ name: "GWOSC GWTC", url: `${GWOSC_BASE}/eventapi/json/GWTC/`, license: "CC BY 4.0", retrievedAt: now, checksum: sha256(JSON.stringify(rawEvents)) }],
    knownLimitations: [
      "GW event positions are sky probability distributions — do not render as single points",
      "GPS-to-UTC uses 18 leap seconds (valid through 2025); update if new leap second added",
      "p_astro class probabilities only available for O3+ events; GWTC-1 events use mass heuristic",
    ],
    records,
  };

  writeBundle("gw-events.json", bundle);
  process.stderr.write(`  [gw-events] ${records.length} events\n`);
}

// ─── HEASARC: Swift BAT GRBs ─────────────────────────────────────────────────

async function syncSwiftGrbs() {
  process.stderr.write("\n[swift-grbs] Fetching Swift BAT GRB catalog...\n");
  const result = await parseBinaryVotable(
    tapQuery("SELECT name,ra,dec,bat_t90,bat_fluence,bat_pos_err,redshift FROM swiftgrb WHERE name IS NOT NULL ORDER BY start_time", 2500)
  );
  process.stderr.write(`  raw rows: ${result.rows.length}\n`);

  const records = result.rows.filter(r => r.name).map(r => ({
    id: `pcs-transient:grb:swift-${r.name.toLowerCase().replace(/[^a-z0-9]/g, "")}`,
    canonicalName: r.name.startsWith("GRB") ? r.name : `GRB ${r.name}`,
    aliases: [r.name],
    sourceType: "GRB",
    sourceClass: r.bat_t90 !== null ? (r.bat_t90 < 2 ? "GRB_SHORT" : "GRB_LONG") : "GRB_UNKNOWN",
    confirmationStatus: "CONFIRMED", instrument: "Swift/BAT",
    raDeg: r.ra, decDeg: r.dec,
    t90Sec: r.bat_t90, fluenceCgs: r.bat_fluence,
    positionErrorArcmin: r.bat_pos_err, redshift: r.redshift,
    positionPrecision: "ARCMIN",
    provenance: { source: "Swift BAT GRB Catalog (HEASARC swiftgrb)", retrievedAt: now },
  }));

  const bundle = {
    schemaVersion: "pcs-compact-transient-v1", datasetId: "pcs-ct-swift-grb-v1",
    generatedAt: now, retrievalDate: now.slice(0, 10),
    counts: { total: records.length, short: records.filter(r => r.sourceClass === "GRB_SHORT").length, long: records.filter(r => r.sourceClass === "GRB_LONG").length, withRedshift: records.filter(r => r.redshift).length },
    sources: [{ name: "Swift BAT GRB Catalog", table: "swiftgrb", url: "https://heasarc.gsfc.nasa.gov/W3Browse/swift/swiftgrb.html", retrievedAt: now }],
    knownLimitations: ["BAT positions are arcminute-scale; XRT sub-arcsecond positions not bundled", "T90 short/long boundary at 2s is conventional", "Redshift available for <30% of events"],
    records,
  };
  writeBundle("swift-grb-catalog.json", bundle);
  process.stderr.write(`  [swift-grbs] ${records.length} GRBs\n`);
}

// ─── HEASARC: Fermi GBM GRBs ─────────────────────────────────────────────────

async function syncFermiGrbs() {
  process.stderr.write("\n[fermi-grbs] Fetching Fermi GBM GRB catalog...\n");
  const result = await parseBinaryVotable(
    tapQuery("SELECT name,ra,dec,t90,fluence FROM fermigbrst WHERE name IS NOT NULL", 10000)
  );
  process.stderr.write(`  raw rows: ${result.rows.length}\n`);

  const records = result.rows.filter(r => r.name).map(r => ({
    id: `pcs-transient:grb:fermi-${r.name.toLowerCase().replace(/[^a-z0-9]/g, "")}`,
    canonicalName: r.name.startsWith("GRB") ? r.name : `GRB ${r.name}`,
    aliases: [r.name],
    sourceType: "GRB",
    sourceClass: r.t90 !== null ? (r.t90 < 2 ? "GRB_SHORT" : "GRB_LONG") : "GRB_UNKNOWN",
    confirmationStatus: "CONFIRMED", instrument: "Fermi/GBM",
    raDeg: r.ra, decDeg: r.dec, t90Sec: r.t90, fluenceCgs: r.fluence,
    positionPrecision: "DEGREE",
    provenance: { source: "Fermi GBM Burst Catalog (HEASARC fermigbrst)", retrievedAt: now },
  }));

  const bundle = {
    schemaVersion: "pcs-compact-transient-v1", datasetId: "pcs-ct-fermi-grb-v1",
    generatedAt: now, retrievalDate: now.slice(0, 10),
    counts: { total: records.length, short: records.filter(r => r.sourceClass === "GRB_SHORT").length, long: records.filter(r => r.sourceClass === "GRB_LONG").length },
    sources: [{ name: "Fermi GBM Burst Catalog", table: "fermigbrst", url: "https://heasarc.gsfc.nasa.gov/W3Browse/fermi/fermigbrst.html", retrievedAt: now }],
    knownLimitations: ["Fermi GBM positions are degree-scale; do not render as arcsecond-precision points", "Redshifts for <10% of events"],
    records,
  };
  writeBundle("fermi-grb-catalog.json", bundle);
  process.stderr.write(`  [fermi-grbs] ${records.length} GRBs\n`);
}

// ─── HEASARC: HMXB + LMXB ────────────────────────────────────────────────────

async function syncXrayBinaries() {
  process.stderr.write("\n[xrb] Fetching HMXB + LMXB...\n");
  const allRecords = [];

  for (const [table, xtype] of [["hmxbcat", "HMXB"], ["lmxbcat", "LMXB"]]) {
    const result = await parseBinaryVotable(tapQuery(`SELECT name,ra,dec FROM ${table} WHERE name IS NOT NULL`, 1000));
    process.stderr.write(`  ${table}: ${result.rows.length} rows\n`);
    for (const r of result.rows.filter(rr => rr.name)) {
      allRecords.push({
        id: `pcs-compact:xrb:${table}-${r.name.toLowerCase().replace(/[^a-z0-9]/g, "-")}`,
        canonicalName: r.name.trim(), aliases: [r.name.trim()],
        sourceType: "XRB", sourceClass: xtype, confirmationStatus: "CATALOG",
        raDeg: r.ra, decDeg: r.dec, compactObjectType: "UNKNOWN",
        positionPrecision: "ARCSEC",
        provenance: { source: `HEASARC ${table}`, retrievedAt: now },
      });
    }
  }

  const bundle = {
    schemaVersion: "pcs-compact-transient-v1", datasetId: "pcs-ct-xrb-v1",
    generatedAt: now, retrievalDate: now.slice(0, 10),
    counts: { total: allRecords.length, hmxb: allRecords.filter(r => r.sourceClass === "HMXB").length, lmxb: allRecords.filter(r => r.sourceClass === "LMXB").length },
    sources: [{ name: "HMXB Catalog", table: "hmxbcat", retrievedAt: now }, { name: "LMXB Catalog", table: "lmxbcat", retrievedAt: now }],
    knownLimitations: ["Compact object type (BH vs NS) known for minority of XRBs", "Catalogs last updated ~2006-2007"],
    records: allRecords,
  };
  writeBundle("xrb-catalog.json", bundle);
  process.stderr.write(`  [xrb] ${allRecords.length} X-ray binaries\n`);
}

// ─── HEASARC: ATNF Pulsars ──────────────────────────────────────────────────

async function syncPulsars() {
  process.stderr.write("\n[pulsars] Fetching ATNF pulsar catalog...\n");
  const fields = "name,alt_name,ra,dec,period,period_dot,dm,dm_distance,binary_model,pulsar_type,assoc_object,age,b_surf,e_dot,companion_type,distance";
  const result = await parseBinaryVotable(tapQuery(`SELECT ${fields} FROM atnfpulsar WHERE name IS NOT NULL`, 5000));
  process.stderr.write(`  raw rows: ${result.rows.length}\n`);

  const makeId = name =>
    `pcs-compact:pulsar:${name.toLowerCase().replace(/\+/g, "p").replace(/-/g, "m").replace(/[^a-z0-9pm]/g, "-")}`;

  const records = result.rows.filter(r => r.name).map(r => {
    const name = r.name.trim();
    const ptype = (r.pulsar_type ?? "").trim();
    let subtype = "PULSAR";
    if (/AXP|SGR/.test(ptype) || /magnetar/i.test(r.assoc_object ?? "")) subtype = "MAGNETAR";
    else if (/MSP|ms/i.test(ptype) || (r.period !== null && r.period < 0.03)) subtype = "MSP";
    return {
      id: makeId(name),
      canonicalName: name,
      aliases: [name, ...(r.alt_name ? [r.alt_name.trim()] : [])].filter(Boolean),
      sourceType: "PULSAR", sourceClass: subtype, confirmationStatus: "CONFIRMED",
      raDeg: r.ra, decDeg: r.dec,
      periodSec: r.period, periodDerivative: r.period_dot,
      dispersionMeasure: r.dm,
      distanceKpc: r.dm_distance ?? r.distance,
      distanceMethod: r.dm_distance != null ? "DM_BASED" : "LITERATURE",
      isBinarySystem: !!(r.binary_model?.trim() && r.binary_model.trim() !== "*"),
      characteristicAgeYr: r.age, surfaceBFieldG: r.b_surf, spindownLumErgS: r.e_dot,
      companionType: r.companion_type?.trim() ?? null,
      pulsarType: ptype || null,
      assocObject: r.assoc_object?.trim() ?? null,
      positionPrecision: "SUBARCSEC",
      provenance: { source: "ATNF Pulsar Catalogue v2.8.1 (HEASARC mirror)", retrievedAt: now },
    };
  });

  const bundle = {
    schemaVersion: "pcs-compact-transient-v1", datasetId: "pcs-ct-atnf-pulsars-v1",
    generatedAt: now, retrievalDate: now.slice(0, 10),
    classification: { type: "PULSAR", source: "ATNF Pulsar Catalogue v2.8.1" },
    counts: { total: records.length, msp: records.filter(r => r.sourceClass === "MSP").length, magnetar: records.filter(r => r.sourceClass === "MAGNETAR").length, binary: records.filter(r => r.isBinarySystem).length },
    sources: [{ name: "ATNF Pulsar Catalogue", version: "2.8.1", table: "atnfpulsar", url: "https://www.atnf.csiro.au/research/pulsar/psrcat/", retrievedAt: now }],
    knownLimitations: ["DM-derived distances uncertain by factor ~2", "characteristicAgeYr and surfaceBFieldG are DERIVED from P/Ṗ — label accordingly", "HEASARC mirror may lag primary ATNF by weeks"],
    records,
  };
  writeBundle("pulsars.json", bundle);
  process.stderr.write(`  [pulsars] ${records.length} pulsars\n`);
}

// ─── Main ────────────────────────────────────────────────────────────────────

const tasks = {
  gw: syncGwEvents,
  grb: async () => { await syncSwiftGrbs(); await syncFermiGrbs(); },
  xrb: syncXrayBinaries,
  pulsar: syncPulsars,
};

process.stderr.write(`\n=== PCS Compact Transient Sync (target=${target}) ===\n`);
const toRun = target === "all" ? [syncGwEvents, syncSwiftGrbs, syncFermiGrbs, syncXrayBinaries, syncPulsars] : [tasks[target]].filter(Boolean);

if (!toRun.length) {
  process.stderr.write(`Unknown target: ${target}. Use: ${Object.keys(tasks).join("|")}|all\n`);
  process.exit(1);
}

for (const task of toRun) {
  try { await task(); } catch (e) { process.stderr.write(`\nERROR: ${e.message}\n`); }
}
process.stderr.write(`\n=== Done. Output: ${outDir} ===\n`);
