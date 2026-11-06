import {createHash} from 'node:crypto';
import {directions,diagnostics,projectCoordinates} from './multiview-engine.mjs';

export const COSMIC_WEB_ID='pcs:survey-region:cosmic-web-context';
export const geometryHash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const allPoints=bundle=>[
 ...bundle.galaxies.map(row=>({id:`sdss-galaxy:${row[0]}`,kind:'galaxy',point:row[9],raDeg:row[1],decDeg:row[2],redshift:row[4],distanceMpcH:row[5],fidelity:'OBSERVED / CATALOG'})),
 ...bundle.groups.map(row=>({id:`sdss-group:${row[0]}`,kind:row[2]?'cluster':'group',point:row[11],raDeg:row[4],decDeg:row[5],redshift:row[3],distanceMpcH:row[10],richness:row[1],fidelity:'OBSERVATION-DERIVED'})),
 ...bundle.densityCells.map(row=>({id:`density:${row[0]}`,kind:'density',point:row[2],count:row[1],fidelity:'OBSERVATION-DERIVED'})),
 ...bundle.voids.map(row=>({id:`boss-void:${row[0]}`,kind:'void-center',point:row[13],raDeg:row[2],decDeg:row[3],redshift:row[4],effectiveRadiusMpcH:row[7],fidelity:'RECONSTRUCTED; CENTER MARKER IS REFERENCE CONTEXT'}))];
