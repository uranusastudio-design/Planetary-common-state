(function(global){'use strict';
const VALID=Array.from({length:15},(_,i)=>8+4*i);
function install(){
 const root=document.querySelector('[data-sequence-player]');if(!root)return;
 const image=root.querySelector('[data-frame]'),empty=root.querySelector('[data-viewer-empty]'),counter=root.querySelector('[data-counter]'),status=root.querySelector('[data-player-status]');
 const range=document.querySelector('[data-view-count]'),summary=document.querySelector('[data-product-summary]'),select=root.querySelector('[data-select-frame]'),links=root.querySelector('[data-bundle-links]'),diagnosticControls=root.querySelector('[data-diagnostic-controls]'),diagnosticDescription=root.querySelector('[data-diagnostic-description]'),plateExplanation=root.querySelector('[data-plate-explanation]');
 const objectSelect=document.querySelector('[data-object-event]'),productSelect=document.querySelector('[data-product-type]'),description=document.querySelector('[data-sequence-description]'),sequenceTitle=document.querySelector('[data-sequence-title]');
 const profiles={
  'pcs:watershed:laniakea|WATERSHED_MAP':{folder:'output/laniakea-multiview-v2/',name:'CF4 Laniakea watershed',short:'Laniakea',identity:'pcs:watershed:laniakea',fidelity:'RECONSTRUCTED',countField:'voxelCount',count:4079,unit:'4,079 membership voxels',diagnosticAxes:'SG',availableCounts:VALID},
  'pcs:local-cosmic-web:context|LOCAL_COSMIC_WEB_MULTI_VIEW':{folder:'output/large-scale-phase2-v1/local-cosmic-web/local-cosmic-web-multi-view/',name:'Local Cosmic Web — basin boundary context',short:'Local Cosmic Web',identity:'pcs:local-cosmic-web:context',fidelity:'RECONSTRUCTED BOUNDARY SAMPLES + REFERENCE CONTEXT',countField:'viewCount',count:32,unit:'six separate source-voxel boundary samples',diagnosticAxes:'SG',availableCounts:[32],description:'Local Cosmic Web: six separate CF4 watershed boundary-sample structures in one Supergalactic Cartesian frame. Relative position and scale are preserved. This is not complete basin volume geometry; no synthetic filaments, surfaces, or void boundaries are added.'},
  'pcs:watershed:laniakea|GROUPS_MAP':{folder:'output/large-scale-phase2-v1/laniakea/groups-map/',name:'Laniakea — Groups Map',short:'Laniakea Groups',identity:'pcs:watershed:laniakea',fidelity:'RECONSTRUCTED STRUCTURE + EXPLICIT CONTEXT LAYERS',countField:'recordCount',count:2174,unit:'2,174 CF4 group context records',diagnosticAxes:'SG',availableCounts:[8,16,32,64],description:'CF4 group catalog context inside the fixed Laniakea display bounds. Basin membership is not claimed; only camera orientation changes.'},
  'pcs:watershed:laniakea|PECULIAR_VELOCITY_MAP':{folder:'output/large-scale-phase2-v1/laniakea/peculiar-velocity-map/',name:'Laniakea — Peculiar Velocity Map',short:'Laniakea Velocity',identity:'pcs:watershed:laniakea',fidelity:'RECONSTRUCTED STRUCTURE + EXPLICIT CONTEXT LAYERS',countField:'recordCount',count:12,unit:'12 CF4 reconstructed grid vectors',diagnosticAxes:'SG',availableCounts:[8,16,32,64],description:'Twelve source-supported CF4 reconstructed velocity-grid vectors inside the fixed watershed bounds. They remain distinct from CF2 radial peculiar velocities; no vectors are duplicated or invented.'},
  'pcs:watershed:laniakea|COMPOSITE_MAP':{folder:'output/large-scale-phase2-v1/laniakea/composite-map/',name:'Laniakea — Composite Map',short:'Laniakea Composite',identity:'pcs:watershed:laniakea',fidelity:'RECONSTRUCTED STRUCTURE + EXPLICIT CONTEXT LAYERS',countField:'recordCount',count:6265,unit:'4,079 voxels + 2,174 groups + 12 vectors',diagnosticAxes:'SG',availableCounts:[8,16,32,64],description:'The accepted CF4 watershed with explicitly separated group and reconstructed velocity context. Same geometry, bounds, scale, and data subset across views.'},
  'pcs:local-cosmic-web:context|LOCAL_COSMIC_WEB_GROUPS_MAP':{folder:'output/large-scale-phase2-v1/local-cosmic-web/local-cosmic-web-groups-map/',name:'Local Cosmic Web — Groups Map',short:'Local Web Groups',identity:'pcs:local-cosmic-web:context',fidelity:'RECONSTRUCTED BOUNDARY SAMPLES + REFERENCE CONTEXT',countField:'recordCount',count:7924,unit:'7,924 CF4 group context records',diagnosticAxes:'SG',availableCounts:[8,16,32,64],description:'CF4 group context in the shared Local Cosmic Web frame. No group is reclassified as watershed geometry; only camera orientation changes.'},
  'pcs:local-cosmic-web:context|LOCAL_COSMIC_WEB_VELOCITY_CONTEXT':{folder:'output/large-scale-phase2-v1/local-cosmic-web/local-cosmic-web-velocity-context/',name:'Local Cosmic Web — Velocity Context',short:'Local Web Velocity',identity:'pcs:local-cosmic-web:context',fidelity:'RECONSTRUCTED BOUNDARY SAMPLES + REFERENCE CONTEXT',countField:'recordCount',count:512,unit:'512 CF4 reconstructed grid vectors',diagnosticAxes:'SG',availableCounts:[8,16,32,64],description:'The deployed 512-vector CF4 reconstructed velocity context in one fixed Supergalactic frame. It is not CF2 radial velocity and is not independently refit per view.'},
  'pcs:local-cosmic-web:context|LOCAL_COSMIC_WEB_COMPOSITE_MAP':{folder:'output/large-scale-phase2-v1/local-cosmic-web/local-cosmic-web-composite-map/',name:'Local Cosmic Web — Composite Map',short:'Local Web Composite',identity:'pcs:local-cosmic-web:context',fidelity:'RECONSTRUCTED BOUNDARY SAMPLES + REFERENCE CONTEXT',countField:'recordCount',count:22106,unit:'boundary samples + groups + velocity + repeller/reference context',diagnosticAxes:'SG',availableCounts:[8,16,32,64],description:'A fixed-scale composite of source-provided basin boundary samples, groups, velocity, repeller samples, and labeled reference anchors. No synthetic walls, filaments, or void boundaries are added.'},
  'pcs:survey-region:cosmic-web-context|COSMIC_WEB_STRUCTURE_MAP':{folder:'output/cosmic-web-audit-v1/cosmic-web-structure-map/',name:'Cosmic Web — Published Filament Structure',short:'Cosmic Web Structure',identity:'pcs:survey-region:cosmic-web-context',fidelity:'RECONSTRUCTED',countField:'recordCount',count:2306,unit:'2,306 published Bisous filament spines / 102,417 vertices',diagnosticAxes:'XYZ',availableCounts:[32,64],description:'Published SDSS DR8 Bisous filament geometry in observer-centered ICRS Cartesian comoving Mpc/h. Survey footprint remains visible; blank regions are not physical voids. Only camera orientation changes.'},
  'sbdb:1000036|ORBIT_ONLY':{folder:'output/halley-multiview-v1/',name:'1P/Halley — Orbit only',short:'1P/Halley — Orbit only',identity:'sbdb:1000036',fidelity:'MODEL-DERIVED OSCULATING ORBIT + OBSERVATION-DERIVED CURRENT STATE',countField:'orbitSampleCount',count:1081,unit:'1,081 Halley orbital samples',diagnosticAxes:'XYZ',availableCounts:[8,16,32,64]},
  'sbdb:1000036|SOLAR_SYSTEM_CONTEXT':{folder:'output/halley-solar-system-context-v1/',name:'1P/Halley + Solar System Context',short:'1P/Halley + Solar System Context',identity:'sbdb:1000036',fidelity:'MODEL-DERIVED REFERENCE ORBITS + OBSERVATION-DERIVED EPOCH STATES',countField:'contextObjectCount',count:14,unit:'Sun + 8 planets + 5 dwarf planets + Halley',diagnosticAxes:'XYZ',availableCounts:[8,16,32,64]}
 };
 function labelDiagnostics(axes='SG'){
  root.querySelectorAll('[data-diagnostic]').forEach(button=>{
   const id=button.dataset.diagnostic;
   if(id==='isometric'){button.textContent='ISOMETRIC';return;}
   const sign=id.startsWith('plus-')?'+':'−',axis=id.at(-1).toUpperCase();button.textContent=sign+(axes==='XYZ'?axis:'SG'+axis);
  });
 }
 const cometProfiles=[
  ['2p','2P/Encke','sbdb:1000025'],['21p','21P/Giacobini–Zinner','sbdb:1000032'],['55p','55P/Tempel–Tuttle','sbdb:1000095'],['67p','67P/Churyumov–Gerasimenko','sbdb:1000012'],['96p','96P/Machholz 1','sbdb:1000061'],['109p','109P/Swift–Tuttle','sbdb:1000140'],['c-1995-o1','C/1995 O1 Hale–Bopp','sbdb:1000132']
 ];
 for(const [slug,name,identity] of cometProfiles){
  const base='output/comet-family-v1/'+slug+'/';
  profiles[identity+'|ORBIT_ONLY']={folder:base+'orbit-only/',name:name+' — Orbit only',short:name+' — Orbit only',identity,fidelity:'MODEL-DERIVED OSCULATING ORBIT + OBSERVATION-DERIVED EPOCH STATE',countField:'orbitSampleCount',count:1081,unit:'1,081 orbital samples',diagnosticAxes:'XYZ',availableCounts:[8,16,32,64],description:name+' orbit only: source-supported 3D orbit derived from deployed NASA/JPL SBDB osculating elements, with the epoch state from JPL Horizons. Only camera orientation changes.'};
  profiles[identity+'|SOLAR_SYSTEM_CONTEXT']={folder:base+'solar-system-context/',name:name+' + Solar System Context',short:name+' + Solar System Context',identity,fidelity:'MODEL-DERIVED OSCULATING ORBIT + OBSERVATION-DERIVED EPOCH STATE',countField:'orbitSampleCount',count:1081,unit:'Sun + 8 planets + 5 dwarf planets + '+name,diagnosticAxes:'XYZ',availableCounts:[8,16,32,64],description:name+' + Solar System Context: the same comet orbit with Sun, eight planets, and five source-supported dwarf planets. Physical linear AU scale; Moon excluded because its deployed state is Earth-centered.'};
 }
 const interstellarProfiles=[['1i','1I/2017 U1 (ʻOumuamua)','interstellar:1I',1791],['2i','2I/Borisov','interstellar:2I',671],['3i','3I/ATLAS','interstellar:3I',595]];
 for(const [slug,name,identity,count] of interstellarProfiles)for(const [mode,type,label] of [['open-trajectory','OPEN_TRAJECTORY','Open Trajectory'],['inbound-outbound-context','INBOUND_OUTBOUND_CONTEXT','Inbound / Outbound Context'],['solar-system-context','SOLAR_SYSTEM_CONTEXT','Solar System Context']])profiles[identity+'|'+type]={folder:`output/interstellar-cartography-v1/${slug}/${mode}/`,name:name+' — '+label,short:name+' — '+label,identity,fidelity:'EPHEMERIS-DERIVED OPEN HYPERBOLIC TRAJECTORY',countField:'trajectorySampleCount',count,unit:`${count.toLocaleString()} cached Horizons trajectory samples`,diagnosticAxes:'XYZ',availableCounts:[8,16,32,64],description:`${name}: source-supported open hyperbolic Horizons trajectory. The path stops at cached coverage; no closure, extrapolation, or future propagation.`};
 let manifest=null,folder='',index=0,revision=0,frameRevision=0,timer=null,controller=null,diagnostic=null,selectedProduct=null,selectedProductId=null,displayedProductId=null,metadataProductId=null;
 const cache=new Map(),metrics={switchLatencyMs:[],bundleLoads:0};
 const controls=[...document.querySelectorAll('[data-sequence-player] button,[data-sequence-player] select,[data-count-minus],[data-count-plus],[data-view-preset]')];
 function pause(){clearInterval(timer);timer=null;root.querySelector('[data-play]').setAttribute('aria-pressed','false');}
 function clearFrame(message){image.removeAttribute('src');image.alt='';image.hidden=true;empty.hidden=false;empty.textContent=message;plateExplanation.hidden=true;plateExplanation.textContent='';displayedProductId=null;folder='';index=0;diagnostic=null;select.replaceChildren();links.replaceChildren();const specLink=document.querySelector('[data-download-view-spec]');if(specLink)specLink.removeAttribute('href');}
 function showFrame(url,alt,productId){image.src=url;image.alt=alt;image.hidden=false;empty.hidden=true;displayedProductId=productId;}
 function loadImage(url){
  if(cache.has(url))return cache.get(url).promise;
  const item={image:new Image()};
  item.promise=new Promise((resolve,reject)=>{item.image.onload=async()=>{try{await item.image.decode();resolve(item.image);}catch(e){reject(e);}};item.image.onerror=()=>reject(Error('Frame unavailable'));});
  item.promise.catch(()=>{});item.image.src=url;cache.set(url,item);return item.promise;
 }
 function profile(){const objectId=selectedProduct?.canonicalObjectId||objectSelect?.value||'',productType=selectedProduct?.productType||productSelect?.value||'';return profiles[objectId+'|'+productType]||null;}
 function downloads(view){
  links.replaceChildren();
  const pdfs=manifest.pdfVolumes?.map((item,index)=>[`Multi-page PDF ${manifest.pdfVolumes.length>1?`vol. ${index+1} (${item.firstView}–${item.lastView})`:''}`.trim(),item.file])||[['Multi-page PDF','product.pdf']];
  for(const [label,file] of [...pdfs,['Contact sheet','contact-sheet.png'],['JSON','view-manifest.json'],['CSV','data.csv'],['Provenance','provenance.json'],['Checksums','manifest.json'],['Frame PNG',view.png],['Frame SVG',view.svg]]){
   const a=document.createElement('a');a.textContent=label;a.href=folder+file;links.append(a);
  }
 }
 function plateDownloads(product){
  links.replaceChildren();
  for(const fileFormat of product.availableFormats||[]){const href=product.files?.[fileFormat];if(!href)continue;const a=document.createElement('a');a.textContent=fileFormat;a.href=href;links.append(a);}
  for(const [label,path] of [['Manifest',product.manifestPath],['Provenance',product.provenancePath]])if(path){const a=document.createElement('a');a.textContent=label;a.href=path;links.append(a);}
 }
 async function showPlate(product,ticket){
  const url=product.files?.PNG||product.previewPath;if(!url)throw Error('Plate unavailable');
  status.textContent='Loading scientific plate…';await loadImage(url);if(ticket!==revision)return;
  showFrame(url,product.title+' scientific plate',selectedProductId);counter.textContent='1 / 1';select.replaceChildren(new Option('1: scientific plate','0'));select.value='0';
  sequenceTitle.textContent='SCIENTIFIC PLATE — '+product.title.toUpperCase();description.textContent=[product.coordinateFrame,product.units,product.scientificFidelity].filter(Boolean).join(' · ')+' · Source-backed static Cartography product.';
  summary.textContent=[product.title,'1 view',(product.availableFormats||[]).join(' / '),product.coordinateFrame,product.units,product.scientificFidelity].filter(Boolean).join(' · ');
  plateExplanation.textContent=[product.legendText,product.limitationsSummary].filter(Boolean).join(' LIMITATION: ');plateExplanation.hidden=!plateExplanation.textContent;
  plateDownloads(product);const specLink=document.querySelector('[data-download-view-spec]');if(specLink)specLink.href=product.files?.JSON||product.manifestPath||url;
  controls.forEach(e=>e.disabled=true);const diagnostics=product.diagnosticViews||[];diagnosticControls.hidden=!diagnostics.length;diagnosticDescription.hidden=!diagnostics.length;labelDiagnostics(product.diagnosticAxes);root.querySelectorAll('[data-diagnostic]').forEach(button=>{button.disabled=!diagnostics.some(view=>view.id===button.dataset.diagnostic);});range.replaceChildren(new Option('1','1'));range.value='1';range.disabled=true;status.textContent='SCIENTIFIC PLATE · PRE-RENDERED · NO CESIUM · '+product.scientificFidelity;
 }
 async function showPlateDiagnostic(view){if(!view?.path)return;pause();status.textContent='Loading diagnostic view…';await loadImage(view.path);showFrame(view.path,(selectedProduct?.title||'Scientific plate')+' '+view.id,selectedProductId);counter.textContent='DIAGNOSTIC · '+view.id;status.textContent='DIAGNOSTIC VIEW · '+(selectedProduct?.diagnosticAxes||'SOURCE FRAME')+' · '+selectedProduct.scientificFidelity;}
 async function show(next,guide=null){
  if(!manifest)return;const ticket=++frameRevision,start=performance.now();
  index=(next+manifest.views.length)%manifest.views.length;diagnostic=guide;
  const view=guide||manifest.views[index],url=folder+view.png,keep=new Set([url]);
  if(!guide)for(const n of [index-1,index+1])keep.add(folder+manifest.views[(n+manifest.views.length)%manifest.views.length].png);
  for(const key of cache.keys())if(!keep.has(key))cache.delete(key);
  status.textContent='Loading scientific view…';
  try{
   await loadImage(url);if(ticket!==frameRevision)return;
   const active=profile();if(!active)return;showFrame(url,active.name+' '+view.viewId+', azimuth '+view.azimuth+', elevation '+view.pitch+' degrees',selectedProductId);
   counter.textContent=guide?'DIAGNOSTIC · '+view.viewId:(index+1)+' / '+manifest.viewCount;
   select.value=String(index);downloads(view);
   status.textContent='PRE-RENDERED MULTI-VIEW SEQUENCE · NO CESIUM · '+active.fidelity;
   metrics.switchLatencyMs.push(performance.now()-start);
   for(const key of keep)if(key!==url)loadImage(key).catch(()=>{});
  }catch(e){if(ticket===frameRevision){pause();status.textContent='FRAME UNAVAILABLE — retry selection';}}
 }
 async function choose(event){
  pause();if(event?.detail?.selectedProduct!==undefined){selectedProduct=event.detail.selectedProduct;selectedProductId=event.detail.selectedProductId||null;}const active=profile(),plate=!active&&selectedProduct?.viewCount===1?selectedProduct:null;
  if(active){diagnosticControls.hidden=false;diagnosticDescription.hidden=false;labelDiagnostics(active.diagnosticAxes);const previous=Number(range.value),counts=active.availableCounts;range.replaceChildren(...counts.map(count=>{const item=document.createElement('option');item.value=String(count);item.textContent=String(count);return item;}));range.value=String(counts.includes(previous)?previous:(counts.includes(32)?32:counts[0]));}const count=Number(range.value);
  const ticket=++revision;++frameRevision;controller?.abort();controller=new AbortController();manifest=null;cache.clear();metadataProductId=selectedProductId;clearFrame('LOADING SELECTED CARTOGRAPHY PRODUCT');controls.forEach(e=>e.disabled=true);range.disabled=true;
  if(plate){try{await showPlate(plate,ticket);}catch(e){if(ticket===revision){clearFrame('REGISTERED CARTOGRAPHY VIEW UNAVAILABLE');counter.textContent='0 / 1';sequenceTitle.textContent='REGISTERED CARTOGRAPHY VIEW UNAVAILABLE';description.textContent='The selected product has a registered static view, but its image failed to load. No previous product frame is retained.';summary.textContent=selectedProduct?.title||'Selected Cartography product';status.textContent='PLATE UNAVAILABLE — failed to load; no substitute image';}}return;}
  if(!active){controls.forEach(e=>e.disabled=true);range.replaceChildren(new Option('0','0'));range.value='0';range.disabled=true;counter.textContent='0 / 0';const canonicalData=Boolean(selectedProduct);clearFrame(canonicalData?'NO GEOMETRIC VIEW REGISTERED':'SELECT A REGISTERED PRODUCT');sequenceTitle.textContent=canonicalData?'NO GEOMETRIC VIEW REGISTERED':'SELECT A SCIENTIFIC PRODUCT';description.textContent=canonicalData?'Canonical scientific data exists, but this product has no rendered geometric view. Registered static scientific products remain available in the gallery below.':'Choose a registered static product or view sequence from the scientific product gallery below.';summary.textContent=canonicalData?selectedProduct.title+' · CANONICAL SCIENTIFIC DATA · registry/data product only':'Waiting for a registered product selection from the gallery.';status.textContent=canonicalData?'NO GEOMETRIC VIEW REGISTERED — static products remain available':'READY — select a registered scientific product';return;}
  if(!VALID.includes(count))return;
  status.textContent='Loading '+count+'-view bundle…';
  summary.textContent=active.name+' · '+count+' views · '+active.unit+' · PNG / SVG / PDF / JSON / CSV · fixed orthographic scale · '+active.fidelity;
  sequenceTitle.textContent='SCIENTIFIC VIEW SEQUENCE — '+active.short.toUpperCase();
  description.textContent=active.description||(active.identity==='sbdb:1000036'&&productSelect.value==='ORBIT_ONLY'?'1P/Halley orbit only: source-supported 3D orbit derived from deployed JPL SBDB osculating elements, with the current state from JPL Horizons. Select 8–64 deterministic views; only camera orientation changes.':active.identity==='sbdb:1000036'&&productSelect.value==='SOLAR_SYSTEM_CONTEXT'?'1P/Halley + Solar System Context: the same Halley orbit with Sun, eight planets, and five source-supported dwarf planets. Reference orbits and epoch states remain distinct. Physical linear AU scale; Moon excluded because its deployed state is Earth-centered. HUMAN REVIEW PENDING.':'Laniakea CF4: 4,079 reconstructed basin-membership voxels, not observed galaxies. Source forensic layer human acceptance: PASS (2026-09-09). Select 8–64 deterministic views; scientific data, scale, target and bounds stay fixed.');
  folder=active.folder+count+'/';
  try{
   const response=await fetch(folder+'view-manifest.json',{signal:controller.signal});if(!response.ok)throw Error('Bundle missing');
   const data=await response.json();if(ticket!==revision)return;
   if(data.viewCount!==count||data.views.length!==count||data.canonicalObjectId!==active.identity||data[active.countField]!==active.count||data.scientificFidelity!==active.fidelity)throw Error('Bundle mismatch');
   manifest=data;metrics.bundleLoads++;index=0;select.replaceChildren(...data.views.map((v,i)=>{const option=document.createElement('option');option.value=i;option.textContent=(i+1)+': az '+v.azimuth.toFixed(1)+'°, elev '+v.pitch.toFixed(1)+'°';return option;}));
   document.querySelector('[data-download-view-spec]').href=folder+'spec.json';root.querySelectorAll('[data-diagnostic]').forEach(button=>{if(active.diagnosticAxes!=='SG')button.textContent=button.dataset.diagnostic.replace('plus-sg','+').replace('minus-sg','−').replace('isometric','ISOMETRIC').toUpperCase();else button.textContent=button.dataset.diagnostic.replace('plus-','+').replace('minus-','−').toUpperCase();});
   controls.forEach(e=>e.disabled=false);range.disabled=false;await show(0);
  }catch(e){if(ticket===revision&&e.name!=='AbortError'){clearFrame('REGISTERED CARTOGRAPHY VIEW UNAVAILABLE');counter.textContent='0 / '+count;status.textContent='BUNDLE UNAVAILABLE — not built or failed to load; no substitute frames';}}
 }
 root.querySelector('[data-prev]').onclick=()=>{pause();show(index-1);};root.querySelector('[data-next]').onclick=()=>{pause();show(index+1);};
 root.querySelector('[data-play]').onclick=()=>{if(timer||!manifest)return;root.querySelector('[data-play]').setAttribute('aria-pressed','true');timer=setInterval(()=>show(index+1),1200);};
 root.querySelector('[data-pause]').onclick=pause;select.onchange=()=>{pause();show(Number(select.value));};
 root.querySelectorAll('[data-diagnostic]').forEach(b=>b.onclick=()=>{pause();const v=manifest?.diagnostics.find(v=>v.viewId===b.dataset.diagnostic);if(v)show(index,v);else showPlateDiagnostic(selectedProduct?.diagnosticViews?.find(view=>view.id===b.dataset.diagnostic));});
 let dragX=null;image.draggable=false;image.onpointerdown=e=>{dragX=e.clientX;image.setPointerCapture(e.pointerId);};image.onpointerup=e=>{if(dragX!==null&&Math.abs(e.clientX-dragX)>30){pause();show(index+(e.clientX<dragX?1:-1));}dragX=null;};image.onpointercancel=()=>{dragX=null;};
 range.oninput=()=>{summary.textContent='Selected '+range.value+' views — release control to load corresponding bundle';};range.onchange=choose;
 global.addEventListener('pcs-cartography-selection',choose);
 document.querySelectorAll('[data-view-preset]').forEach(b=>b.onclick=()=>{range.value=b.dataset.viewPreset;choose();});
 document.querySelector('[data-count-minus]').onclick=()=>{const counts=profile()?.availableCounts||[],position=counts.indexOf(Number(range.value));if(position>0){range.value=String(counts[position-1]);choose();}};
 document.querySelector('[data-count-plus]').onclick=()=>{const counts=profile()?.availableCounts||[],position=counts.indexOf(Number(range.value));if(position>=0&&position<counts.length-1){range.value=String(counts[position+1]);choose();}};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});global.addEventListener('pagehide',()=>{pause();controller?.abort();cache.clear();});
 global.PCSCartographySequenceDebug=()=>({objectId:selectedProduct?.canonicalObjectId||objectSelect?.value||null,objectName:manifest?.canonicalName||profile()?.name||selectedProduct?.title||null,productType:selectedProduct?.productType||productSelect?.value||null,selectedProductId,displayedProductId,metadataProductId,frameSource:image.getAttribute('src')||null,emptyState:empty.hidden?null:empty.textContent,viewCount:manifest?.viewCount,requestedCount:Number(range.value),frame:manifest?index+1:0,diagnostic:diagnostic?.viewId||null,cachedFrames:cache.size,cacheUrls:[...cache.keys()],cesiumLoaded:Boolean(global.Cesium),canvases:document.querySelectorAll('canvas').length,playing:Boolean(timer),...metrics});
 choose(global.PCSCartographySelectionState?{detail:global.PCSCartographySelectionState}:undefined);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
})(window);
