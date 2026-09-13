import {sha,directions,diagnostics,projectCoordinates} from './multiview-engine.mjs';
import {sampleOsculatingElements} from './solar-system-context-engine.mjs';

export const PRIORITY_COMETS=Object.freeze([
  'sbdb:1000025','sbdb:1000032','sbdb:1000095','sbdb:1000012','sbdb:1000061','sbdb:1000140','sbdb:1000132'
]);
const PLANETS=['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune'];
const DWARFS=['sbdb:20000001','sbdb:20134340','sbdb:20136108','sbdb:20136472','sbdb:20136199'];
const CONTEXT_IDS=['sun',...PLANETS,...DWARFS];
const finite3=value=>Array.isArray(value)&&value.length===3&&value.every(Number.isFinite);
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const slug=value=>String(value).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');

export function capabilityGate(registry,objectId){
  const record=registry.comets.find(item=>item.object_id===objectId);
  if(!record)return {objectId,status:'SOURCE_MISSING',blocker:'Canonical comet record absent'};
  const elements=[record.semi_major_axis?.value,record.eccentricity,record.inclination?.value,record.longitude_ascending_node?.value,record.argument_periapsis?.value];
  const frame=record.reference_frame;
  const blockers=[];
  if(!elements.every(Number.isFinite)||record.eccentricity<0||record.eccentricity>=1)blockers.push('SUPPORTED_ELLIPTIC_ELEMENTS_MISSING');
  if(!finite3(record.current_position?.value)||!finite3(record.current_velocity?.value))blockers.push('EPOCH_STATE_MISSING');
  if(frame?.id!=='HELIOCENTRIC_ECLIPTIC_J2000'||frame?.origin!=='Sun'||frame?.units!=='AU')blockers.push('FRAME_INCOMPATIBLE');
  const solar=new Map(registry.solarSystem.map(item=>[item.object_id,item]));
  const contextReady=CONTEXT_IDS.every(id=>{const item=solar.get(id);return item&&item.reference_frame?.id==='HELIOCENTRIC_ECLIPTIC_J2000'&&item.reference_frame?.origin==='Sun'&&item.epoch===record.epoch&&finite3(item.current_position?.value);});
  if(!contextReady)blockers.push('SOLAR_SYSTEM_CONTEXT_INCOMPATIBLE');
  return {objectId,canonicalName:cometLabel(record),designation:record.designation,name:record.name,status:blockers.length?'BLOCKED':'READY',blocker:blockers.join(', ')||null,
    source:record.source?.name||'NASA/JPL SBDB + Horizons',sourceTimestamp:record.source_timestamp,epoch:record.epoch,coordinateFrame:frame?.id,units:frame?.units,
    orbitGeometry:'DETERMINISTIC_3D_FROM_SBDB_OSCULATING_ELEMENTS',epochState:'HORIZONS_CACHED_VECTOR',orbitSampleCount:1081,solarSystemContext:contextReady,
    outputFormats:['PNG','SVG','PDF','JSON','CSV'],multiviewCounts:[8,16,32,64],orbitalPeriodStatus:record.orbital_period_status||'SOURCE_VALUE'};
}

function cometLabel(record){return /P$/.test(record.designation)?`${record.designation}/${record.name}`:`${record.designation} ${record.name}`;}
function cometPath(record){return Object.freeze(sampleOsculatingElements(record,1080).map(point=>Object.freeze(point)));}
function geometryModel(registry,objectId,mode){
  const gate=capabilityGate(registry,objectId);if(gate.status!=='READY')throw Error(`${objectId}: ${gate.blocker||gate.status}`);
  const record=registry.comets.find(item=>item.object_id===objectId),solar=new Map(registry.solarSystem.map(item=>[item.object_id,item]));
  const path={id:objectId,label:cometLabel(record),kind:'comet',points:cometPath(record)};
  const objects=[{id:'sun',name:'Sun',kind:'sun',positionAu:Object.freeze([0,0,0]),stateFidelity:'REFERENCE ORIGIN',source:solar.get('sun').source},
    {id:objectId,name:cometLabel(record),kind:'comet',positionAu:Object.freeze([...record.current_position.value]),stateFidelity:'OBSERVATION-DERIVED',source:record.source}];
  const paths=[path];
  if(mode==='solar-system-context'){
    for(const id of [...PLANETS,...DWARFS]){const item=solar.get(id);paths.unshift({id,label:item.name,kind:item.object_type==='planet'?'planet':'dwarf_planet',points:Object.freeze(sampleOsculatingElements(item).map(point=>Object.freeze(point)))});}
    objects.splice(1,0,...CONTEXT_IDS.filter(id=>id!=='sun').map(id=>{const item=solar.get(id);return {id,name:item.name,kind:item.object_type,positionAu:Object.freeze([...item.current_position.value]),stateFidelity:'OBSERVATION-DERIVED',source:item.source};}));
  }
  const coordinates=[...paths.flatMap(item=>item.points),...objects.map(item=>item.positionAu)],bounds={min:[0,1,2].map(i=>Math.min(...coordinates.map(p=>p[i]))),max:[0,1,2].map(i=>Math.max(...coordinates.map(p=>p[i])))};
  const target=[0,0,0],radius=Math.max(...coordinates.map(point=>Math.hypot(...point))),geometry={paths:paths.map(({id,kind,points})=>({id,kind,points})),objects:objects.map(({id,kind,positionAu})=>({id,kind,positionAu}))};
  return Object.freeze({gate,record,mode,slug:slug(`${record.designation}-${record.name}`),label:cometLabel(record),paths:Object.freeze(paths),objects:Object.freeze(objects),bounds,target,radius,geometrySha256:sha(JSON.stringify(geometry))});
}

