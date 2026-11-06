import {readFile,stat} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {COUNTS} from './multiview-engine.mjs';
import {artifactSha256,PAGES_ASSET_LIMIT_BYTES,deliveryStatus} from './artifact-delivery.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const root=resolve(process.env.MULTIVIEW_OUTPUT||resolve(here,'output/laniakea-multiview-v2'));
const counts=process.env.VIEW_COUNTS?process.env.VIEW_COUNTS.split(',').map(Number):COUNTS;
const results=[];
for(const count of counts){
  const folder=resolve(root,String(count));
  const delivery=JSON.parse(await readFile(resolve(folder,'delivery-manifest.json')));
  assert.equal(delivery.status,deliveryStatus(delivery.artifacts));
  for(const item of delivery.artifacts){
    const file=resolve(folder,item.filePath),bytes=await readFile(file),metadata=await stat(file);
    assert.equal(metadata.size,item.sizeBytes,item.filePath);
    assert.equal(artifactSha256(bytes),item.sha256,item.filePath);
    if(item.storageBackend==='PAGES')assert(item.sizeBytes<=PAGES_ASSET_LIMIT_BYTES,item.filePath);
    else assert(item.objectKey.startsWith('scientific-cartography/laniakea-multiview-v2/'));
  }
  results.push({viewCount:count,status:delivery.status,pages:delivery.artifacts.filter(x=>x.storageBackend==='PAGES').length,r2:delivery.artifacts.filter(x=>x.storageBackend==='R2').length,largestBytes:Math.max(...delivery.artifacts.map(x=>x.sizeBytes))});
}
console.log(JSON.stringify({status:'PASS',pagesLimitBytes:PAGES_ASSET_LIMIT_BYTES,products:results},null,2));
