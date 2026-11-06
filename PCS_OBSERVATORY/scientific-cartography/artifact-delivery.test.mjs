import test from 'node:test';
import assert from 'node:assert/strict';
import {PAGES_ASSET_LIMIT_BYTES,routeArtifact,deliveryStatus} from './artifact-delivery.mjs';

const base={productId:'pcs-cartography:test',filePath:'product.pdf',fileType:'application/pdf',sha256:'a'.repeat(64),generatedAt:'2026-09-09T00:00:00Z',PCSVersion:'test',sourceDatasets:['CF4'],scientificFidelity:'RECONSTRUCTED',viewCount:64};
test('Pages route accepts the exact limit and preserves scientific identity',()=>{
  const item=routeArtifact({...base,sizeBytes:PAGES_ASSET_LIMIT_BYTES});
  assert.equal(item.storageBackend,'PAGES');assert.match(item.publicUrl,/planetarycommonstate/);assert.equal(item.productId,base.productId);assert.equal(item.sha256,base.sha256);
});
test('oversized artifact routes to the stable R2 namespace',()=>{
  const item=routeArtifact({...base,sizeBytes:PAGES_ASSET_LIMIT_BYTES+1,r2BaseUrl:'https://data.planetarycommonstate.org'});
  assert.equal(item.storageBackend,'R2');assert.equal(item.objectKey,'scientific-cartography/laniakea-multiview-v2/64/product.pdf');assert.equal(item.publicUrl,'https://data.planetarycommonstate.org/scientific-cartography/laniakea-multiview-v2/64/product.pdf');
});
test('missing R2 endpoint fails closed instead of silently omitting an oversized file',()=>{
  const item=routeArtifact({...base,sizeBytes:PAGES_ASSET_LIMIT_BYTES+1});
  assert.equal(item.publicUrl,null);assert.equal(deliveryStatus([item]),'ROUTE_TO_R2_REQUIRED');
});
