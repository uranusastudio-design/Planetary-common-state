import {readFile,writeFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {artifactSha256,PAGES_ASSET_LIMIT_BYTES,deliveryStatus} from './artifact-delivery.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const root=resolve(process.env.MULTIVIEW_OUTPUT||resolve(here,'output/laniakea-multiview-v2'));
const upload=process.argv.includes('--upload-r2');
const verifyPublic=process.argv.includes('--verify-public');
const r2Bucket=process.env.R2_BUCKET||null;
const reports=[];
let uploadedR2Artifacts=0;

async function verifyUrl(item){
  const response=await fetch(item.publicUrl,{cache:'no-store'});
  if(!response.ok)throw Error(`${item.publicUrl}: HTTP ${response.status}`);
  const contentType=response.headers.get('content-type')?.split(';')[0];
  if(contentType!==item.fileType)throw Error(`${item.filePath}: expected ${item.fileType}, received ${contentType}`);
  const bytes=Buffer.from(await response.arrayBuffer());
  if(bytes.length!==item.sizeBytes||artifactSha256(bytes)!==item.sha256)throw Error(`${item.filePath}: production checksum/size mismatch`);
}

const catalog=JSON.parse(await readFile(resolve(root,'catalog.json')));
for(const product of catalog.products){
  const folder=resolve(root,String(product.viewCount));
  const manifest=JSON.parse(await readFile(resolve(folder,'delivery-manifest.json')));
  const uploadedBeforeProduct=uploadedR2Artifacts;
  const computedStatus=deliveryStatus(manifest.artifacts);
  if(computedStatus!==manifest.status)throw Error(`${product.viewCount}: stale delivery status`);
  for(const item of manifest.artifacts){
    const bytes=await readFile(resolve(folder,item.filePath));
    if(bytes.length!==item.sizeBytes||artifactSha256(bytes)!==item.sha256)throw Error(`${product.viewCount}/${item.filePath}: local checksum/size mismatch`);
    if(item.storageBackend==='PAGES'&&item.sizeBytes>PAGES_ASSET_LIMIT_BYTES)throw Error(`PAGES_LIMIT_VIOLATION: ${product.viewCount}/${item.filePath}`);
    if(item.storageBackend==='R2'){
      if(!item.publicUrl)throw Error(`ROUTE_TO_R2_REQUIRED: ${product.viewCount}/${item.filePath}`);
      if(upload){
        if(!r2Bucket)throw Error('R2_BUCKET is required for --upload-r2');
        execFileSync(resolve(here,'../../cloudflare/node_modules/.bin/wrangler'),['r2','object','put',`${r2Bucket}/${item.objectKey}`,`--file=${resolve(folder,item.filePath)}`,`--content-type=${item.fileType}`,'--remote'],{stdio:'inherit'});
        // An R2 upload is not a completed release until its public object is
        // byte-for-byte reachable. Pages artifacts are verified after Pages deploy.
        await verifyUrl(item);
        uploadedR2Artifacts++;
      }
    }
    if(verifyPublic&&!(upload&&item.storageBackend==='R2'))await verifyUrl(item);
  }
  reports.push({viewCount:product.viewCount,status:manifest.status,pagesArtifacts:manifest.artifacts.filter(x=>x.storageBackend==='PAGES').length,r2Artifacts:manifest.artifacts.filter(x=>x.storageBackend==='R2').length,publicVerified:verifyPublic,r2UploadVerified:uploadedR2Artifacts>uploadedBeforeProduct});
}

const result={status:'PASS',mode:upload?(verifyPublic?'R2_UPLOAD_AND_FULL_PUBLIC_VERIFY':'R2_UPLOAD_AND_R2_PUBLIC_VERIFY'):verifyPublic?'FULL_PUBLIC_VERIFY':'PLAN_ONLY',pagesAssetLimitBytes:PAGES_ASSET_LIMIT_BYTES,uploadedR2Artifacts,products:reports};
if(process.env.RELEASE_REPORT)await writeFile(resolve(process.env.RELEASE_REPORT),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
