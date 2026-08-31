/**
 * Sync CHIME/FRB Catalog 1 from Vizier TAP.
 *
 * Source: CHIME/FRB Collaboration 2021, ApJS 257, 59
 *         Vizier table: J/ApJS/257/59/table2  (600 FRBs)
 * No API key required.
 *
 * Output: PCS_OBSERVATORY/assets/deep-space/compact-transient/frb-chime-catalog1.json
 *
 * Usage:
 *   node PCS_OBSERVATORY/scripts/sync-frb-chime.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "assets/deep-space/compact-transient");
const now = new Date().toISOString();

const VIZIER_TAP = "https://tapvizier.cds.unistra.fr/TAPVizieR/tap/sync";

function sha256(str) {
  return createHash("sha256").update(str).digest("hex").slice(0, 16);
}

function log(msg) {
  process.stderr.write(msg + "\n");
}

// ─── Vizier TAP query ─────────────────────────────────────────────────────────

async function vizierTapJson(adql) {
  const url =
    VIZIER_TAP +
    "?" +
    new URLSearchParams({
      REQUEST: "doQuery",
      LANG: "ADQL",
      FORMAT: "json",
      QUERY: adql,
    });
  const res = await fetch(url, {
    headers: { "User-Agent": "PCS-Observatory-Sync/1.0" },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Vizier TAP HTTP ${res.status}: ${body.slice(0, 200)}`);
  }
  const d = await res.json();
  if (!d.data) throw new Error("No data from Vizier TAP");
  const cols = d.metadata.map((c) => c.name);
  return d.data.map((row) => Object.fromEntries(cols.map((c, i) => [c, row[i]])));
}

// ─── Repeater classification from flags ───────────────────────────────────────
// Flag bit meanings from CHIME/FRB Catalog 1 paper:
//   bit 0 (0x01) = previously known repeater
//   bit 1 (0x02) = repeater candidate from sub-burst structure
function classifyRepeater(flag, rpName) {
  if (rpName && rpName.trim() && rpName.trim() !== "-9999") return "REPEATER";
  if (flag != null && (Number(flag) & 0x01) !== 0) return "REPEATER";
  return "APPARENT_SINGLE";
}

// ─── Normalize to pcs-compact-transient-v1 ───────────────────────────────────

function normalizeRecord(row) {
  const name = (row.Name || "").trim();
  // Use recno as tiebreaker — CHIME catalog has multiple bursts from the same repeater
  const id = `pcs-compact:frb:${sha256(name + "::" + String(row.recno))}`;

  const raDeg = row.RAJ2000 != null ? Number(row.RAJ2000) : null;
  const decDeg = row.DEJ2000 != null ? Number(row.DEJ2000) : null;
  const glon = row.GLON != null ? Number(row.GLON) : null;
  const glat = row.GLAT != null ? Number(row.GLAT) : null;

  const dm = row.DM != null ? Number(row.DM) : null;
  const dmNE2001 = row.DMeNE2001 != null ? Number(row.DMeNE2001) : null;
  const dmYMW16 = row.DMeYMW16 != null ? Number(row.DMeYMW16) : null;
  const snr = row.SNR != null ? Number(row.SNR) : null;
  const flux = row.Flux != null ? Number(row.Flux) : null;         // Jy
  const fluence = row.Fluence != null ? Number(row.Fluence) : null; // Jy ms
  const width = row.Widthfitb != null ? Number(row.Widthfitb) : null; // ms
  const scattering = row.Scat != null ? Number(row.Scat) : null;   // ms
  const freqLow = row["b_Freq"] != null ? Number(row["b_Freq"]) : null; // MHz
  const freqHigh = row["B_Freq"] != null ? Number(row["B_Freq"]) : null; // MHz
  const spIndex = row.SpInd != null ? Number(row.SpInd) : null;
  const mjd = row.MJD400 != null ? Number(row.MJD400) : null;

  const repeaterClass = classifyRepeater(row.Flag, row.RpName);
  const rpName = row.RpName && row.RpName.trim() !== "-9999" ? row.RpName.trim() : null;

  return {
    id,
    canonicalName: name,
    aliases: rpName ? [name, rpName] : [name],
    sourceType: "FRB",
    sourceClass: repeaterClass,
    confirmationStatus: "CONFIRMED",
    raDeg,
    decDeg,
    glonDeg: glon,
    glatDeg: glat,
    instrument: "CHIME",
    dispersionMeasure: dm,                // pc/cm³
    dmExcessNE2001: dmNE2001,             // pc/cm³ (Milky Way model)
    dmExcessYMW16: dmYMW16,               // pc/cm³
    peakFluxJy: flux,
    fluenceJyMs: fluence,
    burstWidthMs: width,
    scatteringMs: scattering,
    freqLowMHz: freqLow,
    freqHighMHz: freqHigh,
    spectralIndex: spIndex,
    detectionMJD: mjd,
    snr,
    repeaterName: rpName,
    catalogSource: "CHIME/FRB Catalog 1",
    catalogFlag: row.Flag != null ? Number(row.Flag) : null,
  };
}

// ─── Main ─────────────────────────────────────────────────────────────────────

log("Fetching CHIME/FRB Catalog 1 from Vizier TAP...");

const TABLE = '"J/ApJS/257/59/table2"';

// Count
const countRows = await vizierTapJson(`SELECT COUNT(*) AS n FROM ${TABLE}`);
const total = countRows[0].n;
log(`  Total FRBs: ${total}`);

// Fetch all
const rows = await vizierTapJson(`SELECT * FROM ${TABLE}`);
log(`  Fetched: ${rows.length}`);

const records = rows.filter((r) => r.RAJ2000 != null).map(normalizeRecord);

const repeaters = records.filter((r) => r.sourceClass === "REPEATER").length;

log(`  With coordinates: ${records.length}`);
log(`  Repeaters/candidates: ${repeaters}`);

const bundle = {
  schemaVersion: "pcs-compact-transient-v1",
  datasetId: "pcs-ct-chime-frb-catalog1-v1",
  generatedAt: now,
  retrievalDate: now.slice(0, 10),
  classification: {
    type: "FRB",
    source: "CHIME/FRB Collaboration 2021, ApJS 257 59",
  },
  counts: {
    total: records.length,
    repeaters,
    apparentSingles: records.length - repeaters,
  },
  sources: {
    name: "CHIME/FRB Catalog 1",
    reference: "CHIME/FRB Collaboration 2021, ApJS, 257, 59",
    vizierTable: "J/ApJS/257/59/table2",
    url: "https://www.chime-frb.ca/catalog",
    retrievedAt: now,
  },
  knownLimitations:
    "Catalog 1 covers CHIME operations through 2019 July 1. " +
    "DM-to-redshift conversion not included (requires host galaxy association). " +
    "Sub-burst morphology and polarization not included in Catalog 1 basic table.",
  records,
};

const outPath = path.join(outDir, "frb-chime-catalog1.json");
const json = JSON.stringify(bundle, null, 2);
fs.writeFileSync(outPath, json, "utf8");
log(`Wrote ${outPath} (${(json.length / 1024).toFixed(0)} KB, ${records.length} FRBs)`);