export function cometFamilyModel(registry,objectId,mode='orbit-only'){if(!['orbit-only','solar-system-context'].includes(mode))throw Error('Unsupported comet product mode');return geometryModel(registry,objectId,mode);}

export function makeCometFamilySpec(registry,objectId,mode,version,count){
  const model=cometFamilyModel(registry,objectId,mode),halfHeight=model.radius*(mode==='orbit-only'?1.15:1.08),scale=820/(2*halfHeight);
  const common={cameraTarget:model.target,cameraDistance:model.radius*3,projection:'ORTHOGRAPHIC',physicalScale:'SOLAR_SYSTEM',scaleMode:'PHYSICAL_LINEAR',coordinateFrame:'HELIOCENTRIC_ECLIPTIC_J2000',units:'AU',dataBounds:model.bounds,scalePixelsPerAu:scale,orthographicHalfHeightAu:halfHeight,geometrySha256:model.geometrySha256,sourceDataset:'PCS normalized Solar System registry',sourceVersion:model.record.source_timestamp,scientificFidelity:'MODEL-DERIVED OSCULATING ORBIT + OBSERVATION-DERIVED EPOCH STATE',PCS_SHA:version.commit};
  const complete=view=>({...view,...common,cameraPosition:model.target.map((v,i)=>v+view.direction[i]*common.cameraDistance)}),family=mode==='orbit-only'?'orbit-only':'solar-system-context';
  return {schemaVersion:'pcs-comet-family-multiview-v1',productId:`pcs-cartography:${model.slug}:${family}:sequence-${count}:v1`,productType:mode==='orbit-only'?'COMET_ORBIT_MAP':'COMET_SOLAR_SYSTEM_CONTEXT_MAP',productMode:'SCIENTIFIC_VIEW_SEQUENCE',canonicalObjectId:objectId,canonicalName:model.label,title:mode==='orbit-only'?`${model.label} — Orbit Only`:`${model.label} + Solar System Context`,generatedAt:'2026-09-13T00:00:00Z',PCSCommit:version.commit,engineSha256:version.engine,viewCount:count,orbitSampleCount:1081,contextObjectCount:mode==='orbit-only'?1:14,renderedObjectCount:model.objects.length,referenceOrbitCount:model.paths.length,epoch:model.record.epoch,orbitalElements:{semiMajorAxis:model.record.semi_major_axis,eccentricity:model.record.eccentricity,inclination:model.record.inclination,longitudeAscendingNode:model.record.longitude_ascending_node,argumentPeriapsis:model.record.argument_periapsis,meanAnomaly:model.record.mean_anomaly,perihelion:model.record.perihelion,aphelion:model.record.aphelion,period:model.record.orbital_period,periodStatus:model.record.orbital_period_status||null,uncertainty:model.record.uncertainty},currentPosition:model.record.current_position,currentVelocity:model.record.current_velocity,sourceRecords:[objectId,...(mode==='solar-system-context'?CONTEXT_IDS:[])],sourceDatasets:['NASA/JPL SBDB','NASA/JPL Horizons',...(mode==='solar-system-context'?['NASA/JPL Horizons DE441']:[])],...common,styleSpecification:{width:1920,height:1080,plotCenter:[960,550],background:'#050708'},transformations:{coordinateTransform:'NONE — heliocentric ecliptic Cartesian AU',scaleTransform:'LINEAR',sampling:'NONE',smoothing:'NONE',synthetic:0,perViewRefit:false,geometryMutation:false},knownLimitations:[`The ${model.label} closed orbit is deterministically derived from the deployed SBDB osculating elements; it is not a long-horizon numerical ephemeris.`,'The current-position marker is a cached Horizons state at the declared epoch.',...(mode==='solar-system-context'?['Planet and dwarf-planet paths are reference orbits, not propagated trajectories.','Moon is excluded because its deployed state is Earth-centered.','Physical linear scale may visually compress inner orbits.']:[]),...(model.record.orbital_period_status==='ESTIMATED'?['The source orbital period is explicitly ESTIMATED and remains so in this product.']:[])],views:directions(count).map(complete),diagnostics:diagnostics().map(complete)};
}

