// Read-only inventory: declared coverage, actual source IDs, and current catalog renderer admission.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';

const root=path.resolve(import.meta.dirname,'..'),obs=path.join(root,'PCS_OBSERVATORY');
const read=file=>fs.readFileSync(path.join(obs,file)),json=file=>JSON.parse(read(file));
const manifest=json('assets/deep-space/canonical-search/derived/manifest.json'),segments={},all=new Map();
for(const [id,descriptor]of Object.entries(manifest.segments)){
  const rows=(descriptor.shards||[descriptor]).flatMap(shard=>json(shard.path).records);
  segments[id]={records:rows.length,uniqueIds:new Set(rows.map(r=>r.pcsObjectId)).size};
  for(const row of rows)all.set(row.pcsObjectId,row);
}
const core=(manifest.segments.CORE_P0.shards||[manifest.segments.CORE_P0]).flatMap(s=>json(s.path).records);
const box={};vm.runInNewContext(read('canonical-catalog-layer.js').toString(),box);
const layer=box.PCSCanonicalCatalogLayer,catalogRows=[...core,...[...all.values()].filter(r=>r.sourceFamily==='COMPACT_TRANSIENT'&&r.objectClass==='SUPERNOVA_REMNANT')],prepared=layer.prepare(catalogRows,new Set(Object.keys(layer.GROUPS)));
const count=rows=>rows.reduce((out,r)=>(out[r.objectClass]=(out[r.objectClass]||0)+1,out),{});
const archive=json('assets/deep-space/cosmic-search-archive/manifest.json');
const archiveSources=Object.fromEntries(Object.entries(archive.sources).map(([id,s])=>[id,{declaredRows:s.count,shardRows:Object.values(s.shards).reduce((n,x)=>n+x.count,0),shards:Object.keys(s.shards).length}]));
const cart=json('scientific-cartography/output/demo-catalog-v1/registry.json'),missing=[];let cartRows=0;
for(const product of cart.products){
 const rows=json('scientific-cartography/'+product.files.JSON).records;cartRows+=rows.length;
 for(const row of rows)if(!all.has(row.id))missing.push({id:row.id,name:row.name,objectClass:product.objectClass});
}
const roman=json('assets/deep-space/roman/archive-manifest.json');
const files=['deep-space.js','canonical-object-search.js','canonical-catalog-layer.js','deep-space-routing.js','scientific-cartography/output/demo-catalog-v1/record-index.json'];
const report={schemaVersion:'pcs-deep-space-demo-audit-v1',auditedAt:'2026-11-16',integrationCommit:process.env.PCS_AUDIT_COMMIT||'UNSPECIFIED',
 canonical:{declared:manifest.canonicalObjectCount,actual:all.size,segments,countsByClass:count([...all.values()]),declaredCoverage:manifest.coverageByClass,note:'Manifest rendererPresent/focusCapable flags are declarations, not proof of current rendering or physical-focus eligibility.'},
 catalogRuntime:{skyMarkers:prepared.sky.length,additionalPhysicalMarkers:prepared.physical.length,physicalByClass:count(prepared.physical),missingAdmittedDistance:prepared.missingDistance,excludedDirections:catalogRows.filter(r=>layer.groupFor(r)&&!layer.validSky(r)).map(r=>({id:r.pcsObjectId,raDeg:r.raDeg,decDeg:r.decDeg,objectClass:r.objectClass})),coordinateLabel:read('canonical-catalog-layer.js').toString().includes('(ICRS/J2000)')?'Uniform ICRS/J2000 label present':'Inspect current code'},
 cosmicArchive:{sources:archiveSources,totalExactIdRows:Object.values(archiveSources).reduce((n,s)=>n+s.declaredRows,0),residentCanonicalRows:segments.COSMIC_WEB.records,note:'Archive and resident subsets overlap; never sum these as distinct objects. Exact-ID archive is not the entire SDSS survey or complete resident geometry.'},
 cartographyReturn:{frozenChartRows:cartRows,missingCanonicalRows:missing.length,missingByClass:count(missing),missing},
 romanSnapshot:{queriedAt:roman.discovery.queriedAt,recordCount:roman.discovery.recordCount,note:'Historical local discovery result only; does not establish present upstream availability.'},
 sha256:Object.fromEntries(files.map(file=>[file,crypto.createHash('sha256').update(read(file)).digest('hex')]))};
if(report.canonical.actual!==report.canonical.declared)throw Error('Canonical count differs from manifest');
for(const [name,s]of Object.entries(archiveSources))if(s.declaredRows!==s.shardRows)throw Error('Archive shard count mismatch: '+name);
const output=process.argv[2];if(output){fs.mkdirSync(path.dirname(path.resolve(output)),{recursive:true});fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify({canonical:all.size,skyMarkers:prepared.sky.length,physicalMarkers:prepared.physical.length,archiveExactIdRows:report.cosmicArchive.totalExactIdRows,returnMissing:missing.length,returnMissingByClass:report.cartographyReturn.missingByClass,output:output||null}));
