import test from 'node:test';
import assert from 'node:assert/strict';
import {buildExport,toJSON,toCSV,toSVG,stableJSON} from './export.mjs';
import fs from 'node:fs/promises';
import {loadAstronomy,buildAstronomyEvolution} from './astronomy.mjs';
import {createCelestialSeedExperiment} from './celestial-seed.mjs';
import {runExperiment} from './engine.mjs';

const fixture=()=>({schemaVersion:'pcs-geometric-evolution-v0.1',modelVersion:'0.1.0',dataMode:'PURE_MATHEMATICS',experiment:{schemaVersion:'pcs-geometric-experiment-v0.1',name:'Test <geometry>',mode:'PURE_MATHEMATICS',precision:150,parameters:{a:'1e100'},time:{start:'-1e100',end:'1e100',samples:2,method:'LINEAR'},objects:[{id:'p',type:'point',coordinates:['t','0','0']}],analysis:{mode:'FINITE_DOMAIN'}},precision:{digits:150},coordinateFrame:'MATHEMATICAL_CARTESIAN',positionUnit:'u',time:{times:['-1e100','1e100'],method:'LINEAR',breakBefore:[]},frames:[{t:'-1e100',objects:[{id:'p',unit:'u',status:'VALID',vertices:[['-1e100','0','0']],edges:[],faces:[]}],metrics:{distance:{value:null,status:'UNDEFINED',unit:'u',method:'Two points required'}}},{t:'1e100',objects:[{id:'p',unit:'u',status:'VALID',vertices:[['1e100','0','0']],edges:[],faces:[]}],metrics:{}}],analysis:{asymptotic:{status:'INCONCLUSIVE',reason:'Finite mode'}},limitations:['Mathematical model only'],diagnostics:{samples:2}});
const display=()=>({index:0,camera:{q:[0,0,0,1],pan:[0,0],zoom:1},layers:[],render:{viewport:{width:800,height:600},time:'-1e100',normalization:{span:'2e100'},limitations:[],commands:[{kind:'line',a:{x:1,y:2},b:{x:100,y:200},color:'#9ae3bf',opacity:1,lineWidth:1.2}]}});

test('JSON preserves complete experiment, decimal values, method and layer settings',async()=>{
  const result=fixture(),view=display(),bundle=await buildExport(result,view),decoded=JSON.parse(toJSON(bundle));
  assert.deepEqual(decoded.scientific,result);assert.deepEqual(decoded.display,view);
  assert.equal(decoded.scientific.frames[0].objects[0].vertices[0][0],'-1e100');
  assert.match(bundle.scientificHash,/^[a-f0-9]{64}$/);
  assert.equal(bundle.provenance.observation,false);
  assert.equal(bundle.provenance.arithmeticLibrary.version,'10.6.0');
});

test('camera and history style changes do not change scientific hashes',async()=>{
  const first=await buildExport(fixture(),display()),view=display();view.camera.zoom=12;view.layers=[{id:'TRAILS',opacity:.2}];
  const second=await buildExport(fixture(),view);
  assert.equal(first.scientificHash,second.scientificHash);
});

test('export captures scientific and display data before asynchronous hashing',async()=>{
  const source=fixture(),view=display(),pending=buildExport(source,view);
  source.frames[0].t='999';view.camera.zoom=50;view.render.commands[0].a.x=999;
  const bundle=await pending;
  assert.equal(bundle.scientific.frames[0].t,'-1e100');assert.equal(bundle.display.camera.zoom,1);assert.equal(bundle.display.render.commands[0].a.x,1);
});

test('CSV contains exact coordinate strings, metric status and science hash',async()=>{
  const bundle=await buildExport(fixture(),display()),csv=toCSV(bundle);
  assert(csv.includes('"-1e100"'));assert(csv.includes('"UNDEFINED"'));assert(csv.includes('"MATHEMATICAL_CARTESIAN"'));assert(csv.includes(bundle.scientificHash));assert(csv.includes('"analysis"'));
});

test('SVG uses captured projected commands and embeds all reproducible metadata',async()=>{
  const bundle=await buildExport(fixture(),display()),svg=toSVG(bundle);
  assert(svg.includes('<line x1="1" y1="2" x2="100" y2="200"'));
  assert(svg.includes('Test &lt;geometry&gt;'));assert(svg.includes(bundle.scientificHash));assert(svg.includes('DISPLAY SPACE'));assert(svg.includes('1e100'));
});

