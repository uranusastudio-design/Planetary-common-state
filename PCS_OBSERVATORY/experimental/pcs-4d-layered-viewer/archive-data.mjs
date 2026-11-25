// Independent, read-only consumer of the frozen Scientific Cartography archive.
const BASE=new URL('./',import.meta.url);
const HASH=/^[a-f0-9]{64}$/;
const finite3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const admittedEntries=new WeakSet();
// Registry entries live for the whole session. A WeakMap keyed by those entries
// would retain every previously opened catalog and eventually exhaust memory.
const collectionCache=new Map();
const fail=message=>{throw new Error(message);};
export const archiveAssetUrl=pinOrPath=>new URL(typeof pinOrPath==='string'?pinOrPath:pinOrPath.path,BASE).href;
async function hash(bytes){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');}
function safePin(pin){
  if(!pin||!HASH.test(pin.sha256)||!Number.isSafeInteger(pin.bytes)||pin.bytes<0)fail('ARCHIVE_PIN_MISSING');
  const url=new URL(pin.path,BASE),root=new URL('../../',BASE);
  if(url.origin!==root.origin||!url.pathname.startsWith(root.pathname))fail('ARCHIVE_PATH_OUTSIDE_OBSERVATORY');
  return url;
}
export async function fetchArchiveAsset(pin,{fetchImpl=globalThis.fetch}={}){
  const url=safePin(pin),response=await fetchImpl(url);
  if(!response.ok)fail(`ARCHIVE_SOURCE_UNAVAILABLE: ${pin.path} (${response.status})`);
  const bytes=new Uint8Array(await response.arrayBuffer());
  if(bytes.length!==pin.bytes||await hash(bytes)!==pin.sha256)fail('ARCHIVE_SOURCE_HASH_MISMATCH: '+pin.path);
  return bytes;
}
const decode=bytes=>new TextDecoder().decode(bytes);
async function jsonAsset(pin,options){return JSON.parse(decode(await fetchArchiveAsset(pin,options)));}
const deepFreeze=value=>{if(value&&typeof value==='object'&&!Object.isFrozen(value)){for(const v of Object.values(value))deepFreeze(v);Object.freeze(value);}return value;};

export async function loadArchive({fetchImpl=globalThis.fetch}={}){
  const response=await fetchImpl(new URL('archive-manifest.json',BASE));
  if(!response.ok)fail('ARCHIVE_MANIFEST_UNAVAILABLE');
  const manifest=await response.json();
  if(manifest.schemaVersion!=='pcs-4d-frozen-archive-index-v1')fail('UNSUPPORTED_ARCHIVE_MANIFEST');
  const expected=new Map(manifest.entries.map(entry=>[entry.entryKey,entry])),entries=[];
  for(const pin of manifest.registries){
    const registry=await jsonAsset(pin,{fetchImpl});
    if(registry.products.length!==pin.productCount)fail('ARCHIVE_REGISTRY_COUNT_MISMATCH');
    for(const [registryIndex,product] of registry.products.entries()){
      const entryKey=pin.registryPath+'#'+registryIndex,binding=expected.get(entryKey);
      if(!binding||binding.registryPath!==pin.registryPath||binding.registryIndex!==registryIndex)fail('ARCHIVE_ENTRY_BINDING_MISMATCH');
      const entry=deepFreeze({...product,...binding});admittedEntries.add(entry);entries.push(entry);expected.delete(entryKey);
    }
  }
  if(expected.size||entries.length!==manifest.entryCount)fail('ARCHIVE_ENTRY_COUNT_MISMATCH');
  const supplements=manifest.supplements.map(item=>{const entry=deepFreeze(structuredClone(item));admittedEntries.add(entry);return entry;});
  return {entries,manifest:deepFreeze(manifest),supplements};
}

/** RFC 4180 records. Values remain text, including empty cells and IDs. */
export function parseArchiveCsv(text){
  const rows=[];let row=[],field='',quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){if(c==='"'&&text[i+1]==='"'){field+='"';i++;}else if(c==='"')quoted=false;else field+=c;}
    else if(c==='"'&&field==='')quoted=true;
    else if(c===','){row.push(field);field='';}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.some(x=>x!==''))rows.push(row);row=[];field='';}
    else field+=c;
  }
  if(quoted)fail('ARCHIVE_CSV_UNCLOSED_QUOTE');
  if(field!==''||row.length){row.push(field);rows.push(row);}
  const header=rows.shift()||[];
  if(new Set(header).size!==header.length)fail('ARCHIVE_CSV_DUPLICATE_COLUMN');
  return rows.map(values=>{if(values.length!==header.length)fail('ARCHIVE_CSV_COLUMN_COUNT');return Object.fromEntries(header.map((name,i)=>[name,values[i]]));});
}
const pathValue=(object,path)=>String(path).split('.').reduce((v,key)=>v?.[key],object);
function rowArrays(data){
  const arrays=[];
  for(const key of ['records','rows','objects','trajectorySamples','paths','views','diagnostics','voxels','groups','galaxies','watersheds','repellers','anchors','frames','defaultAnalyses'])if(Array.isArray(data?.[key]))arrays.push({id:key,label:key,rows:data[key]});
  if(data?.render)for(const [key,rows] of Object.entries(data.render))if(Array.isArray(rows))arrays.push({id:'render.'+key,label:'render.'+key,rows});
  const coordinates=data?.scientific_coordinates;
  if(coordinates){if(Array.isArray(coordinates.samples))arrays.unshift({id:'samples',label:'Stored trajectory samples',rows:coordinates.samples});else if(Array.isArray(coordinates.states))arrays.unshift({id:'states',label:'Stored epoch states',rows:coordinates.states});else arrays.unshift({id:'state',label:'Stored state',rows:[coordinates]});}
  return arrays;
}
function sourceRows(data,filter){
  if(!data)return [];
  const value=pathValue(data,filter?.selector||'records');
  if(Array.isArray(value))return filter?.filter?value.filter(row=>row?.[filter.filter]!==null&&row?.[filter.filter]!==undefined):value;
  // Composite selectors are deliberately not reverse-engineered. Full arrays
  // remain independently inspectable, while the frozen figure retains the composition.
  return [];
}
const numberCell=value=>typeof value==='number'?value:typeof value==='string'&&value.trim()!==''&&Number.isFinite(Number(value))?Number(value):null;
function sceneFor(entry,documents,records){
  const get=role=>documents.find(d=>d.role===role)?.data;
  const data=get('scientific')||get('json'),coordinates=data?.scientific_coordinates;
  const scene={status:'NON_SPATIAL',units:coordinates?.position_units||data?.coordinates?.cartesianUnits||data?.units||entry.units||null,
    frame:coordinates?.reference_frame||coordinates?.frame||data?.coordinates?.outputFrame||data?.coordinateFrame||data?.frame||entry.coordinateFrame||null,
    origin:data?.coordinates?.origin||data?.referenceFrame?.origin||null,epoch:coordinates?.epoch||data?.coordinates?.referenceEpoch||data?.epoch||data?.referenceEpoch||entry.epoch||null,points:[],paths:[],limitations:[]};
  if(entry.canonicalObjectId==='moon'&&entry.registryPath.includes('temporal-4d-v1'))return {...scene,status:'FRAME_CONFLICT',limitations:['Frozen Moon coordinates are Earth-centered in the upstream query but labelled heliocentric in this product. Original bytes retained; no spatial overlay or comparison is admitted.']};
  const point=(position,id,label)=>{if(finite3(position))scene.points.push({position:[...position],id:String(id??scene.points.length),label:String(label??id??'')});};
  const route=(points,id,label)=>{
    if(!Array.isArray(points))return;let segment=[];
    const flush=()=>{if(segment.length)scene.paths.push({id:String(id??scene.paths.length),label:String(label??id??''),points:segment});segment=[];};
    for(const p of points){if(finite3(p))segment.push([...p]);else flush();}flush();
  };
  if(coordinates){
    const states=coordinates.samples||coordinates.states||[coordinates];
    for(const [i,row] of states.entries())point(row.position||[row.r_x,row.r_y,row.r_z],entry.canonicalObjectId+':'+i,row.epoch||entry.title);
    if(coordinates.samples)route(coordinates.samples.map(s=>s.position),entry.canonicalObjectId,entry.title);
    scene.limitations.push('Stored source states only. ISO input labels and evaluator TDB metadata are preserved separately; no time conversion or propagation is performed here.');
  }else if(data){
    for(const row of data.objects||[])point(row.positionAu,row.id,row.label);
    for(const row of data.paths||[])route(row.points,row.id,row.label);
    if(Array.isArray(data.trajectorySamples)){
      for(const [i,row] of data.trajectorySamples.entries())point(row.positionAu||row.position,row.id??i,row.epoch??row.jdTdb??'Stored trajectory sample');
      route(data.trajectorySamples.map(row=>row.positionAu||row.position),entry.canonicalObjectId,entry.title);
    }
    for(const [i,row] of records.entries()){
      if(!row||typeof row!=='object'||Array.isArray(row))continue;
      const id=row.id??row.sourceId??row.name??i,label=row.name??row.canonicalName??id;
      if(row.cartesian)point([row.cartesian.xPc,row.cartesian.yPc,row.cartesian.zPc],id,label);
      else if(finite3(row.galactocentricCartesianKpc))point(row.galactocentricCartesianKpc,id,label);
      else if(finite3(row.heliocentricGalacticCartesianKpc))point(row.heliocentricGalacticCartesianKpc,id,label);
      else if(finite3(row.positionMpcH))point(row.positionMpcH,id,label);
      else if(finite3(row.supergalacticHinvMpc))point(row.supergalacticHinvMpc,id,label);
      if(Array.isArray(row.positionsMpcH))route(row.positionsMpcH,id,label);
    }
  }
  const csv=get('csv');
  if(!scene.points.length&&!scene.paths.length&&Array.isArray(csv)&&csv.length){
    const sets=[['x_au','y_au','z_au'],['sgx_mpc_h','sgy_mpc_h','sgz_mpc_h'],['x_mpc_h','y_mpc_h','z_mpc_h'],['SGX','SGY','SGZ']];
    const keys=sets.find(keys=>keys.every(k=>Object.hasOwn(csv[0],k)));
    if(keys)for(const [i,row] of csv.entries())point(keys.map(k=>numberCell(row[k])),row.source_id??row.pcs_object_id??i,row.source_id??row.pcs_object_id??'Source coordinate');
  }
  if(scene.points.length||scene.paths.length){scene.status='NATIVE_3D';scene.limitations.push('Source-native coordinates at the declared source epochs. Camera projection is display only; no inferred distances, radii, time propagation or cross-product frame/unit conversion.');}
  else scene.limitations.push('No complete, compatible native XYZ geometry is supplied by this adapter for this product. Original figures, scientific records and source contracts remain available; sky directions and measurements are not converted into physical depth.');
  if(get('upstream'))scene.limitations.push('Full upstream source arrays are available independently. Composite and product-specific selectors not explicitly understood by this adapter retain their original figure rather than a guessed 3D reconstruction.');
  return scene;
}

