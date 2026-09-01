const test=require("node:test"),assert=require("node:assert/strict"),crypto=require("node:crypto"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=__dirname,layerPath=path.join(root,"assets/deep-space/planck/derived/cmb-smica-pr3-i_stokes/layer.json");
const layer=JSON.parse(fs.readFileSync(layerPath,"utf8"));
const hash=file=>crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const assetPath=(nside,file)=>path.join(root,"assets/deep-space/planck/derived/cmb-smica-pr3-i_stokes",`nside-${nside}`,file);

test("Planck runtime versions every deployed asset request to recover from cached pre-deployment 404s",()=>{
  const runtime=fs.readFileSync(path.join(root,"planck-observation.js"),"utf8"),html=fs.readFileSync(path.join(root,"index.html"),"utf8");
  assert.match(runtime,/ASSET_VERSION="smica-pr3-p0-ae68e96"/);
  assert.match(runtime,/assetUrl\(`\$\{BASE\}\$\{layerId\}\/layer\.json`\)/);
  assert.match(runtime,/planckTexture:assetUrl/);
  assert.match(runtime,/SAMPLED_ASSET_VERSION="planck-frequency-pr3-24ed90c"/);
  assert.match(runtime,/sampledAssetUrl\(`\$\{BASE\}\$\{layerId\}\/layer\.json`\)/);
  assert.match(html,/planck-sampled-sky-restore-1/);
});

function loadHealpix(){const sandbox={};sandbox.globalThis=sandbox;vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(root,"planck-healpix.js"),"utf8"),sandbox);return sandbox.PCSPlanckHealpix;}

test("official PR3 SMICA manifest identity and immutable-source checksum are locked",()=>{
  const manifest=JSON.parse(fs.readFileSync(path.join(root,"assets/deep-space/planck/product-manifest.json"),"utf8")),product=manifest.products.find(item=>item.id==="cmb-smica-pr3");
  assert.equal(product.filename,"COM_CMB_IQU-smica_2048_R3.00_full.fits");assert.equal(product.release,"PR3");assert.equal(product.bytes,2013312960);assert.equal(product.expectedSha256,"60952c645eb33d151905ddf5837477e15ca02a3261feca4ceca3c3feece4f9ac");assert.equal(product.headerStatus,"VERIFIED");
});

test("native and normalized HEALPix invariants remain explicit",()=>{
  assert.equal(layer.native.nside,2048);assert.equal(layer.native.npix,12*2048**2);assert.equal(layer.native.ordering,"NESTED");assert.equal(layer.native.coordinateSystem,"GALACTIC");assert.equal(layer.native.unit,"K_CMB");
  assert.equal(layer.numerical.nside,256);assert.equal(layer.numerical.npix,12*256**2);assert.equal(layer.numerical.ordering,"NESTED");
});

test("every numerical runtime asset has exact byte count and checksum",()=>{
  for(const asset of Object.values(layer.numerical.assets)){const file=assetPath(layer.numerical.nside,asset.file);assert.equal(fs.statSync(file).size,asset.bytes);assert.equal(hash(file),asset.sha256);}
  assert.equal(layer.numerical.assets.temperature.bytes,layer.numerical.npix*4);assert.equal(layer.numerical.assets.confidenceMask.bytes,layer.numerical.npix);
});

test("confidence and inpainting support are independent numerical fields",()=>{
  assert.deepEqual(layer.native.confidenceMaskCounts,{zero:7931835,one:42399813,other:0});assert.deepEqual(layer.native.inpaintingSupportMaskCounts,{zero:758904,one:49572744,other:0});
  assert.notEqual(layer.numerical.assets.confidenceMask.sha256,layer.numerical.assets.inpaintingSupportMask.sha256);assert.match(layer.fidelity.inpaintedTemperature,/RECONSTRUCTED/);assert.match(layer.fidelity.masks,/VALIDITY SUPPORT/);
});

test("display PNG files are derivatives and not numerical lookup masters",()=>{
  for(const texture of layer.display.textures){const file=path.join(path.dirname(layerPath),"display",texture.file),header=fs.readFileSync(file).subarray(0,8);assert.deepEqual([...header],[137,80,78,71,13,10,26,10]);assert.equal(hash(file),texture.sha256);assert.match(texture.scienceLookup,/FORBIDDEN/);}
});

test("NESTED lookup agrees with healpy-generated orientation anchors",()=>{
  const H=loadHealpix();for(const anchor of layer.orientationAnchors)assert.equal(H.ang2pixNest(layer.numerical.nside,anchor.galactic.lDeg,anchor.galactic.bDeg),anchor.runtimePixel,anchor.name);
});

test("Galactic/ICRS transforms preserve centre, poles, longitude direction and hemispheres",()=>{
  const H=loadHealpix();for(const anchor of layer.orientationAnchors){const icrs=H.galacticToIcrs(anchor.galactic.lDeg,anchor.galactic.bDeg),galactic=H.icrsToGalactic(anchor.icrs.raDeg,anchor.icrs.decDeg);assert.ok(Math.abs(icrs.raDeg-anchor.icrs.raDeg)<2e-8,anchor.name);assert.ok(Math.abs(icrs.decDeg-anchor.icrs.decDeg)<2e-8,anchor.name);if(Math.abs(anchor.galactic.bDeg)<89.999)assert.ok(Math.abs((((galactic.lDeg-anchor.galactic.lDeg)+540)%360)-180)<2e-8,anchor.name);assert.ok(Math.abs(galactic.bDeg-anchor.galactic.bDeg)<2e-8,anchor.name);}
  const east=H.textureUvFromGalactic(90,0),west=H.textureUvFromGalactic(270,0);assert.equal(east.u,.25);assert.equal(east.v,.5);assert.equal(west.u,.75);assert.equal(west.v,.5);
});

