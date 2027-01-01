const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=__dirname,read=name=>fs.readFileSync(path.join(root,name),"utf8"),json=name=>JSON.parse(read(name));
const local=json("assets/deep-space/local-cosmic-web/local-cosmic-web.json"),cf2=json("assets/deep-space/phase-4c/laniakea-context.json"),voxels=json("assets/deep-space/local-cosmic-web/laniakea-watershed-voxels.json");
const manager=read("deep-space.js"),layerCode=read("local-cosmic-web-layer.js"),cardCode=read("unified-object-card.js"),trackB=read("scientific-cartography/large-scale-phase2-engine.mjs");

class Cartesian3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;}static magnitude(v){return Math.hypot(v.x,v.y,v.z);}}
class Collection{constructor(){this.items=[];this.show=true;}add(item){this.items.push(item);return item;}get length(){return this.items.length;}get(index){return this.items[index];}}
const Cesium={Cartesian3,PointPrimitiveCollection:Collection,PolylineCollection:Collection,LabelCollection:Collection,Cartesian2:class{constructor(x,y){this.x=x;this.y=y;}},LabelStyle:{FILL_AND_OUTLINE:"FILL_AND_OUTLINE"},Color:{BLACK:"BLACK",fromCssColorString:css=>({css,withAlpha(alpha){return{css,alpha};}})},Material:{fromType:(type,options)=>({type,options})}};

async function runtime(){
 const window={};window.window=window;window.globalThis=window;
 const coordinateContext={console};coordinateContext.window=coordinateContext;coordinateContext.globalThis=coordinateContext;
 for(const file of ["phase3-coordinates.js","phase4-coordinates.js"])vm.runInNewContext(read(file),coordinateContext,{filename:file});
 window.PCSPhase4Coordinates=coordinateContext.PCSPhase4Coordinates;
 const fetch=async url=>({ok:true,status:200,json:async()=>String(url).includes("phase-4c")?structuredClone(cf2):structuredClone(local)});
 new Function("window","Cesium","fetch",layerCode)(window,Cesium,fetch);
 const catalog=new window.PCSLocalCosmicWeb.LocalCosmicWebCatalog();await catalog.load();
 const primitives=[],viewer={camera:{positionWC:new Cartesian3(0,0,1e12),moveEnd:{addEventListener:()=>()=>{}}},scene:{primitives:{add:item=>(primitives.push(item),item),remove:item=>{const index=primitives.indexOf(item);if(index>=0)primitives.splice(index,1);}},requestRender(){}}};
 const layer=new window.PCSLocalCosmicWeb.LocalCosmicWebLayer(viewer);layer.load(catalog,"exhibition");
 return{window,catalog,layer,viewer};
}

let state;test.before(async()=>{state=await runtime();});

test("five scientific layers use supported sources and independent runtime groups",()=>{
 const debug=state.layer.debug();
 assert.deepEqual(debug.groupFlags,{galaxyDistribution:true,cosmicWebStructures:true,peculiarVelocity:true,laniakeaWatershed:true});
 assert.equal(debug.counts.cf2Context,2387);
 assert.equal(debug.counts.cf2Radial,600);
 assert.equal(debug.counts.velocity,512);
 assert.equal(debug.counts.laniakea,491,"490 deterministic boundary samples plus one attractor marker");
 assert.equal(debug.counts.galaxies,6643+4361);
 assert.equal(debug.counts.groups,7925,"7,924 CF4 group records plus the observer reference anchor");
});

test("five-layer masters and velocity source toggles change only their mapped layers",()=>{
 const layer=state.layer;
 layer.setLayerGroup("galaxyDistribution",false);assert.equal(layer.collections.galaxies.show,false);assert.equal(layer.collections.groups.show,false);assert.equal(layer.collections.cf2Context.show,false);assert.equal(layer.collections.laniakea.show,true);
 layer.setLayerGroup("galaxyDistribution",true);assert.equal(layer.collections.groups.show,true);assert.equal(layer.collections.cf2Context.show,true);
 layer.setLayerGroup("cosmicWebStructures",false);assert.equal(layer.collections.watersheds.show,false);assert.equal(layer.collections.repellers.show,false);assert.equal(layer.collections.laniakea.show,true);
 layer.setLayerGroup("cosmicWebStructures",true);
 layer.setVelocitySource("cf2Radial",false);assert.equal(layer.collections.cf2Radial.show,false);assert.equal(layer.collections.velocity.show,true);
 layer.setVelocitySource("cf4Reconstructed",false);assert.equal(layer.collections.velocity.show,false);
 layer.setVelocitySource("cf2Radial",true);assert.equal(layer.collections.cf2Radial.show,true);assert.equal(layer.collections.velocity.show,false);
 layer.setVelocitySource("cf4Reconstructed",true);layer.setLayerGroup("peculiarVelocity",false);assert.equal(layer.collections.cf2Radial.show,false);assert.equal(layer.collections.velocity.show,false);
 layer.setLayerGroup("peculiarVelocity",true);assert.equal(layer.collections.cf2Radial.show,true);assert.equal(layer.collections.velocity.show,true);
});

