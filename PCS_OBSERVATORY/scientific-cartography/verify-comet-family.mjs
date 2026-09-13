import {readFile,readdir,stat} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {sha} from './multiview-engine.mjs';
import {PRIORITY_COMETS} from './comet-family-engine.mjs';

const here=dirname(fileURLToPath(import.meta.url)),root=resolve(process.env.COMET_FAMILY_OUTPUT||resolve(here,'output/comet-family-v1'));
const catalog=JSON.parse(await readFile(resolve(root,'catalog.json'))),matrix=JSON.parse(await readFile(resolve(root,'capability-matrix.json')));
const expectedCounts=[8,16,32,64],expectedModes=['orbit-only','solar-system-context'];
if(matrix.objects.length!==7||matrix.objects.some(item=>item.status!=='READY')||new Set(matrix.objects.map(item=>item.objectId)).size!==7)throw Error('Capability matrix incomplete');
if(JSON.stringify(matrix.objects.map(item=>item.objectId))!==JSON.stringify(PRIORITY_COMETS))throw Error('Canonical object order/identity mismatch');
if(catalog.products.length!==56)throw Error(`Expected 56 products; got ${catalog.products.length}`);
let artifactCount=2,totalBytes=0,maxArtifact={bytes:0,file:null};
for(const objectId of PRIORITY_COMETS){
 const objectProducts=catalog.products.filter(product=>product.canonicalObjectId===objectId);if(objectProducts.length!==8)throw Error(`${objectId}: expected 8 products`);
 for(const mode of expectedModes)for(const count of expectedCounts){
  const product=objectProducts.find(item=>item.mode===mode&&item.viewCount===count);if(!product)throw Error(`${objectId}/${mode}/${count}: missing catalog product`);
  const folder=dirname(resolve(root,product.manifest)),manifest=JSON.parse(await readFile(resolve(root,product.manifest))),views=JSON.parse(await readFile(resolve(root,product.path))),scientific=JSON.parse(await readFile(resolve(folder,'scientific.json')));
  if(manifest.canonicalObjectId!==objectId||views.canonicalObjectId!==objectId||scientific.canonicalObjectId!==objectId)throw Error(`${objectId}/${mode}/${count}: identity leak`);
  if(manifest.viewCount!==count||views.viewCount!==count||views.views.length!==count)throw Error(`${objectId}/${mode}/${count}: view count mismatch`);
  if(views.coordinateFrame!=='HELIOCENTRIC_ECLIPTIC_J2000'||views.units!=='AU'||views.transformations.synthetic!==0||views.transformations.perViewRefit!==false||views.transformations.geometryMutation!==false)throw Error(`${objectId}/${mode}/${count}: scientific invariant mismatch`);
  if(scientific.geometrySha256!==views.geometrySha256||scientific.paths.find(path=>path.id===objectId)?.points.length!==1081)throw Error(`${objectId}/${mode}/${count}: orbit geometry mismatch`);
  if(mode==='solar-system-context'&&(views.contextObjectCount!==14||views.referenceOrbitCount!==14||views.renderedObjectCount!==15||views.sourceRecords.includes('moon')))throw Error(`${objectId}/${mode}/${count}: context mismatch`);
  if(mode==='orbit-only'&&(views.referenceOrbitCount!==1||views.renderedObjectCount!==2))throw Error(`${objectId}/${mode}/${count}: orbit-only mismatch`);
  for(const required of ['product.pdf','contact-sheet.png','view-manifest.json','scientific.json','data.csv','provenance.json','spec.json','manifest.json'])if(!manifest.outputFiles.includes(required)&&required!=='manifest.json')throw Error(`${objectId}/${mode}/${count}: missing ${required}`);
  const pages=Number(execFileSync('pdfinfo',[resolve(folder,'product.pdf')],{encoding:'utf8'}).match(/^Pages:\s+(\d+)/m)?.[1]);if(pages!==count+1)throw Error(`${objectId}/${mode}/${count}: PDF pages ${pages}`);
  for(const file of manifest.outputFiles){const bytes=await readFile(resolve(folder,file)),info=manifest.checksums[file];if(!info||info.bytes!==bytes.length||info.sha256!==sha(bytes))throw Error(`${objectId}/${mode}/${count}: checksum ${file}`);artifactCount++;totalBytes+=bytes.length;if(bytes.length>maxArtifact.bytes)maxArtifact={bytes:bytes.length,file:resolve(folder,file)};}
 }
}
const haleBopp=catalog.products.find(item=>item.canonicalObjectId==='sbdb:1000132'&&item.viewCount===32&&item.mode==='orbit-only'),haleSpec=JSON.parse(await readFile(resolve(dirname(resolve(root,haleBopp.manifest)),'spec.json')));
if(haleSpec.orbitalElements.periodStatus!=='ESTIMATED'||!haleSpec.knownLimitations.some(text=>text.includes('ESTIMATED')))throw Error('Hale-Bopp estimated status lost');
if(maxArtifact.bytes>25*1024*1024)throw Error(`Pages limit exceeded: ${maxArtifact.file}`);
console.log(JSON.stringify({status:'PASS',objects:7,products:56,artifactCount,totalBytes,maxArtifact,formats:['PNG','SVG','PDF','JSON','CSV'],viewCounts:expectedCounts,syntheticGeometry:0}));
