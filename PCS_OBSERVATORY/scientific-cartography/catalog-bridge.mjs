import {readBridgeContext,trackAReturnHref} from './workspace-core.mjs';

// A selected source row belongs to a product, not just to the last URL request.
export function catalogBridge(search='',selection=null,record=null){
  const original=readBridgeContext(search),product=selection?.selectedProduct;
  if(!product)return {...original,returnHref:trackAReturnHref(original),fields:[]};
  const matchesRecord=Boolean(product.demoCatalog&&record?.recordId&&record.parentCanonicalObjectId===product.canonicalObjectId&&record.productId===product.productId);
  const objectId=matchesRecord?record.recordId:product.canonicalObjectId;
  const historical=original.supported&&original.objectId===product.canonicalObjectId?original:null;
  const params=new URLSearchParams(search),sameRequest=original.objectId===objectId||original.objectId===product.canonicalObjectId||original.objectId===selection.requestedRecordId;
  const requestedFrame=sameRequest?params.get('frame'):null,requestedSource=sameRequest?params.get('source'):null;
  const sources=product.sourceDatasets||[];
  const compatible=(!requestedFrame||requestedFrame===product.coordinateFrame)&&(!requestedSource||sources.includes(requestedSource));
  const state=historical?.state||(compatible?'COMPATIBLE':'CONTEXT_MISMATCH');
  let returnHref='../';
  if(historical)returnHref=trackAReturnHref(historical);
  else if(matchesRecord){
    const back=new URLSearchParams({cartographyReturn:'1',context:'catalog',object:objectId});
    returnHref='../?'+back;
  }
  const fields=[['OBJECT / REGION',objectId],['FRAME',product.coordinateFrame],['CATALOG / PRODUCT EPOCH',product.epoch],['SOURCE',sources.join(' + ')],['PRODUCT',product.productId||selection.selectedProductId]];
  if(state==='CONTEXT_MISMATCH'){
    if(requestedFrame)fields.push(['REQUESTED FRAME',requestedFrame]);
    if(requestedSource)fields.push(['REQUESTED SOURCE',requestedSource]);
  }
  return {state,objectId,returnHref,fields,sourceRecord:matchesRecord};
}
