const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=__dirname,read=name=>fs.readFileSync(path.join(root,name),"utf8");

test("Planck candidate stays distinct from synthetic Phase 4F",()=>{
  const phase4f=JSON.parse(read("assets/deep-space/phase-4f/cmb-map.json"));
  const runtime=read("planck-observation.js");
  assert.match(phase4f.dataStatus,/Synthetic representative/i);
  assert.match(runtime,/COMPONENT-SEPARATED FROM OBSERVATIONS/);
  assert.doesNotMatch(runtime,/phase-4f\/cmb-map/);
});

test("manifest separates nine PR4 frequency channels and four PR3 CMB methods",()=>{
  const manifest=JSON.parse(read("assets/deep-space/planck/product-manifest.json"));
  assert.deepEqual(manifest.products.filter(item=>item.family==="frequency").map(item=>item.frequencyGHz),[30,44,70,100,143,217,353,545,857]);
  assert.deepEqual(manifest.products.filter(item=>item.family==="cmb").map(item=>item.method),["SMICA","Commander","NILC","SEVEM"]);
});

test("Planck runtime uses numerical HEALPix arrays rather than RGB lookup",()=>{
  const runtime=read("planck-observation.js"),pipeline=read("scripts/planck/planck_pipeline.py"),html=read("index.html");
  assert.match(runtime,/Float32Array/);
  assert.match(runtime,/ang2pixNest/);
  assert.match(pipeline,/scienceLookup.*forbidden from RGBA/);
  assert.match(pipeline,/temperature\.f32/);
  assert.match(html,/planck-observation\.js/);
});

test("Planck UI exposes four-language scientific terminology",()=>{
  const runtime=read("planck-observation.js"),manager=read("deep-space.js");
  for(const term of ["普朗克觀測","宇宙微波背景","溫度各向異性","INPAINTED / STATISTICALLY RECONSTRUCTED"])assert.match(runtime,new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")));
  assert.match(manager,/data-planck-method/);
  assert.match(manager,/data-planck-inspector/);
});
