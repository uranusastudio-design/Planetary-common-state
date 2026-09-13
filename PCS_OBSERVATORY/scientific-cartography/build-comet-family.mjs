import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {sha} from './multiview-engine.mjs';
import {PRIORITY_COMETS,capabilityGate,cometFamilyModel,makeCometFamilySpec,renderCometFamilySvg} from './comet-family-engine.mjs';
import {toCsv} from './product-spec.mjs';
import {connect} from './cdp-client.mjs';

const here=dirname(fileURLToPath(import.meta.url)),out=resolve(process.env.COMET_FAMILY_OUTPUT||resolve(here,'output/comet-family-v1'));
const counts=(process.env.VIEW_COUNTS||'8,16,32,64').split(',').map(Number),selected=(process.env.COMET_IDS||PRIORITY_COMETS.join(',')).split(',');
if(counts.some(count=>![8,16,32,64].includes(count)))throw Error('Release counts are 8, 16, 32, 64');
if(selected.some(id=>!PRIORITY_COMETS.includes(id)))throw Error('Unsupported priority comet ID');
const registry=JSON.parse(await readFile(resolve(here,'output/phase-1/orbital-registries.json'))),gates=selected.map(id=>capabilityGate(registry,id));
const blocked=gates.filter(gate=>gate.status!=='READY');if(blocked.length)throw Error(`Capability gate blocked: ${JSON.stringify(blocked)}`);
const version={commit:execFileSync('git',['rev-parse','HEAD'],{cwd:here,encoding:'utf8'}).trim(),engine:sha(Buffer.concat(await Promise.all(['multiview-engine.mjs','solar-system-context-engine.mjs','comet-family-engine.mjs','build-comet-family.mjs','cdp-client.mjs'].map(file=>readFile(resolve(here,file))))))};
const cdp=await connect(Number(process.env.CDP_PORT||18841)),json=(file,value)=>writeFile(file,JSON.stringify(value,null,2)+'\n');
const readJson=async file=>{try{return JSON.parse(await readFile(file));}catch{return null;}};
const wrap=(title,svgs)=>`<!doctype html><html><head><title>${title}</title><style>@page{size:20in 11.25in;margin:0}html,body{margin:0}svg{display:block;width:1920px;height:1080px;break-after:page}svg:last-child{break-after:auto}</style></head><body>${svgs.join('')}</body></html>`;
async function load(title,svgs){await cdp.send('Page.setDocumentContent',{frameId:(await cdp.send('Page.getFrameTree')).frameTree.frame.id,html:wrap(title,svgs)});await cdp.evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))');}
function stablePdf(bytes){return Buffer.from(bytes.toString('latin1').replace(/D:\d{14}(?:Z|\+00'00')/g,"D:20260913000000+00'00'").replace(/\/ID\s*\[\s*<([a-fA-F0-9]+)>\s*<([a-fA-F0-9]+)>\s*\]/g,s=>s.replace(/<([a-fA-F0-9]+)>/g,(_,id)=>`<${'0'.repeat(id.length)}>`)),'latin1');}