export function renderCometFamilySvg(model,spec,view){
  const palette={sun:'#f3d76b',planet:'#8096a5',dwarf_planet:'#a99c81',comet:'#ee9658'};
  const paths=model.paths.map(path=>{const points=projectCoordinates(path.points,spec.cameraTarget,spec.scalePixelsPerAu,view);return `<polyline data-object-id="${escape(path.id)}" points="${points.map(p=>`${p.x.toFixed(6)},${p.y.toFixed(6)}`).join(' ')}" fill="none" stroke="${palette[path.kind]}" stroke-width="${path.kind==='comet'?2.3:path.kind==='planet'?1:.8}" stroke-opacity="${path.kind==='comet'?1:path.kind==='planet'?.55:.38}"/>`;}).join('');
  const objects=model.objects.map(item=>{const p=projectCoordinates([item.positionAu],spec.cameraTarget,spec.scalePixelsPerAu,view)[0],important=['sun',model.record.object_id,'jupiter','saturn','uranus','neptune','sbdb:20134340','sbdb:20136199'].includes(item.id),label=important?`<text x="${(p.x+7).toFixed(4)}" y="${(p.y-7).toFixed(4)}">${escape(item.name)}</text>`:'';return `<g data-object-id="${escape(item.id)}"><circle cx="${p.x.toFixed(6)}" cy="${p.y.toFixed(6)}" r="${item.id==='sun'?5:item.id===model.record.object_id?4:2.5}" fill="${palette[item.kind]||palette.planet}"/>${label}</g>`;}).join('');
  const bar=(model.mode==='orbit-only'?Math.max(1,Math.round(model.radius/5)):20)*spec.scalePixelsPerAu,title=escape(spec.title.toUpperCase());
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080"><metadata>${escape(JSON.stringify({productId:spec.productId,canonicalObjectId:spec.canonicalObjectId,view,geometrySha256:spec.geometrySha256}))}</metadata><rect width="1920" height="1080" fill="#050708"/><g>${paths}</g><g fill="#e7ebe7" font-family="monospace" font-size="14">${objects}<text x="50" y="48" font-size="29">${title}</text><text x="50" y="79">${view.role} ${view.viewId} | AZ ${view.azimuth.toFixed(2)} / ELEV ${view.pitch.toFixed(2)} deg</text><text x="50" y="107">HELIOCENTRIC ECLIPTIC J2000 | AU | ORTHOGRAPHIC | PHYSICAL LINEAR SCALE</text><text x="50" y="135">EPOCH ${escape(spec.epoch)} | REFERENCE ORBIT ≠ EPOCH STATE</text><text x="1430" y="48">ORANGE — ${escape(model.label.toUpperCase())}</text>${model.mode==='solar-system-context'?'<text x="1430" y="75">GRAY — 8 PLANET ORBITS</text><text x="1430" y="102">TAN — 5 DWARF-PLANET ORBITS</text>':''}<text x="50" y="978">SOURCE DATA — NASA/JPL HORIZONS + SBDB | GENERATED BY PCS — PLANETARY COMMON STATE</text><text x="50" y="1006">STUDIO — URANUS A STUDIO | NO SAMPLING / SMOOTHING / SYNTHETIC GEOMETRY</text><text x="50" y="1034">${escape(spec.canonicalObjectId)} | ${escape(spec.productId)} | HUMAN REVIEW PENDING</text></g><g stroke="#b9c7c3"><path d="M 1450 930 h ${bar.toFixed(6)} m -${bar.toFixed(6)} -5 v 10 m ${bar.toFixed(6)} -10 v 10"/></g></svg>`;
}
