import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {sha} from './multiview-engine.mjs';
import {solarSystemContextModel,makeSolarSystemContextSpec,renderSolarSystemContextSvg} from './solar-system-context-engine.mjs';
import {toCsv} from './product-spec.mjs';
import {connect} from './cdp-client.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const out=resolve(process.env.SOLAR_CONTEXT_OUTPUT||resolve(here,'output/halley-solar-system-context-v1'));
const counts=(process.env.VIEW_COUNTS||'8,16,32,64').split(',').map(Number);
if(counts.some(count=>![8,16,32,64].includes(count)))throw Error('Release counts are 8, 16, 32, 64');
const product=JSON.parse(await readFile(resolve(here,'output/phase-1/halley-orbit-analysis-full.json')));
const registry=JSON.parse(await readFile(resolve(here,'output/phase-1/orbital-registries.json')));
const model=solarSystemContextModel(product,registry),before=JSON.stringify({paths:model.paths,objects:model.objects});
const version={commit:execFileSync('git',['rev-parse','HEAD'],{cwd:here,encoding:'utf8'}).trim(),engine:sha(Buffer.concat(await Promise.all(['multiview-engine.mjs','solar-system-context-engine.mjs','build-solar-system-context.mjs','cdp-client.mjs'].map(file=>readFile(resolve(here,file))))))};
const cdp=await connect(Number(process.env.CDP_PORT||18841));
const json=(file,value)=>writeFile(file,JSON.stringify(value,null,2)+'\n');
const wrap=svgs=>`<!doctype html><html><head><title>PCS Halley + Solar System Context</title><style>@page{size:20in 11.25in;margin:0}html,body{margin:0}svg{display:block;width:1920px;height:1080px;break-after:page}svg:last-child{break-after:auto}</style></head><body>${svgs.join('')}</body></html>`;
async function load(svgs){await cdp.send('Page.setDocumentContent',{frameId:(await cdp.send('Page.getFrameTree')).frameTree.frame.id,html:wrap(svgs)});await cdp.evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))');}
function stablePdf(bytes){return Buffer.from(bytes.toString('latin1').replace(/D:\d{14}(?:Z|\+00'00')/g,"D:20260912000000+00'00'").replace(/\/ID\s*\[\s*<([a-fA-F0-9]+)>\s*<([a-fA-F0-9]+)>\s*\]/g,s=>s.replace(/<([a-fA-F0-9]+)>/g,(_,id)=>`<${'0'.repeat(id.length)}>`)),'latin1');}

