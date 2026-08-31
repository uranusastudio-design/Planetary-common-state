/**
 * Sync supernova catalog from SIMBAD TAP.
 *
 * Source: SIMBAD CDS, otype='SN*'  (~21,000 confirmed/classified SNe)
 * No API key required.
 *
 * Output: PCS_OBSERVATORY/assets/deep-space/compact-transient/supernovae.json
 *
 * Usage:
 *   node PCS_OBSERVATORY/scripts/sync-supernovae.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "assets/deep-space/compact-transient");
const now = new Date().toISOString();

const SIMBAD_TAP = "https://simbad.cds.unistra.fr/simbad/sim-tap/sync";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function sha256(str) {
  return createHash("sha256").update(str).digest("hex").slice(0, 16);
}

function log(msg) {
  process.stderr.write(msg + "\n");
}

// ─── Simbad TAP query ─────────────────────────────────────────────────────────

async function simbadTapJson(adql, maxrec = 1000) {
  const url =
    SIMBAD_TAP +
    "?" +
    new URLSearchParams({
      REQUEST: "doQuery",
      LANG: "ADQL",
      FORMAT: "json",
      MAXREC: String(maxrec),
      QUERY: adql,
    });
  const res = await fetch(url, {
    headers: { "User-Agent": "PCS-Observatory-Sync/1.0" },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Simbad TAP HTTP ${res.status}: ${body.slice(0, 300)}`);
  }
  const d = await res.json();
  if (!d.data) throw new Error("No data from Simbad TAP: " + JSON.stringify(d));
  const cols = d.metadata.map((c) => c.name);
  return d.data.map((row) => Object.fromEntries(cols.map((c, i) => [c, row[i]])));
}

// ─── Fetch all SNe in a single request (Simbad supports MAXREC up to 50000+) ─

async function fetchAllSupernovae() {
  log(`Fetching supernovae from SIMBAD TAP...`);

  // Count first
  const countResult = await simbadTapJson(
    "SELECT COUNT(*) AS n FROM basic WHERE otype='SN*'",
    1
  );
  const total = countResult[0].n;
  log(`  Total SNe in SIMBAD: ${total}`);

  log(`  Fetching all ${total} rows (single request, MAXREC=${total + 100})...`);
  const rows = await simbadTapJson(
    `SELECT main_id, ra, dec, rvz_redshift, rvz_radvel FROM basic WHERE otype='SN*'`,
    total + 100
  );

  log(`  Total fetched: ${rows.length}`);
  return rows;
}

// ─── Derive SN type from name heuristics ──────────────────────────────────────
// Simbad does not store SN subtype; we can only guess from the name context.
// More detailed classification (Ia/Ib/II/etc.) would require cross-match with OSC.
function guessSnClass(name) {
  // Some classic SNe have known types in their commonly used name
  const n = (name || "").toUpperCase();
  // e.g. "SN 1987A" → keep as generic; we note the year if possible
  const yearMatch = n.match(/SN\s*(\d{4})/);
  const year = yearMatch ? parseInt(yearMatch[1]) : null;
  if (year !== null) {
    if (year < 1950) return "HISTORICAL";
    if (year < 2000) return "SN_CLASSIC";
  }
  return "SN";
}

// ─── Normalize to pcs-compact-transient-v1 ───────────────────────────────────

function normalizeRecord(row) {
  const name = (row.main_id || "").trim();
  const id = `pcs-compact:supernova:${sha256(name)}`;
  const raDeg = row.ra != null ? Number(row.ra) : null;
  const decDeg = row.dec != null ? Number(row.dec) : null;
  const redshift = row.rvz_redshift != null ? Number(row.rvz_redshift) : null;
  const radvel = row.rvz_radvel != null ? Number(row.rvz_radvel) : null; // km/s
  const snClass = guessSnClass(name);

  return {
    id,
    canonicalName: name,
    aliases: [name],
    sourceType: "SUPERNOVA",
    sourceClass: snClass,
    confirmationStatus: "CONFIRMED",
    raDeg,
    decDeg,
    redshift,
    radialVelocityKmS: radvel,
    catalogSource: "SIMBAD",
  };
}

// ─── Main ─────────────────────────────────────────────────────────────────────

const rows = await fetchAllSupernovae();

// Simbad may return duplicate main_id rows; keep first occurrence only
const seen = new Set();
const records = rows
  .filter((r) => r.ra != null && r.dec != null)
  .filter((r) => {
    const key = String(r.main_id || "").trim();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  })
  .map(normalizeRecord);

const withZ = records.filter((r) => r.redshift != null).length;

log(`  Records with RA/Dec: ${records.length}`);
log(`  Records with redshift: ${withZ}`);

const bundle = {
  schemaVersion: "pcs-compact-transient-v1",
  datasetId: "pcs-ct-simbad-supernovae-v1",
  generatedAt: now,
  retrievalDate: now.slice(0, 10),
  classification: {
    type: "SUPERNOVA",
    source: "SIMBAD CDS (otype=SN*)",
  },
  counts: {
    total: records.length,
    withRedshift: withZ,
  },
  sources: {
    name: "SIMBAD Astronomical Database",
    otype: "SN*",
    url: "https://simbad.cds.unistra.fr/",
    retrievedAt: now,
  },
  knownLimitations:
    "SN subtype (Ia/Ib/Ic/II) not available from SIMBAD basic table; " +
    "cross-match with Open Supernova Catalog (TNS) will enrich this.",
  records,
};

const outPath = path.join(outDir, "supernovae.json");
const json = JSON.stringify(bundle, null, 2);
fs.writeFileSync(outPath, json, "utf8");
log(`Wrote ${outPath} (${(json.length / 1024).toFixed(0)} KB, ${records.length} SNe)`);
