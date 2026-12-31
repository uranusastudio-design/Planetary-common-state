import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import vm from "node:vm";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const sha=p=>createHash("sha256").update(readFileSync(new URL(p,import.meta.url))).digest("hex");
const rel="assets/deep-space/meerkat-mpta/",file=rel+"meerkat-mpta-table1-all89-2023.json";
const data=JSON.parse(read(file)),js=read("deep-space.js");
const valid=vm.runInNewContext(js.slice(js.indexOf("  function validMeerKatMpta("),js.indexOf("  function installMeerKatArchiveControls("))+"\nvalidMeerKatMpta;");
test("source receipt and deterministic fact extract",()=>{
 assert.equal(sha(rel+data.source.rawFactExtract),data.source.rawFactExtractSha256);
 assert.equal(data.source.pdfSha256,"8926ba41cfc4bee6a54aa239183a94ed817f98ef29c4b9c9366a93810978835e");
 assert.match(data.source.sourceVersion,/v1, Table 1, pages 4–5/);
 const before=read(file);execFileSync("python3",[new URL("scripts/deep-space/build-meerkat-mpta-table1.py",import.meta.url).pathname]);assert.equal(read(file),before);
});
test("publisher version-of-record verification and license are pinned independently of companion dataset",()=>{
 const proof=JSON.parse(read(rel+data.source.publishedTable1VerificationFile));
 assert.equal(sha(rel+data.source.publishedTable1VerificationFile),data.source.publishedTable1VerificationSha256);
 assert.equal(proof.priorExtractSha256,data.source.rawFactExtractSha256);
 assert.equal(proof.publicationDoi,data.source.publicationDoi);assert.equal(proof.publicationLicense,"https://creativecommons.org/licenses/by/4.0/");
 assert.equal(data.source.publicationLicense,proof.publicationLicense);
 assert.equal(proof.comparedFields,1157);assert.equal(proof.mismatches,0);assert.equal(proof.completeEightBandDatasetRetrieved,false);
 assert.equal(data.source.publishedTable1ComparedFields,1157);assert.equal(data.source.publishedTable1Mismatches,0);
 assert.match(data.source.attribution,/Gitika.*CC BY 4.0/);
 assert.ok(js.includes('href="https://doi.org/10.1093/mnras/stad2841"'));assert.ok(js.includes('CC BY 4.0'));
});
test("all 89 Table 1 pulsars; exactly 267 summaries, not eight bands",()=>{
 assert.equal(data.sourceReportedPulsarCount,89);assert.equal(data.admittedPulsarCount,89);
 assert.equal(data.records.length,89);assert.equal(new Set(data.records.map(r=>r.pulsar)).size,89);
 assert.deepEqual(data.bandFrequenciesMHz,[944,1429,1625]);assert.equal(data.records.flatMap(r=>r.bands).length,267);
 assert.match(data.scope,/not the 8-band file, not per-epoch data/);assert.match(data.source.companionDataAccess,/HTTP 503/);
});
test("actual source values and last-digit uncertainty conversion",()=>{
 const [a,,,b]=data.records,c=data.records.at(-1);
 assert.equal(a.pulsar,"J0030+0451");assert.deepEqual(a.bands[1].meanFluxDensityMjy,{value:1.12,reportedUncertainty:0.05,sourceNotation:"1.12(5)"});
 assert.equal(b.pulsar,"J0437-4715");assert.equal(b.observationCount,109);assert.equal(b.dispersionMeasurePcCm3,2.6);
 assert.deepEqual(b.bands.map(x=>[x.meanFluxDensityMjy.value,x.meanFluxDensityMjy.reportedUncertainty]),[[265,11],[137,4],[104,3]]);
 assert.deepEqual(b.spectralIndexFit,{value:-1.76,reportedUncertainty:0.07,sourceNotation:"-1.76(7)"});
 assert.equal(c.pulsar,"J2322-2650");assert.equal(c.bands[2].meanFluxDensityMjy.sourceNotation,"0.19(1)");
});
test("scientific cross-check reproduces rounded paper aggregate claims",()=>{
 const alpha=data.records.map(r=>r.spectralIndexFit.value), mean=alpha.reduce((a,b)=>a+b,0)/alpha.length;
 const sem=Math.sqrt(alpha.reduce((a,b)=>a+(b-mean)**2,0)/(alpha.length-1))/Math.sqrt(alpha.length);
 assert.equal(mean.toFixed(2),"-1.86");assert.equal(sem.toFixed(2),"0.06");
 const ratio=data.records.map(r=>r.bands[1].maxToMedianFluxRatio).sort((a,b)=>a-b);
 assert.equal(ratio[44],2.8);assert.equal(ratio.at(-1),32.1);
 assert.equal(data.records.find(r=>r.bands[1].maxToMedianFluxRatio===32.1).pulsar,"J2229+2643");
});
test("no fabricated sky locations, epoch series, distance or independent fit",()=>{
 for(const r of data.records){for(const field of ["raDeg","decDeg","distance","epoch","position","redshift"])assert.ok(!(field in r));}
 assert.match(data.placementPolicy,/No exact coordinates/);assert.match(data.uncertaintySemantics,/not re-fit here/);
});
test("runtime admits real sample and rejects corrupt snapshots",()=>{
 assert.equal(valid(data),true);
 for(const mutate of [x=>x.schema="wrong",x=>x.admittedPulsarCount=12,x=>x.bandMeasurementCount=12,x=>x.records[0]=null,x=>x.records[0].pulsar=x.records[1].pulsar,x=>x.records[0].observationCount=-1,x=>x.records[0].bands[0].frequencyMHz=1,x=>x.records[0].bands[0].meanFluxDensityMjy.value=NaN,x=>x.records[0].bands[0].modulationIndex.reportedUncertainty=-1,x=>x.records[0].bands[0].meanFluxDensityMjy.value=7,x=>x.records[0].bands[0].meanFluxDensityMjy.reportedUncertainty=1,x=>x.records[0].bands[0].maxToMedianFluxRatio=0.5,x=>x.records[0].spectralIndexFit.sourceNotation="unknown"]){
 const x=structuredClone(data);mutate(x);assert.equal(valid(x),false);
 }
});
test("four-language lazy isolated panel, no routing or viewer creation",()=>{
 const copy=vm.runInNewContext(js.slice(js.indexOf("  const MEERKAT_MPTA_COPY="),js.indexOf("  let refreshMeerKatArchiveLabels="))+"\nMEERKAT_MPTA_COPY;");
 assert.deepEqual(Object.keys(copy),["en","zh-TW","ja","ko"]);for(const list of Object.values(copy)){assert.equal(list.length,20);assert.ok(list.every(Boolean));}
 const panel=js.slice(js.indexOf("  function installMeerKatArchiveControls("),js.indexOf("  function installScientificAxisControls("));
 for(const m of panel.matchAll(/data-meerkat-text="(\d+)"/g))assert.ok(Number(m[1])<20);
 assert.match(panel,/event\.currentTarget\.open&&state==="idle"/);
 assert.doesNotMatch(panel,/new Cesium\.Viewer|requestAnimationFrame|setInterval|Routing\./);
});
test("content-derived token and protected manifest match",()=>{
 const cache=JSON.parse(read("deploy-cache-tokens.json"))["deep-space.js"],frozen=JSON.parse(read("frozen-assets.json"));
 assert.equal(cache.sha256,sha("deep-space.js"));assert.equal(cache.token,"ds-catalog-"+cache.sha256.slice(0,12));
 assert.ok(read("index.html").includes("deep-space.js?v="+cache.token));
 assert.equal(frozen.assets["deep-space.js"],createHash("sha256").update(js.replace(/\?v=[A-Za-z0-9._-]+/g,"?v=")).digest("hex"));
});
