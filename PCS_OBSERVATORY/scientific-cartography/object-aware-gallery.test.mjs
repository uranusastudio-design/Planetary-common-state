import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const registry=JSON.parse(await readFile(new URL('./product-gallery-registry.json',import.meta.url)));
const audit=JSON.parse(await readFile(new URL('./interstellar-cartography-audit.json',import.meta.url)));
const html=await readFile(new URL('./index.html',import.meta.url),'utf8');
const viewer=await readFile(new URL('./sequence-viewer.js',import.meta.url),'utf8');
const gallery=await readFile(new URL('./product-gallery.js',import.meta.url),'utf8');

test('registry preserves canonical object identity and product separation',()=>{
 assert.equal(registry.objects.length,19);assert.equal(registry.products.length,114);
 for(const product of registry.products)assert(registry.objects.some(object=>object.canonicalObjectId===product.canonicalObjectId));
 assert.equal(registry.products.filter(p=>p.canonicalObjectId==='sbdb:1000036').length,9);
 assert.equal(registry.products.filter(p=>p.canonicalObjectId==='sbdb:1000012').length,2);
 const cosmic=registry.products.filter(p=>p.canonicalObjectId==='pcs:survey-region:cosmic-web-context');assert.equal(cosmic.length,12);assert(cosmic.some(p=>p.productType==='COSMIC_WEB_STRUCTURE_MAP'&&p.availableViewCounts.join(',')==='32,64'));assert(cosmic.some(p=>p.productType==='COSMIC_WEB_COMPOSITE'));
});
test('interstellar objects are a separate class with only registered products',()=>{
 const objects=registry.objects.filter(o=>o.objectClass==='INTERSTELLAR_OBJECT');assert.equal(objects.length,3);
 assert.deepEqual(objects.map(o=>o.canonicalObjectId),['interstellar:1I','interstellar:2I','interstellar:3I']);
 for(const object of objects){assert.equal(object.capabilityStatus,'COMPLETE');const products=registry.products.filter(p=>p.canonicalObjectId===object.canonicalObjectId);assert.equal(products.length,6);assert.deepEqual([...new Set(products.map(product=>product.productType))].sort(),['HISTORICAL_EPOCH_MAP','INBOUND_OUTBOUND_CONTEXT','OPEN_TRAJECTORY','SOLAR_SYSTEM_CONTEXT']);}
});
test('interstellar audit preserves trajectory coverage, state and uncertainty limits',()=>{
 assert.equal(audit.failureLayerAtAudit,'DEEP_SPACE DATA PRESENT / CARTOGRAPHY ADAPTER ABSENT');assert.equal(audit.cartographyAdapterStatusAtAudit,'MISSING');assert.equal(audit.syntheticGeometry,0);assert.equal(audit.records.length,3);
 const one=audit.records.find(record=>record.canonicalId==='interstellar:1I'),two=audit.records.find(record=>record.canonicalId==='interstellar:2I'),three=audit.records.find(record=>record.canonicalId==='interstellar:3I');
 assert.equal(one.currentEphemeris,'NOT_SUPPORTED');assert.equal(two.currentEphemeris,'PARTIAL');assert.equal(three.currentEphemeris,'PARTIAL');
 for(const record of audit.records){assert.equal(record.historicalEphemeris,'COMPLETE');assert.equal(record.futurePropagation,'BLOCKED');assert.equal(record.uncertainty.covarianceSamples,'MISSING');assert(record.sampleCount>500);}
});
test('taxonomy includes scalable physical scales and scientific classes',()=>{
 assert.equal(registry.physicalScales.length,11);assert(registry.objectClasses.length>=20);
 for(const id of ['LOCAL_GROUP','NEARBY_GALAXY_GROUPS','VIRGO_CLUSTER','LANIAKEA','LOCAL_COSMIC_WEB','COSMIC_WEB','OBSERVABLE_UNIVERSE'])assert(registry.physicalScales.some(item=>item.id===id));
 for(const id of ['COMET','INTERSTELLAR_OBJECT','WATERSHED_STRUCTURE','GALAXY','BLACK_HOLE'])assert(registry.objectClasses.some(item=>item.id===id));
 assert.equal(registry.timeModes.find(mode=>mode.id==='REFERENCE').enabled,true);
 assert.equal(registry.timeModes.find(mode=>mode.id==='MODEL_FUTURE').enabled,false);
});
test('HTML gallery is metadata-driven and contains separated selectors',()=>{
 for(const attribute of ['data-physical-scale','data-object-class','data-object-event','data-time-epoch','data-product-type','data-file-format','data-fidelity','data-product-gallery'])assert(html.includes(attribute));
 assert(!html.includes('HALLEY ORBIT ANALYSIS — FULL'));
 assert.ok(html.includes('product-gallery.js?v=demo-'+createHash('sha256').update(gallery).digest('hex').slice(0,12)));
});
test('viewer has no cross-object fallback and gallery declares no substitute products',()=>{
 assert(!viewer.includes('||profiles.laniakea'));assert.match(viewer,/SELECT A SCIENTIFIC PRODUCT/);assert.doesNotMatch(viewer,/NO REGISTERED SCIENTIFIC VIEW SEQUENCE/);
 assert.match(gallery,/NO SUBSTITUTE PRODUCT/);assert.match(gallery,/canonicalObjectId/);
});
test('viewer clears stale frames and exposes authoritative selected/displayed product identity',()=>{
 for(const token of ['selectedProductId','displayedProductId','metadataProductId','frameSource','NO GEOMETRIC VIEW REGISTERED','SELECT A REGISTERED PRODUCT'])assert.match(viewer,new RegExp(token));
 assert.match(viewer,/image\.removeAttribute\('src'\)/);assert.match(viewer,/image\.alt=''/);assert.match(viewer,/image\.hidden=true/);
 assert.match(gallery,/selectedProductId/);assert.match(html,/data-viewer-empty/);
});

test('viewer replays the latest gallery selection when its listener installs late',()=>{
 assert.match(gallery,/global\.PCSCartographySelectionState=detail/);
 assert.match(viewer,/choose\(global\.PCSCartographySelectionState\?\{detail:global\.PCSCartographySelectionState\}:undefined\)/);
 assert.ok(html.includes('product-gallery.js?v=demo-'+createHash('sha256').update(gallery).digest('hex').slice(0,12)));
 assert.match(html,/sequence-viewer\.js\?v=selection-state-replay-v1/);
});

test('diagnostic axis labels reset between Cartesian plates and Supergalactic sequences',()=>{
 assert.match(viewer,/function labelDiagnostics\(axes='SG'\)/);
 assert.match(viewer,/labelDiagnostics\(product\.diagnosticAxes\)/);
 assert.match(viewer,/labelDiagnostics\(active\.diagnosticAxes\)/);
});
