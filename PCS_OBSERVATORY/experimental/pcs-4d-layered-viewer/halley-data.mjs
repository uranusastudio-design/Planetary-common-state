import {admitProduct,sha256} from './science.mjs';
import {parseHalleyVectors} from './halley-vectors.mjs';

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const requireValue=(ok,field)=>{if(!ok)throw new Error('HALLEY_'+field+'_MISMATCH');};

/** Separate source admission; failure cannot replace or suppress another body. */
export async function loadHalley(entry,verified,manifest){
  requireValue(entry?.canonicalObjectId==='sbdb:1000036','IDENTITY');
  const [product,raw,request,report]=await Promise.all(['product','raw','request','verification'].map(async key=>JSON.parse(await verified(entry[key]))));
  requireValue(product.canonicalObjectId===entry.canonicalObjectId&&product.name==='1P/Halley','IDENTITY');
  requireValue(report.status==='PASS'&&report.samples===64,'VERIFICATION');
  for(const key of ['product','raw','request']){
    const filename=entry[key].path.split('/').at(-1);
    requireValue(report.files?.[filename]?.sha256===entry[key].sha256,'VERIFICATION_PIN');
  }
  requireValue(request.rawResponse?.sha256===entry.raw.sha256&&product.provenanceHash===entry.raw.sha256
    &&product.sourceHash===entry.raw.sha256&&product.velocitySourceHash===entry.raw.sha256,'SOURCE_HASH');
  const url=new URL(request.url);
  requireValue(url.origin==='https://ssd.jpl.nasa.gov'&&url.pathname==='/api/horizons.api','SOURCE_URL');
  const expected={COMMAND:"'DES=1P;CAP;NOFRAG'",CENTER:"'500@10'",EPHEM_TYPE:"'VECTORS'",TIME_TYPE:"'TDB'",REF_SYSTEM:"'ICRF'",REF_PLANE:"'ECLIPTIC'",OUT_UNITS:"'AU-D'",VEC_TABLE:"'2'",VEC_CORR:"'NONE'",CSV_FORMAT:"'YES'",TLIST_TYPE:"'JD'"};
  for(const [key,value]of Object.entries(expected))requireValue(request.fields?.[key]===value&&url.searchParams.get(key)===value,'QUERY_'+key);
  requireValue(product.source.url===request.url&&product.source.retrievedAt===request.retrievedAt,'SOURCE_METADATA');
  requireValue(product.frame===manifest.frameNormalization.canonical&&product.origin===manifest.frameNormalization.origin
    &&product.timeScale==='UTC'&&product.timeRepresentation==='ISO_8601'&&product.positionUnits==='AU'
    &&product.velocityUnits==='AU/day'&&product.velocityTimeScale==='TDB'&&product.dataLevel==='MODEL_DERIVED','FRAME_TIME_UNITS');
  const mapping=request.timeMapping;
  requireValue(Array.isArray(mapping)&&mapping.length===64,'TIME_MAPPING');
  const timePin=request.sourcePins?.timeConverter;
  requireValue(manifest.evidence.some(pin=>pin.path===timePin?.path&&pin.sha256===timePin.sha256),'TIME_EVIDENCE');
  requireValue(same(product.provenance?.timeSemantics?.mapping,mapping),'TIME_MAPPING');
  requireValue(url.searchParams.get('TLIST')===`'${mapping.map(row=>row.queryJdTdb).join(',')}'`,'QUERY_TLIST');
  for(const row of mapping)requireValue(Number.isFinite(row.requestedJdTdb)&&row.queryJdTdb===row.requestedJdTdb.toFixed(12)
    &&row.epoch>=manifest.timeSemantics.validatedUtcStart&&row.epoch<=manifest.timeSemantics.validatedUtcEnd,'TIME_MAPPING');
  requireValue(raw.schemaVersion==='pcs-horizons-response-bundle-v1'&&raw.responses?.length===2&&request.batches?.length===2,'BATCH_INVENTORY');
  requireValue(same(product.provenance.acquisitionBatches,request.batches),'BATCH_PROVENANCE');
  for(const [index,response]of raw.responses.entries()){
    const batch=request.batches[index],batchUrl=new URL(batch.url);
    requireValue(batchUrl.origin===url.origin&&batchUrl.pathname===url.pathname,'BATCH_URL');
    for(const [key,value]of Object.entries(expected))requireValue(batch.fields?.[key]===value&&batchUrl.searchParams.get(key)===value,'BATCH_QUERY_'+key);
    const list=`'${mapping.slice(index*32,(index+1)*32).map(row=>row.queryJdTdb).join(',')}'`;
    requireValue(batch.fields.TLIST===list&&batchUrl.searchParams.get('TLIST')===list,'BATCH_TLIST');
    requireValue(await sha256(response.body)===batch.responseSha256&&new TextEncoder().encode(response.body).length===batch.responseBytes,'BATCH_BYTES');
    requireValue(Number.isFinite(Date.parse(batch.startedAt))&&Date.parse(batch.retrievedAt)>=Date.parse(batch.startedAt),'BATCH_ACQUISITION');
  }
  requireValue(request.retrievedAt===request.batches.at(-1).retrievedAt,'BATCH_ACQUISITION');
  const samples=parseHalleyVectors(raw,mapping);
  requireValue(same(product.samples,samples),'SOURCE_VECTOR');
  requireValue(product.validity.start===samples[0].epoch&&product.validity.end===samples.at(-1).epoch,'VALIDITY');
  return admitProduct(product,{verifiedSourceHash:entry.raw.sha256});
}
