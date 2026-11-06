const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),zlib=require("node:zlib");const root=__dirname,b=JSON.parse(fs.readFileSync(path.join(root,"assets/deep-space/phase-4c/laniakea-context.json"))),c=JSON.parse(fs.readFileSync(path.join(root,"assets/deep-space/phase-4c/source-contract.json"))),registry=JSON.parse(fs.readFileSync(path.join(root,"assets/deep-space/astronomical-source-registry.json"))),sha=f=>crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
test("Phase 4C CF2 snapshot and observer context counts are locked",()=>{const raw=path.join(root,"assets/deep-space/phase-4c/raw");assert.equal(sha(path.join(raw,"ReadMe")),c.sourceChecksums.readme);assert.equal(sha(path.join(raw,"table2.dat.gz")),c.sourceChecksums.groups);assert.equal(zlib.gunzipSync(fs.readFileSync(path.join(raw,"table2.dat.gz"))).toString().trimEnd().split(/\n/).length,5224);assert.equal(b.contextGroupCount,2387);assert.equal(b.vectorCount,2387);});
test("Laniakea remains a reconstruction context without a fabricated boundary",()=>{assert.equal(b.structure.reconstructionStatus,"Observation-based Reconstruction");assert.match(b.structure.visualizationStatus,/No rigid Laniakea boundary deployed/);assert.match(b.coverage.status,/not a Laniakea boundary/);assert.equal(b.structure.distanceMpc,null);assert.doesNotMatch(JSON.stringify(b.structure),/solid shell|direct image/i);});
test("CF2 catalog points preserve measured distances, frames, uncertainty, and peculiar velocity",()=>{for(const r of b.groups){assert.ok(r.distanceMpc>0&&r.distanceMpc<=80);assert.ok(r.fractionalDistanceError>0);assert.ok(Number.isFinite(r.peculiarVelocityKmS));assert.equal(r.observationStatus,"Catalog Observation");assert.ok(r.supergalacticCartesianMpc.every(Number.isFinite));}});
test("Phase 4C runtime batches points and derived radial vectors without a Viewer or loop",()=>{const code=fs.readFileSync(path.join(root,"laniakea-layer.js"),"utf8");assert.match(code,/PointPrimitiveCollection/);assert.match(code,/PolylineCollection/);assert.match(code,/radial-peculiar-velocity/);assert.doesNotMatch(code,/new Cesium\.Viewer|requestAnimationFrame|document\.createElement/);});
test("shared source registry separates the CF2 catalog from the Laniakea reconstruction reference",()=>{const cf2=registry.sources.find(r=>r.sourceId==="vizier-j-aj-146-86"),laniakea=registry.sources.find(r=>r.sourceId==="tully-2014-laniakea");assert.equal(cf2.objectCount,5224);assert.match(cf2.distanceType,/measured group distances/);assert.equal(cf2.DOI,"10.1088/0004-6256/146/4/86");assert.equal(laniakea.DOI,"10.1038/nature13674");assert.match(laniakea.qualityStatus,/observation-based reconstruction/);assert.match(laniakea.checksum,/No boundary artifact ingested/);});

// --- What the layer actually draws -----------------------------------------
// The count above locks the DATA: the bundle carries 2387 vectors. Nothing
// locked what reaches the screen, and the layer draws only the 600 largest by
// |v_pec|. That cap is a real editorial decision about what the viewer sees,
// and until now it was unguarded: changing 600 to any other number, or
// removing the cap, broke no test.

// The layer's draw path also consumes the CF4 watershed voxels, which the
// data loader merges into the bundle before handing it to LaniakeaLayer.
// The test must hand it the same shape the loader does, or it is exercising a
// bundle production never sees.
const voxelAsset=JSON.parse(fs.readFileSync(path.join(root,"assets/deep-space/local-cosmic-web/laniakea-watershed-voxels.json")));
const drawBundle={...b,watershedVoxels:voxelAsset.voxels,watershedGrid:voxelAsset.grid};

function loadLayer(){
  const sandboxWindow={PCSPhase4Coordinates:{SHARED_OVERLAY_FRAME:{h:.746},normalizeSpatialCoordinate:(xyz,unit)=>({canonicalPositionMpcH:unit==="Mpc"?xyz.map(value=>value*.746):[...xyz]}),scenePosition:(xyz)=>[xyz[0]*1e6,xyz[1]*1e6,xyz[2]*1e6]}};
  class Cartesian3{constructor(x,y,z){this.x=x;this.y=y;this.z=z;}}
  class Collection{
    constructor(){this.items=[];this.show=true;}
    add(item){this.items.push(item);return item;}
    get length(){return this.items.length;}
    get(i){return this.items[i];}
  }
  const CesiumStub={
    Cartesian3,
    PointPrimitiveCollection:Collection,
    PolylineCollection:Collection,
    Color:{fromCssColorString:(css)=>({css,withAlpha(a){return{css,alpha:a};}}),BLACK:"BLACK"},
    Material:{fromType:(type,opts)=>({type,opts})},
  };
  const code=fs.readFileSync(path.join(root,"laniakea-layer.js"),"utf8");
  new Function("window","Cesium",code)(sandboxWindow,CesiumStub);
  const primitives=[];
  const viewer={scene:{primitives:{add:(p)=>{primitives.push(p);return p;},remove:(p)=>{const i=primitives.indexOf(p);if(i>=0)primitives.splice(i,1);}},requestRender(){}}};
  return {Layer:sandboxWindow.PCSLaniakea.LaniakeaLayer,viewer};
}

const VECTOR_RENDER_CAP=600;

test("the layer draws every catalog point but caps the drawn velocity vectors",()=>{
  const {Layer,viewer}=loadLayer();
  const layer=new Layer(viewer);
  const debug=layer.load(drawBundle,"exhibition");

  assert.equal(debug.points,b.groups.length,"every group is drawn as a point");
  assert.equal(debug.points,2387);

  assert.equal(debug.vectors,VECTOR_RENDER_CAP,
    "the drawn vector count is a deliberate cap and must fail loudly when changed");
  assert.ok(debug.vectors<b.vectorCount,
    "fewer vectors are drawn than the bundle carries; the difference is undisclosed in the UI");
});

test("the drawn vectors are exactly the largest peculiar velocities",()=>{
  const {Layer,viewer}=loadLayer();
  const layer=new Layer(viewer);
  layer.load(drawBundle,"exhibition");

  const drawn=layer.vectors.items.map((v)=>Math.abs(v.id.phase4Object.peculiarVelocityKmS));
  const expected=b.groups.map((g)=>Math.abs(g.peculiarVelocityKmS)).sort((x,y)=>y-x).slice(0,VECTOR_RENDER_CAP);
  assert.deepEqual(drawn,expected,"the selection rule is |v| descending, not catalog order");

  const cutoff=expected[expected.length-1];
  const omitted=b.groups.filter((g)=>Math.abs(g.peculiarVelocityKmS)<cutoff).length;
  assert.ok(omitted>1500,`${omitted} measured groups carry a velocity that is never drawn`);
});

test("every drawn vector is tagged as a derived quantity, not an observation",()=>{
  const {Layer,viewer}=loadLayer();
  const layer=new Layer(viewer);
  layer.load(drawBundle,"exhibition");
  for(const v of layer.vectors.items){
    assert.equal(v.id.phase4Derived,"radial-peculiar-velocity");
  }
  for(let i=0;i<layer.points.length;i++){
    assert.equal(layer.points.get(i).id.phase4Derived,undefined,
      "catalog points are observations and must not be tagged derived");
  }
});
