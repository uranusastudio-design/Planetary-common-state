// Inventory and byte-pin existing archive files only. Never generates scientific data.
import {readFile,writeFile,access} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const here=path.dirname(fileURLToPath(import.meta.url));
const observatory=path.resolve(here,'../..'),archive=path.join(observatory,'scientific-cartography');
export const REGISTRIES=[
  'product-gallery-registry.json','output/temporal-4d-v1/registry.json',
  'output/nearby-stars-gcns-10pc-v1/registry.json','output/nearby-stars-gcns-10pc-mollweide-v1/registry.json',
  'output/nearby-stars-gcns-10pc-icrs-cartesian-v1/registry.json','output/nearby-stars-gcns-10pc-proper-motion-v1/registry.json',
  'output/milky-way-hmsfr-position-map-v1/registry.json','output/source-coverage-batch-v1/registry.json',
  'output/phase5-coverage-v1/registry.json','output/phase6-products-v1/registry.json','output/phase7-time-resolved-v1/registry.json',
  'output/phase8-multi-quarter-v1/registry.json','output/phase9-temporal-analysis-v1/registry.json','output/demo-catalog-v1/registry.json'
];
const json=async f=>JSON.parse(await readFile(f,'utf8'));
const exists=async f=>{try{await access(f);return true;}catch{return false;}};
const cache=new Map();
async function pin(file){
  const absolute=path.resolve(file);
  if(!absolute.startsWith(observatory+path.sep))throw Error('Source outside Observatory: '+file);
  if(!cache.has(absolute))cache.set(absolute,(async()=>{const bytes=await readFile(absolute);return {path:path.relative(here,absolute).split(path.sep).join('/'),sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length};})());
  return cache.get(absolute);
}
async function buildEntry(product,registryPath,registryIndex){
  const assets={},collections=[];
  const add=async(role,file)=>{assets[role]=await pin(file);return assets[role];};
  for(const [format,file] of Object.entries(product.files||{}))await add('format:'+format,path.resolve(archive,file));
  for(const [role,file] of [['json',product.files?.JSON],['csv',product.files?.CSV],['manifest',product.manifestPath],['provenance',product.provenancePath],['preview',product.previewPath]])if(file)await add(role,path.resolve(archive,file));
  const primaryPath=path.resolve(archive,product.files.JSON),directory=path.dirname(primaryPath),primary=await json(primaryPath);
  for(const [role,file] of [['scientific','scientific.json'],['renderInput','render-input.json'],['provenance','provenance.json']]){
    const candidate=path.join(directory,file);if(candidate!==primaryPath&&await exists(candidate)&&!assets[role])await add(role,candidate);
  }
  let quarterProduct=primary;
  if(primary.sourceProduct==='pcs-cartography:kepler-75:q1-q17-lightcurve:v1'){
    const candidate=path.join(archive,'output/phase8-multi-quarter-v1/kepler-75-multi-quarter-lightcurve/scientific.json');
    const sourcePin=await add('sourceProduct',candidate);
    if(primary.sourceHashes?.phase8ScientificSha256!==sourcePin.sha256)throw Error('Phase 9 source product checksum mismatch');
    quarterProduct=await json(candidate);
  }
  for(const quarter of quarterProduct.quarters||[]){
    const asset=await add('quarter:'+quarter.quarter,path.resolve(archive,quarter.path));
    if(primary.sourceHashes?.quarterShards&&primary.sourceHashes.quarterShards['Q'+quarter.quarter]!==asset.sha256)throw Error('Phase 9 quarter checksum mismatch: '+quarter.quarter);
    collections.push({id:'quarter:'+quarter.quarter,label:'Quarter '+quarter.quarter,asset,recordCount:quarter.recordCount,selector:'records',kind:'JSON'});
  }
  let upstream=null,upstreamPath=null;
  const sourcePath=typeof primary.source==='string'&&primary.source.startsWith('assets/')?primary.source:null;
  if(sourcePath){upstreamPath=path.resolve(observatory,sourcePath);await add('upstream',upstreamPath);upstream=await json(upstreamPath);}
  if(upstream){
    for(const level of upstream.levels||[])for(const chunk of level.chunks||[]){
      const file=path.join(path.dirname(upstreamPath),'nside-'+level.nside,chunk.file),asset=await add(`chunk:${level.nside}:${chunk.startPixel}`,file);
      collections.push({id:`chunk:${level.nside}:${chunk.startPixel}`,label:`HEALPix NESTED nside ${level.nside} · pixels ${chunk.startPixel}–${chunk.startPixel+chunk.count-1}`,asset,recordCount:chunk.count,kind:'HEALPIX_JSON',metadata:{nside:level.nside,ordering:level.ordering,aggregation:level.aggregation}});
    }
    for(const [name,item] of Object.entries(upstream.numerical?.assets||{})){
      const asset=await add('numerical:'+name,path.join(path.dirname(upstreamPath),'nside-'+upstream.numerical.nside,item.file));
      if(item.sha256!==asset.sha256||item.bytes!==asset.bytes)throw Error('Upstream numerical checksum mismatch: '+name);
      const total=upstream.numerical.npix;
      for(let start=0;start<total;start+=8192)collections.push({id:`numerical:${name}:${start}`,label:`${name} · pixels ${start}–${Math.min(total,start+8192)-1}`,asset,recordCount:Math.min(8192,total-start),kind:'NUMERICAL_BINARY',start,encoding:item.encoding,metadata:{...upstream.numerical,assets:undefined,field:name}});
    }
  }
  return {entryKey:registryPath+'#'+registryIndex,registryPath,registryIndex,assets,collections};
}
export async function buildManifest(){
  const freeze=await json(path.join(observatory,'cartography-freeze.json'));
  const registries=[],entries=[];
  for(const registryPath of REGISTRIES){
    const file=path.join(archive,registryPath),registry=await json(file);registries.push({registryPath,...await pin(file),productCount:registry.products.length});
    for(const [index,product] of registry.products.entries())entries.push(await buildEntry(product,registryPath,index));
  }
  const supplementaryProduct={canonicalObjectId:'catalog:reid2019:hmsfr',productId:'pcs-archive-supplement:paper-analysis-reid2019-hmsfr-v1',productType:'PAPER_ANALYSIS_COMPOSITION',title:'Reid 2019 HMSFR · Paper Analysis ↔ Cartography',physicalScale:'MILKY_WAY',objectClass:'STAR_FORMING_REGION',coordinateFrame:'Galactocentric Cartesian (source-defined)',units:'kpc',epoch:'Source catalog epoch',recordCount:199,scientificFidelity:'SOURCE-BACKED / SOURCE CONTRACT RETAINED',sourceDatasets:['Reid et al. 2019'],availableFormats:['JSON','SVG'],files:{JSON:'output/paper-analysis-reid2019-hmsfr-v1/scientific.json',SVG:'output/paper-analysis-reid2019-hmsfr-v1/composition.svg'},previewPath:'output/paper-analysis-reid2019-hmsfr-v1/composition.svg'};
  const supplement={...supplementaryProduct,...await buildEntry(supplementaryProduct,'supplement:paper-analysis-reid2019-hmsfr-v1',0)};
  supplement.entryKey='supplement:paper-analysis-reid2019-hmsfr-v1';
  supplement.assets.relatedScientific=await pin(path.join(archive,'output/milky-way-hmsfr-position-map-v1/scientific.json'));
  const auxiliary={holds:await pin(path.join(archive,'output/source-coverage-batch-v1/holds.json')),recordIndex:await pin(path.join(archive,'output/demo-catalog-v1/record-index.json'))};
  return {schemaVersion:'pcs-4d-frozen-archive-index-v1',adapterVersion:'1.0.0',archiveBaseline:{commit:freeze.baselineCommit,tree:freeze.tree},entryCount:entries.length,registries,entries,supplements:[supplement],auxiliary,policy:'Existing frozen bytes only; lazy verified reads; no scientific regeneration or coordinate/time conversion.'};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const manifest=await buildManifest(),content=JSON.stringify(manifest,null,2)+'\n',output=path.join(here,'archive-manifest.json');
  if(process.argv.includes('--check')){if(await readFile(output,'utf8')!==content)throw Error('Archive manifest differs from frozen inputs. Inspect changes before rebuilding.');}
  else await writeFile(output,content);
  console.log(JSON.stringify({status:'PASS',entries:manifest.entryCount,registries:manifest.registries.length,pinnedFiles:cache.size,supplements:manifest.supplements.length}));
}
