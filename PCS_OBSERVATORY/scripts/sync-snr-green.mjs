/**
 * Sync Green's Catalogue of Galactic Supernova Remnants.
 *
 * Source: D. A. Green, Cavendish Laboratory (2024 October version)
 *         https://www.mrao.cam.ac.uk/surveys/snrs/snrs.data.html
 * No API key required.
 *
 * Columns in the HTML <PRE> block (fixed-width):
 *   l(°)  b(°)  RA(hh mm ss)  Dec(dd mm)  size(arcmin)  type  1GHz-flux(Jy)  spectral-index  other-names
 *
 * Types: S=shell, C=composite (shell+PWN), F=filled-centre (PWN), ?=uncertain
 *
 * Output: PCS_OBSERVATORY/assets/deep-space/compact-transient/snr-green-catalog.json
 *
 * Usage:
 *   node PCS_OBSERVATORY/scripts/sync-snr-green.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "assets/deep-space/compact-transient");
const now = new Date().toISOString();

const GREEN_URL = "https://www.mrao.cam.ac.uk/surveys/snrs/snrs.data.html";

function sha256(str) {
  return createHash("sha256").update(str).digest("hex").slice(0, 16);
}

function log(msg) {
  process.stderr.write(msg + "\n");
}

// ─── Fetch HTML ───────────────────────────────────────────────────────────────

log("Fetching Green's SNR catalog...");
const res = await fetch(GREEN_URL, {
  headers: { "User-Agent": "PCS-Observatory-Sync/1.0" },
});
if (!res.ok) throw new Error(`HTTP ${res.status} from ${GREEN_URL}`);
const html = await res.text();
log(`  Fetched ${html.length} bytes`);

// ─── Parse PRE block ─────────────────────────────────────────────────────────
// The data lives in a <DIV CLASS="DATA"><PRE>…</PRE></DIV> block.
// Each data line starts with the galactic coordinates as a hyperlink:
//   <A HREF="snrs.Gxx.x+y.y.html">xx.x  +y.y</A>  hh mm ss  dd mm  size  type  flux  index  names
// We strip tags and parse fixed-field positions.

const preMatch = html.match(/<PRE>([\s\S]*?)<\/PRE>/i);
if (!preMatch) throw new Error("Could not find <PRE> block in Green's catalog page");

// Strip all HTML tags and decode entities
const pre = preMatch[1]
  .replace(/<[^>]+>/g, "")
  .replace(/&amp;/g, "&")
  .replace(/&lt;/g, "<")
  .replace(/&gt;/g, ">")
  .replace(/&nbsp;/g, " ");

const lines = pre.split("\n");

// ─── Column parsing ───────────────────────────────────────────────────────────
// After stripping tags the lines look like:
//   "   0.0  +0.0  17 45 44  -29 00  3.5x2.5  S     100?     0.8?     Sgr A East"
// We identify data lines by a numeric start (galactic longitude)

function parseSizeDeg(s) {
  // "3.5x2.5" → { maj: 3.5, min: 2.5 }, "18" → { maj: 18, min: 18 }, "1.5" → { maj: 1.5, min: 1.5 }
  if (!s || s.trim() === "?") return { majorArcmin: null, minorArcmin: null };
  const t = s.replace(/\?/g, "").trim();
  const parts = t.split(/[xX×]/);
  const maj = parseFloat(parts[0]) || null;
  const min = parts.length > 1 ? parseFloat(parts[1]) : maj;
  return { majorArcmin: maj, minorArcmin: min };
}

function parseFlux(s) {
  if (!s || s.trim() === "?" || s.trim() === "") return null;
  const t = s.replace(/\?/g, "").trim();
  return parseFloat(t) || null;
}

function raHmsToDeg(hh, mm, ss) {
  return (Number(hh) + Number(mm) / 60 + Number(ss) / 3600) * 15;
}

function decDmToDeg(dd, mm) {
  const absD = Math.abs(Number(dd));
  const val = absD + Number(mm) / 60;
  return String(dd).trim().startsWith("-") ? -val : val;
}

function snrTypeFull(typeCode) {
  const c = (typeCode || "").replace(/\?/g, "").trim();
  if (c === "S") return "SHELL";
  if (c === "C") return "COMPOSITE";
  if (c === "F") return "FILLED_CENTRE";
  if (c === "S?") return "SHELL_UNCERTAIN";
  if (c === "C?") return "COMPOSITE_UNCERTAIN";
  return "UNKNOWN";
}

const records = [];
let skipped = 0;

for (const rawLine of lines) {
  const line = rawLine.trimEnd();
  if (!line.trim()) continue;
  // Skip header lines (don't start with a number or a sign after whitespace for l)
  if (!/^\s*-?\d/.test(line)) continue;

  // Try to parse the fixed-width columns.
  // After stripping tags, the format is approximately:
  // cols:  l(5)  b(6)  RA(10)  Dec(7)  size(9)  type(5)  flux(9)  index(9)  names(rest)
  // But some lines have slight variation; use regex for robustness.

  const m = line.match(
    /^\s*(-?\d+\.\d+)\s+([+-]\d+\.\d+)\s+(\d{1,2})\s+(\d{2})\s+(\d{2})\s+([+-]?\d{1,3})\s+(\d{2})\s+(\S+)\s+(\S+)\s+([\d.?]+|<[\d.?]+)?\s+([\d.?-]+|varies)?\s*(.*)?$/
  );
  if (!m) {
    // Try simpler parse: l b RA_h RA_m RA_s Dec_d Dec_m size type
    const m2 = line.match(
      /^\s*(-?\d+\.\d+)\s+([+-]\d+\.\d+)\s+(\d{1,2})\s+(\d{2})\s+(\d{2})\s+([+-]?\d{1,3})\s+(\d{2})\s+(\S+)\s+(\S+)/
    );
    if (!m2) { skipped++; continue; }

    const [, glon, glat, rah, ram, ras, ded, dem, sizeStr, typeRaw] = m2;
    const raDeg = raHmsToDeg(rah, ram, ras);
    const decDeg = decDmToDeg(ded, dem);
    const gname = `G${parseFloat(glon).toFixed(1)}${parseFloat(glat) >= 0 ? "+" : ""}${parseFloat(glat).toFixed(1)}`;
    const { majorArcmin, minorArcmin } = parseSizeDeg(sizeStr);
    const typeCode = typeRaw.replace(/\?$/, "");
    const morphUncertain = typeRaw.endsWith("?");

    records.push({
      id: `pcs-compact:snr:${sha256(gname)}`,
      canonicalName: gname,
      aliases: [gname],
      sourceType: "SNR",
      sourceClass: snrTypeFull(typeCode),
      morphologyUncertain: morphUncertain,
      confirmationStatus: "CONFIRMED",
      raDeg,
      decDeg,
      glonDeg: parseFloat(glon),
      glatDeg: parseFloat(glat),
      angularSizeMajArcmin: majorArcmin,
      angularSizeMinArcmin: minorArcmin,
      radioFlux1GHzJy: null,
      spectralIndex: null,
      otherNames: [],
      catalogSource: "Green's Catalogue 2024",
    });
    continue;
  }

  const [, glon, glat, rah, ram, ras, ded, dem, sizeStr, typeRaw, fluxStr, indexStr, othersRaw] = m;
  const raDeg = raHmsToDeg(rah, ram, ras);
  const decDeg = decDmToDeg(ded, dem);
  const gname = `G${parseFloat(glon).toFixed(1)}${parseFloat(glat) >= 0 ? "+" : ""}${parseFloat(glat).toFixed(1)}`;
  const { majorArcmin, minorArcmin } = parseSizeDeg(sizeStr);
  const typeCode = typeRaw.replace(/\?$/, "");
  const morphUncertain = typeRaw.endsWith("?");
  const flux = parseFlux(fluxStr);
  const spectralIndex = parseFlux(indexStr);
  const others = othersRaw ? othersRaw.split(/\s{2,}/).map((s) => s.trim()).filter(Boolean) : [];

  records.push({
    id: `pcs-compact:snr:${sha256(gname)}`,
    canonicalName: gname,
    aliases: [gname, ...others],
    sourceType: "SNR",
    sourceClass: snrTypeFull(typeCode),
    morphologyUncertain: morphUncertain,
    confirmationStatus: "CONFIRMED",
    raDeg,
    decDeg,
    glonDeg: parseFloat(glon),
    glatDeg: parseFloat(glat),
    angularSizeMajArcmin: majorArcmin,
    angularSizeMinArcmin: minorArcmin,
    radioFlux1GHzJy: flux,
    spectralIndex,
    otherNames: others,
    catalogSource: "Green's Catalogue 2024",
  });
}

log(`  Parsed: ${records.length} SNRs, skipped: ${skipped} lines`);

const shells = records.filter((r) => r.sourceClass.startsWith("SHELL")).length;
const composites = records.filter((r) => r.sourceClass.startsWith("COMPOSITE")).length;
const filled = records.filter((r) => r.sourceClass.startsWith("FILLED")).length;

const bundle = {
  schemaVersion: "pcs-compact-transient-v1",
  datasetId: "pcs-ct-green-snr-catalog-v1",
  generatedAt: now,
  retrievalDate: now.slice(0, 10),
  classification: {
    type: "SNR",
    source: "Green's Catalogue of Galactic Supernova Remnants (2024 October)",
  },
  counts: {
    total: records.length,
    shell: shells,
    composite: composites,
    filledCentre: filled,
  },
  sources: {
    name: "Green's Catalogue of Galactic Supernova Remnants",
    author: "D. A. Green, Cavendish Laboratory, Cambridge",
    version: "2024 October",
    url: GREEN_URL,
    retrievedAt: now,
  },
  knownLimitations:
    "Galactic SNRs only; extra-galactic SNRs not included. " +
    "Dec precision is dd mm (no seconds) → ~1 arcmin positional uncertainty. " +
    "Flux and spectral index marked '?' where uncertain.",
  records,
};

const outPath = path.join(outDir, "snr-green-catalog.json");
const json = JSON.stringify(bundle, null, 2);
fs.writeFileSync(outPath, json, "utf8");
log(`Wrote ${outPath} (${(json.length / 1024).toFixed(0)} KB, ${records.length} SNRs)`);
