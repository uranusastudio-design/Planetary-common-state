/** Reproducible science export and separately declared display projection. */
import {isAstronomyEvolution} from './astronomy.mjs';

export function stableJSON(value){
  function order(item){
    if(typeof item==='number'&&!Number.isFinite(item))throw new TypeError('Non-finite numbers are not valid exports; preserve an explicit status/null instead.');
    if(item===undefined)throw new TypeError('Undefined export field.');
    if(typeof item==='function'||typeof item==='symbol'||typeof item==='bigint')throw new TypeError('Only JSON-compatible decimal strings and metadata may be exported.');
    if(Array.isArray(item))return item.map(order);
    if(item&&typeof item==='object')return Object.fromEntries(Object.keys(item).sort().map(key=>[key,order(item[key])]));
    return item;
  }
  return JSON.stringify(order(value),null,2)+'\n';
}
const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[char]));
async function sha256(value){if(!globalThis.crypto?.subtle)throw new Error('Cryptographic export hashing requires HTTPS or a localhost origin.');const bytes=new TextEncoder().encode(stableJSON(value));const digest=await globalThis.crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');}

export async function buildExport(result,display={}){
  const astronomical=result?.dataMode==='EPHEMERIS_MODEL';
  if((result?.dataMode!=='PURE_MATHEMATICS'&&!astronomical)||!result.experiment||!Array.isArray(result.frames))throw new TypeError('A computed PURE_MATHEMATICS or verified EPHEMERIS_MODEL experiment is required.');
  if(astronomical&&!isAstronomyEvolution(result))throw new TypeError('EPHEMERIS_MODEL requires a verified celestial-data calculation; imported or forged result metadata cannot establish source admission.');
  // Capture before hashing: playback/camera changes cannot mix export epochs.
  const scientific=structuredClone(result),view=structuredClone(display);
  stableJSON(scientific);stableJSON(view);
  const seed=!astronomical&&scientific.experiment.initialConditions?.kind==='CELESTIAL_SNAPSHOT'?scientific.experiment.initialConditions:null;
  const bundle={
    schemaVersion:'pcs-5d-reproducible-export-v0.1',
    exportedAtUtc:new Date().toISOString(),
    scientific,
    display:view,
    provenance:{kind:astronomical?'VERIFIED_EPHEMERIS_PRODUCTS':'USER_DEFINED_MATHEMATICS',observation:false,dataMode:result.dataMode,modelVersion:result.modelVersion||'0.1.0',arithmeticLibrary:{name:'decimal.js',version:'10.6.0',license:'MIT',localProvenance:'./geometric-evolution/vendor/provenance.json',source:'https://registry.npmjs.org/decimal.js/-/decimal.js-10.6.0.tgz'},reproduction:astronomical?'Reload the hash-pinned sources in scientific.sources through the verified data adapter, then rebuild scientific.experiment at its exact common stored epochs. No interpolation or extrapolation. Decimal arithmetic does not add precision to upstream binary64 coordinates.':'Import scientific.experiment and recompute with the declared model/library version and precision. Decimal values are strings. Scientific data is independent of camera and display history sampling.',...(astronomical?{sourceProductIds:result.sources.map(source=>source.productId),sourceProvenanceHashes:result.sources.map(source=>source.provenanceHash)}:{})},
    limitations:['PCS 5D is a geometric evolution research framework, not a physical fifth spacetime dimension.','Finite numerical samples are not proofs of infinite limits, exact periodicity or continuous bounds.','SVG/PNG contain orthographic display-space geometry; use scientific decimal coordinates for geometry calculations.','CSV text identifiers that begin with spreadsheet formula characters are prefixed by an apostrophe; exact definitions remain in the JSON manifest.'],
  };
  if(seed){
    bundle.provenance.initialConditions={kind:'RECORDED_CELESTIAL_SNAPSHOT',sourceEpoch:seed.sourceEpoch,sourceTimeScale:seed.sourceTimeScale,sourceCoordinateFrame:seed.sourceCoordinateFrame,sourceOrigin:seed.sourceOrigin,sourceProductIds:seed.sources.map(source=>source.productId),sourceProvenanceHashes:seed.sources.map(source=>source.provenanceHash),physicalTimeMapping:'NONE',metadataStatus:'SAVED_EXPERIMENT_METADATA_NOT_REVERIFIED',role:'Initial-condition provenance only. Source hashes do not authenticate user transformations or imported metadata.'};
    bundle.limitations.push('FREE GEOMETRY: source-derived initial points follow user-defined mathematical transformations, not astronomical orbits. Model time is independent of the recorded source epoch; no past/future ephemeris is inferred.');
  }
  bundle.scientificHash=await sha256(scientific);
  return bundle;
}

export const toJSON=bundle=>stableJSON(bundle);

export function toCSV(bundle){
  if(!bundle?.scientificHash)throw new TypeError('Export bundle has no scientific hash.');
  const result=bundle.scientific;
  const header=['row_type','time','object_id','vertex_index','x','y','z','metric','value','units','status','method','coordinate_frame','precision_digits','model_version','scientific_sha256','origin','time_scale','data_mode','time_offset','time_unit'];
  const decimal=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
  const quote=value=>{let text=value===null||value===undefined?'':String(value);if(/^[=+@\-\t\r]/.test(text)&&!decimal.test(text))text="'"+text;return '"'+text.replaceAll('"','""')+'"';};
  const lines=[header.map(quote).join(',')];
  const append=(row,frame=null)=>lines.push([...row,result.coordinateFrame||'MATHEMATICAL_CARTESIAN',result.precision?.digits??'',result.modelVersion||'0.1.0',bundle.scientificHash,result.origin||'',result.time?.timeScale||'',result.dataMode,frame?.epoch?frame.t:'',result.time?.unit||'dimensionless'].map(quote).join(','));
  for(const frame of result.frames){
    const epoch=frame.epoch??frame.t;
    for(const object of frame.objects||[]){
      if(object.status!=='VALID'||!object.vertices?.length)append(['position',epoch,object.id,'','','','','','',object.unit||result.positionUnit,object.status||'UNDEFINED','No substitution'],frame);
      else object.vertices.forEach((p,index)=>append(['position',epoch,object.id,index,...p,'','',object.unit||result.positionUnit,'VALID',result.dataMode==='EPHEMERIS_MODEL'?'Stored model-derived coordinate; see source manifest':result.experiment?.initialConditions?.kind==='CELESTIAL_SNAPSHOT'?'User-defined celestial-seeded free geometry; not ephemeris':'Computed mathematical coordinate'],frame));
    }
    for(const [name,metric] of Object.entries(frame.metrics||{})){
      if(!metric||typeof metric!=='object'||!Object.hasOwn(metric,'value'))continue;
      append(['metric',epoch,'','','','','',name,typeof metric.value==='object'?JSON.stringify(metric.value):metric.value,metric.unit||'',metric.status||'',metric.method||''],frame);
    }
  }
  for(const [name,value] of Object.entries(result.analysis||{}))append(['analysis','','','','','','',name,JSON.stringify(value),'',value?.status||'','Full structured result; see JSON manifest']);
  return lines.join('\n')+'\n';
}

function checkedCoordinate(value){if(!Number.isFinite(value))throw new TypeError('Non-finite projected coordinate.');return String(value);}
function shape(command){
  if(!/^#[0-9a-f]{6}$/i.test(command.color))throw new TypeError('Invalid render color.');
  if(!Number.isFinite(command.opacity)||command.opacity<0||command.opacity>1||!Number.isFinite(command.lineWidth))throw new TypeError('Invalid render style.');
  const common=`stroke="${command.color}" opacity="${command.opacity}" stroke-width="${command.lineWidth}"`;
  if(command.kind==='line')return `<line x1="${checkedCoordinate(command.a.x)}" y1="${checkedCoordinate(command.a.y)}" x2="${checkedCoordinate(command.b.x)}" y2="${checkedCoordinate(command.b.y)}" ${common}/>`;
  if(command.kind==='point')return `<circle cx="${checkedCoordinate(command.p.x)}" cy="${checkedCoordinate(command.p.y)}" r="${checkedCoordinate(command.r)}" fill="${command.color}" opacity="${command.opacity}"/>`;
  if(command.kind==='polygon')return `<polygon points="${command.points.map(p=>`${checkedCoordinate(p.x)},${checkedCoordinate(p.y)}`).join(' ')}" fill="${command.color}" opacity="${command.opacity}"/>`;
  if(command.kind==='label')return `<text x="${checkedCoordinate(command.p.x)}" y="${checkedCoordinate(command.p.y)}" fill="${command.color}" opacity="${command.opacity}" font-family="sans-serif" font-size="12">${escape(command.text)}</text>`;
  throw new TypeError('Unknown render command.');
}

export function toSVG(bundle){
  const render=bundle?.display?.render;if(!render||!Array.isArray(render.commands))throw new TypeError('Capture the renderer snapshot before graphical export.');
  const width=Math.max(1,Number(render.viewport?.width)),height=Math.max(1,Number(render.viewport?.height));
  checkedCoordinate(width);checkedCoordinate(height);
  const astronomical=bundle.scientific.dataMode==='EPHEMERIS_MODEL';
  const seeded=!astronomical&&bundle.scientific.experiment?.initialConditions?.kind==='CELESTIAL_SNAPSHOT';
  const title=`PCS 5D · ${astronomical?'EPHEMERIS MODEL':seeded?'FREE GEOMETRY / PURE MATHEMATICS':'PURE MATHEMATICS'} · ${astronomical?'UTC':'t'} = ${astronomical?(render.epoch??render.time??'—'):(render.time??'—')}${seeded?' model '+(bundle.scientific.time?.unit||'dimensionless'):''} · ORTHOGRAPHIC / DISPLAY SPACE`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><title>${escape(title)}</title><metadata>${escape(toJSON(bundle))}</metadata><rect width="100%" height="100%" fill="#080f13"/>${render.commands.map(shape).join('')}<text x="14" y="23" fill="#a3c8bd" font-family="monospace" font-size="11">${escape(title)}</text><text x="14" y="${height-16}" fill="#a3c8bd" font-family="monospace" font-size="10">SHA ${escape(bundle.scientificHash)} · full definitions, precision and limitations in metadata</text></svg>`;
}

export async function toPNG(bundle){
  if(typeof document==='undefined'||typeof Image==='undefined')throw new TypeError('PNG export requires the browser Canvas image encoder.');
  const svg=toSVG(bundle),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'})),image=new Image();
  try{
    await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(new Error('SVG capture could not be decoded.'));image.src=url;});
    const canvas=document.createElement('canvas'),viewport=bundle.display.render.viewport;
    canvas.width=Math.max(1,Math.round(viewport.width*2));canvas.height=Math.max(1,Math.round(viewport.height*2));
    if(canvas.width*canvas.height>16000000)throw new RangeError('PNG export exceeds the 16 megapixel display budget.');
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob)throw new Error('PNG encoder returned no image.');
    return blob;
  }finally{URL.revokeObjectURL(url);}
}
