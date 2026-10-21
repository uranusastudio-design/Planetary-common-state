const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=__dirname,context={console};context.globalThis=context;context.window=context;
for(const file of ["phase3-coordinates.js","phase4-coordinates.js"])vm.runInNewContext(fs.readFileSync(path.join(root,file),"utf8"),context,{filename:file});
const C=context.PCSPhase4Coordinates;
const local=JSON.parse(fs.readFileSync(path.join(root,"assets/deep-space/local-cosmic-web/local-cosmic-web.json")));
const voxels=JSON.parse(fs.readFileSync(path.join(root,"assets/deep-space/local-cosmic-web/laniakea-watershed-voxels.json")));
const cf2=JSON.parse(fs.readFileSync(path.join(root,"assets/deep-space/phase-4c/laniakea-context.json")));
const localContract=JSON.parse(fs.readFileSync(path.join(root,"assets/deep-space/local-cosmic-web/source-contract.json")));
const cf2Contract=JSON.parse(fs.readFileSync(path.join(root,"assets/deep-space/phase-4c/source-contract.json")));
const trackB=fs.readFileSync(path.join(root,"scientific-cartography/large-scale-phase2-engine.mjs"),"utf8");
const near=(a,b,t=1e-12)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b}`);
const nearVector=(a,b,t=1e-12)=>a.forEach((value,index)=>near(value,b[index],t));

test("canonical shared overlay frame fixes observer origin, axes, unit, and h",()=>{
 assert.equal(C.SHARED_OVERLAY_FRAME.frame,"Supergalactic Cartesian");
 assert.equal(C.SHARED_OVERLAY_FRAME.unit,"Mpc/h");
 assert.equal(C.SHARED_OVERLAY_FRAME.h,0.746);
 assert.equal(C.SHARED_OVERLAY_FRAME.origin,"Observer");
 assert.deepEqual(Array.from(C.SHARED_OVERLAY_FRAME.axisOrientation),["+SGX","+SGY","+SGZ"]);
 nearVector(Array.from(C.mpcToMpcH([1,-2,3])),[0.746,-1.492,2.238]);
 nearVector(Array.from(C.mpcHToMpc(C.mpcToMpcH([1,-2,3]))),[1,-2,3]);
});

test("normalization converts exactly once and preserves source coordinates and provenance",()=>{
 const source=[12.5,-4,0.25],normalized=C.normalizeSpatialCoordinate(source,"Mpc","fixture:measured-distance");
 nearVector(Array.from(normalized.canonicalPositionMpcH),source.map(value=>value*0.746));
 assert.deepEqual(Array.from(normalized.sourcePosition),source);
 assert.equal(normalized.sourceUnit,"Mpc");
 assert.equal(normalized.sourceProvenance,"fixture:measured-distance");
 assert.equal(C.normalizeSpatialCoordinate(normalized,"Mpc","must-not-run"),normalized);
 assert.equal(normalized.conversionApplied,"Mpc × 0.746 → Mpc/h");
});

test("native Mpc/h coordinates pass through and unsupported metadata fails closed",()=>{
 const source=[-429.6875,0,429.6875],normalized=C.normalizeSpatialCoordinate(source,"Mpc/h","CF4 reconstruction grid");
 nearVector(Array.from(normalized.canonicalPositionMpcH),source);
 assert.equal(normalized.conversionApplied,"NONE");
 assert.throws(()=>C.normalizeSpatialCoordinate([1,2,3],undefined,"missing unit"),/Unsupported spatial coordinate unit/);
 assert.throws(()=>C.normalizeSpatialCoordinate([1,2,3],"Mpc",""),/provenance is required/);
});

test("source contracts support the explicit boundary without rewriting source cosmology",()=>{
 assert.match(localContract.cosmologyAssumption,/H0=74\.6/);
 assert.equal(localContract.distanceConvention.watershed,"Mpc/h in source reconstruction grid");
 assert.match(localContract.distanceConvention.redshiftContext,/2MRS cz\/74\.6/);
 assert.match(cf2Contract.cosmologyAssumption,/CF2 H0=74\.4/);
 const group=cf2.groups[100],normalized=C.normalizeSpatialCoordinate(group.supergalacticCartesianMpc,"Mpc",group.sourceId);
 assert.deepEqual(Array.from(normalized.sourcePosition),group.supergalacticCartesianMpc);
 assert.equal(normalized.sourceUnit,"Mpc");
});

test("actual catalog placements match Track B's canonical Mpc to Mpc/h boundary",()=>{
 const records=[[local.render.galaxies[0],13],[local.render.groups[0],15],[local.render.twoMrs[0],11]];
 for(const [row,index] of records){const point=row[index],normalized=C.normalizeSpatialCoordinate(point,"Mpc",`record:${row[0]}`);nearVector(Array.from(normalized.canonicalPositionMpcH),point.map(value=>value*0.746));}
 assert.match(trackB,/export const H=0\.746/);
 assert.match(trackB,/point:r\[15\]\.map\(v=>v\*H\)/);
});

test("Track A and Track B share the exact CF4 Laniakea watershed identity and coordinates",()=>{
 const basin=local.watersheds.find(record=>record.id==="pcs:watershed:laniakea");
 assert.ok(basin);
 assert.equal(basin.voxelCount,4079);
 assert.equal(voxels.voxelCount,4079);
 assert.equal(voxels.voxels.length,4079);
 assert.match(trackB,/LANIKEA_ID='pcs:watershed:laniakea'/);
 for(const voxel of [voxels.voxels[0],voxels.voxels[2039],voxels.voxels[4078]]){const normalized=C.normalizeSpatialCoordinate(voxel.supergalacticHinvMpc,"Mpc/h",`voxel:${voxel.index.join(":")}`);nearVector(Array.from(normalized.canonicalPositionMpcH),voxel.supergalacticHinvMpc);}
});

test("velocity semantics stay separate and 2MRS remains redshift-context only",()=>{
 assert.match(fs.readFileSync(path.join(root,"laniakea-layer.js"),"utf8"),/phase4Derived:"radial-peculiar-velocity"/);
 assert.match(fs.readFileSync(path.join(root,"local-cosmic-web-layer.js"),"utf8"),/velocitySemantics:"CF4_RECONSTRUCTED_3D_FIELD"/);
 const twoMrs=local.render.twoMrs[0];
 assert.ok(Number.isFinite(twoMrs[10]));
 assert.ok(Array.isArray(twoMrs[11]));
});
