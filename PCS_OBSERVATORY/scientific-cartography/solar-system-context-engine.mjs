import {sha,directions,diagnostics,projectCoordinates} from './multiview-engine.mjs';

const HALLEY_ID='sbdb:1000036';
const PLANETS=['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune'];
const DWARFS=['sbdb:20000001','sbdb:20134340','sbdb:20136108','sbdb:20136472','sbdb:20136199'];
const REQUIRED=['sun',...PLANETS,...DWARFS];
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const finite3=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const value=x=>x&&Number.isFinite(x.value)?x.value:null;

export function sampleOsculatingElements(record,count=360){
  const a=value(record.semi_major_axis),e=record.eccentricity,i=value(record.inclination)*Math.PI/180;
  const node=value(record.longitude_ascending_node)*Math.PI/180,peri=value(record.argument_periapsis)*Math.PI/180;
  if(![a,e,i,node,peri].every(Number.isFinite)||e<0||e>=1)throw Error(`Unsupported osculating elements: ${record.object_id}`);
  const cN=Math.cos(node),sN=Math.sin(node),cw=Math.cos(peri),sw=Math.sin(peri),ci=Math.cos(i),si=Math.sin(i),out=[];
  for(let n=0;n<=count;n++){
    const E=2*Math.PI*n/count,xp=a*(Math.cos(E)-e),yp=a*Math.sqrt(1-e*e)*Math.sin(E);
    out.push([(cw*cN-sw*sN*ci)*xp+(-sw*cN-cw*sN*ci)*yp,(cw*sN+sw*cN*ci)*xp+(-sw*sN+cw*cN*ci)*yp,sw*si*xp+cw*si*yp]);
  }
  return out;
}

export function solarSystemContextModel(halleyProduct,registry){
  if(halleyProduct.objectId!==HALLEY_ID)throw Error('Halley identity mismatch');
  const solar=new Map(registry.solarSystem.map(record=>[record.object_id,record]));
  for(const id of REQUIRED)if(!solar.has(id))throw Error(`Solar System canonical record missing: ${id}`);
  const frames=new Set(REQUIRED.map(id=>solar.get(id).reference_frame?.id));
  const origins=new Set(REQUIRED.map(id=>solar.get(id).reference_frame?.origin));
  const epochs=new Set(REQUIRED.map(id=>solar.get(id).epoch));
  if(frames.size!==1||!frames.has('HELIOCENTRIC_ECLIPTIC_J2000')||origins.size!==1||!origins.has('Sun')||epochs.size!==1)throw Error('Solar System context frame/epoch mismatch');
  const moon=solar.get('moon');
  if(!moon||moon.reference_frame?.origin!=='Earth')throw Error('Moon frame audit failed');
  const halleyRecord=registry.comets.find(record=>record.object_id===HALLEY_ID);
  const halleyPath=halleyProduct.paths.find(path=>path.id===HALLEY_ID);
  if(!halleyRecord||!halleyPath||halleyPath.points.length!==1081)throw Error('Halley source geometry missing');
  const paths=[...PLANETS,...DWARFS].map(id=>{const record=solar.get(id);return {id,label:record.name,kind:record.object_type==='planet'?'planet':'dwarf_planet',points:Object.freeze(sampleOsculatingElements(record).map(p=>Object.freeze(p)))};});
  paths.push({id:HALLEY_ID,label:'1P/Halley',kind:'halley',points:Object.freeze(halleyPath.points.map(p=>Object.freeze([...p])))});
  const objects=REQUIRED.map(id=>{const record=solar.get(id),position=[...record.current_position.value];if(!finite3(position))throw Error(`Invalid epoch state: ${id}`);return Object.freeze({id,name:record.name,kind:record.object_type,positionAu:Object.freeze(position),stateFidelity:'OBSERVATION-DERIVED',source:record.source});});
  objects.push(Object.freeze({id:HALLEY_ID,name:'1P/Halley',kind:'halley',positionAu:Object.freeze([...halleyRecord.current_position.value]),stateFidelity:'OBSERVATION-DERIVED',source:halleyRecord.source}));
  const coordinates=[...paths.flatMap(path=>path.points),...objects.map(object=>object.positionAu)];
  const bounds={min:[0,1,2].map(i=>Math.min(...coordinates.map(p=>p[i]))),max:[0,1,2].map(i=>Math.max(...coordinates.map(p=>p[i])))};
  const target=[0,0,0];
  const radius=Math.max(...coordinates.map(p=>Math.hypot(...p)));
  const geometry={paths:paths.map(({id,kind,points})=>({id,kind,points})),objects:objects.map(({id,kind,positionAu})=>({id,kind,positionAu}))};
  return Object.freeze({halleyRecord,paths:Object.freeze(paths),objects:Object.freeze(objects),bounds,target,radius,geometrySha256:sha(JSON.stringify(geometry)),sourceGeometrySha256:halleyProduct.scientificGeometryHash,epoch:[...epochs][0],moonExcluded:true});
}

