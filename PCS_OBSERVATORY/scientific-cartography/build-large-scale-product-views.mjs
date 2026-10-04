import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {PRODUCTS,ROOT,loadProduct} from './large-scale-scientific-closure.mjs';

const OUT=resolve(ROOT,'scientific-cartography/output/large-scale-view-audit-v1');
const sha=value=>createHash('sha256').update(Buffer.isBuffer(value)||typeof value==='string'?value:JSON.stringify(value)).digest('hex');
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const stable=value=>JSON.stringify(value);
const finite=value=>Number.isFinite(Number(value));
const directions=[
 ['isometric',[1,1,1]],['plus-sgx',[1,0,0]],['minus-sgx',[-1,0,0]],
 ['plus-sgy',[0,1,0]],['minus-sgy',[0,-1,0]],['plus-sgz',[0,0,1]],['minus-sgz',[0,0,-1]]
];
const classes={
 'virgo-cluster-members':'ANGULAR_ONLY','representative-cmb':'REPRESENTATIVE',
 'planck-143-frequency-map':'POST_PROCESS_SKY','planck-857-frequency-map':'POST_PROCESS_SKY','planck-smica':'POST_PROCESS_SKY',
 'planck-tt-spectrum':'SPECTRAL_STATISTICAL','planck-te-spectrum':'SPECTRAL_STATISTICAL','planck-ee-spectrum':'SPECTRAL_STATISTICAL',
 'observable-universe-epochs':'GEOMETRIC_RENDERABLE','observable-universe-horizons':'GEOMETRIC_RENDERABLE'
};
const viewClass=def=>classes[def.id]||'GEOMETRIC_RENDERABLE';
const axesValid=def=>viewClass(def)==='GEOMETRIC_RENDERABLE'&&!def.id.startsWith('observable-universe-');
const stride=(length,max=12000)=>Math.max(1,Math.ceil(length/max));
const triple=(flat,index)=>flat.slice(index*3,index*3+3);
const writeJson=(path,value)=>writeFile(path,JSON.stringify(value,null,2)+'\n');
const frameLabel=def=>def.frame.replace('Supergalactic','SG').replace('Observer-centered ICRS Cartesian','ICRS XYZ');

