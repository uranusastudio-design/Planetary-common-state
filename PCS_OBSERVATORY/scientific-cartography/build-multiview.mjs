import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {COUNTS,sha,sourceModel,makeSpec,renderSvg} from './multiview-engine.mjs';
import {toCsv} from './product-spec.mjs';
import {connect} from './cdp-client.mjs';
import {routeArtifact,deliveryStatus} from './artifact-delivery.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const out=resolve(process.env.MULTIVIEW_OUTPUT || resolve(here,'output/laniakea-multiview-v2'));
const counts=process.env.VIEW_COUNTS?process.env.VIEW_COUNTS.split(',').map(Number):COUNTS;
if(counts.some(c=>!COUNTS.includes(c))) throw Error('Invalid count');
const raw=await readFile(resolve(here,'../assets/deep-space/local-cosmic-web/laniakea-watershed-voxels.json'));
const data=JSON.parse(raw),model=sourceModel(data),original=JSON.stringify(model.coordinates);
const version={commit:execFileSync('git',['rev-parse','HEAD'],{cwd:here,encoding:'utf8'}).trim(),
  engine:sha(Buffer.concat(await Promise.all(['multiview-engine.mjs','build-multiview.mjs','cdp-client.mjs'].map(f=>readFile(resolve(here,f))))))};