export async function loadArchiveProduct(entry,{fetchImpl=globalThis.fetch}={}){
  if(!admittedEntries.has(entry))fail('ARCHIVE_ENTRY_NOT_ADMITTED');
  const documents=[],loaded=new Map();
  for(const role of ['json','scientific','csv','manifest','provenance','renderInput','upstream','sourceProduct','relatedScientific']){
    const pin=entry.assets[role];if(!pin)continue;
    if(!loaded.has(pin.path)){const bytes=await fetchArchiveAsset(pin,{fetchImpl});loaded.set(pin.path,role==='csv'?parseArchiveCsv(decode(bytes)):JSON.parse(decode(bytes)));}
    documents.push({role,...pin,data:loaded.get(pin.path)});
  }
  const get=role=>documents.find(item=>item.role===role)?.data;
  const scientific=get('scientific')||get('json'),recordCollections=[];
  for(const role of ['scientific','json','upstream','sourceProduct','relatedScientific']){
    const data=get(role);if(!data||role==='json'&&get('scientific')===data)continue;
    for(const item of rowArrays(data))recordCollections.push({...item,id:role+':'+item.id,label:role+' / '+item.label,recordCount:item.rows.length});
  }
  if(get('csv'))recordCollections.push({id:'csv',label:'Original CSV rows',rows:get('csv'),recordCount:get('csv').length});
  const primaryArrays=rowArrays(scientific),filtered=sourceRows(get('upstream'),get('renderInput')?.productFilter);
  const records=primaryArrays.find(x=>['records','rows','samples','states','state','trajectorySamples'].includes(x.id))?.rows||filtered.length&&filtered||get('csv')||[];
  if(filtered.length)recordCollections.unshift({id:'source:selection',label:'Source records selected by the original product filter',rows:filtered,recordCount:filtered.length});
  for(const collection of entry.collections||[])recordCollections.push({...collection,rows:null});
  collectionCache.delete(entry);
  collectionCache.set(entry,new Map(recordCollections.map(c=>[c.id,c])));
  while(collectionCache.size>2)collectionCache.delete(collectionCache.keys().next().value);
  const scene=sceneFor(entry,documents,records);
  const limitations=[...new Set([...(Array.isArray(scientific?.limitations)?scientific.limitations:[]),...(Array.isArray(scientific?.knownLimitations)?scientific.knownLimitations:[]),...scene.limitations])];
  return {entry,documents,records,recordCollections,scene,metadata:scientific,limitations,sources:documents.map(({role,path,sha256,bytes})=>({role,path,sha256,bytes}))};
}

