import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogBridge} from './catalog-bridge.mjs';
const product={canonicalObjectId:'catalog:demo:open_cluster',productId:'demo:open',demoCatalog:true,coordinateFrame:'Source angular directions',epoch:'Source snapshot',sourceDatasets:['Source catalog']};
const selection={selectedProduct:product,requestedRecordId:'pcs:open-cluster:ngc7789'};
const record={parentCanonicalObjectId:product.canonicalObjectId,productId:product.productId,recordId:'pcs:open-cluster:ngc7789'};
test('registered collection and individual source records report a compatible product',()=>{
  assert.equal(catalogBridge('?object=catalog:demo:open_cluster',selection).state,'COMPATIBLE');
  const model=catalogBridge('?object=pcs:open-cluster:ngc7789',selection,record);
  assert.equal(model.state,'COMPATIBLE');assert.equal(model.objectId,record.recordId);
  assert.equal(new URL(model.returnHref,'https://pcs.test/scientific-cartography/').searchParams.get('object'),record.recordId);
});
test('return identity follows actual selection and rejects a row from another product',()=>{
  const next={...record,recordId:'pcs:open-cluster:another'};
  assert.equal(catalogBridge('?object=pcs:open-cluster:ngc7789',selection,next).objectId,next.recordId);
  const foreign={...next,parentCanonicalObjectId:'catalog:demo:other'};
  assert.equal(catalogBridge('',selection,foreign).objectId,product.canonicalObjectId);
  assert.equal(catalogBridge('',selection,null).returnHref,'../');
});
test('new contracts retain explicit source/frame mismatch and unknown objects remain unavailable',()=>{
  assert.equal(catalogBridge('?object=catalog:demo:open_cluster&frame=WRONG',selection).state,'CONTEXT_MISMATCH');
  assert.equal(catalogBridge('?object=missing').state,'NO_COMPATIBLE_LAYER');
});
test('historical Halley contracts and return semantics are preserved',()=>{
  const selected={selectedProduct:{canonicalObjectId:'sbdb:1000036',productId:'halley',coordinateFrame:'HELIOCENTRIC_ECLIPTIC_J2000',sourceDatasets:['NASA/JPL SBDB']}};
  const good=catalogBridge('?object=sbdb:1000036&frame=HELIOCENTRIC_ECLIPTIC_J2000&epoch=2026-09-07',selected);
  assert.equal(good.state,'COMPATIBLE');assert.ok(good.returnHref.includes('context=solar'));assert.ok(good.returnHref.includes('epoch=2026-09-07'));
  assert.equal(catalogBridge('?object=sbdb:1000036&frame=ICRF_J2000',selected).state,'CONTEXT_MISMATCH');
});
