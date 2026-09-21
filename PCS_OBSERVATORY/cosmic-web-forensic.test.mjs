import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.dirname(fileURLToPath(import.meta.url));
const read=name=>JSON.parse(fs.readFileSync(path.join(root,'assets/deep-space/phase-4d',name),'utf8'));
const bundle=read('cosmic-web.json'),audit=read('cosmic-web-forensic.json'),query=read('cosmic-web-query-snapshot.json');

test('Cosmic Web forensic inventory reconciles source, canonical, search, and renderer counts',()=>{
 assert.deepEqual(audit.sourceRows,{groups:77858,filamentProperties:15421,filamentPoints:275599,galaxies:576493,voids:1228});
 assert.equal(audit.canonicalCount,72316);assert.equal(audit.searchableCount,54262);
 assert.deepEqual(bundle.deployedCounts,{galaxyLodSample:48041,richGroupLod:2686,densityCells:18054,filaments:2306,filamentPoints:102417,voids:1228});
});

test('hard geometry audit covers at least 50 deterministic records per applicable layer with zero linear transform error',()=>{
 for(const [name,result] of Object.entries(audit.hardGeometry)){assert.ok(result.sampleCount>=50,`${name} sample count`);assert.ok(result.maxDirectionUnitError<=4e-16,`${name} direction error`);assert.equal(result.maxLinearCoordinateError,0);}
});

test('immutable query preserves one record set across Viewer and Cartography outputs',()=>{
 assert.equal(query.queryId,'pcs:query:cosmic-web:audited-v1');assert.deepEqual(query.immutableCounts,bundle.deployedCounts);
 for(const output of ['VIEWER','SCIENTIFIC_PLATE','SCIENTIFIC_VIEW_SEQUENCE_32','SCIENTIFIC_VIEW_SEQUENCE_64','JSON','CSV'])assert.ok(query.outputs.includes(output));
 assert.deepEqual(query.what.blockedLayers,['WALL']);
});

test('forensic evidence proves previous nonlinear compression was material and repair remains display-only',()=>{
 for(const name of ['galaxies','groups','density','filaments'])assert.ok(audit.preRepairExhibitionCompression[name].scaleRatioMaxToMin<0.12,name);
 assert.equal(audit.rendererRepair.coordinateMutation,false);assert.equal(audit.rendererRepair.cameraDependentPositions,false);
});

test('Cosmic Web runtime contains no fixed shell or camera-dependent world-position rewrite',()=>{
 const code=fs.readFileSync(path.join(root,'cosmic-web-layer.js'),'utf8');
 assert.doesNotMatch(code,/fixedRadius|shellRadius|directionalPosition|camera\.position[\s\S]{0,100}position\s*=/);
 assert.doesNotMatch(code,/Math\.log10|Math\.sqrt\([^)]*radius|Math\.pow\([^,]+,\s*0\.[0-9]/);
});