function normalize3(points,width=1480,height=780){
 const valid=points.filter(p=>p.every(finite));if(!valid.length)return {points:[],map:()=>[0,0]};
 const xs=valid.map(p=>p[0]),ys=valid.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),span=Math.max(maxX-minX,maxY-minY)||1;
 return {points:valid,map:p=>[70+(p[0]-minX)/span*width,120+(maxY-p[1])/span*height]};
}
function basis(direction){
 const n=Math.hypot(...direction),w=direction.map(v=>v/n),up=Math.abs(w[2])>.9?[0,1,0]:[0,0,1],u=[up[1]*w[2]-up[2]*w[1],up[2]*w[0]-up[0]*w[2],up[0]*w[1]-up[1]*w[0]],un=Math.hypot(...u),uu=u.map(v=>v/un),v=[w[1]*uu[2]-w[2]*uu[1],w[2]*uu[0]-w[0]*uu[2],w[0]*uu[1]-w[1]*uu[0]];return [uu,v];
}
const project=(point,direction)=>{const [u,v]=basis(direction);return [point.reduce((s,x,i)=>s+x*u[i],0),point.reduce((s,x,i)=>s+x*v[i],0)];};
function pointGeometry(def,records){
 if(def.id==='local-group-galaxies')return records.map(r=>r.heliocentricGalacticCartesianKpc).filter(Boolean);
 if(def.id==='nearby-galaxy-groups'||def.id==='nearby-group-galaxies'||def.id==='laniakea-cf2-groups')return records.map(r=>r.supergalacticCartesianMpc).filter(Boolean);
 if(def.id==='laniakea-cf4-watershed')return records.map(r=>r.supergalacticHinvMpc);
 if(def.id==='local-web-groups')return records.map(r=>r[15]).filter(Array.isArray);
 if(def.id==='local-web-velocity')return records.map(r=>r[0]);
 if(def.id==='cosmic-web-galaxies'||def.id==='cosmic-web-groups'||def.id==='cosmic-web-density'||def.id==='cosmic-web-zobov-centres')return records.map(r=>r.at(-1)).filter(v=>Array.isArray(v)&&v.length===3);
 if(def.id==='observable-universe-landmarks')return records.map(r=>r.positionIcrsComovingMpc);
 return [];
}
function lineGeometry(def,records){
 if(def.id==='local-web-watersheds'||def.id==='local-web-repellers')return records.map(r=>r.boundarySampleSupergalacticHinvMpc);
 if(def.id==='cosmic-web-filaments')return records.map(r=>r[5]);
 return [];
}
function shell(title,subtitle,body,footer){return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000"><rect width="1600" height="1000" fill="#050809"/><rect x="28" y="28" width="1544" height="944" fill="none" stroke="#59676b"/><g fill="#e7eeec" font-family="ui-monospace,monospace"><text x="70" y="74" font-size="30">${esc(title)}</text><text x="70" y="106" font-size="15" fill="#a8b7b5">${esc(subtitle)}</text>${body}<text x="70" y="938" font-size="13" fill="#a8b7b5">${esc(footer)}</text></g></svg>`;}
function render3d(def,records,direction=[1,1,1],limits={points:12000,lines:900,vertices:120}){
 const rawPoints=pointGeometry(def,records),allLines=lineGeometry(def,records),rawLines=allLines.filter((_,i)=>i%stride(allLines.length,limits.lines)===0),sample=rawPoints.filter((_,i)=>i%stride(rawPoints.length,limits.points)===0),projected=sample.map(p=>project(p,direction)),norm=normalize3(projected),dots=projected.map((p,i)=>{const [x,y]=norm.map(p);return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${def.id.includes('velocity')?2.1:1.45}" fill="${i%2?'#78b7c5':'#d7b56d'}" fill-opacity=".72"/>`;}).join('');
 const paths=rawLines.map((line,j)=>{const take=line.filter((_,i)=>i%stride(line.length,limits.vertices)===0).map(p=>project(p,direction)),n=normalize3([...projected,...take]),points=take.map(p=>n.map(p).map(v=>v.toFixed(2)).join(',')).join(' ');return `<polyline points="${points}" fill="none" stroke="${j%2?'#c890c8':'#6fc89c'}" stroke-width="1" stroke-opacity=".65"/>`;}).join('');
 return shell(def.product,`${def.objectName} · ${frameLabel(def)} · ${def.units}`,`<g>${paths}${dots}</g><text x="1180" y="150" font-size="14">CANONICAL RECORDS ${records.length.toLocaleString()}</text><text x="1180" y="175" font-size="14">DISPLAYED ${sample.length.toLocaleString()} deterministic LOD</text><text x="1180" y="200" font-size="14">PROJECTION ORTHOGRAPHIC</text>`,`SOURCE ${def.source} · FIDELITY ${def.fidelity} · NO SYNTHETIC GEOMETRY`);
}
function renderVirgo(def,records){
 const ra=records.map(r=>r.raDeg),dec=records.map(r=>r.decDeg),minRa=Math.min(...ra),maxRa=Math.max(...ra),minDec=Math.min(...dec),maxDec=Math.max(...dec),x=v=>80+(maxRa-v)/(maxRa-minRa)*1420,y=v=>130+(maxDec-v)/(maxDec-minDec)*740;
 const dots=records.map(r=>`<circle cx="${x(r.raDeg).toFixed(2)}" cy="${y(r.decDeg).toFixed(2)}" r="${r.membershipCode==='M'?2.2:1.5}" fill="${r.membershipCode==='M'?'#7fd3c1':'#d7b56d'}" fill-opacity=".78"/>`).join('');
 return shell('VIRGO CLUSTER — CLUSTER MEMBER CATALOG','ICRS/J2000 angular sky map · degrees · radial distance intentionally absent',`<g>${dots}</g><text x="100" y="890" font-size="14">RIGHT ASCENSION ${minRa.toFixed(2)}° — ${maxRa.toFixed(2)}° (east left)</text><text x="1120" y="150" font-size="14">M MEMBERS ${records.filter(r=>r.membershipCode==='M').length}</text><text x="1120" y="175" font-size="14">P POSSIBLE ${records.filter(r=>r.membershipCode==='P').length}</text><text x="1120" y="200" font-size="14">INDIVIDUAL DISTANCE UNKNOWN</text>`,`SOURCE EVCC / VizieR J/ApJS/215/22 · FRAME ICRS/J2000 · UNITS deg · FIDELITY OBSERVED / CATALOG`);
}
function renderRadial(def,records){
 const max=Math.max(...records.map(r=>r.comovingMpc)),rings=records.map((r,i)=>{const radius=75+310*r.comovingMpc/max;return `<circle cx="520" cy="505" r="${radius.toFixed(2)}" fill="none" stroke="${i%2?'#78b7c5':'#d7b56d'}" stroke-width="2"/><text x="${(535+radius).toFixed(2)}" y="${(500-i*22).toFixed(2)}" font-size="13">${esc(r.canonicalName)} · ${r.comovingMpc.toFixed(1)} Mpc</text>`;}).join('');return shell(def.product,`${def.objectName} · observer-centred radial context`,rings+'<circle cx="520" cy="505" r="5" fill="#fff"/><text x="535" y="525" font-size="13">OBSERVER</text>',`SOURCE ${def.source} · MODEL-DERIVED RADII · NO ALL-SKY OR CARTESIAN COMPLETION`);
}
function renderAngularPoints(def,points,values,label){
 const valid=points.map((p,i)=>({p,value:values[i]})).filter(x=>x.p?.length===3&&x.p.every(finite)),sample=valid.filter((_,i)=>i%stride(valid.length,14000)===0),nums=sample.map(x=>Number(x.value)).filter(Number.isFinite),lo=Math.min(...nums),hi=Math.max(...nums),color=v=>{const t=Number.isFinite(Number(v))?(Number(v)-lo)/((hi-lo)||1):.5,r=Math.round(40+210*t),b=Math.round(230-190*t);return `rgb(${r},${Math.round(100+80*(1-Math.abs(t-.5)*2))},${b})`;},marks=sample.map(({p,value})=>{const lon=Math.atan2(p[1],p[0]),lat=Math.asin(Math.max(-1,Math.min(1,p[2]))),x=790-lon/Math.PI*700,y=510-lat/(Math.PI/2)*350;return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="1.7" fill="${color(value)}"/>`;}).join('');return shell(def.product,`${label} · equirectangular celestial projection`,marks+`<rect x="90" y="160" width="1400" height="700" fill="none" stroke="#748082"/><text x="100" y="890" font-size="14">DISPLAY RANGE ${Number.isFinite(lo)?lo.toExponential(4):'N/A'} — ${Number.isFinite(hi)?hi.toExponential(4):'N/A'} ${esc(def.units)}</text>`,`SOURCE ${def.source} · ${def.frame} · FIDELITY ${def.fidelity}`);
}
async function renderPlanck(def){const layer=JSON.parse(await readFile(resolve(ROOT,def.sourceFile)));const level=layer.levels[0],points=[],values=[];for(let i=0;i<12;i++){const chunk=JSON.parse(await readFile(resolve(ROOT,`${def.assetRoot}/chunk-${String(i).padStart(4,'0')}.json`)));for(let j=0;j<chunk.values.length;j++){points.push(triple(chunk.unitVectorsGalactic,j));values.push(chunk.values[j]);}}return {svg:renderAngularPoints(def,points,values,'Galactic HEALPix NESTED'),renderInput:{projection:'EQUIRECTANGULAR_GALACTIC',level,recordCount:values.length,sourceChunks:level.chunks,sourceValueHash:sha(stable(values)),sourceVectorHash:sha(stable(points)),displaySampleStride:stride(values.length,14000)}};}
function renderRepresentative(def,source){const points=Array.from({length:source.nPoints},(_,i)=>triple(source.xyz,i));return {svg:renderAngularPoints(def,points,source.deltaTUK,'REPRESENTATIVE / SYNTHETIC · ICRS unit vectors'),renderInput:{projection:'EQUIRECTANGULAR_ICRS',model:source.model,recordCount:source.nPoints,coordinateHash:sha(stable(points)),valueHash:sha(stable(source.deltaTUK)),sample:points.slice(0,3).map((point,index)=>({index,point,value:source.deltaTUK[index]}))}};}
async function renderSmica(def,source){const texturePath=resolve(ROOT,'assets/deep-space/planck/derived/cmb-smica-pr3-i_stokes/display/smica-tmask-2048.png'),texture=`data:image/png;base64,${(await readFile(texturePath)).toString('base64')}`,anchors=source.orientationAnchors.map(a=>`<text x="1100" y="${180+source.orientationAnchors.indexOf(a)*24}" font-size="13">${esc(a.name)} · ${a.temperatureKcmb.toExponential(4)} K_CMB · confidence ${a.confidenceFraction}</text>`).join('');return {svg:shell(def.product,'Galactic all-sky visualization derivative · mask-aware',`<image href="${texture}" x="80" y="145" width="980" height="700" preserveAspectRatio="none"/>${anchors}`,`SOURCE PLANCK PR3 SMICA · MASKED COVERAGE NOT EQUALLY OBSERVED · DISPLAY TEXTURE IS NOT NUMERICAL MASTER`),renderInput:{projection:source.display.projection,texture:source.display.textures,textureSha256:sha(await readFile(texturePath)),mask:source.mask,orientationAnchors:source.orientationAnchors}};}
function renderSpectrum(def,records){const rows=records.filter(r=>finite(r[0])&&finite(r[1])),xs=rows.map(r=>r[0]),ys=rows.map(r=>r[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),x=v=>100+(v-minX)/(maxX-minX)*1380,y=v=>850-(v-minY)/((maxY-minY)||1)*690,points=rows.map(r=>`${x(r[0]).toFixed(2)},${y(r[1]).toFixed(2)}`).join(' ');return shell(def.product,'Planck PR3 angular power spectrum · multipole space',`<polyline points="${points}" fill="none" stroke="#78c6d0" stroke-width="2"/><line x1="100" y1="850" x2="1480" y2="850" stroke="#748082"/><line x1="100" y1="160" x2="100" y2="850" stroke="#748082"/><text x="700" y="890" font-size="14">MULTIPOLE ℓ ${minX} — ${maxX}</text>`,`SOURCE ${def.source} · UNITS ${def.units} · STATISTICAL / SPECTRAL PRODUCT`);}

await mkdir(OUT,{recursive:true});const closure=JSON.parse(await readFile(resolve(ROOT,'scientific-cartography/large-scale-scientific-registry.json'))),audit=[];
for(const def of PRODUCTS){
 const entry=closure.products.find(p=>p.id===def.id),{source,records}=await loadProduct(def),classification=viewClass(def),folder=resolve(OUT,def.id);await mkdir(resolve(folder,'diagnostics'),{recursive:true});let svg,renderInput;
 if(def.id==='virgo-cluster-members'){svg=renderVirgo(entry,records);renderInput={projection:'EQUIRECTANGULAR_ICRS_LOCAL_WINDOW',eastLeft:true,coordinates:records.map(r=>[r.id,r.raDeg,r.decDeg,r.membershipCode]),radialDistancePolicy:'UNKNOWN_PRESERVED'};}
 else if(def.id==='observable-universe-epochs'||def.id==='observable-universe-horizons'){svg=renderRadial(entry,records);renderInput={projection:'OBSERVER_CENTERED_RADIAL_RINGS',records:records.map(r=>[r.id,r.redshift,r.comovingMpc,r.lookbackGyr,r.ageGyr])};}
 else if(def.id==='representative-cmb'){({svg,renderInput}=renderRepresentative(entry,source));}
 else if(def.id==='planck-143-frequency-map'||def.id==='planck-857-frequency-map'){({svg,renderInput}=await renderPlanck({...entry,assetRoot:def.assetRoot}));}
 else if(def.id==='planck-smica'){({svg,renderInput}=await renderSmica(entry,source));}
 else if(def.id.startsWith('planck-')&&def.id.endsWith('-spectrum')){svg=renderSpectrum(entry,records);renderInput={projection:'CARTESIAN_SPECTRAL_PLOT',columns:['multipole_l','D_l','error_minus','error_plus'],recordCount:records.length,sourceRowsHash:sha(stable(records)),sample:[records[0],records[Math.floor(records.length/2)],records.at(-1)]};}
 else {const points=pointGeometry(def,records),polylines=lineGeometry(def,records),vertices=polylines.reduce((n,line)=>n+line.length,0);svg=render3d(entry,records);renderInput={projection:'ORTHOGRAPHIC',coordinateFrame:def.frame,sourceGeometryHash:sha(stable({points,polylines})),pointCount:points.length,polylineCount:polylines.length,polylineVertexCount:vertices,samplePoints:[points[0],points[Math.floor(points.length/2)],points.at(-1)].filter(Boolean),lod:{method:'DETERMINISTIC_STRIDE',maximumDisplayedPoints:12000,maximumDisplayedPolylines:900,maximumVerticesPerPolyline:120}};}
 await writeFile(resolve(folder,'plate.svg'),svg);const renderInputHash=sha(stable(renderInput));const diagnostics=[];
 if(axesValid(def))for(const [id,direction] of directions){const file=`diagnostics/${id}.svg`;await writeFile(resolve(folder,file),render3d(entry,records,direction,{points:3000,lines:350,vertices:70}));diagnostics.push({id,file,direction,frame:def.frame});}
 const product={schemaVersion:'pcs-large-scale-product-view-v1',id:def.id,productId:`pcs-cartography:view:${def.id}:v1`,canonicalProductId:`pcs-cartography:data:${def.id}:v1`,canonicalObjectId:def.objectId,canonicalName:def.objectName,productType:def.product,title:def.product.replaceAll('_',' '),physicalScale:def.scale,viewClassification:classification,cartographyViewStatus:'REGISTERED',humanVisualAcceptance:'PENDING',scientificDataStatus:entry.freezeState,source:def.sourceFile,sourceLabel:entry.source,frame:def.frame,units:def.units,epoch:def.epoch,fidelity:def.fidelity,canonicalHash:entry.canonicalHash,renderInputHash,projection:renderInput.projection,scientificValuesModified:false,canonicalCoordinatesModified:false,sourceDataChanged:false,syntheticScientificGeometryAdded:0,unknownPreserved:true,diagnostics};
 await writeJson(resolve(folder,'product.json'),product);await writeJson(resolve(folder,'render-input.json'),renderInput);await writeJson(resolve(folder,'provenance.json'),{source:def.sourceFile,sourceHash:entry.sourceHash,canonicalHash:entry.canonicalHash,renderInputHash,transformation:'Canonical source records → type-specific deterministic projection; source and canonical records unchanged',classification,limitations:classification==='ANGULAR_ONLY'?['Individual radial distances unavailable; no radial coordinate inferred.']:classification==='REPRESENTATIVE'?['Existing explicitly representative synthetic realization; not measured CMB sky.']:[]});
 const files=['plate.svg','product.json','render-input.json','provenance.json',...diagnostics.map(d=>d.file)],checksums={};for(const file of files){const bytes=await readFile(resolve(folder,file));checksums[file]={bytes:bytes.length,sha256:sha(bytes)};}await writeJson(resolve(folder,'manifest.json'),{productId:product.productId,files,checksums,canonicalHash:entry.canonicalHash,renderInputHash});
 audit.push({...product,viewRegisteredBefore:false,viewRegisteredAfter:true,previewPath:`output/large-scale-view-audit-v1/${def.id}/plate.svg`,manifestPath:`output/large-scale-view-audit-v1/${def.id}/manifest.json`,productPath:`output/large-scale-view-audit-v1/${def.id}/product.json`,provenancePath:`output/large-scale-view-audit-v1/${def.id}/provenance.json`,renderInputPath:`output/large-scale-view-audit-v1/${def.id}/render-input.json`});
 console.log(JSON.stringify({id:def.id,classification,records:records.length,diagnostics:diagnostics.length,canonicalHash:entry.canonicalHash,renderInputHash}));
}
await writeJson(resolve(OUT,'audit.json'),{schemaVersion:'pcs-large-scale-product-view-audit-v1',generatedAt:'2026-10-04T00:00:00+08:00',products:audit,counts:{total:audit.length,geometricRenderable:audit.filter(x=>x.viewClassification==='GEOMETRIC_RENDERABLE').length,angularSkyRenderable:audit.filter(x=>['ANGULAR_ONLY','POST_PROCESS_SKY','REPRESENTATIVE'].includes(x.viewClassification)).length,statisticalSpectral:audit.filter(x=>x.viewClassification==='SPECTRAL_STATISTICAL').length,nonGeometric:audit.filter(x=>x.viewClassification==='NON_GEOMETRIC').length,insufficientData:audit.filter(x=>x.viewClassification==='INSUFFICIENT_SPATIAL_DATA').length,actualViewsRegistered:audit.filter(x=>x.viewRegisteredAfter).length}});
const galleryPath=resolve(ROOT,'scientific-cartography/product-gallery-registry.json'),gallery=JSON.parse(await readFile(galleryPath));
for(const item of audit){const product=gallery.products.find(candidate=>candidate.productId===item.canonicalProductId);if(!product)throw Error(`Missing gallery product ${item.canonicalProductId}`);const root=item.previewPath.replace('/plate.svg','/');Object.assign(product,{viewCount:1,availableViewCounts:[1],availableFormats:['SVG','JSON'],previewPath:item.previewPath,files:{SVG:item.previewPath,JSON:item.productPath},manifestPath:item.manifestPath,provenancePath:item.provenancePath,viewClassification:item.viewClassification,cartographyViewStatus:'REGISTERED',humanVisualAcceptance:'PENDING',renderInputHash:item.renderInputHash,diagnosticAxes:item.diagnostics.length?(item.frame.includes('Supergalactic')?'SG':'XYZ'):null,diagnosticViews:item.diagnostics.map(view=>({...view,path:root+view.file}))});}
gallery.generatedAt='2026-10-04T00:00:00+08:00';await writeJson(galleryPath,gallery);
console.log(JSON.stringify({products:audit.length,views:audit.filter(x=>x.viewRegisteredAfter).length,syntheticAdded:audit.reduce((n,x)=>n+x.syntheticScientificGeometryAdded,0)}));
