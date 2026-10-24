import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {createHash} from "node:crypto";

const read=path=>fs.readFileSync(new URL(path,import.meta.url));
const magellanic=JSON.parse(read("./assets/deep-space/magellanic-system/source-contract.json"));
const neutronStars=JSON.parse(read("./assets/deep-space/compact-transient/neutron-stars.json"));
const pulsars=JSON.parse(read("./assets/deep-space/compact-transient/pulsars.json"));
const context={};vm.createContext(context);vm.runInContext(read("./deep-space-routing.js").toString(),context);
const routing=context.PCSDeepSpaceRouting;

test("Magellanic contract admits exactly two representative center anchors",()=>{
  assert.equal(magellanic.datasetId,"pcs-magellanic-representative-anchors-v1");
  assert.equal(magellanic.anchors.length,2);
  assert.deepEqual(magellanic.anchors.map(x=>x.sourceId),["LMC","SMC"]);
  assert.ok(magellanic.anchors.every(x=>x.positionCapability==="SOURCE_BACKED_DIRECTION_PLUS_REPRESENTATIVE_CENTER_DISTANCE"));
  assert.match(magellanic.membershipPolicy,/requires an explicit source association/);
});

test("representative distances preserve method and uncertainty without making galaxy shapes",()=>{
  const lmc=magellanic.anchors[0],smc=magellanic.anchors[1];
  assert.equal(lmc.distanceKpc,49.59);assert.deepEqual(lmc.distanceUncertaintyKpc,{statistical:.09,systematic:.54});
  assert.equal(smc.distanceKpc,62.44);assert.deepEqual(smc.distanceUncertaintyKpc,{statistical:.47,systematic:.81});
  assert.equal(magellanic.imageryStatus,"REFERENCE_ONLY");
  assert.equal(magellanic.imagery[0].calibratedSkyPlacement,false);
  assert.ok(magellanic.limitations.some(x=>/No line-of-sight depth/.test(x)));
});

test("neutron-star Phase 3A behavior and ATNF version remain unchanged",()=>{
  assert.equal(neutronStars.records.length,4);
  assert.equal(neutronStars.records.find(x=>x.canonicalName==="RX J1308.8+2127").confirmationStatus,"CANDIDATE");
  assert.ok(neutronStars.records.every(x=>x.distanceKpc===null&&x.distanceMethod==="NOT_PROVIDED"));
  assert.equal(pulsars.sources[0].version,"2.8.1");
  assert.equal(pulsars.counts.total,4393);
  assert.equal(routing.compactMatchCount("NEUTRON_STAR","MILKY_WAY","ANGULAR_SKY"),4);
});

test("TDE remains disabled with a precise source gap",()=>{
  assert.equal(routing.DATASETS.TIDAL_DISRUPTION_EVENT.count,0);
  assert.equal(routing.DATASETS.TIDAL_DISRUPTION_EVENT.status,"SOURCE_GAP");
  assert.match(routing.DATASETS.TIDAL_DISRUPTION_EVENT.reason,/versioned snapshot/);
  assert.equal(routing.objectAvailability("TIDAL_DISRUPTION_EVENT","MILKY_WAY"),"SOURCE_GAP / DISABLED");
});

test("frozen 114 and 68 registries remain byte-identical",()=>{
  const sha=path=>createHash("sha256").update(read(path)).digest("hex");
  assert.equal(sha("./scientific-cartography/product-gallery-registry.json"),"eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7");
  assert.equal(sha("./scientific-cartography/output/temporal-4d-v1/registry.json"),"ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24");
});