export async function loadArchiveCollection(entry,collectionId,{fetchImpl=globalThis.fetch}={}){
  if(!admittedEntries.has(entry))fail('ARCHIVE_ENTRY_NOT_ADMITTED');
  let collection=collectionCache.get(entry)?.get(collectionId)||(entry.collections||[]).find(c=>c.id===collectionId);
  if(!collection){
    // Revisit an evicted in-document collection through the same verified read
    // path instead of retaining every catalog for the lifetime of the page.
    await loadArchiveProduct(entry,{fetchImpl});
    collection=collectionCache.get(entry)?.get(collectionId);
  }
  if(!collection)fail('ARCHIVE_COLLECTION_UNKNOWN');
  if(Array.isArray(collection.rows))return {...collection,documents:[],sources:[]};
  const bytes=await fetchArchiveAsset(collection.asset,{fetchImpl});let data,rows;
  if(collection.kind==='NUMERICAL_BINARY'){
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    rows=Array.from({length:collection.recordCount},(_,i)=>{
      const pixel=collection.start+i,value=collection.encoding==='float32-le'?view.getFloat32(pixel*4,true):view.getUint8(pixel);
      return {pixel,value:Number.isFinite(value)?value:null,sourceValueStatus:Number.isFinite(value)?'SOURCE_VALUE':'NON_FINITE_SOURCE_FLOAT32',...(Number.isFinite(value)?{}:{rawFloat32Bits:view.getUint32(pixel*4,true)})};
    });data={encoding:collection.encoding,startPixel:collection.start,recordCount:rows.length,records:rows};
  }else{
    data=JSON.parse(decode(bytes));
    if(collection.kind==='HEALPIX_JSON')rows=data.values.map((value,index)=>({pixel:data.startPixel+index,value,unitVectorGalactic:data.unitVectorsGalactic?.[index]??null,unitVectorIcrs:data.unitVectorsIcrs?.[index]??null}));
    else rows=pathValue(data,collection.selector||'records');
  }
  if(!Array.isArray(rows)||rows.length!==collection.recordCount)fail('ARCHIVE_COLLECTION_COUNT_MISMATCH');
  const metadata={...data,...(collection.metadata||{})};
  for(const key of ['records','values','unitVectorsGalactic','unitVectorsIcrs'])delete metadata[key];
  return {...collection,rows,metadata,documents:[{role:collection.id,...collection.asset,data}],sources:[collection.asset]};
}