export function canonicalCosmicWebModel(bundle,query){
 const points=allPoints(bundle),filaments=bundle.filaments.map(row=>({id:`bisous:${row[0]}`,kind:'filament',points:row[5],lengthMpcH:row[2],fidelity:'RECONSTRUCTED'}));
 const coordinatePoints=[...points.map(x=>x.point),...filaments.flatMap(x=>x.points)],bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};for(const point of coordinatePoints)for(let i=0;i<3;i++){bounds.min[i]=Math.min(bounds.min[i],point[i]);bounds.max[i]=Math.max(bounds.max[i],point[i]);}
 const target=bounds.min.map((v,i)=>(v+bounds.max[i])/2);let radius=0;for(const point of coordinatePoints)radius=Math.max(radius,Math.hypot(...point.map((v,i)=>v-target[i])));
 if(JSON.stringify(query.immutableCounts)!==JSON.stringify(bundle.deployedCounts))throw Error('Immutable query count mismatch');
 return {points,filaments,bounds,target,radius,geometrySha256:geometryHash({points,filaments}),queryId:query.queryId};
}
export function geometryFor(model,type){
 if(type==='COSMIC_WEB_CATALOG_MAP')return {points:model.points.filter(x=>x.kind==='galaxy'||x.kind==='group'||x.kind==='cluster'),filaments:[]};
 if(type==='COSMIC_WEB_DENSITY_MAP')return {points:model.points.filter(x=>x.kind==='density'),filaments:[]};
 if(type==='COSMIC_WEB_FILAMENT_MAP'||type==='COSMIC_WEB_STRUCTURE_MAP')return {points:[],filaments:model.filaments};
 if(type==='COSMIC_WEB_VOID_MAP')return {points:model.points.filter(x=>x.kind==='void-center'),filaments:[]};
 if(type==='COSMIC_WEB_COMPOSITE_MAP')return {points:model.points,filaments:model.filaments};
 throw Error(`Unsupported product type: ${type}`);
}
export function makeCosmicWebSpec(model,bundle,query,type,viewCount,commit){
 const geometry=geometryFor(model,type),views=viewCount>1?directions(viewCount):diagnostics().filter(v=>v.viewId==='isometric'),half=model.radius*1.08,scale=820/(half*2);
 const common={cameraTarget:model.target,cameraDistance:model.radius*3,projection:'ORTHOGRAPHIC',physicalScale:'COSMIC_WEB',coordinateFrame:bundle.coordinateContract.renderFrame,units:bundle.coordinateContract.renderUnit,dataBounds:model.bounds,scalePixelsPerMpcH:scale,orthographicHalfHeightMpcH:half,sourceDataset:['Tempel et al. 2012 SDSS DR8 groups','Tempel et al. 2014 SDSS DR8 galaxies + Bisous filaments','Mao et al. 2017 BOSS DR12 ZOBOV voids'],sourceVersion:['VizieR J/A+A/540/A106','VizieR J/MNRAS/438/3465','VizieR J/ApJ/835/161'],PCS_SHA:commit};
 const complete=v=>({...v,...common,cameraPosition:model.target.map((x,i)=>x+v.direction[i]*common.cameraDistance)}),recordCount=geometry.points.length+geometry.filaments.length;
 return {schemaVersion:'pcs-cosmic-web-cartography-v1',productId:`pcs-cartography:cosmic-web:${type.toLowerCase()}:${viewCount>1?`sequence-${viewCount}`:'plate'}:v1`,canonicalObjectId:COSMIC_WEB_ID,querySnapshot:query.queryId,productType:type,productMode:viewCount>1?'SCIENTIFIC_VIEW_SEQUENCE':'SCIENTIFIC_PLATE',title:type.replaceAll('_',' '),generatedAt:'2026-09-20T00:00:00Z',viewCount,recordCount,filamentVertexCount:geometry.filaments.reduce((n,x)=>n+x.points.length,0),scientificFidelity:type==='COSMIC_WEB_CATALOG_MAP'?'OBSERVED / CATALOG + OBSERVATION-DERIVED':type==='COSMIC_WEB_DENSITY_MAP'?'OBSERVATION-DERIVED':type==='COSMIC_WEB_VOID_MAP'?'RECONSTRUCTED; MARKERS ARE REFERENCE CONTEXT':type==='COSMIC_WEB_FILAMENT_MAP'||type==='COSMIC_WEB_STRUCTURE_MAP'?'RECONSTRUCTED':'MIXED — PER-LAYER FIDELITY PRESERVED',geometrySha256:geometryHash(geometry),...common,transformations:{display:'ABSOLUTE LINEAR',sampling:'IMMUTABLE DEPLOYED LOD',perViewRefit:false,coordinateMutation:false,synthetic:0},surveyFootprint:bundle.coverage,knownLimitations:['SDSS/BOSS selection functions and masks remain visible; blank sky is not an observed void.','Density is a PCS 20 Mpc/h count aggregation, not a directly observed continuous field.','Void products show catalog centers and effective-radius metadata, not spherical physical boundaries.','No wall geometry is available.'],views:views.map(complete),diagnostics:diagnostics().map(complete)};
}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
export function renderCosmicWebSvg(model,spec,view){
 const geometry=geometryFor(model,spec.productType),project=p=>projectCoordinates([Array.isArray(p)?p:p.point],spec.cameraTarget,spec.scalePixelsPerMpcH,view)[0],colors={galaxy:'#d7d7cc',group:'#f1b75d',cluster:'#ff8b62',density:'#63a7ca','void-center':'#ad8bdd'};
 const lines=geometry.filaments.map(f=>`<polyline data-source-id="${esc(f.id)}" points="${f.points.map(p=>{const q=project(p);return `${q.x.toFixed(2)},${q.y.toFixed(2)}`}).join(' ')}"/>`).join('');
 const points=geometry.points.map(p=>{const q=project(p),r=p.kind==='galaxy'?.65:p.kind==='density'?Math.min(3,.65+Math.log10(1+(p.count||1))):p.kind==='void-center'?2.6:1.6;return `<circle data-source-id="${esc(p.id)}" cx="${q.x.toFixed(2)}" cy="${q.y.toFixed(2)}" r="${r.toFixed(2)}" fill="${colors[p.kind]}"/>`;}).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080"><metadata>${esc(JSON.stringify({productId:spec.productId,querySnapshot:spec.querySnapshot,geometrySha256:spec.geometrySha256,view}))}</metadata><rect width="1920" height="1080" fill="#050708"/><g fill-opacity=".54">${points}</g><g fill="none" stroke="#75e0c4" stroke-width=".65" stroke-opacity=".48">${lines}</g><g fill="#e8ece8" font-family="monospace"><text x="48" y="48" font-size="28">${esc(spec.title)}</text><text x="48" y="78" font-size="15">${view.viewId} · AZ ${view.azimuth.toFixed(2)} · ELEV ${view.pitch.toFixed(2)} · ${esc(spec.coordinateFrame)} · ${esc(spec.units)}</text><text x="48" y="104" font-size="15">${esc(spec.scientificFidelity)} · LINEAR PHYSICAL SCALE · SAME IMMUTABLE QUERY</text><text x="48" y="1012" font-size="14">SDSS DR8 / BOSS DR12 FOOTPRINT — BLANK REGIONS ARE NOT PHYSICAL VOIDS</text><text x="48" y="1038" font-size="14">NO PER-VIEW REFIT · NO SYNTHETIC GEOMETRY · PCS ${spec.PCS_SHA.slice(0,12)}</text></g></svg>`;
}