test("CF2 radial and CF4 reconstructed 3D velocity semantics never collapse",()=>{
 assert.ok(state.layer.collections.cf2Radial.items.every(item=>item.id.velocitySemantics==="CF2_RADIAL_LINE_OF_SIGHT_ONLY"));
 assert.ok(state.layer.collections.velocity.items.every(item=>item.id.velocitySemantics==="CF4_RECONSTRUCTED_3D_FIELD"));
 assert.ok(state.layer.collections.cf2Radial.items.every(item=>item.id.phase4Object.reconstructionStatus==="RADIAL PECULIAR VELOCITY ONLY"));
});

test("the 4,079-voxel watershed remains a model-defined region, never galaxies",()=>{
 const basin=state.catalog.watersheds.find(record=>record.id==="pcs:watershed:laniakea");
 assert.equal(basin.voxelCount,4079);assert.equal(voxels.voxels.length,4079);assert.match(trackB,/LANIKEA_ID='pcs:watershed:laniakea'/);
 assert.ok(state.layer.collections.laniakea.items.every(item=>item.id.phase4Object.id==="pcs:watershed:laniakea"));
 assert.ok(state.layer.collections.laniakea.items.filter(item=>item.id.sourceVoxel).every(item=>item.id.modelDefinedRegion===true));
 assert.ok(state.layer.collections.laniakea.items.every(item=>item.id.phase4Object.objectType!=="Galaxy"));
});

test("UI fails closed for missing geometry, uncertainty, and unsupported time evolution",()=>{
 for(const text of ["full wall / filament / void geometry UNAVAILABLE","temporal evolution UNAVAILABLE","covariance UNKNOWN","28,436 Phase 2 marks were rendered primitives, not independent celestial objects"] )assert.ok(manager.includes(text),text);
 // Exercise the actual control function and its registered event handlers.
 const start=manager.indexOf("  function updateEvolutionControls(){"),end=manager.indexOf("  function setSolarEpoch(",start);
 assert.ok(start>=0&&end>start,"temporal control implementation is present");
 const handler=manager.split("\n").find(line=>line.includes('q("[data-ds-time-scrubber]").addEventListener("input"'));
 assert.ok(handler,"time scrubber and reset handlers are present");
 const controls=new Map(),q=selector=>{
  if(!controls.has(selector))controls.set(selector,{setAttribute(){},addEventListener(type,fn){this[type]=fn;}});
  return controls.get(selector);
 };
 const calls=[],epoch=new Date("2025-01-01T00:00:00Z"),sandbox={q,scaleContext:"solar",global:{},Evolution:{authoritativeDomain:()=>({start:"2000-01-01",end:"2050-01-01"})},displayEpoch:()=>epoch,TEMPORAL_EVOLUTION_COPY:{en:{scientific:"Scientific",heading:"Time",reset:"Reset",reference:"Reference"}},evolutionReferenceEpoch:epoch,paused:false,setSolarEpoch:(...args)=>calls.push(args),updatePositions(){},translate(){}};
 vm.createContext(sandbox);vm.runInContext(manager.slice(start,end)+"\n"+handler,sandbox);
 const slider=q("[data-ds-time-scrubber]"),reset=q("[data-ds-reference-reset]"),mode=q("[data-ds-temporal-mode]"),reference=q("[data-ds-reference-epoch]");
 for(const scale of ["solar","local-cosmic-web","cosmic-web","observable-universe","nearby","milky-way","local-group","galaxy-groups","virgo-cluster"]){
  sandbox.scaleContext=scale;sandbox.paused=false;calls.length=0;
  vm.runInContext("updateEvolutionControls()",sandbox);
  assert.equal(slider.disabled,scale!=="solar",scale);
  assert.equal(reset.disabled,scale!=="solar",scale);
  // Call handlers directly even when disabled: bypassing the UI must not advance time.
  slider.input({target:{value:String(epoch.getTime())}});reset.click();
  assert.equal(calls.length,scale==="solar"?2:0,scale);
  assert.equal(sandbox.paused,scale==="solar",scale);
  if(scale==="solar")assert.match(mode.textContent,/EVOLVED.*EPHEMERIS_PROPAGATED/);
  else if(scale==="nearby")assert.match(mode.textContent,/CATALOG REFERENCE.*ASTROMETRIC COMPARISON/);
  else if(scale==="milky-way")assert.match(mode.textContent,/CATALOG REFERENCE.*GALACTIC MODEL/);
  else {assert.match(mode.textContent,/STATIC_REFERENCE.*TEMPORAL_EVOLUTION_UNAVAILABLE/);assert.match(reference.textContent,/SOURCE (EPOCHS|SNAPSHOTS)/);}
 }
 assert.match(cardCode,/UNKNOWN — source covariance not available in this runtime asset/);
 assert.match(cardCode,/canonical \$\{canonical\.join/);
 assert.doesNotMatch(layerCode,/sphere|ellipsoid|Math\.random|requestAnimationFrame|new Cesium\.Viewer/);
});

test("Phase 3A normalization remains the only coordinate boundary",()=>{
 assert.match(layerCode,/positionNormalization:normalize\(r\[15\],"Mpc"/);
 assert.match(layerCode,/normalize\(origin,"Mpc\/h","CF4 grouped reconstructed velocity-grid origin"\)/);
 assert.doesNotMatch(layerCode,/\.map\(value=>value\/0\.746\)|\.map\(v=>v\*0\.746\)/);
 assert.equal(state.catalog.groups[0].positionNormalization.normalizationId,"pcs-supergalactic-cartesian-mpc-h-v1");
 assert.equal(state.catalog.cf2Groups[0].positionNormalization.sourceUnit,"Mpc");
});
