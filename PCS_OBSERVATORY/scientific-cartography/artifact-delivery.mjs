import {createHash} from 'node:crypto';

export const PAGES_ASSET_LIMIT_BYTES=25*1024*1024;
export const DEFAULT_PAGES_BASE_URL='https://planetarycommonstate.org/PCS_OBSERVATORY/scientific-cartography/output/laniakea-multiview-v2';
export const R2_NAMESPACE='scientific-cartography/laniakea-multiview-v2';
export const artifactSha256=bytes=>createHash('sha256').update(bytes).digest('hex');

const joinUrl=(base,path)=>`${String(base).replace(/\/$/,'')}/${path.split('/').map(encodeURIComponent).join('/')}`;

export function routeArtifact({productId,filePath,fileType,sizeBytes,sha256,generatedAt,PCSVersion,sourceDatasets,scientificFidelity,viewCount,pagesBaseUrl=DEFAULT_PAGES_BASE_URL,r2BaseUrl=null}){
  const storageBackend=sizeBytes<=PAGES_ASSET_LIMIT_BYTES?'PAGES':'R2';
  const relativePath=`${viewCount}/${filePath}`;
  const objectKey=`${R2_NAMESPACE}/${relativePath}`;
  const publicUrl=storageBackend==='PAGES'?joinUrl(pagesBaseUrl,relativePath):(r2BaseUrl?joinUrl(r2BaseUrl,objectKey):null);
  return {productId,filePath,fileType,sizeBytes,sha256,storageBackend,publicUrl,objectKey:storageBackend==='R2'?objectKey:null,generatedAt,PCSVersion,sourceDatasets,scientificFidelity};
}

export function deliveryStatus(artifacts){
  if(artifacts.some(item=>item.storageBackend==='PAGES'&&item.sizeBytes>PAGES_ASSET_LIMIT_BYTES))return 'PAGES_LIMIT_VIOLATION';
  if(artifacts.some(item=>item.storageBackend==='R2'&&!item.publicUrl))return 'ROUTE_TO_R2_REQUIRED';
  return 'READY_FOR_UPLOAD_VERIFICATION';
}
