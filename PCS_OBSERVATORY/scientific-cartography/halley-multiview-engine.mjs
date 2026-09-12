import {sha,directions,diagnostics,projectCoordinates} from './multiview-engine.mjs';

const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const finite3=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);

export function halleyModel(product,registry) {
  if(product.objectId!=='sbdb:1000036'||product.object!=='1P/Halley')throw Error('Halley canonical identity mismatch');
  const record=registry.comets.find(item=>item.object_id==='sbdb:1000036');
  if(!record)throw Error('Halley registry record missing');
  const paths=product.paths.map(path=>({id:path.id,kind:path.kind,points:path.points.map(point=>Object.freeze([...point]))}));
  if(paths.some(path=>path.points.some(point=>!finite3(point))))throw Error('Invalid orbit coordinate');
  const halley=paths.find(path=>path.id==='sbdb:1000036');
  if(!halley||halley.points.length!==1081)throw Error('Halley 3D orbit samples missing');
  if(Math.max(...halley.points.map(point=>Math.abs(point[2])))===0)throw Error('Halley orbit is not 3D');
  const objects=product.objects.map(item=>({...item,positionAu:Object.freeze([...item.positionAu])}));
  const coordinates=paths.flatMap(path=>path.points);
  const bounds={min:[0,1,2].map(i=>Math.min(...coordinates.map(p=>p[i]))),max:[0,1,2].map(i=>Math.max(...coordinates.map(p=>p[i])))};
  const target=[0,1,2].map(i=>(bounds.min[i]+bounds.max[i])/2);
  const radius=Math.max(...coordinates.map(p=>Math.hypot(...p.map((v,i)=>v-target[i]))));
  const geometry={paths:paths.map(path=>({id:path.id,kind:path.kind,points:path.points})),objects:objects.map(item=>({id:item.id,kind:item.kind,positionAu:item.positionAu}))};
  return Object.freeze({record,paths:Object.freeze(paths),objects:Object.freeze(objects),bounds,target,radius,geometrySha256:sha(JSON.stringify(geometry)),sourceGeometrySha256:product.scientificGeometryHash});
}

export function makeHalleySpec(product,registry,version,count) {
  const model=halleyModel(product,registry),halfHeight=model.radius*1.16,scale=760/(2*halfHeight);
  const common={cameraTarget:model.target,cameraDistance:model.radius*3,projection:'ORTHOGRAPHIC',physicalScale:'SOLAR_SYSTEM',
    coordinateFrame:product.coordinateFrame,units:'AU',dataBounds:model.bounds,scalePixelsPerAu:scale,orthographicHalfHeightAu:halfHeight,
    geometrySha256:model.geometrySha256,sourceGeometrySha256:model.sourceGeometrySha256,sourceDataset:'NASA/JPL SBDB + Horizons',
    sourceVersion:model.record.source_timestamp,sourceVersions:product.sourceVersions,scientificFidelity:'MODEL-DERIVED OSCULATING ORBIT + OBSERVATION-DERIVED CURRENT STATE',PCS_SHA:version.commit};
  const complete=view=>({...view,...common,cameraPosition:model.target.map((value,i)=>value+view.direction[i]*common.cameraDistance)});
  return {schemaVersion:'pcs-multiview-v2',productId:`pcs-cartography:halley:sequence-${count}:v1`,productType:'MULTI_VIEW_SEQUENCE',
    productMode:'SCIENTIFIC_VIEW_SEQUENCE',canonicalObjectId:'sbdb:1000036',canonicalName:'1P/Halley',title:'1P/Halley orbit',
    generatedAt:'2026-09-12T00:00:00Z',PCSCommit:version.commit,engineSha256:version.engine,viewCount:count,orbitSampleCount:1081,
    epoch:product.epoch,orbitalElements:{semiMajorAxis:model.record.semi_major_axis,eccentricity:model.record.eccentricity,inclination:model.record.inclination,
      longitudeAscendingNode:model.record.longitude_ascending_node,argumentPeriapsis:model.record.argument_periapsis,meanAnomaly:model.record.mean_anomaly,
      perihelion:model.record.perihelion,aphelion:model.record.aphelion,period:model.record.orbital_period,perihelionEpochJdTdb:model.record.perihelion_date_jd_tdb,
      uncertainty:model.record.uncertainty},currentPosition:model.record.current_position,currentVelocity:model.record.current_velocity,
    sourceRecords:['sbdb:1000036'],sourceDatasets:['NASA/JPL SBDB','NASA/JPL Horizons'],referenceFrame:model.record.reference_frame,
    ...common,styleSpecification:{width:1920,height:1080,plotCenter:[960,550],background:'#050708'},
    transformations:{sampling:'NONE',smoothing:'NONE',interpolation:'NONE',synthetic:0,perViewRefit:false,geometryMutation:false},
    knownLimitations:['The full closed orbit is deterministically derived from the deployed SBDB osculating elements; it is not a long-horizon numerical ephemeris.',
      'The current-position marker is a cached Horizons state at the declared epoch.','Planetary orbit paths are reference context from the accepted Phase 1 product.'],
    views:directions(count).map(complete),diagnostics:diagnostics().map(complete)};
}