test("numerical query returns value, masks, source and field-level fidelity",()=>{
  const H=loadHealpix(),sandbox={PCSPlanckHealpix:H,AbortController,Uint8Array,Uint16Array,Float32Array,Number,Math};sandbox.window=sandbox;vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(root,"planck-observation.js"),"utf8"),sandbox);const store=new sandbox.PCSPlanckObservation.NumericalStore(),read=file=>{const value=fs.readFileSync(assetPath(layer.numerical.nside,file));return value.buffer.slice(value.byteOffset,value.byteOffset+value.byteLength);};store.layer=layer;store.temperature=new Float32Array(read(layer.numerical.assets.temperature.file));store.inpaintedTemperature=new Float32Array(read(layer.numerical.assets.inpaintedTemperature.file));store.confidence=new Uint8Array(read(layer.numerical.assets.confidenceMask.file));store.inpaintingSupport=new Uint8Array(read(layer.numerical.assets.inpaintingSupportMask.file));const result=store.queryGalactic(0,90),anchor=layer.orientationAnchors.find(item=>item.name==="NORTH_GALACTIC_POLE");assert.equal(result.pixel,anchor.runtimePixel);assert.equal(result.temperatureValue,anchor.temperatureKcmb);assert.equal(result.unit,"K_CMB");assert.equal(result.maskStatus,"INSIDE CONFIDENCE MASK");assert.equal(result.product,"SMICA");assert.equal(result.source.sha256,layer.source.sha256);assert.match(result.scientificFidelity,/COMPONENT-SEPARATED/);
});

test("Planck P0 renderer is one post-process sky stage with no pixel primitives",async()=>{
  const H=loadHealpix(),stages=[],sandbox={PCSPlanckHealpix:H,AbortController,Uint8Array,Uint16Array,Float32Array,Number,Math,matchMedia:()=>({matches:false})};sandbox.window=sandbox;sandbox.fetch=async url=>{const file=path.join(root,String(url).replace(/^\.\//,"").replace(/\?.*$/,""));return{ok:fs.existsSync(file),status:fs.existsSync(file)?200:404,json:async()=>JSON.parse(fs.readFileSync(file,"utf8")),arrayBuffer:async()=>{const value=fs.readFileSync(file);return value.buffer.slice(value.byteOffset,value.byteOffset+value.byteLength);}}};sandbox.Cesium={PostProcessStage:class{constructor(options){Object.assign(this,options);}isDestroyed(){return false;}}};vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(root,"planck-observation.js"),"utf8"),sandbox);const viewer={scene:{postProcessStages:{add(stage){stages.push(stage);return stage;},remove(stage){stages.splice(stages.indexOf(stage),1);return true;}},requestRender(){}}},runtime=new sandbox.PCSPlanckObservation.PlanckLayer(viewer),result=await runtime.load();assert.equal(stages.length,1);assert.equal(result.renderer,"ONE_POST_PROCESS_ANGULAR_SKY_STAGE");assert.equal(result.primitives,0);assert.equal(result.npix,786432);runtime.unload();assert.equal(stages.length,0);
});

test("UI exposes query, opacity, Data Card and Cosmic Web/Observable Universe source routing",()=>{
  const manager=fs.readFileSync(path.join(root,"deep-space.js"),"utf8"),routing=fs.readFileSync(path.join(root,"deep-space-routing.js"),"utf8");for(const token of ["data-planck-family","data-planck-frequency","data-planck-nside","HEALPix samples","SampledSkyLayer"])assert.match(manager,new RegExp(token));assert.match(routing,/PLANCK:[^\n]+COSMIC_WEB[^\n]+OBSERVABLE_UNIVERSE/);assert.match(manager,/hidden=!observations\.has\("PLANCK"\)/);
});

test("synthetic Phase 4F CMB remains separate and explicitly non-Planck",()=>{
  const synthetic=JSON.parse(fs.readFileSync(path.join(root,"assets/deep-space/phase-4f/cmb-map.json"),"utf8")),runtime=fs.readFileSync(path.join(root,"planck-observation.js"),"utf8");assert.match(synthetic.dataStatus,/Synthetic representative/i);assert.doesNotMatch(runtime,/phase-4f\/cmb-map/);assert.match(layer.fidelity.displayTextures,/NOT SCIENTIFIC MASTER/);
});

test("pipeline preserves raw source and records every P0 transformation",()=>{
  const pipeline=fs.readFileSync(path.join(root,"scripts/planck/planck_pipeline.py"),"utf8"),ignore=fs.readFileSync(path.join(root,"../.gitignore"),"utf8");assert.match(pipeline,/read_nested\(path, 0\)/);assert.match(pipeline,/read_nested\(path, 3\)/);assert.match(pipeline,/read_nested\(path, 5\)/);assert.match(pipeline,/read_nested\(path, 8\)/);assert.match(pipeline,/healpy\.ud_grade mean/);assert.match(ignore,/\.planck-cache/);assert.match(layer.source.url,/pla\.esac\.esa\.int/);
});
