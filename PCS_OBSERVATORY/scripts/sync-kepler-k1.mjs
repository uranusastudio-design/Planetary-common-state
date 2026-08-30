/**
 * Kepler Phase K1 data sync — TCE + enhanced KOI bundle.
 *
 * Fetches from NASA Exoplanet Archive TAP (NExScI):
 *   - q1_q17_dr25_tce   34,032 Threshold Crossing Events with period, MES,
 *                        depth, duration, planet radius, robovetter disposition
 *   - cumulative         Enhanced KOI fields for Object Card: depth, duration,
 *                        equilibrium temp, insolation, inclination, impact,
 *                        TCE linkage, stellar parameters
 *
 * Output: PCS_OBSERVATORY/assets/deep-space/milky-way-kepler/kepler-k1.json
 *
 * Bundle is keyed by kepid (string) for O(1) lookup in the browser Object Card.
 * TCE disposition vocabulary (av_training_set):
 *   PC  — Planet Candidate
 *   AFP — Astrophysical False Positive
 *   NTP — Non-Transiting Phenomenon
 *   UNK — Unknown / unclassified
 */

import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

const root = path.resolve(import.meta.dirname, "..");
const output = path.join(root, "assets/deep-space/milky-way-kepler/kepler-k1.json");
const tap = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync";
const now = new Date().toISOString();
const sha256 = v => createHash("sha256").update(v).digest("hex");

async function fetchJson(query, label) {
  process.stderr.write(`  fetch ${label}...\n`);
  const url = new URL(tap);
  url.searchParams.set("query", query);
  url.searchParams.set("format", "json");
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "PCS-Observatory-Sync-K1/1.0" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      return { records: JSON.parse(text), checksum: sha256(text) };
    } catch (e) {
      if (attempt === 4) throw e;
      await new Promise(r => setTimeout(r, attempt * 1500));
    }
  }
}

const num = v => (v == null || v === "" || !Number.isFinite(Number(v))) ? null : Number(v);
const str = v => (v == null || v === "") ? null : String(v).trim();

// ─── TCE query ────────────────────────────────────────────────────────────────
// Keep only the fields needed for the Object Card and quarter timeline.
// Omit centroids, chi-square internals, and other diagnostics not shown in UI.

const TCE_QUERY = `
  select
    kepid, tce_plnt_num, tce_quarters, tce_num_transits,
    tce_period, tce_period_err,
    tce_time0bk, tce_time0bk_err,
    tce_duration, tce_duration_err,
    tce_depth, tce_depth_err,
    tce_prad, tce_prad_err,
    tce_eqt, tce_eqt_err,
    tce_impact, tce_impact_err,
    tce_max_mult_ev, tce_model_snr,
    tce_nkoi,
    av_training_set, av_pred_class,
    av_vf_pc, av_vf_afp, av_vf_ntp
  from q1_q17_dr25_tce
  order by kepid, tce_plnt_num
`.trim().replace(/\s+/g, " ");

// ─── Enhanced KOI query ───────────────────────────────────────────────────────

const KOI_QUERY = `
  select
    kepid, kepoi_name, kepler_name, koi_disposition, koi_pdisposition,
    koi_score, koi_fpflag_nt, koi_fpflag_ss, koi_fpflag_co, koi_fpflag_ec,
    koi_period, koi_period_err1, koi_period_err2,
    koi_time0bk, koi_time0bk_err1, koi_time0bk_err2,
    koi_duration, koi_duration_err1, koi_duration_err2,
    koi_depth, koi_depth_err1, koi_depth_err2,
    koi_prad, koi_prad_err1, koi_prad_err2,
    koi_impact, koi_impact_err1, koi_impact_err2,
    koi_incl, koi_incl_err1, koi_incl_err2,
    koi_teq, koi_teq_err1, koi_teq_err2,
    koi_insol, koi_insol_err1, koi_insol_err2,
    koi_sma, koi_sma_err1, koi_sma_err2,
    koi_steff, koi_slogg, koi_srad, koi_smass,
    koi_tce_plnt_num, koi_tce_delivname
  from cumulative
  order by kepid, kepoi_name
`.trim().replace(/\s+/g, " ");