export function projectHalleyPath(path,spec,view) {
  return projectCoordinates(path.points,spec.cameraTarget,spec.scalePixelsPerAu,view);
}

export function renderHalleySvg(model,spec,view) {
  const palette={sun:'#f3d76b',planet:'#8298a8',earth:'#5aa7d8',halley:'#ee9658'};
  const paths=model.paths.map(path=>({path,projected:projectHalleyPath(path,spec,view)}));
  const pathMarkup=paths.map(({path,projected})=>`<polyline data-object-id="${escape(path.id)}" points="${projected.map(p=>`${p.x.toFixed(6)},${p.y.toFixed(6)}`).join(' ')}" fill="none" stroke="${palette[path.kind]||palette.planet}" stroke-width="${path.kind==='halley'?2.4:1}" ${path.kind==='halley'?'':'stroke-opacity=".55"'}/>`).join('');
  const objectMarkup=model.objects.map(item=>{const p=projectCoordinates([item.positionAu],spec.cameraTarget,spec.scalePixelsPerAu,view)[0],label=['sun','sbdb:1000036'].includes(item.id)?`<text x="${(p.x+8).toFixed(6)}" y="${(p.y-7).toFixed(6)}">${escape(item.name||item.label||item.id)}</text>`:'';return `<g data-object-id="${escape(item.id)}"><circle cx="${p.x.toFixed(6)}" cy="${p.y.toFixed(6)}" r="${item.kind==='sun'?5:3}" fill="${palette[item.kind]||palette.planet}"/>${label}</g>`;}).join('');
  const bar=10*spec.scalePixelsPerAu;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080"><metadata>${escape(JSON.stringify({productId:spec.productId,canonicalObjectId:spec.canonicalObjectId,view,geometrySha256:spec.geometrySha256}))}</metadata><rect width="1920" height="1080" fill="#050708"/><g fill="none">${pathMarkup}</g><g fill="#e7ebe7" font-family="monospace" font-size="15">${objectMarkup}<text x="50" y="48" font-size="30">1P/HALLEY — SCIENTIFIC VIEW SEQUENCE</text><text x="50" y="80">${view.role} ${view.viewId} | AZ ${view.azimuth.toFixed(2)} / ELEV ${view.pitch.toFixed(2)} deg</text><text x="50" y="108">${escape(spec.coordinateFrame)} | AU | ORTHOGRAPHIC | EPOCH ${escape(spec.epoch)}</text><text x="1500" y="48">ORANGE — HALLEY ORBIT</text><text x="1500" y="76">GRAY — MERCURY–JUPITER REFERENCE ORBITS</text><text x="50" y="978">SBDB OSCULATING ELEMENT ORBIT · MODEL-DERIVED | CURRENT STATE · HORIZONS OBSERVATION-DERIVED</text><text x="50" y="1006">NO SAMPLING / SMOOTHING / SYNTHETIC GEOMETRY · FIXED TARGET / BOUNDS / SCALE</text><text x="50" y="1034">${escape(spec.productId)} | PCS ${escape(spec.PCS_SHA.slice(0,12))} | HUMAN REVIEW PENDING</text><text x="1450" y="916">10 AU</text></g><g stroke="#b9c7c3"><path d="M 1450 930 h ${bar.toFixed(6)} m -${bar.toFixed(6)} -5 v 10 m ${bar.toFixed(6)} -10 v 10"/></g></svg>`;
}
