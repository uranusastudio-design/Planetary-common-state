import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {createHash} from "node:crypto";

const read=path=>fs.readFileSync(new URL(path,import.meta.url));
const imagery=JSON.parse(read("./assets/deep-space/magellanic-system/source-contract.json"));
const eligibility=JSON.parse(read("./assets/deep-space/compact-transient/neutron-star-eligibility-phase3c.json"));
const pulsars=JSON.parse(read("./assets/deep-space/compact-transient/pulsars.json"));
const neutronStars=JSON.parse(read("./assets/deep-space/compact-transient/neutron-stars.json"));
const context={};vm.createContext(context);vm.runInContext(read("./deep-space-routing.js").toString(),context);const routing=context.PCSDeepSpaceRouting;

test("Gaia EDR3 image is reference-only with exact bytes and reuse terms",()=>{const image=imagery.imagery[0];assert.equal(imagery.imageryStatus,"REFERENCE_ONLY");assert.equal(image.mode,"REFERENCE_ONLY");assert.equal(image.calibratedSkyPlacement,false);assert.equal(image.wcsStatus,"UNAVAILABLE_IN_DELIVERED_ASSET");assert.match(image.license,/CC BY-SA 3.0 IGO/);assert.equal(createHash("sha256").update(read(`./assets/deep-space/magellanic-system/${image.localPath}`)).digest("hex"),image.sha256)});
test("reference imagery cannot imply geometry depth bridge volume or object placement",()=>{assert.match(imagery.imageryReason,/never placed as a calibrated sky overlay/);assert.ok(imagery.limitations.some(value=>/not a WCS layer/.test(value)));assert.ok(imagery.limitations.some(value=>/bridge volume/.test(value)))});
test("ATNF v2.8.1 angular eligibility is exact and classifications remain separate",()=>{const atnf=eligibility.catalogs.find(item=>item.catalog.startsWith("ATNF"));assert.equal(pulsars.sources[0].version,"2.8.1");assert.equal(pulsars.records.length,4393);assert.equal(atnf.eligibleAngularRecords,4393);assert.deepEqual(atnf.classes,{PULSAR:3551,MILLISECOND_PULSAR:817,MAGNETAR_SUBSET:25});assert.ok(pulsars.records.every(record=>Number.isFinite(record.raDeg)&&Number.isFinite(record.decDeg)));assert.equal(routing.compactMatchCount("PULSAR","MILKY_WAY","ANGULAR_SKY"),4368);assert.equal(routing.compactMatchCount("MAGNETAR","MILKY_WAY","ANGULAR_SKY"),25)});
test("distance quality remains explicit and unsupported physical focus remains disabled",()=>{const atnf=eligibility.catalogs.find(item=>item.catalog.startsWith("ATNF"));assert.deepEqual(atnf.distanceQuality,{DM_MODEL_DERIVED:4275,METHOD_UNRESOLVED_NOT_APPLIED:118});assert.equal(neutronStars.records.length,4);assert.ok(neutronStars.records.every(record=>record.distanceKpc===null&&record.distanceMethod==="NOT_PROVIDED"));assert.equal(routing.compactMatchCount("NEUTRON_STAR","MILKY_WAY","ANGULAR_SKY"),4)});
test("TDE remains disabled under the complete Phase 3C contract",()=>{assert.equal(routing.DATASETS.TIDAL_DISRUPTION_EVENT.count,0);assert.equal(routing.DATASETS.TIDAL_DISRUPTION_EVENT.status,"SOURCE_GAP");assert.match(routing.DATASETS.TIDAL_DISRUPTION_EVENT.reason,/stable versioned snapshot/);assert.equal(routing.objectAvailability("TIDAL_DISRUPTION_EVENT","MILKY_WAY"),"SOURCE_GAP / DISABLED")});
test("frozen registries remain byte-identical",()=>{const sha=path=>createHash("sha256").update(read(path)).digest("hex");assert.equal(sha("./scientific-cartography/product-gallery-registry.json"),"eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7");assert.equal(sha("./scientific-cartography/output/temporal-4d-v1/registry.json"),"ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24")});