// ─── Fetch ────────────────────────────────────────────────────────────────────

process.stderr.write("\n=== Kepler Phase K1 Sync ===\n");

const [tceResult, koiResult] = await Promise.all([
  fetchJson(TCE_QUERY, "TCE (q1_q17_dr25_tce)"),
  fetchJson(KOI_QUERY, "KOI enhanced (cumulative)"),
]);

process.stderr.write(`  TCE records: ${tceResult.records.length}\n`);
process.stderr.write(`  KOI records: ${koiResult.records.length}\n`);

// ─── Build TCE index by kepid ─────────────────────────────────────────────────

const tceByKepid = {};
for (const r of tceResult.records) {
  const kepid = String(r.kepid);
  if (!tceByKepid[kepid]) tceByKepid[kepid] = [];
  tceByKepid[kepid].push({
    num: num(r.tce_plnt_num),
    quarters: str(r.tce_quarters),         // e.g. "111111111111111111" (17 chars Q0-Q17+)
    numTransits: num(r.tce_num_transits),
    periodDays: num(r.tce_period),
    periodErrDays: num(r.tce_period_err),
    epochBjd: num(r.tce_time0bk),           // BJD - 2454833
    epochErrDays: num(r.tce_time0bk_err),
    durationHrs: num(r.tce_duration),
    durationErrHrs: num(r.tce_duration_err),
    depthPpm: num(r.tce_depth),
    depthErrPpm: num(r.tce_depth_err),
    planetRadiusEarth: num(r.tce_prad),
    planetRadiusErrEarth: num(r.tce_prad_err),
    equilibriumTempK: num(r.tce_eqt),
    equilibriumTempErrK: num(r.tce_eqt_err),
    impactParameter: num(r.tce_impact),
    impactErrParameter: num(r.tce_impact_err),
    mes: num(r.tce_max_mult_ev),             // multiple event statistic = SNR
    modelSnr: num(r.tce_model_snr),
    nKoi: num(r.tce_nkoi),
    // Robovetter disposition
    rvDisposition: str(r.av_training_set),   // PC | AFP | NTP | null
    rvPredClass: str(r.av_pred_class),
    rvVoteFracPc: num(r.av_vf_pc),
    rvVoteFracAfp: num(r.av_vf_afp),
    rvVoteFracNtp: num(r.av_vf_ntp),
  });
}

// ─── Build enhanced KOI index by kepoi_name ───────────────────────────────────

const koiByName = {};
for (const r of koiResult.records) {
  const name = str(r.kepoi_name);
  if (!name) continue;
  koiByName[name] = {
    kepid: String(r.kepid),
    keplerName: str(r.kepler_name),
    disposition: str(r.koi_disposition),
    pdisposition: str(r.koi_pdisposition),
    score: num(r.koi_score),
    // False-positive flags (1 = flag raised)
    fpFlags: {
      notTransit: num(r.koi_fpflag_nt),   // 1 = not transit-like
      stellarEclipse: num(r.koi_fpflag_ss), // 1 = centroid offset > 1σ
      centroidOffset: num(r.koi_fpflag_co), // 1 = centroid in or out of transit offset
      ephemMatch: num(r.koi_fpflag_ec),    // 1 = ephemeris matches another KOI
    },
    periodDays: num(r.koi_period),
    periodErrPlusDays: num(r.koi_period_err1),
    periodErrMinusDays: num(r.koi_period_err2),
    epochBjd: num(r.koi_time0bk),
    epochErrPlusDay: num(r.koi_time0bk_err1),
    epochErrMinusDays: num(r.koi_time0bk_err2),
    durationHrs: num(r.koi_duration),
    durationErrPlusHrs: num(r.koi_duration_err1),
    durationErrMinusHrs: num(r.koi_duration_err2),
    depthPpm: num(r.koi_depth),
    depthErrPlusPpm: num(r.koi_depth_err1),
    depthErrMinusPpm: num(r.koi_depth_err2),
    planetRadiusEarth: num(r.koi_prad),
    planetRadiusErrPlusEarth: num(r.koi_prad_err1),
    planetRadiusErrMinusEarth: num(r.koi_prad_err2),
    impactParameter: num(r.koi_impact),
    inclDeg: num(r.koi_incl),
    equilibriumTempK: num(r.koi_teq),
    insolationFlux: num(r.koi_insol),     // Earth units
    semiMajorAxisAu: num(r.koi_sma),
    // Stellar parameters (from KOI table — may differ from DR25 stellar)
    starTeffK: num(r.koi_steff),
    starLogg: num(r.koi_slogg),
    starRadiusSolar: num(r.koi_srad),
    starMassSolar: num(r.koi_smass),
    // TCE linkage
    tcePlntNum: num(r.koi_tce_plnt_num),
    tceDelivName: str(r.koi_tce_delivname),
  };
}

