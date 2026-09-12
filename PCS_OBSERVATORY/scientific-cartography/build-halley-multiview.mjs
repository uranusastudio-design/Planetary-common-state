import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {sha} from './multiview-engine.mjs';
import {halleyModel,makeHalleySpec,renderHalleySvg} from './halley-multiview-engine.mjs';
import {toCsv} from './product-spec.mjs';
import {connect} from './cdp-client.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const out=resolve(process.env.HALLEY_MULTIVIEW_OUTPUT||resolve(here,'output/halley-multiview-v1'));
const counts=(process.env.VIEW_COUNTS||'8,16,32,64').split(',').map(Number);
if(counts.some(count=>![8,16,32,64].includes(count)))throw Error('Halley release counts are 8, 16, 32, 64');
const product=JSON.parse(await readFile(resolve(here,'output/phase-1/halley-orbit-analysis-full.json')));
const registry=JSON.parse(await readFile(resolve(here,'output/phase-1/orbital-registries.json')));
const model=halleyModel(product,registry),before=JSON.stringify({paths:model.paths,objects:model.objects});
const version={commit:execFileSync('git',['rev-parse','HEAD'],{cwd:here,encoding:'utf8'}).trim(),engine:sha(Buffer.concat(await Promise.all(['multiview-engine.mjs','halley-multiview-engine.mjs','build-halley-multiview.mjs','cdp-client.mjs'].map(file=>readFile(resolve(here,file))))))};
const cdp=await connect(Number(process.env.CDP_PORT||18841));
const json=(file,value)=>writeFile(file,JSON.stringify(value,null,2)+'\n');
const wrap=svgs=>`<!doctype html><html><head><title>PCS 1P/Halley Scientific View Sequence</title><style>@page{size:20in 11.25in;margin:0}html,body{margin:0}svg{display:block;width:1920px;height:1080px;break-after:page}svg:last-child{break-after:auto}</style></head><body>${svgs.join('')}</body></html>`;
async function load(svgs){await cdp.send('Page.setDocumentContent',{frameId:(await cdp.send('Page.getFrameTree')).frameTree.frame.id,html:wrap(svgs)});await cdp.evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))');}
function stablePdf(bytes){return Buffer.from(bytes.toString('latin1').replace(/D:\d{14}(?:Z|\+00'00')/g,"D:20260912000000+00'00'").replace(/\/ID\s*\[\s*<([a-fA-F0-9]+)>\s*<([a-fA-F0-9]+)>\s*\]/g,s=>s.replace(/<([a-fA-F0-9]+)>/g,(_,id)=>`<${'0'.repeat(id.length)}>`)),'latin1');}