test('invalid numbers or other data modes are rejected, not coerced to zero',async()=>{
  assert.throws(()=>stableJSON({value:NaN}),/Non-finite/);assert.throws(()=>stableJSON({value:undefined}),/Undefined/);
  const source=fixture();source.dataMode='OBSERVED_ASTRONOMY';await assert.rejects(buildExport(source,display()),/PURE_MATHEMATICS/);
  const bundle=await buildExport(fixture(),display());bundle.display.render.commands[0].a.x=Infinity;
  assert.throws(()=>toSVG(bundle),/Non-finite/);
});

test('verified celestial exports retain exact epochs, source metadata and model-derived status',async()=>{
  const {products}=await loadAstronomy({fetchImpl:async url=>new Response(await fs.readFile(url))});
  const result=buildAstronomyEvolution(products,{selectedIds:['sun','earth','mars']});
  const view=display();view.render.epoch=result.frames[0].epoch;view.render.time=result.frames[0].t;
  view.render.commands.push({kind:'label',text:'Earth <label>',p:{x:20,y:30},color:'#9ae3bf',opacity:1,lineWidth:1});
  const bundle=await buildExport(result,view),csv=toCSV(bundle),svg=toSVG(bundle);
  assert.equal(bundle.provenance.kind,'VERIFIED_EPHEMERIS_PRODUCTS');assert.equal(bundle.provenance.observation,false);
  assert.equal(bundle.scientific.dataMode,'EPHEMERIS_MODEL');
  assert.deepEqual(bundle.scientific.sources,result.sources);
  assert.deepEqual(bundle.provenance.sourceProvenanceHashes,result.sources.map(p=>p.provenanceHash));
  assert(csv.includes('"'+result.frames[0].epoch+'"'));assert(csv.includes('"UTC"'));assert(csv.includes('"EPHEMERIS_MODEL"'));
  assert(csv.includes('"'+result.coordinateFrame+'"'));assert(csv.includes('"'+result.origin+'"'));
  const title=svg.match(/<title>(.*?)<\/title>/)[1];assert.match(title,/EPHEMERIS MODEL/);assert.match(title,/UTC/);assert(!title.includes('PURE MATHEMATICS'));
  assert(svg.includes('Earth &lt;label&gt;'));
  const sameScience=await buildExport(result,{...view,camera:{zoom:9}});assert.equal(bundle.scientificHash,sameScience.scientificHash);
  await assert.rejects(buildExport(structuredClone(result),view),/verified celestial-data/,'An imported result must be reverified and rebuilt before claiming source admission');
});

test('free geometry exports keep initial source hashes separate from transformed mathematical positions and model years',async()=>{
  const {products}=await loadAstronomy({fetchImpl:async url=>new Response(await fs.readFile(url))});
  const source=buildAstronomyEvolution(products,{selectedIds:['sun','earth','mars']}),definition=createCelestialSeedExperiment(source,{index:10});
  definition.time.samples=3;
  const baseline=await buildExport(runExperiment(definition),display());
  definition.objects.forEach(object=>object.transforms=[{type:'translation',vector:['t/15000','0','0']}]);
  const calculated=runExperiment(definition),view=display();view.render.time='-15000';view.render.epoch=source.frames[10].epoch;
  const bundle=await buildExport(calculated,view),csv=toCSV(bundle),svg=toSVG(bundle);
  assert.equal(bundle.provenance.kind,'USER_DEFINED_MATHEMATICS');assert.equal(bundle.provenance.observation,false);
  assert.equal(bundle.provenance.initialConditions.physicalTimeMapping,'NONE');
  assert.equal(bundle.provenance.initialConditions.metadataStatus,'SAVED_EXPERIMENT_METADATA_NOT_REVERIFIED');
  assert.deepEqual(bundle.provenance.initialConditions.sourceProvenanceHashes,baseline.provenance.initialConditions.sourceProvenanceHashes);
  assert.notEqual(bundle.scientificHash,baseline.scientificHash);
  assert.deepEqual(bundle.scientific.experiment.initialConditions,definition.initialConditions);
  assert(csv.includes('"year"'));assert(csv.includes('User-defined celestial-seeded free geometry; not ephemeris'));
  const title=svg.match(/<title>(.*?)<\/title>/)[1];assert.match(title,/FREE GEOMETRY \/ PURE MATHEMATICS/);assert.match(title,/t = -15000 model year/);assert(!title.includes('UTC'));
  assert.deepEqual(runExperiment(JSON.parse(toJSON(bundle)).scientific.experiment),calculated);
});
