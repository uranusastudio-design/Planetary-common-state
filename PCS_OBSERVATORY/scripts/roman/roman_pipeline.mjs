#!/usr/bin/env node
/** Roman archive discovery foundation. It never promotes products to production. */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

const root = path.resolve(import.meta.dirname, "../..");
const assetDir = path.join(root, "assets/deep-space/roman");
const endpoint = "https://mast.stsci.edu/api/v0/invoke";
const sha256 = value => createHash("sha256").update(value).digest("hex");
const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

export function buildRequest(page = 1) {
  return {
    service: "Mast.Caom.Filtered",
    params: {
      columns: "obsid,obs_id,obs_collection,instrument_name,dataproduct_type,calib_level,t_min,t_max,s_ra,s_dec,proposal_id,project,filters,dataRights",
      filters: [{ paramName: "obs_collection", values: ["Roman"] }]
    },
    format: "json",
    pagesize: 5000,
    page
  };
}

export function normalizeRow(row) {
  const level = Number.isFinite(Number(row.calib_level)) ? `L${row.calib_level}` : "UNKNOWN";
  return {
    canonicalId: `pcs-observation:roman:${String(row.obsid ?? row.obs_id).toLowerCase()}`,
    observationId: String(row.obsid ?? row.obs_id),
    productId: String(row.obs_id ?? row.obsid),
    collection: row.obs_collection,
    instrument: /cgi/i.test(row.instrument_name || "") ? "CGI" : /wfi/i.test(row.instrument_name || "") ? "WFI" : "UNKNOWN",
    productLevel: level,
    dataProductType: row.dataproduct_type ?? null,
    timeMjd: { start: row.t_min ?? null, end: row.t_max ?? null },
    coordinates: Number.isFinite(Number(row.s_ra)) && Number.isFinite(Number(row.s_dec)) ? { frame: "ICRS", raDeg: Number(row.s_ra), decDeg: Number(row.s_dec) } : null,
    program: row.proposal_id ?? row.project ?? null,
    filter: row.filters ?? null,
    dataRights: row.dataRights ?? null,
    prompt: false,
    dataRelease: false,
    simulation: false,
    groundTest: false,
    scienceObservation: true,
    source: endpoint
  };
}

export function diff(previous, current) {
  const byId = rows => new Map(rows.map(row => [row.productId || row.canonicalId, row]));
  const a = byId(previous), b = byId(current);
  return {
    added: current.filter(row => !a.has(row.productId || row.canonicalId)),
    changed: current.filter(row => {
      const old = a.get(row.productId || row.canonicalId);
      return old && JSON.stringify(old) !== JSON.stringify(row);
    }),
    missingFromDiscovery: previous.filter(row => !b.has(row.productId || row.canonicalId)),
    automaticPromotion: false
  };
}

export async function discover(fetchImpl = fetch) {
  const rows=[], pages=[], ids=new Set();
  for (let page=1; page<=100; page++) {
    const request=JSON.stringify(buildRequest(page));
    const response=await fetchImpl(endpoint, {method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded","User-Agent":"PCS-Roman-Discovery/1.1"},body:new URLSearchParams({request}),signal:AbortSignal.timeout(30000)});
    if(!response.ok) throw new Error(`MAST discovery failed: HTTP ${response.status}`);
    const text=await response.text(),payload=JSON.parse(text);
    if(payload.status!=="COMPLETE"||!Array.isArray(payload.data)) throw new Error(`MAST discovery incomplete or invalid: ${payload.status}`);
    for(const row of payload.data) {
      if(row.obs_collection!=="Roman"||row.obsid==null&&row.obs_id==null) throw new Error("MAST returned an invalid Roman identity");
      const normalized=normalizeRow(row);
      if(ids.has(normalized.observationId)) throw new Error("MAST returned repeated rows across pages; discovery is not complete");
      ids.add(normalized.observationId);rows.push(normalized);
    }
    pages.push({page,requestSha256:sha256(request),responseSha256:sha256(text),rows:payload.data.length});
    const count=payload.paging?.pagesFiltered;
    if(count!=null&&(!Number.isInteger(Number(count))||Number(count)<0)) throw new Error("Invalid MAST page count");
    if(count!=null ? page>=Number(count) : payload.data.length<5000) return {queriedAt:new Date().toISOString(),service:"Mast.Caom.Filtered",endpoint,status:"COMPLETE",pages,rows};
  }
  throw new Error("MAST discovery exceeds 100 pages; refusing partial promotion");
}

async function main() {
  const mode = process.argv[2] || "--help";
  if (mode === "--discover") {
    const result = await discover();
    const previous = readJson(path.join(assetDir, "archive-manifest.json")).discovery.products || [];
    const report = { schemaVersion: "pcs-roman-candidate-update-v1", ...result, diff: diff(previous, result.rows), humanValidationRequired: true };
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    return;
  }
  if (mode === "--validate") {
    const mission = readJson(path.join(assetDir, "mission-state.json"));
    const manifest = readJson(path.join(assetDir, "archive-manifest.json"));
    if (mission.state !== "COMMISSIONING") throw new Error("mission state is not commissioning");
    if (manifest.discovery.products.some(p => p.simulation || p.groundTest)) throw new Error("test products leaked into science discovery");
    process.stdout.write("Roman manifest validation PASS\n");
    return;
  }
  process.stdout.write("Usage: node scripts/roman/roman_pipeline.mjs --discover|--validate\n--discover writes a candidate report to stdout only; it never downloads or promotes products.\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) main().catch(error => { console.error(error); process.exitCode = 1; });
