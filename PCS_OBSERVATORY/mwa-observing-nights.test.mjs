import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
const {validate,WORDS}=require("./mwa-observations/mwa.js");
const read=f=>fs.readFileSync(new URL(f,import.meta.url),"utf8");
const hash=s=>createHash("sha256").update(s).digest("hex");
const dataText=read("./mwa-observations/data/gleam-x-dr2-observing-nights.json"),data=JSON.parse(dataText);
const manager=read("./deep-space.js"),html=read("./mwa-observations/index.html");
test("the reviewed Table A1 snapshot is byte-pinned and preserves every published cell",()=>{
 assert.equal(hash(dataText),"7bc966f1add5388c22b5bc59f851d10ebcd36fccc1fef1359fb0a303874547cd");
 assert.equal(data.records.length,28);
 assert.equal(data.totalObservingHours,253.9);
 assert.equal(data.records.reduce((s,x)=>s+Math.round(x.observingHours*10),0),2539);
 assert.deepEqual(data.records.filter(x=>x.highIonosphericActivityMarked).map(x=>x.date),["2020-09-28","2020-09-30","2020-10-01","2020-10-04","2020-10-10","2020-10-17","2020-10-24"]);
 assert.deepEqual(data.records[0].sourceCells,["2020-09-28∗","−1","−71","9.8"]);
 assert.deepEqual(data.records.at(-1).sourceCells,["2020-10-25","+1","+19","8.0"]);
 for(const row of data.records){assert.equal(row.sourceCells.length,4);assert.equal(row.sourceCells[0],row.date+(row.highIonosphericActivityMarked?"∗":""));assert.equal(Number(row.sourceCells[1].replace("−","-")),row.hourAngleHours);assert.equal(Number(row.sourceCells[2].replace("−","-")),row.declinationDeg);assert.equal(Number(row.sourceCells[3]),row.observingHours);}
});
test("survey and catalogue semantics are distinct, with no invented sky positions or flux",()=>{
 assert.deepEqual(data.surveyFrequencyMHz,[72,231]);assert.deepEqual(data.widebandSourceFindingMHz,[170,231]);assert.equal(data.surveyFrequencyBandCount,20);
 assert.equal(data.catalogContext.publishedComponentCount,624866);
 assert.equal(data.catalogContext.admittedComponentRows,0);
 assert.equal(data.catalogContext.status,"SOURCE_ACCESS_HOLD");
 assert.match(data.semantics.hourAngle,/not right ascension/);
 assert.match(data.semantics.flag,/unmarked is not a validated clean night/);
 assert.ok(data.records.every(r=>!("raDeg" in r||"flux" in r||"distance" in r||"position" in r)));
});
test("validator rejects missing, contradictory and malformed metadata with no false source promotion",()=>{
 assert.ok(validate(data));
 for(const mutate of [x=>x.records.pop(),x=>x.records[0]=null,x=>x.records[0].date=x.records[1].date,x=>x.records[0].hourAngleHours=999,x=>x.records[0].declinationDeg=-91,x=>x.records[0].observingHours=Infinity,x=>x.records[0].highIonosphericActivityMarked=false,x=>x.records[0].sourcePage=13,x=>x.records[0].sourceCells[2]="",x=>x.records[0].raDeg=0,x=>x.totalObservingHours=0,x=>x.markedHighIonosphericNightCount=0,x=>x.catalogContext.admittedComponentRows=624866,x=>x.source.license="unknown",x=>x.source.pdfSha256="unknown"]){const c=structuredClone(data);mutate(c);assert.equal(validate(c),false);}
});
test("four languages, accessible table, source links, navigation localized, no added viewer",()=>{
 assert.deepEqual(Object.keys(WORDS),["en","zh-TW","ja","ko"]);
 const keys=Object.keys(WORDS.en).sort();
 for(const c of Object.values(WORDS)){assert.deepEqual(Object.keys(c).sort(),keys);assert.ok(Object.values(c).every(x=>typeof x==="string"&&x.length));}
 for(const m of html.matchAll(/data-l="([^"]+)"/g))assert.ok(keys.includes(m[1]));
 assert.match(html,/role="status"/);assert.match(html,/scope="col"/);
 assert.match(html,/https:\/\/doi\.org\/10\.1017\/pasa\.2024\.57/);assert.match(html,/https:\/\/creativecommons\.org\/licenses\/by\/4\.0\//);
 const link=manager.slice(manager.indexOf("  function installMwaObservationsLink("),manager.indexOf("  // Independent VLT/MUSE"));
 assert.match(link,/\.\/mwa-observations\/\?lang=/);assert.match(link,/\[data-ds-vlt-muse-panel\]/);assert.doesNotMatch(link,/new Cesium\.Viewer|Routing\.|requestAnimationFrame/);
 assert.match(manager,/installBlackHoleAtlasLink\(\);installMwaObservationsLink\(\);/);assert.match(manager,/refreshMwaObservationsLink\(\); refreshBlackHoleAtlasLink\(\);/);
 assert.match(html,new RegExp("mwa\\.js\\?v="+hash(read("./mwa-observations/mwa.js")).slice(0,12)));
 const cache=JSON.parse(read("./deploy-cache-tokens.json"))["deep-space.js"],freeze=JSON.parse(read("./frozen-assets.json"));
 assert.equal(cache.sha256,hash(manager));assert.equal(cache.token,"ds-catalog-"+cache.sha256.slice(0,12));
 assert.ok(read("./index.html").includes("deep-space.js?v="+cache.token));
 assert.equal(freeze.assets["deep-space.js"],hash(manager.replace(/\?v=[A-Za-z0-9._-]+/g,"?v=")));
});