await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
await cdp.send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
const products=[];
try{
  for(const count of counts){
    const folder=resolve(out,String(count));await mkdir(resolve(folder,'views'),{recursive:true});await mkdir(resolve(folder,'diagnostics'),{recursive:true});
    const spec=makeHalleySpec(product,registry,version,count);await json(resolve(folder,'spec.json'),spec);
    await json(resolve(folder,'scientific.json'),{schemaVersion:1,canonicalObjectId:spec.canonicalObjectId,canonicalName:spec.canonicalName,epoch:spec.epoch,coordinateFrame:spec.coordinateFrame,units:spec.units,orbitalElements:spec.orbitalElements,currentPosition:spec.currentPosition,currentVelocity:spec.currentVelocity,paths:model.paths,objects:model.objects,geometrySha256:spec.geometrySha256,sourceGeometrySha256:spec.sourceGeometrySha256,sourceDatasets:spec.sourceDatasets,scientificFidelity:spec.scientificFidelity,provenance:['PCS Phase 1 normalized Solar System registry','NASA/JPL SBDB orbit solution 75','NASA/JPL Horizons cached vectors']});
    const rows=[];for(const path of model.paths)for(let i=0;i<path.points.length;i++){const [x,y,z]=path.points[i];rows.push({pcs_object_id:path.id,object_kind:path.kind,sample_index:i,x_au:x,y_au:y,z_au:z,coordinate_frame:spec.coordinateFrame,epoch:spec.epoch});}
    await writeFile(resolve(folder,'data.csv'),toCsv(['pcs_object_id','object_kind','sample_index','x_au','y_au','z_au','coordinate_frame','epoch'],rows));
    const rendered=[],sequenceSvgs=[];
    for(const view of [...spec.views,...spec.diagnostics]){const dir=view.role==='SEQUENCE_VIEW'?'views':'diagnostics',stem=`${dir}/${view.viewId}`,svg=renderHalleySvg(model,spec,view);await writeFile(resolve(folder,stem+'.svg'),svg);await load([svg]);const shot=await cdp.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});const png=Buffer.from(shot.data,'base64');await writeFile(resolve(folder,stem+'.png'),png);rendered.push({...view,svg:stem+'.svg',png:stem+'.png',renderChecksum:sha(png),svgChecksum:sha(svg)});if(view.role==='SEQUENCE_VIEW')sequenceSvgs.push(svg);}
    await load([renderHalleySvg(model,spec,spec.diagnostics.at(-1)),...sequenceSvgs]);const pdf=await cdp.send('Page.printToPDF',{printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false,marginTop:0,marginBottom:0,marginLeft:0,marginRight:0});await writeFile(resolve(folder,'product.pdf'),stablePdf(Buffer.from(pdf.data,'base64')));
    const cols=count===8?4:count===16?4:8;execFileSync('magick',['montage','-font','/System/Library/Fonts/SFNS.ttf','-label','',...spec.views.map(view=>resolve(folder,`views/${view.viewId}.png`)),'-tile',`${cols}x`,'-geometry','480x270+4+4','-background','#050708',resolve(folder,'contact-sheet.png')]);
    const viewManifest={...spec,views:rendered.filter(view=>view.role==='SEQUENCE_VIEW'),diagnostics:rendered.filter(view=>view.role==='DIAGNOSTIC_VIEW'),pdfPages:count+1,pdfCover:'Isometric metadata plate'};await json(resolve(folder,'view-manifest.json'),viewManifest);
    await json(resolve(folder,'provenance.json'),{canonicalObjectId:spec.canonicalObjectId,sourceDatasets:spec.sourceDatasets,sourceRecords:spec.sourceRecords,sourceVersion:spec.sourceVersion,referenceFrame:spec.referenceFrame,geometrySha256:spec.geometrySha256,sourceGeometrySha256:spec.sourceGeometrySha256,scientificFidelity:spec.scientificFidelity,transformations:spec.transformations,engine:version});
    const files=['spec.json','scientific.json','data.csv','product.pdf','contact-sheet.png','view-manifest.json','provenance.json',...rendered.flatMap(view=>[view.png,view.svg])],checksums={};for(const file of files){const bytes=await readFile(resolve(folder,file));checksums[file]={bytes:bytes.length,sha256:sha(bytes)};}await json(resolve(folder,'manifest.json'),{productId:spec.productId,canonicalObjectId:spec.canonicalObjectId,viewCount:count,orbitSampleCount:1081,generatedAt:spec.generatedAt,PCSCommit:version.commit,outputFiles:files,checksums});products.push({viewCount:count,path:`${count}/view-manifest.json`,manifest:`${count}/manifest.json`});
    if(JSON.stringify({paths:model.paths,objects:model.objects})!==before)throw Error('Scientific geometry mutation');console.log(JSON.stringify({object:spec.canonicalObjectId,count,geometryUnchanged:true,synthetic:0}));
  }
  await json(resolve(out,'catalog.json'),{schemaVersion:1,canonicalObjectId:'sbdb:1000036',canonicalName:'1P/Halley',defaultViewCount:32,availableCounts:counts,products,geometrySha256:model.geometrySha256,sourceGeometrySha256:model.sourceGeometrySha256});
}finally{await cdp.close();}
