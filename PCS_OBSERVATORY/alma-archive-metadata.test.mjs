import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import vm from "node:vm";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const sha=p=>createHash("sha256").update(readFileSync(new URL(p,import.meta.url))).digest("hex");
const rel="assets/deep-space/alma-archive/";
const file=rel+"alma-archive-public-target-sample-2026-12-30.json";
const data=JSON.parse(read(file)),js=read("deep-space.js");
const getValidator=()=>vm.runInNewContext(js.slice(js.indexOf("  function validAlmaArchive("),js.indexOf("  function installAlmaArchiveControls("))+"\nvalidAlmaArchive;");
test("bounded real public source receipts, ADQL and schema checksums",()=>{
  assert.equal(data.tapEndpoint,"https://almascience.eso.org/tap/sync");
  assert.deepEqual(data.queries.map(q=>[q.targetName,q.rowCount]),[["HL Tau",6],["M87",6],["NGC 253",4],["Sgr A*",0]]);
  for(const q of data.queries){assert.equal(sha(rel+q.rawFile),q.rawSha256);assert.equal(sha(rel+q.queryFile),q.querySha256);assert.equal(read(rel+q.queryFile).trim(),q.query);assert.match(q.query,/TOP 6.*data_rights='Public'.*scan_intent='TARGET'.*ORDER BY obs_id,t_min/)}
  assert.equal(sha(rel+data.schemaFile),data.schemaSha256);
});
test("exact original CSV conversion is byte reproducible",()=>{
 const before=read(file);execFileSync("python3",[new URL("scripts/deep-space/build-alma-archive.py",import.meta.url).pathname]);assert.equal(read(file),before);
});
test("separate product, target and member OUS counts; zero query is not a claimed absence",()=>{
 assert.equal(data.records.length,16);assert.equal(data.productCount,16);assert.equal(new Set(data.records.map(r=>r.productId)).size,16);
 assert.equal(new Set(data.records.map(r=>r.targetName)).size,3);assert.equal(data.targetCount,3);
 assert.equal(new Set(data.records.map(r=>r.memberOusUid)).size,4);assert.equal(data.memberOusCount,4);
 assert.match(data.scope,/Zero rows do not prove/);
});
test("original angular coordinates and time, exposure, bands; no distances or fabricated measurements",()=>{
 const r=data.records.find(r=>r.targetName==="NGC 253");assert.equal(r.raDeg,11.88875);assert.equal(r.decDeg,-25.289722222222224);assert.equal(r.startMjd,56149.195798);assert.equal(r.bandList,"3");
 assert.ok(data.records.some(r=>r.decDeg>0));assert.ok(data.records.some(r=>r.decDeg<0));
 for(const r of data.records){assert.equal(r.rights,"Public");assert.equal(r.scanIntent,"TARGET");assert.ok(!("distance" in r||"flux" in r||"redshift" in r));assert.ok(r.startMjd<=r.endMjd);assert.ok(r.frequencySupport.includes("GHz"))}
 assert.match(data.frequencySemantics,/not measured source flux/);
});
test("runtime validator accepts pinned sample and rejects missing, duplicate or improper products",()=>{
 const valid=getValidator();assert.ok(valid(data));
 for(const mutate of [x=>x.schema="wrong",x=>x.productCount=0,x=>x.records[0].rights="Proprietary",x=>x.records[0].scanIntent="CALIBRATE",x=>x.records[0].raDeg=360,x=>x.records[0].decDeg=-91,x=>x.records[0].startMjd=Infinity,x=>x.records[0].endMjd=0,x=>x.records[0].exposureSeconds=-1,x=>x.records[0].fieldOfViewDeg=500,x=>x.records[0].productId=x.records[1].productId,x=>x.records[0]=null,x=>x.targetCount=2]){
  const x=structuredClone(data);mutate(x);assert.equal(valid(x),false);
 }
 const x=structuredClone(data);x.records[0].exposureSeconds=null;assert.equal(valid(x),true);
});
test("four languages fully label every ALMA UI element",()=>{
 const copy=vm.runInNewContext(js.slice(js.indexOf("  const ALMA_ARCHIVE_COPY="),js.indexOf("  let refreshAlmaArchiveLabels="))+"\nALMA_ARCHIVE_COPY;");
 assert.deepEqual(Object.keys(copy),["en","zh-TW","ja","ko"]);
 for(const list of Object.values(copy)){assert.equal(list.length,20);assert.ok(list.every(text=>typeof text==="string"&&text.length))}
 const panel=js.slice(js.indexOf("  function installAlmaArchiveControls("),js.indexOf("  function installScientificAxisControls("));
 for(const m of panel.matchAll(/data-alma-text="(\d+)"/g))assert.ok(Number(m[1])<20);
 assert.match(panel,/event\.currentTarget\.open&&state==="idle"/);
 assert.doesNotMatch(panel,/new Cesium\.Viewer|requestAnimationFrame|setInterval/);
});
test("content-derived script token and frozen content hash are exact",()=>{
 const cache=JSON.parse(read("deploy-cache-tokens.json"))["deep-space.js"],frozen=JSON.parse(read("frozen-assets.json"));
 assert.equal(cache.sha256,sha("deep-space.js"));assert.equal(cache.token,"ds-catalog-"+cache.sha256.slice(0,12));
 assert.match(read("index.html"),new RegExp("deep-space\\.js\\?v="+cache.token));
 assert.equal(frozen.assets["deep-space.js"],createHash("sha256").update(js.replace(/\?v=[A-Za-z0-9._-]+/g,"?v=")).digest("hex"));
 const lastDeepSpace=frozen.rebaselines.flatMap(e=>e.assets).filter(a=>a.file==="deep-space.js").at(-1);
 assert.ok(lastDeepSpace,"Deep Space has a recorded rebaseline");
 assert.equal(lastDeepSpace.rebaselinedHash,frozen.assets["deep-space.js"]);
});