export function makeSolarSystemContextSpec(product,registry,version,count){
  const model=solarSystemContextModel(product,registry),halfHeight=model.radius*1.08,scale=820/(2*halfHeight);
  const common={cameraTarget:model.target,cameraDistance:model.radius*3,projection:'ORTHOGRAPHIC',physicalScale:'SOLAR_SYSTEM',scaleMode:'PHYSICAL_LINEAR',coordinateFrame:'HELIOCENTRIC_ECLIPTIC_J2000',units:'AU',dataBounds:model.bounds,scalePixelsPerAu:scale,orthographicHalfHeightAu:halfHeight,geometrySha256:model.geometrySha256,sourceGeometrySha256:model.sourceGeometrySha256,sourceDataset:'PCS normalized Solar System registry',sourceVersion:'DE441 + SBDB snapshot',scientificFidelity:'MODEL-DERIVED REFERENCE ORBITS + OBSERVATION-DERIVED EPOCH STATES',PCS_SHA:version.commit};
  const complete=view=>({...view,...common,cameraPosition:model.target.map((v,i)=>v+view.direction[i]*common.cameraDistance)});
  return {schemaVersion:'pcs-multiview-v2',productId:`pcs-cartography:halley-solar-system-context:sequence-${count}:v1`,productType:'MULTI_VIEW_SEQUENCE',productMode:'SCIENTIFIC_VIEW_SEQUENCE',canonicalObjectId:HALLEY_ID,canonicalName:'1P/Halley',contextObjectIds:REQUIRED,contextObjectCount:REQUIRED.length,renderedObjectCount:model.objects.length,title:'1P/Halley + Solar System Context',generatedAt:'2026-09-12T00:00:00Z',PCSCommit:version.commit,engineSha256:version.engine,viewCount:count,orbitSampleCount:1081,referenceOrbitCount:model.paths.length,epoch:model.epoch,sourceRecords:[HALLEY_ID,...REQUIRED],sourceDatasets:['NASA/JPL Horizons DE441','NASA/JPL SBDB'],...common,styleSpecification:{width:1920,height:1080,plotCenter:[960,550],background:'#050708'},transformations:{coordinateTransform:'NONE — source heliocentric ecliptic Cartesian AU',scaleTransform:'LINEAR',sampling:'NONE',smoothing:'NONE',synthetic:0,perViewRefit:false,geometryMutation:false},knownLimitations:['Planet and dwarf-planet paths are deterministic reference orbits from deployed osculating elements; they are not multi-body propagated trajectories.','Epoch markers are cached JPL Horizons states and remain distinct from reference orbit paths.','Moon is excluded because its deployed state is Earth-centered; no silent frame mixing or unvalidated geocentric-to-heliocentric path transform is applied.','The physical linear extent includes Eris; inner-planet separation is correspondingly small.'],views:directions(count).map(complete),diagnostics:diagnostics().map(complete)};
}

export function renderSolarSystemContextSvg(model,spec,view){
  const palette={sun:'#f3d76b',planet:'#8096a5',dwarf_planet:'#a99c81',halley:'#ee9658'};
  const pathMarkup=model.paths.map(path=>{const points=projectCoordinates(path.points,spec.cameraTarget,spec.scalePixelsPerAu,view);return `<polyline data-object-id="${escape(path.id)}" points="${points.map(p=>`${p.x.toFixed(6)},${p.y.toFixed(6)}`).join(' ')}" fill="none" stroke="${palette[path.kind]}" stroke-width="${path.kind==='halley'?2.3:path.kind==='planet'?1:.8}" stroke-opacity="${path.kind==='halley'?1:path.kind==='planet'?.55:.38}"/>`;}).join('');
  const objectMarkup=model.objects.map(item=>{const p=projectCoordinates([item.positionAu],spec.cameraTarget,spec.scalePixelsPerAu,view)[0];const label=['sun','jupiter','saturn','uranus','neptune',HALLEY_ID,'sbdb:20134340','sbdb:20136199'].includes(item.id)?`<text x="${(p.x+7).toFixed(4)}" y="${(p.y-7).toFixed(4)}">${escape(item.name)}</text>`:'';return `<g data-object-id="${escape(item.id)}"><circle cx="${p.x.toFixed(6)}" cy="${p.y.toFixed(6)}" r="${item.id==='sun'?5:item.id===HALLEY_ID?4:2.5}" fill="${palette[item.kind]||palette.planet}"/>${label}</g>`;}).join('');
  const bar=20*spec.scalePixelsPerAu;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080"><metadata>${escape(JSON.stringify({productId:spec.productId,canonicalObjectId:spec.canonicalObjectId,view,geometrySha256:spec.geometrySha256}))}</metadata><rect width="1920" height="1080" fill="#050708"/><g>${pathMarkup}</g><g fill="#e7ebe7" font-family="monospace" font-size="14">${objectMarkup}<text x="50" y="48" font-size="29">1P/HALLEY + SOLAR SYSTEM CONTEXT</text><text x="50" y="79">${view.role} ${view.viewId} | AZ ${view.azimuth.toFixed(2)} / ELEV ${view.pitch.toFixed(2)} deg</text><text x="50" y="107">HELIOCENTRIC ECLIPTIC J2000 | AU | ORTHOGRAPHIC | PHYSICAL LINEAR SCALE</text><text x="50" y="135">EPOCH ${escape(spec.epoch)} | REFERENCE ORBITS ≠ EPOCH STATES</text><text x="1430" y="48">ORANGE — HALLEY</text><text x="1430" y="75">GRAY — 8 PLANET ORBITS</text><text x="1430" y="102">TAN — 5 DWARF-PLANET ORBITS</text><text x="50" y="978">SOURCE DATA — NASA/JPL HORIZONS DE441 + SBDB | GENERATED BY PCS — PLANETARY COMMON STATE</text><text x="50" y="1006">STUDIO — URANUS A STUDIO | NO SAMPLING / SMOOTHING / SYNTHETIC GEOMETRY</text><text x="50" y="1034">MOON EXCLUDED: EARTH-CENTERED SOURCE STATE | HUMAN REVIEW PENDING</text><text x="1450" y="916">20 AU</text></g><g stroke="#b9c7c3"><path d="M 1450 930 h ${bar.toFixed(6)} m -${bar.toFixed(6)} -5 v 10 m ${bar.toFixed(6)} -10 v 10"/></g></svg>`;
}
