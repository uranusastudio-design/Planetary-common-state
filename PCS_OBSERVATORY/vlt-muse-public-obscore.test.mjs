import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import vm from "node:vm";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const sha=p=>createHash("sha256").update(readFileSync(new URL(p,import.meta.url))).digest("hex");
const rel="assets/deep-space/vlt-muse/",file=rel+"vlt-muse-public-obscore-2026-12-31.json",data=JSON.parse(read(file)),js=read("deep-space.js");
const validator=vm.runInNewContext(js.slice(js.indexOf("  function validVltMuse("),js.indexOf("  function installVltMuseControls("))+"\nvalidVltMuse;");
function csv(text){
 const all=[];let row=[],field="",quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){row.push(field);field="";}else if(c==='\n'&&!quoted){row.push(field.replace(/\r$/,""));all.push(row);row=[];field="";}else field+=c;}
 if(field||row.length){row.push(field);all.push(row);}
 assert.equal(quoted,false);const header=all.shift();return all.map(a=>{assert.equal(a.length,header.length);return Object.fromEntries(header.map((h,i)=>[h,a[i]]));});
}
test("official three public query receipts, SHA pins, exact schema units and license",()=>{
 const receipt=JSON.parse(read(rel+data.sourceReceiptFile));
 assert.equal(data.sourceReceiptSha256,sha(rel+data.sourceReceiptFile));assert.equal(data.schemaSha256,sha(rel+data.schemaFile));
 assert.equal(receipt.endpoint,"https://archive.eso.org/tap_obs/sync");assert.equal(receipt.license,"https://creativecommons.org/licenses/by/4.0/");
 assert.deepEqual(receipt.queries.map(q=>[q.key,q.httpStatus,q.rowLimit]),[["latest",200,12],["m87",200,8],["ngc253",200,8]]);
 for(const [name,hash] of Object.entries(receipt.sha256))assert.equal(sha(rel+"raw/"+name),hash);
 for(const q of data.queries){assert.equal(sha(rel+q.rawFile),q.rawSha256);assert.equal(sha(rel+q.queryFile),q.querySha256);assert.equal(read(rel+q.queryFile).trim(),q.query);assert.match(q.query,/facility_name='ESO-VLT-U4'.*instrument_name='MUSE'.*obs_release_date </);}
 const units=new Map(csv(read(rel+data.schemaFile)).map(r=>[r.column_name,r.unit]));
 for(const [name,unit] of Object.entries({s_ra:"deg",s_dec:"deg",s_fov:"deg",t_min:"d",t_max:"d",t_exptime:"s",em_min:"m",em_max:"m",access_estsize:"kbyte"}))assert.equal(units.get(name),unit);
});
test("independent exact CSV parser agrees with every normalized row and source field",()=>{
 const textFields={dp_id:"productId",obs_publisher_did:"publisherId",obs_id:"observationId",target_name:"targetName",facility_name:"facility",instrument_name:"instrument",obs_collection:"collection",dataproduct_type:"productType",obs_release_date:"releaseUtc",bib_reference:"bibliographicReference",obs_title:"title"};
 const numericFields={calib_level:"calibrationLevel",s_ra:"raDeg",s_dec:"decDeg",s_fov:"fieldOfViewDeg",t_min:"startMjd",t_max:"endMjd",t_exptime:"integrationSecondsPerPixel",em_min:"wavelengthMinM",em_max:"wavelengthMaxM",em_res_power:"spectralResolvingPower",access_estsize:"estimatedFileSizeKbyte"};
 let compared=0;
 for(const q of data.queries){
   const rows=csv(read(rel+q.rawFile));assert.equal(rows.length,q.rowCount);
   for(const r of rows){const x=data.records.find(x=>x.productId===r.dp_id);assert.ok(x);assert.equal(x.queryKey,q.key);
     for(const [a,b] of Object.entries(textFields)){assert.equal(x[b],r[a].trim()?r[a]:null);compared++;}
     for(const [a,b] of Object.entries(numericFields)){assert.equal(x[b],r[a].trim()?Number(r[a]):null);compared++;}
   }
 }
 assert.equal(compared,28*22);
 const before=read(file);execFileSync("python3",[new URL("scripts/deep-space/build-vlt-muse.py",import.meta.url).pathname]);assert.equal(read(file),before);
});
test("bounded source ordering, product versus observation versus sky label counts",()=>{
 assert.deepEqual(data.queries.map(q=>[q.key,q.rowCount]),[["latest",12],["m87",8],["ngc253",8]]);
 assert.equal(data.productCount,28);assert.equal(data.distinctObservationIdCount,18);assert.equal(data.distinctTargetLabelCount,14);assert.equal(data.skyLabelProductCount,6);
 assert.equal(new Set(data.records.map(r=>r.productId)).size,28);assert.equal(data.latestReleaseUtc,"2026-12-29T08:40:43Z");
 for(const q of data.queries){const rs=data.records.filter(r=>r.queryKey===q.key);assert.equal(rs.length,q.rowCount);rs.forEach((x,i)=>{assert.ok(Date.parse(x.releaseUtc)<Date.parse(data.cutoffUtc));assert.equal(x.skyLabel,x.targetName.startsWith("SKY_for_"));if(i)assert.ok(Date.parse(rs[i-1].releaseUtc)>=Date.parse(x.releaseUtc));});}
});
test("actual optical wavelength boundaries and observational timing; no simulated flux/position",()=>{
 const r=data.records[0];assert.equal(r.productId,"ADP.2026-01-05T12:41:05.101");assert.equal(r.targetName,"LEDA 995990");assert.equal(r.raDeg,204.414967);assert.equal(r.decDeg,-9.041534);assert.equal(r.integrationSecondsPerPixel,1089.656);assert.equal(r.wavelengthMinM,4.75044e-7);assert.equal(r.wavelengthMaxM,9.35169e-7);
 const m=data.records.find(r=>r.queryKey==="m87");assert.equal(m.targetName,"M87");assert.equal(m.raDeg,187.705781);
 const n=data.records.find(r=>r.queryKey==="ngc253");assert.equal(n.raDeg,11.873222);assert.equal(n.decDeg,-25.281464);
 for(const r of data.records){assert.ok(r.wavelengthMinM*1e9>400&&r.wavelengthMaxM*1e9<1000);assert.ok(r.startMjd<=r.endMjd);assert.ok(!("flux" in r||"spectrum" in r||"distance" in r||"redshift" in r||"position" in r));}
 assert.match(data.wavelengthSemantics,/not samples of a spectrum or measured flux/);assert.match(data.timeSemantics,/per pixel/);
});
test("validator rejects malformed, wrong-collection, duplicate, and unpublic snapshots",()=>{
 assert.ok(validator(data));
 for(const mutate of [x=>x.schema="bad",x=>x.productCount=0,x=>x.license="bad",x=>x.records[0]=null,x=>x.records[0].productId=x.records[1].productId,x=>x.records[0].facility="VLT-U1",x=>x.records[0].releaseUtc="2027-01-01T00:00:00Z",x=>x.records[0].raDeg=360,x=>x.records[0].decDeg=-91,x=>x.records[0].startMjd=Infinity,x=>x.records[0].endMjd=0,x=>x.records[0].wavelengthMinM=0,x=>x.records[0].wavelengthMaxM=1e-10,x=>x.records[0].integrationSecondsPerPixel=-1,x=>x.records[0].skyLabel=true,x=>x.records[12].targetName="wrong",x=>x.queries[0].rowCount=0,x=>x.distinctTargetLabelCount=1,x=>x.latestReleaseUtc="2024-01-01T00:00:00Z"]){
   const x=structuredClone(data);mutate(x);assert.equal(validator(x),false);}
});
test("four language label coverage, lazy load, no routing/scene creation, visible source credit",()=>{
 const copy=vm.runInNewContext(js.slice(js.indexOf("  const VLT_MUSE_COPY="),js.indexOf("  let refreshVltMuseLabels="))+"\nVLT_MUSE_COPY;");
 assert.deepEqual(Object.keys(copy),["en","zh-TW","ja","ko"]);for(const c of Object.values(copy)){assert.equal(c.length,29);assert.ok(c.every(Boolean));}
 const p=js.slice(js.indexOf("  function installVltMuseControls("),js.indexOf("  // Archive pointings"));
 for(const m of p.matchAll(/data-vlt-text="(\d+)"/g))assert.ok(Number(m[1])<29);
 assert.match(p,/event\.currentTarget\.open&&state==="idle"/);assert.match(p,/!response\.ok/);assert.match(p,/validVltMuse\(payload\)/);
 assert.match(p,/archive\.eso\.org\/cms\/eso-data-access-policy\.html/);assert.doesNotMatch(p,/new Cesium\.Viewer|requestAnimationFrame|setInterval|Routing\./);
 assert.match(js,/installAlmaArchiveControls\(\);installMeerKatArchiveControls\(\);installVltMuseControls\(\);/);assert.match(js,/refreshAlmaArchiveLabels\(\); refreshMeerKatArchiveLabels\(\); refreshVltMuseLabels\(\);/);
});
test("content-derived cache token and scoped frozen-asset history",()=>{
 const cache=JSON.parse(read("deploy-cache-tokens.json"))["deep-space.js"],frozen=JSON.parse(read("frozen-assets.json"));
 assert.equal(cache.sha256,sha("deep-space.js"));assert.equal(cache.token,"ds-catalog-"+cache.sha256.slice(0,12));
 assert.ok(read("index.html").includes("deep-space.js?v="+cache.token));
 assert.equal(frozen.assets["deep-space.js"],createHash("sha256").update(js.replace(/\?v=[A-Za-z0-9._-]+/g,"?v=")).digest("hex"));
 assert.equal(frozen.rebaselines.flatMap(e=>e.assets).filter(a=>a.file==="deep-space.js").at(-1).rebaselinedHash,frozen.assets["deep-space.js"]);
});
