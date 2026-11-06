import {createHash} from 'node:crypto';

export const COUNTS = Object.freeze(Array.from({length:15}, (_,i)=>8+4*i));
export const sha = bytes => createHash('sha256').update(bytes).digest('hex');
export const dot = (a,b) => a.reduce((s,v,i)=>s+v*b[i],0);
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit = a => {const n=Math.hypot(...a);return a.map(v=>v/n);};
export const sub = (a,b) => a.map((v,i)=>v-b[i]);
export function directions(count=32) {
  if(!COUNTS.includes(count)) throw new RangeError('8–64 views, step 4');
  const pairs=count===8 ? [[0,0],[180,0],[90,0],[270,0],[0,35],[180,35],[0,-35],[180,-35]] : [
    ...Array.from({length:count/2},(_,i)=>[i*720/count,0]),
    ...Array.from({length:count/4},(_,i)=>[i*1440/count,35]),
    ...Array.from({length:count/4},(_,i)=>[i*1440/count,-35])];
  return pairs.map(([azimuth,pitch],i)=>orientation(`view-${String(i+1).padStart(3,'0')}`,azimuth,pitch,'SEQUENCE_VIEW',i));
}
export function orientation(viewId,azimuth,pitch,role='DIAGNOSTIC_VIEW',sequenceIndex=null) {
  const a=azimuth*Math.PI/180,p=pitch*Math.PI/180;
  const direction=unit([Math.cos(p)*Math.cos(a),Math.cos(p)*Math.sin(a),Math.sin(p)]);
  const right=unit(cross(Math.abs(direction[2])>.99?[0,1,0]:[0,0,1],direction));
  const up=unit(cross(direction,right));
  return {viewId,sequenceIndex,role,azimuth,pitch,roll:0,direction,right,up};
}
export const diagnostics=()=>[
  orientation('plus-sgx',0,0),orientation('minus-sgx',180,0),
  orientation('plus-sgy',90,0),orientation('minus-sgy',270,0),
  orientation('plus-sgz',0,90),orientation('minus-sgz',0,-90),
  orientation('isometric',45,Math.atan(1/Math.sqrt(2))*180/Math.PI)];

// Shared rigid-camera projection used by object-specific cartography adapters.
// It changes only the view basis; source coordinates remain immutable.
export function projectCoordinates(coordinates,cameraTarget,scale,view,plotCenter=[960,550]) {
  return coordinates.map((point,index)=>{
    const relative=sub(point,cameraTarget);
    return {index,x:plotCenter[0]+dot(relative,view.right)*scale,y:plotCenter[1]-dot(relative,view.up)*scale,z:dot(relative,view.direction)};
  });
}