await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
await cdp.send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
const products=[];
try{
  for(const count of counts){
    const folder=resolve(out,String(count));await mkdir(resolve(folder,'views'),{recursive:true});await mkdir(resolve(folder,'diagnostics'),{recursive:true});
    const spec=makeSolarSystemContextSpec(product,registry,version,count);await json(resolve(folder,'spec.json'),spec);
    await json(resolve(folder,'scientific.json'),{schemaVersion:1,canonicalObjectId:spec.canonicalObjectId,canonicalName:spec.canonicalName,contextObjectIds:spec.contextObjectIds,epoch:spec.epoch,coordinateFrame:spec.coordinateFrame,units:spec.units,scaleMode:spec.scaleMode,paths:model.paths,objects:model.objects,geometrySha256:spec.geometrySha256,sourceGeometrySha256:spec.sourceGeometrySha256,sourceDatasets:spec.sourceDatasets,scientificFidelity:spec.scientificFidelity,knownLimitations:spec.knownLimitations,provenance:['Original source — NASA/JPL Horizons DE441 and SBDB','PCS ingestion / normalized Solar System registry','PCS Cartography / deterministic export','Studio — URANUS A STUDIO']});
    const rows=[];for(const path of model.paths)for(let i=0;i<path.points.length;i++){const [x,y,z]=path.points[i];rows.push({pcs_object_id:path.id,record_role:'REFERENCE_ORBIT_SAMPLE',sample_index:i,x_au:x,y_au:y,z_au:z,coordinate_frame:spec.coordinateFrame,epoch:spec.epoch});}for(const object of model.objects){const [x,y,z]=object.positionAu;rows.push({pcs_object_id:object.id,record_role:'EPOCH_STATE_POSITION',sample_index:'',x_au:x,y_au:y,z_au:z,coordinate_frame:spec.coordinateFrame,epoch:spec.epoch});}
    await writeFile(resolve(folder,'data.csv'),toCsv(['pcs_object_id','record_role','sample_index','x_au','y_au','z_au','coordinate_frame','epoch'],rows));
    const rendered=[],sequenceSvgs=[];
    for(const view of [...spec.views,...spec.diagnostics]){const dir=view.role==='SEQUENCE_VIEW'?'views':'diagnostics',stem=`${dir}/${view.viewId}`,svg=renderSolarSystemContextSvg(model,spec,view);await writeFile(resolve(folder,stem+'.svg'),svg);await load([svg]);const shot=await cdp.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});const png=Buffer.from(shot.data,'base64');await writeFile(resolve(folder,stem+'.png'),png);rendered.push({...view,svg:stem+'.svg',png:stem+'.png',renderChecksum:sha(png),svgChecksum:sha(svg)});if(view.role==='SEQUENCE_VIEW')sequenceSvgs.push(svg);}
    await load([renderSolarSystemContextSvg(model,spec,spec.diagnostics.at(-1)),...sequenceSvgs]);const pdf=await cdp.send('Page.printToPDF',{printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false,marginTop:0,marginBottom:0,marginLeft:0,marginRight:0});await writeFile(resolve(folder,'product.pdf'),stablePdf(Buffer.from(pdf.data,'base64')));
    const cols=count<=16?4:8;execFileSync('magick',['montage','-font','/System/Library/Fonts/SFNS.ttf','-label','',...spec.views.map(view=>resolve(folder,`views/${view.viewId}.png`)),'-tile',`${cols}x`,'-geometry','480x270+4+4','-background','#050708',resolve(folder,'contact-sheet.png')]);
    const viewManifest={...spec,views:rendered.filter(v=>v.role==='SEQUENCE_VIEW'),diagnostics:rendered.filter(v=>v.role==='DIAGNOSTIC_VIEW'),pdfPages:count+1,pdfCover:'Isometric metadata plate'};await json(resolve(folder,'view-manifest.json'),viewManifest);
    await json(resolve(folder,'provenance.json'),{canonicalObjectId:spec.canonicalObjectId,sourceDatasets:spec.sourceDatasets,sourceRecords:spec.sourceRecords,referenceFrame:spec.coordinateFrame,epoch:spec.epoch,geometrySha256:spec.geometrySha256,scientificFidelity:spec.scientificFidelity,transformations:spec.transformations,generatedBy:'PCS — Planetary Common State',studio:'URANUS A STUDIO',engine:version});
    const files=['spec.json','scientific.json','data.csv','product.pdf','contact-sheet.png','view-manifest.json','provenance.json',...rendered.flatMap(v=>[v.png,v.svg])],checksums={};for(const file of files){const bytes=await readFile(resolve(folder,file));checksums[file]={bytes:bytes.length,sha256:sha(bytes)};}await json(resolve(folder,'manifest.json'),{productId:spec.productId,canonicalObjectId:spec.canonicalObjectId,viewCount:count,contextObjectCount:spec.contextObjectCount,renderedObjectCount:spec.renderedObjectCount,referenceOrbitCount:spec.referenceOrbitCount,generatedAt:spec.generatedAt,PCSCommit:version.commit,outputFiles:files,checksums});products.push({viewCount:count,path:`${count}/view-manifest.json`,manifest:`${count}/manifest.json`});
    if(JSON.stringify({paths:model.paths,objects:model.objects})!==before)throw Error('Scientific geometry mutation');console.log(JSON.stringify({object:spec.canonicalObjectId,count,contextObjects:spec.contextObjectCount,referenceOrbits:spec.referenceOrbitCount,geometryUnchanged:true,synthetic:0}));
  }
  await json(resolve(out,'catalog.json'),{schemaVersion:1,canonicalObjectId:'sbdb:1000036',canonicalName:'1P/Halley',productCapability:'HALLEY_SOLAR_SYSTEM_CONTEXT',defaultViewCount:32,availableCounts:counts,products,contextObjectCount:14,renderedObjectCount:15,referenceOrbitCount:14,geometrySha256:model.geometrySha256,sourceGeometrySha256:model.sourceGeometrySha256,moonStatus:'EXCLUDED_FRAME_TRANSFORM_REQUIRED'});
}finally{await cdp.close();}