const cdp=await connect(Number(process.env.CDP_PORT||18841));
const json=async(file,value)=>writeFile(file,JSON.stringify(value,null,2)+'\n');
const wrap=svgs=>`<!doctype html><html><head><title>PCS CF4 Laniakea Scientific View Sequence</title><style>@page{size:20in 11.25in;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0}svg{display:block;width:1920px;height:1080px;break-after:page}svg:last-child{break-after:auto}</style></head><body>${svgs.join('')}</body></html>`;
async function load(svgs){await cdp.send('Page.setDocumentContent',{frameId:(await cdp.send('Page.getFrameTree')).frameTree.frame.id,html:wrap(svgs)});await cdp.evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))');}
function stablePdf(bytes){
  const text=bytes.toString('latin1').replace(/D:\d{14}(?:Z|\+00'00')/g,s=>s.length===16?'D:20260909000000Z':"D:20260909000000+00'00'")
    .replace(/\/ID\s*\[\s*<([a-fA-F0-9]+)>\s*<([a-fA-F0-9]+)>\s*\]/g,s=>s.replace(/<([a-fA-F0-9]+)>/g,(_,id)=>`<${'0'.repeat(id.length)}>`));
  return Buffer.from(text,'latin1');
}
await mkdir(out,{recursive:true});
await cdp.send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
const products=[];
try {
  for(const count of counts){
    const folder=resolve(out,String(count));await mkdir(resolve(folder,'views'),{recursive:true});await mkdir(resolve(folder,'diagnostics'),{recursive:true});
    const existing=await readdir(folder);
    if(existing.some(f=>!['views','diagnostics','spec.json','provenance.json','data.csv','product.pdf','contact-sheet.png','view-manifest.json','manifest.json','delivery-manifest.json'].includes(f)))throw Error('Unexpected output content; refusing overwrite');
    const spec=makeSpec(data,sha(raw),version,count);
    // Numerical source/spec precedes all graphical derivatives. No source asset is modified.
    await json(resolve(folder,'spec.json'),spec);
    await json(resolve(folder,'provenance.json'),{canonicalObjectId:spec.canonicalObjectId,sourceAsset:spec.sourceAsset,sourceSha256:sha(raw),source:data.source,grid:data.grid,geometrySha256:model.geometrySha256,acceptance:spec.acceptance,transformations:spec.transformations,engine:version,tools:{chrome:(await cdp.send('Browser.getVersion')).product,magick:execFileSync('magick',['-version'],{encoding:'utf8'}).split('\n')[0]}});
    await writeFile(resolve(folder,'data.csv'),toCsv(['source_i','source_j','source_k','sgx_mpc_h','sgy_mpc_h','sgz_mpc_h','basin_label'],data.voxels.map(v=>({source_i:v.index[0],source_j:v.index[1],source_k:v.index[2],sgx_mpc_h:v.supergalacticHinvMpc[0],sgy_mpc_h:v.supergalacticHinvMpc[1],sgz_mpc_h:v.supergalacticHinvMpc[2],basin_label:1}))));
    const svgs=[],rendered=[];
    for(const view of [...spec.views,...spec.diagnostics]){
      const dir=view.role==='SEQUENCE_VIEW'?'views':'diagnostics',stem=`${dir}/${view.viewId}`;
      const svg=renderSvg(model,spec,view);await writeFile(resolve(folder,stem+'.svg'),svg);await load([svg]);
      const capture=await cdp.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
      const png=Buffer.from(capture.data,'base64');await writeFile(resolve(folder,stem+'.png'),png);
      rendered.push({...view,svg:stem+'.svg',png:stem+'.png',renderChecksum:sha(png),svgChecksum:sha(svg)});
      if(view.role==='SEQUENCE_VIEW')svgs.push(svg);
    }
    const cover=renderSvg(model,spec,spec.diagnostics.at(-1));
    await load([cover,...svgs]);
    const pdf=await cdp.send('Page.printToPDF',{printBackground:true,preferCSSPageSize:true,generateTaggedPDF:false,displayHeaderFooter:false,marginTop:0,marginBottom:0,marginLeft:0,marginRight:0});
    await writeFile(resolve(folder,'product.pdf'),stablePdf(Buffer.from(pdf.data,'base64')));
    const cols=count===8?4:count<=16?4:8;
    execFileSync('magick',['montage','-font','/System/Library/Fonts/SFNS.ttf','-label','',...spec.views.map(v=>resolve(folder,`views/${v.viewId}.png`)),'-tile',`${cols}x`,'-geometry','480x270+4+4','-background','#050708',resolve(folder,'contact-sheet.png')]);
    const viewManifest={...spec,views:rendered.filter(v=>v.role==='SEQUENCE_VIEW'),diagnostics:rendered.filter(v=>v.role==='DIAGNOSTIC_VIEW'),pdfPages:count+1,pdfCover:'Isometric metadata plate',sequenceViews:count,diagnosticViews:7};
    await json(resolve(folder,'view-manifest.json'),viewManifest);
    const files=['spec.json','provenance.json','data.csv','product.pdf','contact-sheet.png','view-manifest.json',...rendered.flatMap(v=>[v.png,v.svg])];
    const checksums={};for(const file of files){const bytes=await readFile(resolve(folder,file));checksums[file]={bytes:bytes.length,sha256:sha(bytes)};}
    await json(resolve(folder,'manifest.json'),{productId:spec.productId,viewCount:count,voxelCount:4079,generatedAt:spec.generatedAt,PCSCommit:version.commit,engineSha256:version.engine,acceptance:spec.acceptance,outputFiles:files,checksums});
    const manifestBytes=await readFile(resolve(folder,'manifest.json'));
    const deliveryFiles=[...files,'manifest.json'];
    const deliveryChecksums={...checksums,'manifest.json':{bytes:manifestBytes.length,sha256:sha(manifestBytes)}};
    const sourceDatasets=[spec.sourceDataset];
    const artifacts=deliveryFiles.map(file=>routeArtifact({productId:spec.productId,filePath:file,fileType:file.endsWith('.pdf')?'application/pdf':file.endsWith('.svg')?'image/svg+xml':file.endsWith('.png')?'image/png':file.endsWith('.csv')?'text/csv':'application/json',sizeBytes:deliveryChecksums[file].bytes,sha256:deliveryChecksums[file].sha256,generatedAt:spec.generatedAt,PCSVersion:version.commit,sourceDatasets,scientificFidelity:spec.scientificFidelity,viewCount:count,pagesBaseUrl:process.env.PAGES_PUBLIC_BASE_URL,r2BaseUrl:process.env.R2_PUBLIC_BASE_URL||null}));
    await json(resolve(folder,'delivery-manifest.json'),{schemaVersion:'pcs-artifact-delivery-v1',productId:spec.productId,status:deliveryStatus(artifacts),storageLocationAffectsScientificIdentity:false,artifacts});
    products.push({viewCount:count,path:`${count}/view-manifest.json`,manifest:`${count}/manifest.json`,deliveryManifest:`${count}/delivery-manifest.json`,outputFiles:files.length+2});
    console.log(JSON.stringify({count,files:files.length+1,pdfPages:count+1,sourceUnchanged:JSON.stringify(model.coordinates)===original}));
  }
  const catalogProducts=[];
  for(const count of COUNTS){
    try {
      const manifest=JSON.parse(await readFile(resolve(out,String(count),'manifest.json'),'utf8'));
      const delivery=JSON.parse(await readFile(resolve(out,String(count),'delivery-manifest.json'),'utf8'));
      if(manifest.viewCount!==count||delivery.productId!==manifest.productId)throw Error(`Invalid product metadata for ${count} views`);
      catalogProducts.push({viewCount:count,path:`${count}/view-manifest.json`,manifest:`${count}/manifest.json`,deliveryManifest:`${count}/delivery-manifest.json`,outputFiles:manifest.outputFiles.length+2});
    } catch(error) {
      if(counts.includes(count))throw error;
    }
  }
  await json(resolve(out,'catalog.json'),{schemaVersion:2,canonicalObjectId:'pcs:watershed:laniakea',defaultViewCount:32,availableCounts:catalogProducts.map(product=>product.viewCount),publicCounts:COUNTS,products:catalogProducts,sourceSha256:sha(raw),engineSha256:version.engine});
}finally{await cdp.close();}