export function sourceModel(data) {
  if(data.voxelCount!==4079 || data.voxels.length!==4079 || data.source.watershedLabel!==1) throw Error('CF4 membership/count mismatch');
  if(data.coordinateUnit!=='Mpc/h' || data.grid.voxelSizeHinvMpc!==7.8125) throw Error('Unsupported grid semantics');
  const ids=new Set();
  const coordinates=data.voxels.map(v=>{
    if(ids.has(v.index.join(','))) throw Error('Duplicate source cell'); ids.add(v.index.join(','));
    v.index.forEach((n,i)=>{if(!Number.isInteger(n)||n<0||n>=128||v.supergalacticHinvMpc[i]!==-500+(n+.5)*7.8125)throw Error('Grid/coordinate mismatch');});
    return Object.freeze([...v.supergalacticHinvMpc]);
  });
  const centroid=[0,1,2].map(i=>coordinates.reduce((s,p)=>s+p[i],0)/coordinates.length);
  const bounds={min:[0,1,2].map(i=>Math.min(...coordinates.map(p=>p[i]))),max:[0,1,2].map(i=>Math.max(...coordinates.map(p=>p[i])))};
  const radius=Math.max(...coordinates.map(p=>Math.hypot(...sub(p,centroid))));
  return {coordinates:Object.freeze(coordinates),centroid,bounds,radius,geometrySha256:sha(JSON.stringify(coordinates))};
}
export function makeSpec(data,sourceChecksum,version,count=32) {
  const model=sourceModel(data),halfHeight=model.radius*1.2,scale=800/(halfHeight*2);
  const common={cameraTarget:model.centroid,cameraDistance:model.radius*3,projection:'ORTHOGRAPHIC',
    physicalScale:'LANIAKEA',coordinateFrame:data.coordinateFrame,units:data.coordinateUnit,
    dataBounds:model.bounds,scalePixelsPerMpcH:scale,orthographicHalfHeightMpcH:halfHeight,
    geometrySha256:model.geometrySha256,sourceDataset:data.source.fits,sourceVersion:data.source.fitsSha256,
    scientificFidelity:'RECONSTRUCTED',PCS_SHA:version.commit};
  const complete=v=>({...v,...common,cameraPosition:model.centroid.map((x,i)=>x+v.direction[i]*common.cameraDistance)});
  return {schemaVersion:'pcs-multiview-v2',productId:`pcs-cartography:laniakea-cf4:sequence-${count}:v2`,
    productType:'MULTI_VIEW_SEQUENCE',productMode:'SCIENTIFIC_VIEW_SEQUENCE',canonicalObjectId:'pcs:watershed:laniakea',
    title:'CF4 Laniakea watershed',generatedAt:'2026-09-09T00:00:00Z',PCSCommit:version.commit,engineSha256:version.engine,
    acceptance:{sourceForensicLayer:'HUMAN_ACCEPTED',basis:'Alvin handoff 2026-09-09',cartography:'HUMAN_REVIEW_PENDING',release:'LOCAL_CANDIDATE',frozen:false},
    voxelCount:4079,viewCount:count,sourceAsset:'../../../../assets/deep-space/local-cosmic-web/laniakea-watershed-voxels.json',sourceSha256:sourceChecksum,
    sourceMetadata:data.source,grid:data.grid,...common,
    styleSpecification:{width:1920,height:1080,plotCenter:[960,550],pointRadius:1.6,pointColor:'#78efd4',pointOpacity:.8,background:'#050708'},
    transformations:{sampling:'NONE',smoothing:'NONE',interpolation:'NONE',synthetic:0,perViewRefit:false},
    knownLimitations:['Reconstructed basin membership cells, not observed galaxies or a closed surface.',
      '7.8125 Mpc/h grid limits fine morphology; FITS lacks WCS and uses the versioned PCS adapter contract.',
      'Orthographic projection overlaps some cells; diagnostic directions are additional, not sequence frames.'],
    views:directions(count).map(complete),diagnostics:diagnostics().map(complete)};
}
export function project(model,spec,view) {
  return projectCoordinates(model.coordinates,spec.cameraTarget,spec.scalePixelsPerMpcH,view);
}
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
export function renderSvg(model,spec,view) {
  const points=project(model,spec,view).sort((a,b)=>a.z-b.z||a.index-b.index);
  const scale=spec.scalePixelsPerMpcH,bar=50*scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080"><metadata>${escape(JSON.stringify({productId:spec.productId,view,sourceSha256:spec.sourceSha256}))}</metadata>
  <defs><circle id="voxel-point" cx="0" cy="0" r="1.6"/></defs>
  <rect width="1920" height="1080" fill="#050708"/><g fill="#e7ebe7" font-family="monospace" font-size="18">
  <text x="50" y="48" font-size="30">CF4 LANIAKEA WATERSHED</text>
  <text x="50" y="80">${view.role} ${view.viewId} | AZ ${view.azimuth.toFixed(2)} / ELEV ${view.pitch.toFixed(2)} deg</text>
  <text x="50" y="108">RECONSTRUCTED | 4,079 membership voxels | Supergalactic Cartesian | Mpc/h | ORTHOGRAPHIC</text>
  <text x="50" y="978">CF4 BoA label 1 | 7.8125 Mpc/h cells | no sampling / smoothing / synthetic geometry</text>
  <text x="50" y="1006">${escape(spec.productId)} | ${spec.generatedAt.slice(0,10)} | PCS ${spec.PCSCommit.slice(0,12)}</text>
  <text x="50" y="1034">Source forensic layer: HUMAN ACCEPTED | This Cartography product: HUMAN REVIEW PENDING</text></g>
  <g fill="#78efd4" fill-opacity=".8">${points.map(p=>`<use data-source-index="${p.index}" href="#voxel-point" x="${p.x.toFixed(6)}" y="${p.y.toFixed(6)}"/>`).join('')}</g>
  <g stroke="#b9c7c3" fill="none"><path d="M 1450 930 h ${bar.toFixed(6)} m -${bar.toFixed(6)} -5 v 10 m ${bar.toFixed(6)} -10 v 10"/></g><text x="1450" y="916" fill="#e7ebe7" font-family="monospace" font-size="18">50 Mpc/h</text></svg>`;
}