// ─── Counts ───────────────────────────────────────────────────────────────────

const tceKepids = Object.keys(tceByKepid).length;
const totalTce = tceResult.records.length;
const rvCounts = { PC: 0, AFP: 0, NTP: 0, unknown: 0 };
for (const r of tceResult.records) {
  const disp = str(r.av_training_set) ?? "unknown";
  rvCounts[disp in rvCounts ? disp : "unknown"]++;
}

const koiByDisp = { CONFIRMED: 0, CANDIDATE: 0, "FALSE POSITIVE": 0 };
for (const r of koiResult.records) {
  const d = str(r.koi_disposition) ?? "";
  if (d in koiByDisp) koiByDisp[d]++;
}

// ─── Bundle ───────────────────────────────────────────────────────────────────

const bundle = {
  schemaVersion: "pcs-kepler-k1-v1",
  datasetId: "pcs-mw-kepler-k1-v1",
  generatedAt: now,
  retrievalDate: now.slice(0, 10),
  description: "Kepler Phase K1: TCE index (period, MES, depth, robovetter) + enhanced KOI detail (depth, duration, Teq, insolation, FP flags) for the Kepler Object Card.",
  counts: {
    totalTce,
    tceKepids,
    rvPC: rvCounts.PC,
    rvAFP: rvCounts.AFP,
    rvNTP: rvCounts.NTP,
    rvUnknown: rvCounts.unknown,
    totalKoi: koiResult.records.length,
    koiConfirmed: koiByDisp.CONFIRMED,
    koiCandidate: koiByDisp.CANDIDATE,
    koiFalsePositive: koiByDisp["FALSE POSITIVE"],
  },
  sources: [
    {
      name: "Kepler Q1-Q17 DR25 TCE",
      table: "q1_q17_dr25_tce",
      url: "https://exoplanetarchive.ipac.caltech.edu/docs/Kepler_stellar_docs.html",
      checksum: tceResult.checksum,
      retrievedAt: now,
    },
    {
      name: "Kepler KOI Cumulative (enhanced fields)",
      table: "cumulative",
      url: "https://exoplanetarchive.ipac.caltech.edu/docs/PurposeOfKOITable.html",
      checksum: koiResult.checksum,
      retrievedAt: now,
    },
  ],
  knownLimitations: [
    "TCE quarter bitmask (tce_quarters) encodes which quarters the signal was detected in, not which quarters the star was observed.",
    "Robovetter disposition (rvDisposition PC/AFP/NTP) is the DR25 training-set label; av_pred_class is the model output. Both are provided.",
    "KOI stellar parameters (starTeffK/starLogg/starRadiusSolar) may differ slightly from DR25 stellar table values used in the main bundle.",
    "False-positive flags (fpFlags) are independent checks; a KOI can have zero, one, or multiple flags raised simultaneously.",
    "Equilibrium temperature (equilibriumTempK) assumes circular orbit and zero albedo; not a physical surface temperature.",
  ],
  tceByKepid,
  koiByName,
};

fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, JSON.stringify(bundle), "utf8");

const fileSize = fs.statSync(output).size;
process.stderr.write(`  wrote ${output} (${(fileSize / 1024 / 1024).toFixed(1)} MB)\n`);
process.stderr.write(`\n=== K1 sync complete ===\n`);
console.log(JSON.stringify({ output, counts: bundle.counts, fileSizeMB: (fileSize / 1024 / 1024).toFixed(1) }, null, 2));
