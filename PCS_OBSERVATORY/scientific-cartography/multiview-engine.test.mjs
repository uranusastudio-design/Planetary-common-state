import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {COUNTS,sha,sourceModel,makeSpec,directions,project,renderSvg} from './multiview-engine.mjs';
const raw=await readFile(new URL('../assets/deep-space/local-cosmic-web/laniakea-watershed-voxels.json',import.meta.url));
const data=JSON.parse(raw),before=JSON.stringify(data),model=sourceModel(data);
const version={commit:'test-version',engine:'test-engine'};
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);

test('all 15 public counts have unique spherical directions; exact 32 three-ring contract',()=>{
  for(const n of COUNTS){const v=directions(n);assert.equal(v.length,n);assert.equal(new Set(v.map(x=>x.direction.map(n=>n.toFixed(9)).join(','))).size,n);assert(v.some(x=>x.pitch>0));assert(v.some(x=>x.pitch<0));assert.deepEqual(v,directions(n));}
  assert.deepEqual(directions(32).slice(0,16).map(v=>[v.azimuth,v.pitch]),Array.from({length:16},(_,i)=>[22.5*i,0]));
  assert.deepEqual(directions(32).slice(16,24).map(v=>[v.azimuth,v.pitch]),Array.from({length:8},(_,i)=>[45*i,35]));
  for(const n of [0,7,9,65,128])assert.throws(()=>directions(n));
});
test('source uses all 4079 unique real grid cells and rejects coordinate alteration',()=>{
  assert.equal(model.coordinates.length,4079);const changed=structuredClone(data);changed.voxels[0].supergalacticHinvMpc[0]+=.01;assert.throws(()=>sourceModel(changed));
  assert.equal(model.geometrySha256,sha(JSON.stringify(data.voxels.map(v=>v.supergalacticHinvMpc))));
});
test('every voxel in every public view: rigid basis, roundtrip, fixed bounds and unclipped projection',()=>{
  let maxRoundtripError=0,maxOrthogonalityError=0;const targets=new Set(),scales=new Set();
  for(const n of COUNTS){const spec=makeSpec(data,sha(raw),version,n);targets.add(JSON.stringify(spec.cameraTarget));scales.add(spec.scalePixelsPerMpcH);
    for(const v of [...spec.views,...spec.diagnostics]){
      for(const a of [v.right,v.up,v.direction])assert(Math.abs(dot(a,a)-1)<1e-14);
      for(const [a,b] of [[v.right,v.up],[v.up,v.direction],[v.right,v.direction]])maxOrthogonalityError=Math.max(maxOrthogonalityError,Math.abs(dot(a,b)));
      const points=project(model,spec,v);
      for(const p of points){assert(p.x>=500&&p.x<=1420&&p.y>=140&&p.y<=960);
        const viewCoords=[(p.x-960)/spec.scalePixelsPerMpcH,(550-p.y)/spec.scalePixelsPerMpcH,p.z];
        const recovered=[0,1,2].map(i=>spec.cameraTarget[i]+viewCoords[0]*v.right[i]+viewCoords[1]*v.up[i]+viewCoords[2]*v.direction[i]);
        maxRoundtripError=Math.max(maxRoundtripError,Math.hypot(...recovered.map((x,i)=>x-model.coordinates[p.index][i])));
      }
    }
  }
  assert.equal(targets.size,1);assert.equal(scales.size,1);assert(maxRoundtripError<1e-10);assert(maxOrthogonalityError<1e-14);assert.equal(JSON.stringify(data),before);
  console.log(JSON.stringify({maxRoundtripErrorMpcH:maxRoundtripError,maxOrthogonalityError,sourceMutation:false}));
});
test('SVG contains exactly all source indices; data fidelity and shared canonical identity are retained',()=>{
  const spec=makeSpec(data,sha(raw),version,32),svg=renderSvg(model,spec,spec.views[0]);
  assert.equal((svg.match(/<use data-source-index=/g)||[]).length,4079);assert.match(svg,/<circle id="voxel-point"/);assert.equal(new Set([...svg.matchAll(/data-source-index="(\d+)"/g)].map(x=>x[1])).size,4079);
  assert.equal(spec.canonicalObjectId,'pcs:watershed:laniakea');assert.equal(spec.scientificFidelity,'RECONSTRUCTED');
  assert.equal(spec.acceptance.cartography,'HUMAN_REVIEW_PENDING');assert.equal(spec.acceptance.sourceForensicLayer,'HUMAN_ACCEPTED');
  assert.equal(spec.diagnostics.length,7);assert(spec.diagnostics.every(v=>v.role==='DIAGNOSTIC_VIEW'));assert.equal(spec.transformations.perViewRefit,false);
});
