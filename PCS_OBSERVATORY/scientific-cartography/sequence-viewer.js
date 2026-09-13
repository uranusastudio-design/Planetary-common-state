(function(global){'use strict';
const VALID=Array.from({length:15},(_,i)=>8+4*i);
function install(){
 const root=document.querySelector('[data-sequence-player]');if(!root)return;
 const image=root.querySelector('[data-frame]'),counter=root.querySelector('[data-counter]'),status=root.querySelector('[data-player-status]');
 const range=document.querySelector('[data-view-count]'),summary=document.querySelector('[data-product-summary]'),select=root.querySelector('[data-select-frame]'),links=root.querySelector('[data-bundle-links]');
 const objectSelect=document.querySelector('[data-object-event]'),description=document.querySelector('[data-sequence-description]'),sequenceTitle=document.querySelector('[data-sequence-title]');
 const profiles={
  laniakea:{folder:'output/laniakea-multiview-v2/',name:'CF4 Laniakea watershed',short:'Laniakea',identity:'pcs:watershed:laniakea',fidelity:'RECONSTRUCTED',countField:'voxelCount',count:4079,unit:'4,079 membership voxels',diagnosticAxes:'SG'},
  halley:{folder:'output/halley-multiview-v1/',name:'1P/Halley — Orbit only',short:'1P/Halley — Orbit only',identity:'sbdb:1000036',fidelity:'MODEL-DERIVED OSCULATING ORBIT + OBSERVATION-DERIVED CURRENT STATE',countField:'orbitSampleCount',count:1081,unit:'1,081 Halley orbital samples',diagnosticAxes:'XYZ'},
  'halley-solar-system':{folder:'output/halley-solar-system-context-v1/',name:'1P/Halley + Solar System Context',short:'1P/Halley + Solar System Context',identity:'sbdb:1000036',fidelity:'MODEL-DERIVED REFERENCE ORBITS + OBSERVATION-DERIVED EPOCH STATES',countField:'contextObjectCount',count:14,unit:'Sun + 8 planets + 5 dwarf planets + Halley',diagnosticAxes:'XYZ'}
 };
 const cometProfiles=[
  ['2p','2P/Encke','sbdb:1000025'],['21p','21P/Giacobini–Zinner','sbdb:1000032'],['55p','55P/Tempel–Tuttle','sbdb:1000095'],['67p','67P/Churyumov–Gerasimenko','sbdb:1000012'],['96p','96P/Machholz 1','sbdb:1000061'],['109p','109P/Swift–Tuttle','sbdb:1000140'],['c-1995-o1','C/1995 O1 Hale–Bopp','sbdb:1000132']
 ];
 for(const [slug,name,identity] of cometProfiles){
  const base='output/comet-family-v1/'+slug+'/';
  profiles['comet-'+slug+'-orbit']={folder:base+'orbit-only/',name:name+' — Orbit only',short:name+' — Orbit only',identity,fidelity:'MODEL-DERIVED OSCULATING ORBIT + OBSERVATION-DERIVED EPOCH STATE',countField:'orbitSampleCount',count:1081,unit:'1,081 orbital samples',diagnosticAxes:'XYZ',description:name+' orbit only: source-supported 3D orbit derived from deployed NASA/JPL SBDB osculating elements, with the epoch state from JPL Horizons. Only camera orientation changes.'};
  profiles['comet-'+slug+'-context']={folder:base+'solar-system-context/',name:name+' + Solar System Context',short:name+' + Solar System Context',identity,fidelity:'MODEL-DERIVED OSCULATING ORBIT + OBSERVATION-DERIVED EPOCH STATE',countField:'orbitSampleCount',count:1081,unit:'Sun + 8 planets + 5 dwarf planets + '+name,diagnosticAxes:'XYZ',description:name+' + Solar System Context: the same comet orbit with Sun, eight planets, and five source-supported dwarf planets. Physical linear AU scale; Moon excluded because its deployed state is Earth-centered.'};
 }
 let manifest=null,folder='',index=0,revision=0,frameRevision=0,timer=null,controller=null,diagnostic=null;
 const cache=new Map(),metrics={switchLatencyMs:[],bundleLoads:0};
 const controls=[...root.querySelectorAll('button,select')];
 const requested=new URLSearchParams(location.search),requestedObject=requested.get('object'),requestedProduct=requested.get('product');
 if(objectSelect){if(requestedObject==='sbdb:1000036')objectSelect.value=requestedProduct==='solar-system-context'?'halley-solar-system':'halley';else if(requestedObject==='pcs:watershed:laniakea')objectSelect.value='laniakea';else{const entry=cometProfiles.find(([, ,identity])=>identity===requestedObject);if(entry)objectSelect.value='comet-'+entry[0]+'-'+(requestedProduct==='solar-system-context'?'context':'orbit');}}
 function pause(){clearInterval(timer);timer=null;root.querySelector('[data-play]').setAttribute('aria-pressed','false');}
 function loadImage(url){
  if(cache.has(url))return cache.get(url).promise;
  const item={image:new Image()};
  item.promise=new Promise((resolve,reject)=>{item.image.onload=async()=>{try{await item.image.decode();resolve(item.image);}catch(e){reject(e);}};item.image.onerror=()=>reject(Error('Frame unavailable'));});
  item.promise.catch(()=>{});item.image.src=url;cache.set(url,item);return item.promise;
 }
 function profile(){return profiles[objectSelect?.value]||profiles.laniakea;}
 function downloads(view){
  links.replaceChildren();
  for(const [label,file] of [['Multi-page PDF','product.pdf'],['Contact sheet','contact-sheet.png'],['JSON','view-manifest.json'],['CSV','data.csv'],['Provenance','provenance.json'],['Checksums','manifest.json'],['Frame PNG',view.png],['Frame SVG',view.svg]]){
   const a=document.createElement('a');a.textContent=label;a.href=folder+file;links.append(a);
  }
 }
 async function show(next,guide=null){
  if(!manifest)return;const ticket=++frameRevision,start=performance.now();
  index=(next+manifest.views.length)%manifest.views.length;diagnostic=guide;
  const view=guide||manifest.views[index],url=folder+view.png,keep=new Set([url]);
  if(!guide)for(const n of [index-1,index+1])keep.add(folder+manifest.views[(n+manifest.views.length)%manifest.views.length].png);
  for(const key of cache.keys())if(!keep.has(key))cache.delete(key);
  status.textContent='Loading scientific view…';
  try{
   await loadImage(url);if(ticket!==frameRevision)return;
   const active=profile();image.src=url;image.alt=active.name+' '+view.viewId+', azimuth '+view.azimuth+', elevation '+view.pitch+' degrees';
   counter.textContent=guide?'DIAGNOSTIC · '+view.viewId:(index+1)+' / '+manifest.viewCount;
   select.value=String(index);downloads(view);
   status.textContent='PRE-RENDERED MULTI-VIEW SEQUENCE · NO CESIUM · '+active.fidelity;
   metrics.switchLatencyMs.push(performance.now()-start);
   for(const key of keep)if(key!==url)loadImage(key).catch(()=>{});
  }catch(e){if(ticket===frameRevision){pause();status.textContent='FRAME UNAVAILABLE — retry selection';}}
 }
 async function choose(){
  pause();const count=Number(range.value),active=profile();if(!VALID.includes(count))return;
  const ticket=++revision;++frameRevision;controller?.abort();controller=new AbortController();manifest=null;cache.clear();image.removeAttribute('src');links.replaceChildren();
  controls.forEach(e=>e.disabled=true);status.textContent='Loading '+count+'-view bundle…';
  summary.textContent=active.name+' · '+count+' views · '+active.unit+' · PNG / SVG / PDF / JSON / CSV · fixed orthographic scale · '+active.fidelity;
  sequenceTitle.textContent='SCIENTIFIC VIEW SEQUENCE — '+active.short.toUpperCase();
  description.textContent=active.description||(active===profiles.halley?'1P/Halley orbit only: source-supported 3D orbit derived from deployed JPL SBDB osculating elements, with the current state from JPL Horizons. Select 8–64 deterministic views; only camera orientation changes.':active===profiles['halley-solar-system']?'1P/Halley + Solar System Context: the same Halley orbit with Sun, eight planets, and five source-supported dwarf planets. Reference orbits and epoch states remain distinct. Physical linear AU scale; Moon excluded because its deployed state is Earth-centered. HUMAN REVIEW PENDING.':'Laniakea CF4: 4,079 reconstructed basin-membership voxels, not observed galaxies. Source forensic layer human acceptance: PASS (2026-09-09). Select 8–64 deterministic views; scientific data, scale, target and bounds stay fixed.');
  folder=active.folder+count+'/';
  try{
   const response=await fetch(folder+'view-manifest.json',{signal:controller.signal});if(!response.ok)throw Error('Bundle missing');
   const data=await response.json();if(ticket!==revision)return;
   if(data.viewCount!==count||data.views.length!==count||data.canonicalObjectId!==active.identity||data[active.countField]!==active.count||data.scientificFidelity!==active.fidelity)throw Error('Bundle mismatch');
   manifest=data;metrics.bundleLoads++;index=0;select.replaceChildren(...data.views.map((v,i)=>{const option=document.createElement('option');option.value=i;option.textContent=(i+1)+': az '+v.azimuth.toFixed(1)+'°, elev '+v.pitch.toFixed(1)+'°';return option;}));
   document.querySelector('[data-download-view-spec]').href=folder+'spec.json';root.querySelectorAll('[data-diagnostic]').forEach(button=>{if(active!==profiles.laniakea)button.textContent=button.dataset.diagnostic.replace('plus-sg','+').replace('minus-sg','−').replace('isometric','ISOMETRIC').toUpperCase();else button.textContent=button.dataset.diagnostic.replace('plus-','+').replace('minus-','−').toUpperCase();});
   controls.forEach(e=>e.disabled=false);await show(0);
  }catch(e){if(ticket===revision&&e.name!=='AbortError'){counter.textContent='0 / '+count;status.textContent='BUNDLE UNAVAILABLE — not built or failed to load; no substitute frames';}}
 }
 root.querySelector('[data-prev]').onclick=()=>{pause();show(index-1);};root.querySelector('[data-next]').onclick=()=>{pause();show(index+1);};
 root.querySelector('[data-play]').onclick=()=>{if(timer||!manifest)return;root.querySelector('[data-play]').setAttribute('aria-pressed','true');timer=setInterval(()=>show(index+1),1200);};
 root.querySelector('[data-pause]').onclick=pause;select.onchange=()=>{pause();show(Number(select.value));};
 root.querySelectorAll('[data-diagnostic]').forEach(b=>b.onclick=()=>{pause();const v=manifest?.diagnostics.find(v=>v.viewId===b.dataset.diagnostic);if(v)show(index,v);});
 let dragX=null;image.draggable=false;image.onpointerdown=e=>{dragX=e.clientX;image.setPointerCapture(e.pointerId);};image.onpointerup=e=>{if(dragX!==null&&Math.abs(e.clientX-dragX)>30){pause();show(index+(e.clientX<dragX?1:-1));}dragX=null;};image.onpointercancel=()=>{dragX=null;};
 range.oninput=()=>{summary.textContent='Selected '+range.value+' views — release control to load corresponding bundle';};range.onchange=choose;
 if(objectSelect)objectSelect.onchange=()=>{if(objectSelect.value==='halley-showers'){objectSelect.value='halley';}choose();};
 document.querySelectorAll('[data-view-preset]').forEach(b=>b.onclick=()=>{range.value=b.dataset.viewPreset;choose();});
 document.querySelector('[data-count-minus]').onclick=()=>{range.value=Math.max(8,Number(range.value)-4);choose();};
 document.querySelector('[data-count-plus]').onclick=()=>{range.value=Math.min(64,Number(range.value)+4);choose();};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});global.addEventListener('pagehide',()=>{pause();controller?.abort();cache.clear();});
 global.PCSCartographySequenceDebug=()=>({objectId:manifest?.canonicalObjectId,objectName:manifest?.canonicalName||profile().name,viewCount:manifest?.viewCount,requestedCount:Number(range.value),frame:index+1,diagnostic:diagnostic?.viewId||null,cachedFrames:cache.size,cacheUrls:[...cache.keys()],cesiumLoaded:Boolean(global.Cesium),canvases:document.querySelectorAll('canvas').length,playing:Boolean(timer),...metrics});
 choose();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
})(window);
