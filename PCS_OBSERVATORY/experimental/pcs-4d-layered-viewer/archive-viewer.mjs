import {loadArchive, loadArchiveProduct, loadArchiveCollection, archiveAssetUrl, fetchArchiveAsset} from './archive-data.mjs';
import {sha256} from './science.mjs';

// The archive and the orbital comparison workspace share a page, not an
// assumed coordinate system. This renderer only projects stored source XYZ.
const host = document.querySelector('#archive-workspace');
const finite3 = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
const printable = value => value == null ? 'Not declared by source' : typeof value === 'object' ? JSON.stringify(value) : String(value);
const count = value => Number(value || 0).toLocaleString();
const archiveBase = new URL('../../scientific-cartography/', import.meta.url);
const admittedTemporal = new Set(['sun','mercury','venus','earth','mars','jupiter','saturn','uranus','neptune','sbdb:20000001','sbdb:20134340','sbdb:20136199','sbdb:20136108','sbdb:20136472','interstellar:2I','interstellar:3I','interstellar:2i','interstellar:3i']);

if (host) {
  host.innerHTML = `
    <div class="archive-heading"><div><p class="archive-eyebrow">SCIENTIFIC ARCHIVE · DEMO V1</p><h2>完整科學資料庫</h2><p class="archive-intro">依原始產品探索資料。空間座標、天空位置與時間序列保留各自的單位、時標及科學限制。</p></div><span data-archive-total>正在核對產品…</span></div>
    <p class="archive-status" data-archive-status role="status" aria-live="polite">正在驗證凍結產品登錄表與來源…</p>
    <div class="archive-filters">
      <label>搜尋產品<input data-archive-search type="search" placeholder="Name, object ID, source…" autocomplete="off"></label>
      <label>Physical scale<select data-archive-scale><option value="">All scales</option></select></label>
      <label>Object class<select data-archive-class><option value="">All classes</option></select></label>
      <label>Product type<select data-archive-type><option value="">All product types</option></select></label>
    </div>
    <div class="archive-layout">
      <aside class="archive-library"><div class="archive-library-heading"><h3>Products</h3><output data-archive-count>—</output></div><select data-archive-products size="11" aria-label="Scientific archive product"></select><p class="archive-hint">保留每個登錄項目；同一產品在不同登錄表的成員關係也完整保留。</p><label class="archive-supplement-label">Related composition<select data-archive-supplements aria-label="Related scientific composition"><option value="">Choose a related composition</option></select></label><p class="archive-hint">相關研究組圖獨立列出，不增加已登錄產品數。</p></aside>
      <div class="archive-product">
        <div class="archive-product-heading"><div><p data-archive-kind class="archive-eyebrow">SOURCE PRODUCT</p><h3 data-archive-title>選擇科學產品</h3></div><span data-archive-capability class="archive-badge">WAITING FOR DATA</span></div>
        <dl data-archive-contract class="archive-contract"></dl>
        <div class="archive-view-tabs" role="group" aria-label="Product views"><button data-archive-view="scene" disabled>3D · Native XYZ</button><button data-archive-view="figure" disabled>Original figure</button><button data-archive-view="records" disabled>Source records</button><button data-archive-orbit disabled>Load orbital comparison ↓</button></div>
        <section class="archive-scene" data-archive-scene-panel hidden aria-label="Source-native 3D display">
          <div class="archive-camera-controls"><div class="archive-presets"><button data-archive-camera="free">Free orbit</button><button data-archive-camera="xy">XY</button><button data-archive-camera="xz">XZ</button><button data-archive-camera="yz">YZ</button></div><button data-archive-reset>Reset</button><button data-archive-zoom="in" aria-label="Zoom in archive scene">＋</button><button data-archive-zoom="out" aria-label="Zoom out archive scene">−</button></div>
          <div class="archive-canvas-wrap"><canvas data-archive-canvas tabindex="0" aria-label="Source-native 3D coordinates. Drag or use arrow keys to rotate. Shift drag to pan. Scroll or use plus and minus to zoom."></canvas><div class="archive-scene-label"><span data-archive-scene-frame></span><strong>PHYSICAL LINEAR · SOURCE GEOMETRY</strong></div><div class="archive-scene-bottom"><span>拖曳旋轉 · Shift 平移 · 滾輪縮放</span><span data-archive-scale-label></span></div></div>
          <div class="archive-scene-controls"><label><input data-archive-points type="checkbox" checked> Source points</label><label><input data-archive-paths type="checkbox" checked> Stored paths</label><label>Opacity <input data-archive-opacity type="range" min="0" max="1" step="0.05" value="1"></label><span data-archive-geometry-count></span></div>
          <p class="archive-hint">鏡頭與顯示設定不改變來源座標。靜態來源不產生時間演化；沒有逐點時間的幾何路徑不當作天體運動軌跡。標記大小不代表天體、空洞或結構的半徑。</p>
        </section>
        <section class="archive-figure" data-archive-figure-panel hidden aria-label="Original scientific figure"><p data-archive-figure-status class="archive-hint"></p><a data-archive-figure-link target="_blank" rel="noopener"><img data-archive-figure-image alt=""></a></section>
        <section class="archive-records" data-archive-records-panel hidden aria-label="Original source records">
          <div class="archive-record-controls"><label>Source collection<select data-archive-collection></select></label><label>Search all loaded records<input data-archive-record-search type="search" autocomplete="off" placeholder="Exact ID, name or field value…"></label></div>
          <p class="archive-hint" data-archive-record-status role="status"></p>
          <div class="archive-table-wrap"><table><thead><tr><th scope="col">Source row</th><th scope="col">Identity / name</th><th scope="col">Fields · select to inspect the complete record</th></tr></thead><tbody data-archive-rows></tbody></table></div>
          <div class="archive-pagination"><button data-archive-prev>← Previous 50</button><output data-archive-page></output><button data-archive-next>Next 50 →</button></div>
          <details data-archive-record-details><summary>Selected original record · all fields</summary><pre data-archive-record-json></pre><button data-archive-record-export disabled>Export selected record + provenance · JSON</button></details>
        </section>
        <div class="archive-limitations"><h4>Data capability &amp; limitations</h4><ul data-archive-limitations></ul></div>
        <div class="archive-downloads"><h4>Original scientific exports</h4><div data-archive-downloads></div></div>
        <details class="archive-provenance"><summary>Metadata, provenance &amp; verified source files</summary><dl data-archive-source-summary class="archive-contract"></dl><p class="archive-hint">此處為 metadata 概覽；大型資料陣列顯示筆數。完整記錄可在 Source records 檢查，原始 JSON 匯出保留所有欄位。</p><pre data-archive-metadata></pre><ul data-archive-sources></ul></details>
      </div>
    </div>`;

  const $ = selector => host.querySelector(selector);
  const canvas = $('[data-archive-canvas]');
  const ctx = canvas.getContext('2d');
  const state = {ready:false, entries:[], supplements:[], matched:[], selectedEntryKey:null, loaded:null, loading:false, error:null,
    generation:0, collectionGeneration:0, previewGeneration:0, records:[], filteredRows:[], collections:[], collectionId:null,
    activeCollection:null, collectionLoading:false, collectionError:null, previewError:null,
    page:0, selectedRecord:null, selectedRecordIndex:null, view:null, previewUrl:null, previewPath:null,
    camera:{yaw:0.65,pitch:-0.35,zoom:1,pan:[0,0],target:[0,0,0],radius:1,mode:'free'},
    sceneVisible:{points:true,paths:true,opacity:1}, frame:0, dimensions:{width:1,height:1}, lastDraw:null};
  const status = (message,error=false) => { $('[data-archive-status]').textContent=message; $('[data-archive-status]').classList.toggle('archive-error',error); };
  const addOption = (select,value,label) => { const option=document.createElement('option'); option.value=value; option.textContent=label; select.append(option); };
  const sourceUrl = raw => { if(typeof raw!=='string')return null; try { const url=new URL(raw,archiveBase); return url.origin===archiveBase.origin&&url.href.startsWith(archiveBase.href)?url.href:null; }catch{return null;} };
  const assetValues = entry => [...new Map(Object.values(entry?.assets||{}).filter(pin=>pin&&typeof pin.path==='string').map(pin=>[pin.path,pin])).values()];
  const assetFor = (entry,raw,role) => entry?.assets?.[role] || assetValues(entry).find(pin=>archiveAssetUrl(pin)===sourceUrl(raw));
  const rowId = (row,index) => row?.id ?? row?.canonicalObjectId ?? row?.sourceId ?? row?.source_id ?? row?.objectId ?? row?.name ?? row?.index ?? index;
  const summaryPair = (container,key,value) => { const dt=document.createElement('dt'),dd=document.createElement('dd'); dt.textContent=key; dd.textContent=printable(value); container.append(dt,dd); };
  const allEntries = () => [...state.entries,...state.supplements];
  function metadataOverview(value) {
    if(Array.isArray(value))return value.length>20?{displayOnly:'Large array summarized in this metadata overview; inspect source records or download the original JSON.',itemCount:value.length}:value.map(metadataOverview);
    if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,metadataOverview(item)]));
    return value;
  }

  function clearProduct() {
    state.loaded=null;state.records=[];state.filteredRows=[];state.collections=[];state.collectionId=null;state.page=0;state.selectedRecord=null;state.selectedRecordIndex=null;
    state.activeCollection=null;state.collectionLoading=false;state.collectionError=null;state.previewError=null;state.lastDraw=null;
    state.collectionGeneration++;state.previewGeneration++;
    if(state.previewUrl)URL.revokeObjectURL(state.previewUrl);state.previewUrl=null;state.previewPath=null;
    $('[data-archive-title]').textContent='選擇科學產品';$('[data-archive-kind]').textContent='SOURCE PRODUCT';$('[data-archive-capability]').textContent='WAITING FOR DATA';
    for(const selector of ['[data-archive-contract]','[data-archive-limitations]','[data-archive-downloads]','[data-archive-source-summary]','[data-archive-sources]','[data-archive-rows]','[data-archive-collection]'])$(selector).replaceChildren();
    $('[data-archive-metadata]').textContent='';$('[data-archive-record-json]').textContent='';$('[data-archive-figure-image]').removeAttribute('src');$('[data-archive-figure-link]').removeAttribute('href');
    $('[data-archive-record-status]').textContent='No product loaded.';$('[data-archive-record-export]').disabled=true;$('[data-archive-orbit]').disabled=true;
    for(const button of host.querySelectorAll('[data-archive-view]'))button.disabled=true;
    for(const selector of ['[data-archive-scene-panel]','[data-archive-figure-panel]','[data-archive-records-panel]'])$(selector).hidden=true;
    state.view=null;requestDraw();
  }

  function refreshFilters() {
    for(const [selector,key,label]of [['[data-archive-scale]','physicalScale','All scales'],['[data-archive-class]','objectClass','All classes'],['[data-archive-type]','productType','All product types']]){
      const select=$(selector);select.replaceChildren();addOption(select,'',label);
      [...new Set(state.entries.map(entry=>entry[key]).filter(Boolean))].sort().forEach(value=>addOption(select,value,value));
    }
    const select=$('[data-archive-supplements]');select.replaceChildren();addOption(select,'','Choose a related composition');
    state.supplements.forEach(entry=>addOption(select,entry.entryKey,entry.title||entry.productId||entry.entryKey));
  }

  function filterProducts({selectFirst=true}={}) {
    const query=$('[data-archive-search]').value.trim().toLocaleLowerCase(),scale=$('[data-archive-scale]').value,objectClass=$('[data-archive-class]').value,type=$('[data-archive-type]').value;
    state.matched=state.entries.filter(entry=>(!scale||entry.physicalScale===scale)&&(!objectClass||entry.objectClass===objectClass)&&(!type||entry.productType===type)&&(!query||[entry.title,entry.productId,entry.canonicalObjectId,entry.objectClass,...(entry.sourceDatasets||[])].some(value=>String(value||'').toLocaleLowerCase().includes(query))));
    const select=$('[data-archive-products]');select.replaceChildren();
    for(const entry of state.matched)addOption(select,entry.entryKey,`${entry.title||entry.productId} · ${entry.productType||'SOURCE PRODUCT'}`);
    $('[data-archive-count]').textContent=`${count(state.matched.length)} / ${count(state.entries.length)}`;
    if(state.matched.some(entry=>entry.entryKey===state.selectedEntryKey))select.value=state.selectedEntryKey;
    else if(selectFirst&&state.matched.length)void selectProduct(state.matched[0].entryKey);
    else if(selectFirst&&!state.matched.length){state.generation++;state.selectedEntryKey=null;state.loading=false;state.error=null;clearProduct();status('沒有符合篩選條件的產品。原始產品登錄表仍完整保留。');}
  }

  function renderContract(result) {
    const entry=result.entry,scene=result.scene||{};
    $('[data-archive-title]').textContent=entry.title||entry.productId||entry.entryKey;
    $('[data-archive-kind]').textContent=[entry.physicalScale,entry.objectClass,entry.productType].filter(Boolean).join(' / ');
    $('[data-archive-capability]').textContent=scene.status==='NATIVE_3D'?'SOURCE XYZ · 3D':scene.status==='FRAME_CONFLICT'?'FRAME CONFLICT':'ORIGINAL SCIENTIFIC PRODUCT';
    const contract=$('[data-archive-contract]');contract.replaceChildren();
    for(const [key,value]of [['Object',entry.canonicalObjectId],['Frame',scene.frame||entry.coordinateFrame],['Units',scene.units||entry.units],['Source epoch',scene.epoch||entry.epoch],['Origin',scene.origin],['Data fidelity',entry.scientificFidelity]])summaryPair(contract,key,value);
    const list=$('[data-archive-limitations]');list.replaceChildren();
    const limitations=[...(result.limitations||[]),...(scene.limitations||[])];
    if(scene.status==='NON_SPATIAL')limitations.unshift('本產品未提供可接納的完整三維座標；保留原始科學圖與數值資料，不補造深度或軌道。');
    if(scene.status==='FRAME_CONFLICT')limitations.unshift('來源座標契約存在衝突；原始資料保留供檢查，三維疊加與軌道比較停用。');
    if(scene.status==='NATIVE_3D')limitations.unshift('僅呈現來源已存 XYZ；未進行座標／時間轉換、軌道傳播或距離推算。不同產品各自保留原始尺度。');
    for(const value of [...new Set(limitations.map(printable))]){const li=document.createElement('li');li.textContent=value;list.append(li);}
    // Halley's archive geometry has no sample times. The bridge opens the
    // separately verified Horizons state-vector product, never that geometry.
    const halley=entry.canonicalObjectId==='sbdb:1000036';
    const temporal=scene.status!=='FRAME_CONFLICT'&&(halley||(entry.epochMode==='TEMPORAL_EVALUATED'&&admittedTemporal.has(entry.canonicalObjectId)));
    $('[data-archive-orbit]').disabled=!temporal;
    $('[data-archive-orbit]').title=halley?'Open 64 separately sourced JPL Horizons state vectors; this static orbit is not assigned observation times.':temporal?'Open the admitted stored trajectory for this object':'This product is not admitted to the orbital time/coordinate comparison.';
  }

  function renderDownloads(result) {
    const container=$('[data-archive-downloads]');container.replaceChildren();const seen=new Set();
    for(const [label,raw]of Object.entries(result.entry.files||{})){
      const pin=assetFor(result.entry,raw,'format:'+label);const url=pin?archiveAssetUrl(pin):sourceUrl(raw);if(!url||seen.has(url))continue;seen.add(url);
      const a=document.createElement('a');a.href=url;a.textContent=label;a.target='_blank';a.rel='noopener';if(pin)a.title=`Original source file · SHA-256 ${pin.sha256}`;container.append(a);
    }
    for(const [role,label]of [['scientific','Source geometry JSON'],['manifest','Manifest'],['provenance','Provenance']]){
      const pin=result.entry.assets?.[role];if(!pin)continue;const url=archiveAssetUrl(pin);if(seen.has(url))continue;seen.add(url);
      const a=document.createElement('a');a.href=url;a.textContent=label;a.target='_blank';a.rel='noopener';a.title=`Original source file · SHA-256 ${pin.sha256}`;container.append(a);
    }
  }

  function renderProvenance(result,collection=null) {
    const summary=$('[data-archive-source-summary]');summary.replaceChildren();
    summaryPair(summary,'Registry membership',result.entry.registryPath||'Related composition');summaryPair(summary,'Entry key',result.entry.entryKey);summaryPair(summary,'Product ID',result.entry.productId);
    summaryPair(summary,'Source datasets',result.entry.sourceDatasets);summaryPair(summary,'Archive fidelity',result.entry.scientificFidelity);
    // Large source row arrays are inspected through the paginated record browser
    // and original downloads. Metadata remains exact; the UI never reserializes
    // a shortened document as if it were the original scientific product.
    const metadata=collection?.metadata==null?result.metadata:{product:result.metadata,collection:collection.metadata};
    $('[data-archive-metadata]').textContent=JSON.stringify(metadataOverview(metadata??{}),null,2);
    const sourceList=$('[data-archive-sources]');sourceList.replaceChildren();
    const pins=[...(result.sources||[]),...(collection?.sources||[])];const unique=new Map(pins.filter(pin=>pin?.path).map(pin=>[pin.path,pin]));
    for(const pin of unique.values()){
      const li=document.createElement('li'),a=document.createElement('a'),code=document.createElement('code');a.href=archiveAssetUrl(pin);a.textContent=pin.path;a.target='_blank';a.rel='noopener';code.textContent=`SHA-256 ${pin.sha256}`;li.append(a,code);sourceList.append(li);
    }
  }

  function initializeCollections(result) {
    const list=[...(result.recordCollections||[])];
    if((result.records||[]).length&&!list.some(collection=>collection.rows===result.records))list.unshift({id:'primary-records',label:'Original product records',rows:result.records,recordCount:result.records.length});
    state.collections=list;const select=$('[data-archive-collection]');select.replaceChildren();
    for(const collection of list)addOption(select,collection.id,`${collection.label||collection.id}${collection.recordCount!=null?' · '+count(collection.recordCount)+' records':''}${collection.rows==null?' · load source':''}`);
    if(!list.length){addOption(select,'','No record array in this product');select.disabled=true;state.records=[];filterRecords();return Promise.resolve();}
    select.disabled=false;const first=list.find(collection=>Array.isArray(collection.rows)&&collection.rows.length)||list[0];select.value=first.id;
    return selectCollection(first.id);
  }

  async function selectCollection(id) {
    if(!state.loaded)return;const generation=state.generation,ticket=++state.collectionGeneration,entry=state.loaded.entry;
    const spec=state.collections.find(collection=>collection.id===id);if(!spec)return;
    state.collectionId=id;state.records=[];state.filteredRows=[];state.page=0;state.selectedRecord=null;state.selectedRecordIndex=null;
    state.activeCollection=null;state.collectionLoading=true;state.collectionError=null;
    $('[data-archive-record-search]').value='';$('[data-archive-record-json]').textContent='';$('[data-archive-record-export]').disabled=true;$('[data-archive-collection]').value=id;
    renderRecordPage();$('[data-archive-record-status]').textContent='正在載入並驗證這個來源集合…';
    try {
      const collection=Array.isArray(spec.rows)?spec:await loadArchiveCollection(entry,id);
      if(generation!==state.generation||ticket!==state.collectionGeneration)return;
      state.activeCollection=collection;state.collectionLoading=false;
      state.records=Array.isArray(collection.rows)?collection.rows:[];filterRecords();renderProvenance(state.loaded,collection);
    }catch(error){
      if(generation!==state.generation||ticket!==state.collectionGeneration)return;
      state.collectionLoading=false;state.collectionError=error.message;state.records=[];state.filteredRows=[];renderRecordPage();$('[data-archive-record-status]').textContent='SOURCE_UNAVAILABLE · '+error.message;
    }
  }

  function filterRecords() {
    const query=$('[data-archive-record-search]').value.trim().toLocaleLowerCase();
    state.filteredRows=[];
    state.records.forEach((row,index)=>{if(!query||JSON.stringify(row).toLocaleLowerCase().includes(query))state.filteredRows.push(index);});
    state.page=0;state.selectedRecord=null;state.selectedRecordIndex=null;$('[data-archive-record-json]').textContent='';$('[data-archive-record-export]').disabled=true;renderRecordPage();
  }

  function renderRecordPage() {
    const body=$('[data-archive-rows]');body.replaceChildren();const pages=Math.max(1,Math.ceil(state.filteredRows.length/50));state.page=Math.min(state.page,pages-1);
    const visible=state.filteredRows.slice(state.page*50,state.page*50+50);
    for(const index of visible){const row=state.records[index],tr=document.createElement('tr'),number=document.createElement('td'),identity=document.createElement('td'),fields=document.createElement('td'),button=document.createElement('button');
      number.textContent=String(index+1);button.textContent=printable(rowId(row,index));button.title='Inspect the complete original row';button.addEventListener('click',()=>selectRecord(index));identity.append(button);
      const preview=row&&typeof row==='object'?Object.entries(row).slice(0,5).map(([key,value])=>`${key}: ${printable(value).slice(0,160)}`).join(' · '):printable(row);
      fields.textContent=preview;tr.append(number,identity,fields);body.append(tr);
    }
    $('[data-archive-record-status]').textContent=`${count(state.filteredRows.length)} matching / ${count(state.records.length)} loaded records · ${count(visible.length)} rows on this page. 原始欄位、空值與品質旗標保留。`;
    $('[data-archive-page]').textContent=`${state.page+1} / ${pages}`;$('[data-archive-prev]').disabled=state.page===0;$('[data-archive-next]').disabled=state.page>=pages-1;
  }

  function selectRecord(index) {
    if(index<0||index>=state.records.length)return;state.selectedRecord=state.records[index];state.selectedRecordIndex=index;
    $('[data-archive-record-json]').textContent=JSON.stringify(state.selectedRecord,null,2);$('[data-archive-record-details]').open=true;$('[data-archive-record-export]').disabled=false;
  }

  async function selectProduct(entryKey) {
    const entry=allEntries().find(item=>item.entryKey===entryKey);if(!entry)throw new Error('UNKNOWN_ARCHIVE_ENTRY');
    const ticket=++state.generation;state.selectedEntryKey=entryKey;state.loading=true;state.error=null;clearProduct();
    $('[data-archive-title]').textContent=entry.title||entry.productId;$('[data-archive-capability]').textContent='VERIFYING SOURCE';status('正在載入並驗證原始產品、完整來源記錄與科學契約…');
    if(state.entries.includes(entry)){$('[data-archive-products]').value=entryKey;$('[data-archive-supplements]').value='';}else{$('[data-archive-supplements]').value=entryKey;$('[data-archive-products]').selectedIndex=-1;}
    try {
      const result=await loadArchiveProduct(entry);if(ticket!==state.generation)return null;
      state.loaded=result;renderContract(result);renderDownloads(result);renderProvenance(result);resetCamera();
      const scene=result.scene||{},sceneButton=$('[data-archive-view="scene"]'),figureButton=$('[data-archive-view="figure"]');
      sceneButton.disabled=scene.status!=='NATIVE_3D';figureButton.disabled=!assetFor(entry,entry.previewPath,'preview');$('[data-archive-view="records"]').disabled=false;
      $('[data-archive-scene-frame]').textContent=[scene.frame,scene.units,scene.epoch].filter(Boolean).join(' · ');
      const vertices=(scene.paths||[]).reduce((sum,path)=>sum+(path.points||[]).length,0);
      $('[data-archive-geometry-count]').textContent=`${count(scene.points?.length)} source points · ${count(scene.paths?.length)} stored paths / ${count(vertices)} vertices`;
      await initializeCollections(result);if(ticket!==state.generation)return null;
      await setView(scene.status==='NATIVE_3D'?'scene':figureButton.disabled?'records':'figure');if(ticket!==state.generation)return null;
      state.loading=false;
      status(`已接入 ${count(state.entries.length)} 個登錄項目 · 目前產品來源 SHA-256 已核對。${scene.status==='FRAME_CONFLICT'?' 座標契約衝突：停用三維呈現與軌道比較。':state.collectionError?' 所選來源集合無法載入，未使用替代資料。':state.previewError?' 原始圖檔無法載入；已接納的數值資料可繼續檢查。':' 原始數值與來源資訊保持唯讀。'}`,scene.status==='FRAME_CONFLICT'||Boolean(state.collectionError||state.previewError));
      return result;
    }catch(error){
      if(ticket!==state.generation)return null;state.loading=false;state.error=error.message;clearProduct();$('[data-archive-title]').textContent=entry.title||entry.productId;$('[data-archive-capability]').textContent='SOURCE_UNAVAILABLE';status('SOURCE_UNAVAILABLE · '+error.message,true);return null;
    }
  }

  async function setView(view) {
    if(!state.loaded)return;const button=$(`[data-archive-view="${view}"]`);if(!button||button.disabled)return;
    state.view=view;for(const btn of host.querySelectorAll('[data-archive-view]')){btn.classList.toggle('active',btn.dataset.archiveView===view);btn.setAttribute('aria-pressed',String(btn.dataset.archiveView===view));}
    $('[data-archive-scene-panel]').hidden=view!=='scene';$('[data-archive-figure-panel]').hidden=view!=='figure';$('[data-archive-records-panel]').hidden=view!=='records';
    if(view==='scene')requestDraw();if(view==='figure')await showOriginalFigure();
  }

  async function showOriginalFigure() {
    const entry=state.loaded?.entry;if(!entry)return;const pin=assetFor(entry,entry.previewPath,'preview');if(!pin)return;
    if(state.previewPath===pin.path&&state.previewUrl)return;
    const generation=state.generation,ticket=++state.previewGeneration;state.previewError=null;$('[data-archive-figure-status]').textContent='正在驗證原始科學圖…';
    try {
      const bytes=await fetchArchiveAsset(pin);if(generation!==state.generation||ticket!==state.previewGeneration)return;
      const ext=pin.path.split('?')[0].split('.').at(-1).toLowerCase(),mime={svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'}[ext];
      if(!mime)throw new Error('ORIGINAL_FIGURE_FORMAT_UNSUPPORTED');
      if(state.previewUrl)URL.revokeObjectURL(state.previewUrl);state.previewUrl=URL.createObjectURL(new Blob([bytes],{type:mime}));state.previewPath=pin.path;
      $('[data-archive-figure-image]').src=state.previewUrl;$('[data-archive-figure-image]').alt=(entry.title||entry.productId)+' · original scientific figure';$('[data-archive-figure-link]').href=archiveAssetUrl(pin);
      $('[data-archive-figure-status]').textContent='原始科學圖 · SHA-256 已核對 · 點圖開啟來源檔案。其原有投影、尺度與標示保持不變。';
    }catch(error){if(generation!==state.generation||ticket!==state.previewGeneration)return;state.previewError=error.message;$('[data-archive-figure-image]').removeAttribute('src');$('[data-archive-figure-status]').textContent='FIGURE_UNAVAILABLE · '+error.message;}
  }

  function resetCamera() {
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];let valid=0;
    const add=point=>{if(!finite3(point))return;for(let i=0;i<3;i++){min[i]=Math.min(min[i],point[i]);max[i]=Math.max(max[i],point[i]);}valid++;};
    for(const point of state.loaded?.scene?.points||[])add(point.position);
    for(const path of state.loaded?.scene?.paths||[])for(const point of path.points||[])add(point);
    state.camera={yaw:.65,pitch:-.35,zoom:1,pan:[0,0],target:valid?min.map((value,i)=>(value+max[i])/2):[0,0,0],radius:valid?Math.max(Math.hypot(...min.map((value,i)=>(max[i]-value)/2)),1e-12):1,mode:'free'};requestDraw();
  }
  function cameraPreset(mode) {
    const settings={free:[.65,-.35],xy:[0,0],xz:[0,Math.PI/2],yz:[Math.PI/2,0]};if(!settings[mode])return;
    [state.camera.yaw,state.camera.pitch]=settings[mode];state.camera.mode=mode;requestDraw();
  }
  function requestDraw() {if(!state.frame)state.frame=requestAnimationFrame(()=>{state.frame=0;draw();});}
  function draw() {
    if(!ctx)return;const bounds=canvas.parentElement.getBoundingClientRect();if(bounds.width===0||bounds.height===0)return;
    const dpr=Math.min(devicePixelRatio||1,2);state.dimensions={width:bounds.width,height:bounds.height};
    if(canvas.width!==Math.round(bounds.width*dpr)||canvas.height!==Math.round(bounds.height*dpr)){canvas.width=Math.round(bounds.width*dpr);canvas.height=Math.round(bounds.height*dpr);}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,bounds.width,bounds.height);if(!state.loaded||state.loaded.scene?.status!=='NATIVE_3D')return;
    const {yaw,pitch,target,radius,zoom,pan}=state.camera,cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch),scale=Math.min(bounds.width,bounds.height)*.39/radius*zoom;
    const project=point=>{const x=point[0]-target[0],y=point[1]-target[1],z=point[2]-target[2],rx=x*cy+z*sy,rz=-x*sy+z*cy,ry=y*cx-rz*sx;return [bounds.width/2+rx*scale+pan[0],bounds.height/2-ry*scale+pan[1]];};
    ctx.globalAlpha=state.sceneVisible.opacity;const colors=['#a7e1c5','#8eb9ef','#f1a073','#c3a5f0','#d8d59d'];
    let pointCount=0,pathVertexCount=0;
    if(state.sceneVisible.paths)(state.loaded.scene.paths||[]).forEach((path,index)=>{ctx.strokeStyle=colors[index%colors.length];ctx.lineWidth=.8;ctx.beginPath();let continuous=false;for(const point of path.points||[]){if(!finite3(point)){continuous=false;continue;}const [x,y]=project(point);if(continuous)ctx.lineTo(x,y);else ctx.moveTo(x,y);continuous=true;pathVertexCount++;}ctx.stroke();});
    if(state.sceneVisible.points){ctx.fillStyle='#a7e1c5';for(const point of state.loaded.scene.points||[]){if(!finite3(point.position))continue;const [x,y]=project(point.position);ctx.fillRect(x-1.6,y-1.6,3.2,3.2);pointCount++;}}
    ctx.globalAlpha=1;const unit=state.loaded.scene.units||'source units';const barUnits=10**Math.floor(Math.log10(80/scale));
    $('[data-archive-scale-label]').textContent=`${Number(barUnits.toPrecision(4))} ${unit} = ${Math.round(barUnits*scale)} px`;
    state.lastDraw={pointCount,pathVertexCount,scale,units:unit};
  }

  let pointer=null;canvas.addEventListener('pointerdown',event=>{pointer={id:event.pointerId,x:event.clientX,y:event.clientY};canvas.setPointerCapture(event.pointerId);});
  canvas.addEventListener('pointermove',event=>{if(!pointer||pointer.id!==event.pointerId)return;const dx=event.clientX-pointer.x,dy=event.clientY-pointer.y;pointer.x=event.clientX;pointer.y=event.clientY;
    if(event.shiftKey||event.buttons===2){state.camera.pan[0]+=dx;state.camera.pan[1]+=dy;}else{state.camera.yaw+=dx*.008;state.camera.pitch+=dy*.008;state.camera.mode='free';}requestDraw();});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{pointer=null;});canvas.addEventListener('contextmenu',event=>event.preventDefault());
  const zoom=delta=>{state.camera.zoom=Math.min(100,Math.max(.02,state.camera.zoom*delta));requestDraw();};
  canvas.addEventListener('wheel',event=>{event.preventDefault();zoom(Math.exp(-event.deltaY*.001));},{passive:false});
  canvas.addEventListener('keydown',event=>{const directions={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]};if(directions[event.key]){event.preventDefault();const [dx,dy]=directions[event.key];if(event.shiftKey){state.camera.pan[0]+=dx*100;state.camera.pan[1]+=dy*100;}else{state.camera.yaw+=dx;state.camera.pitch+=dy;state.camera.mode='free';}requestDraw();}if(['+','=','-'].includes(event.key)){event.preventDefault();zoom(event.key==='-'?1/1.2:1.2);}});
  new ResizeObserver(requestDraw).observe(canvas.parentElement);
  host.querySelectorAll('[data-archive-camera]').forEach(button=>button.addEventListener('click',()=>cameraPreset(button.dataset.archiveCamera)));
  $('[data-archive-reset]').addEventListener('click',resetCamera);host.querySelectorAll('[data-archive-zoom]').forEach(button=>button.addEventListener('click',()=>zoom(button.dataset.archiveZoom==='in'?1.2:1/1.2)));
  for(const name of ['points','paths'])$(`[data-archive-${name}]`).addEventListener('change',event=>{state.sceneVisible[name]=event.target.checked;requestDraw();});
  $('[data-archive-opacity]').addEventListener('input',event=>{state.sceneVisible.opacity=Number(event.target.value);requestDraw();});
  host.querySelectorAll('[data-archive-view]').forEach(button=>button.addEventListener('click',()=>void setView(button.dataset.archiveView)));
  $('[data-archive-products]').addEventListener('change',event=>void selectProduct(event.target.value));$('[data-archive-supplements]').addEventListener('change',event=>{if(event.target.value)void selectProduct(event.target.value);});
  let filterTimer=null;$('[data-archive-search]').addEventListener('input',()=>{clearTimeout(filterTimer);filterTimer=setTimeout(()=>filterProducts(),120);});
  for(const selector of ['[data-archive-scale]','[data-archive-class]','[data-archive-type]'])$(selector).addEventListener('change',()=>filterProducts());
  $('[data-archive-collection]').addEventListener('change',event=>void selectCollection(event.target.value));
  let recordTimer=null;$('[data-archive-record-search]').addEventListener('input',()=>{clearTimeout(recordTimer);recordTimer=setTimeout(filterRecords,120);});
  $('[data-archive-prev]').addEventListener('click',()=>{state.page--;renderRecordPage();});$('[data-archive-next]').addEventListener('click',()=>{state.page++;renderRecordPage();});
  $('[data-archive-orbit]').addEventListener('click',()=>{if(!state.loaded||$('[data-archive-orbit]').disabled)return;window.dispatchEvent(new CustomEvent('pcs-4d-load-object',{detail:{canonicalObjectId:state.loaded.entry.canonicalObjectId,entryKey:state.loaded.entry.entryKey}}));});
  $('[data-archive-record-export]').addEventListener('click',()=>{
    if(state.selectedRecord===null||!state.loaded)return;
    const collection=state.activeCollection;
    const sources=[...new Map([...(state.loaded.sources||[]),...(collection?.sources||[])].filter(pin=>pin?.path).map(pin=>[pin.path,pin])).values()];
    const snapshot={schemaVersion:'pcs-4d-archive-source-record-v1',entry:state.loaded.entry,collectionId:state.collectionId,rowIndex:state.selectedRecordIndex,record:state.selectedRecord,
      metadata:state.loaded.metadata,collection:{id:state.collectionId,label:collection?.label??null,metadata:collection?.metadata??null,
        sources:collection?.sources??[],documents:(collection?.documents??[]).map(({role,path,sha256,bytes})=>({role:role??null,path,sha256,bytes:bytes??null}))},
      sources,limitations:state.loaded.limitations};
    const blob=new Blob([JSON.stringify(snapshot,null,2)+'\n'],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='pcs-archive-source-record.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
  });

  window.PCS4DArchiveDebug={
    snapshot:()=>({ready:state.ready,entryCount:state.entries.length,supplementCount:state.supplements.length,matchedCount:state.matched.length,selectedEntryKey:state.selectedEntryKey,recordCount:state.records.length,matchingRecordCount:state.filteredRows.length,visibleRecordCount:$('[data-archive-rows]').children.length,collectionId:state.collectionId,collectionLoading:state.collectionLoading,collectionError:state.collectionError,previewError:state.previewError,collections:state.collections.map(({id,label,recordCount,rows})=>({id,label,recordCount:recordCount??rows?.length??null,lazy:rows==null})),sceneStatus:state.loaded?.scene?.status??null,pointCount:state.loaded?.scene?.points?.length??0,pathCount:state.loaded?.scene?.paths?.length??0,units:state.loaded?.scene?.units??null,frame:state.loaded?.scene?.frame??null,loading:state.loading,error:state.error,camera:structuredClone(state.camera),draw:state.lastDraw,view:state.view,overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth}),
    entries:()=>structuredClone(state.entries),select:selectProduct,selectCollection,selectRecord,setView,cameraPreset,
    fingerprint:()=>sha256(state.loaded?.documents??[]),loaded:()=>state.loaded
  };
  try {
    const library=await loadArchive();state.entries=library.entries;state.supplements=library.supplements||[];state.ready=true;
    $('[data-archive-total]').textContent=`${count(state.entries.length)} PRODUCTS · ${count(library.manifest?.registries?.length||14)} REGISTRIES`;
    refreshFilters();filterProducts({selectFirst:false});
    const preferred=state.entries.find(entry=>entry.productType==='DISTANCE_SUPPORTED_3D_DISTRIBUTION')||state.entries[0];
    if(preferred)await selectProduct(preferred.entryKey);else status('沒有可驗證的登錄產品。',true);
  }catch(error){state.error=error.message;state.ready=false;status('ARCHIVE_UNAVAILABLE · '+error.message,true);$('[data-archive-total]').textContent='SOURCE UNAVAILABLE';}
}