await mkdir(out,{recursive:true});await cdp.send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
const priorCatalog=await readJson(resolve(out,'catalog.json')),priorCapabilities=await readJson(resolve(out,'capability-matrix.json'));
const products=(priorCatalog?.products||[]).filter(product=>!selected.includes(product.canonicalObjectId));
try{
 for(const gate of gates){
  const cometRoot=resolve(out,gate.designation.replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'').toLowerCase());await rm(cometRoot,{recursive:true,force:true});
  for(const mode of ['orbit-only','solar-system-context']){
   const model=cometFamilyModel(registry,gate.objectId,mode),before=JSON.stringify({paths:model.paths,objects:model.objects});
   for(const count of counts){
    const folder=resolve(cometRoot,mode,String(count));await mkdir(resolve(folder,'views'),{recursive:true});await mkdir(resolve(folder,'diagnostics'),{recursive:true});
    const spec=makeCometFamilySpec(registry,gate.objectId,mode,version,count),sourceRecordSha256=sha(JSON.stringify(model.record));await json(resolve(folder,'spec.json'),spec);
    await json(resolve(folder,'scientific.json'),{schemaVersion:1,canonicalObjectId:spec.canonicalObjectId,canonicalName:spec.canonicalName,productType:spec.productType,epoch:spec.epoch,coordinateFrame:spec.coordinateFrame,units:spec.units,orbitalElements:spec.orbitalElements,currentPosition:spec.currentPosition,currentVelocity:spec.currentVelocity,paths:model.paths,objects:model.objects,geometrySha256:spec.geometrySha256,sourceRecordSha256,sourceDatasets:spec.sourceDatasets,scientificFidelity:spec.scientificFidelity,knownLimitations:spec.knownLimitations});
    const rows=[];for(const path of model.paths)for(let index=0;index<path.points.length;index++){const [x,y,z]=path.points[index];rows.push({pcs_object_id:path.id,record_role:'REFERENCE_ORBIT_SAMPLE',sample_index:index,x_au:x,y_au:y,z_au:z,coordinate_frame:spec.coordinateFrame,epoch:spec.epoch});}for(const object of model.objects){const [x,y,z]=object.positionAu;rows.push({pcs_object_id:object.id,record_role:'EPOCH_STATE_POSITION',sample_index:'',x_au:x,y_au:y,z_au:z,coordinate_frame:spec.coordinateFrame,epoch:spec.epoch});}
    await writeFile(resolve(folder,'data.csv'),toCsv(['pcs_object_id','record_role','sample_index','x_au','y_au','z_au','coordinate_frame','epoch'],rows));
    const rendered=[],sequenceSvgs=[];for(const view of [...spec.views,...spec.diagnostics]){const dir=view.role==='SEQUENCE_VIEW'?'views':'diagnostics',stem=`${dir}/${view.viewId}`,svg=renderCometFamilySvg(model,spec,view);await writeFile(resolve(folder,stem+'.svg'),svg);await load(spec.title,[svg]);const shot=await cdp.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});const png=Buffer.from(shot.data,'base64');await writeFile(resolve(folder,stem+'.png'),png);rendered.push({...view,svg:stem+'.svg',png:stem+'.png',renderChecksum:sha(png),svgChecksum:sha(svg)});if(view.role==='SEQUENCE_VIEW')sequenceSvgs.push(svg);}
    await load(spec.title,[renderCometFamilySvg(model,spec,spec.diagnostics.at(-1)),...sequenceSvgs]);const pdf=await cdp.send('Page.printToPDF',{printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false,marginTop:0,marginBottom:0,marginLeft:0,marginRight:0});await writeFile(resolve(folder,'product.pdf'),stablePdf(Buffer.from(pdf.data,'base64')));
    const cols=count<=16?4:8;execFileSync('magick',['montage','-font','/System/Library/Fonts/SFNS.ttf','-label','',...spec.views.map(view=>resolve(folder,`views/${view.viewId}.png`)),'-tile',`${cols}x`,'-geometry','480x270+4+4','-background','#050708',resolve(folder,'contact-sheet.png')]);
    const viewManifest={...spec,views:rendered.filter(view=>view.role==='SEQUENCE_VIEW'),diagnostics:rendered.filter(view=>view.role==='DIAGNOSTIC_VIEW'),pdfPages:count+1,pdfCover:'Isometric metadata plate'};await json(resolve(folder,'view-manifest.json'),viewManifest);
    await json(resolve(folder,'provenance.json'),{canonicalObjectId:spec.canonicalObjectId,canonicalName:spec.canonicalName,sourceDatasets:spec.sourceDatasets,sourceRecords:spec.sourceRecords,sourceVersion:spec.sourceVersion,sourceRecordSha256,referenceFrame:spec.coordinateFrame,epoch:spec.epoch,geometrySha256:spec.geometrySha256,scientificFidelity:spec.scientificFidelity,transformations:spec.transformations,generatedBy:{system:'PCS',fullName:'Planetary Common State',studio:'URANUS A STUDIO'},engine:version});
    const files=['spec.json','scientific.json','data.csv','product.pdf','contact-sheet.png','view-manifest.json','provenance.json',...rendered.flatMap(view=>[view.png,view.svg])],checksums={};for(const file of files){const bytes=await readFile(resolve(folder,file));checksums[file]={bytes:bytes.length,sha256:sha(bytes)};}await json(resolve(folder,'manifest.json'),{productId:spec.productId,productType:spec.productType,canonicalObjectId:spec.canonicalObjectId,canonicalName:spec.canonicalName,viewCount:count,orbitSampleCount:spec.orbitSampleCount,generatedAt:spec.generatedAt,PCSCommit:version.commit,sourceRecordSha256,outputFiles:files,checksums});
    products.push({canonicalObjectId:spec.canonicalObjectId,canonicalName:spec.canonicalName,designation:gate.designation,mode,viewCount:count,path:`${gate.designation.replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'').toLowerCase()}/${mode}/${count}/view-manifest.json`,manifest:`${gate.designation.replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'').toLowerCase()}/${mode}/${count}/manifest.json`});
    if(JSON.stringify({paths:model.paths,objects:model.objects})!==before)throw Error('Scientific geometry mutation');console.log(JSON.stringify({object:spec.canonicalObjectId,mode,count,geometryUnchanged:true,synthetic:0}));
   }
  }
 }
 const order=new Map(PRIORITY_COMETS.map((id,index)=>[id,index])),modeOrder=new Map([['orbit-only',0],['solar-system-context',1]]);
 const objects=[...(priorCapabilities?.objects||[]).filter(gate=>!selected.includes(gate.objectId)),...gates].sort((a,b)=>order.get(a.objectId)-order.get(b.objectId));
 products.sort((a,b)=>order.get(a.canonicalObjectId)-order.get(b.canonicalObjectId)||modeOrder.get(a.mode)-modeOrder.get(b.mode)||a.viewCount-b.viewCount);
 await json(resolve(out,'capability-matrix.json'),{schemaVersion:1,generatedAt:'2026-09-13T00:00:00Z',sourceRegistry:'../phase-1/orbital-registries.json',objects});
 await json(resolve(out,'catalog.json'),{schemaVersion:1,generatedAt:'2026-09-13T00:00:00Z',defaultViewCount:32,availableCounts:[...new Set(products.map(product=>product.viewCount))].sort((a,b)=>a-b),objects:objects.map(gate=>({canonicalObjectId:gate.objectId,canonicalName:gate.canonicalName,designation:gate.designation,status:gate.status})),products});
}finally{await cdp.close();}
