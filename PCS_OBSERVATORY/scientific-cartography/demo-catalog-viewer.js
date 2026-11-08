import {recordChart,recordExport} from './demo-record-chart.mjs?v=demo-bf2487aa9ebb';

const root=document.querySelector('[data-demo-inspector]');
if(root){
  const search=root.querySelector('[data-demo-search]'),select=root.querySelector('[data-demo-record]'),
    status=root.querySelector('[data-demo-status]'),chart=root.querySelector('[data-demo-chart]'),
    details=root.querySelector('[data-demo-details]'),downloads=root.querySelector('[data-demo-downloads]');
  let data=null,byId=new Map(),generation=0,controller=null,urls=[];
  const clearDownloads=()=>{for(const url of urls)URL.revokeObjectURL(url);urls=[];downloads.replaceChildren();};
  function detail(name,value){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=name;dd.textContent=value==null?'Not provided by source':typeof value==='object'?JSON.stringify(value):String(value);details.append(dt,dd);}
  function download(name,content,type,filename){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type}));urls.push(url);a.href=url;a.download=filename;a.textContent=name;downloads.append(a);}
  function show(){
    clearDownloads();details.replaceChildren();chart.replaceChildren();
    const row=byId.get(select.value);if(!row||!data){window.PCSDemoCatalogRecordState=null;window.dispatchEvent(new CustomEvent('pcs-cartography-record-selection',{detail:null}));return;}
    const svg=recordChart(row,data),parsed=new DOMParser().parseFromString(svg,'image/svg+xml').documentElement;
    chart.append(document.importNode(parsed,true));
    detail('SOURCE ID',row.id);detail('NAME',row.name);detail('FRAME',row.sourceCoordinateFrame||data.coordinateFrame);detail('COORDINATE EPOCH',row.coordinateEpoch??null);detail('CATALOG SNAPSHOT',data.referenceEpoch);
    if(row.coordinateEquinox)detail('COORDINATE EQUINOX',row.coordinateEquinox);
    if(data.kind==='sky'){detail('RA / DEC',`${row.raDeg}° / ${row.decDeg}°`);detail('CONFIRMATION',row.confirmationStatus||row.positionFidelity);}
    else detail('SOURCE COORDINATES',row.positionsMpcH?`${row.positionsMpcH.length} XYZ vertices; comoving Mpc/h`:row.positionMpcH);
    if(Object.hasOwn(row,'distance'))detail('DISTANCE METADATA',row.distance==null?null:`${row.distance} ${row.distanceUnit||''} · ${row.distanceMethod||'method not supplied'}`);
    detail('LIMITATIONS',data.limitations.join(' '));
    if(row.sourceCoordinateReference)detail('COORDINATE REFERENCE',row.sourceCoordinateReference);
    if(data.coordinateContract)detail('COORDINATE CONTRACT',data.coordinateContract);
    for(const source of data.sourceSnapshots){detail('SOURCE',`${source.name} · ${source.version}`);detail('SOURCE SHA-256',source.sha256);detail('SOURCE TERMS',source.terms);}
    const filename=String(row.id).replace(/[^a-z0-9_-]/gi,'_');
    download('Selected chart · SVG',svg,'image/svg+xml',filename+'.svg');
    download('Selected record + provenance · JSON',JSON.stringify(recordExport(row,data),null,2)+'\n','application/json',filename+'.json');
    const selection={recordId:row.id,parentCanonicalObjectId:data.canonicalObjectId,productId:data.productId,physicalScale:data.kind==='sky'?'CELESTIAL_SKY':'COSMIC_WEB'};
    window.PCSDemoCatalogRecordState=selection;
    window.dispatchEvent(new CustomEvent('pcs-cartography-record-selection',{detail:selection}));
  }
  function filter(preferred){
    if(!data)return;const q=search.value.trim().toLocaleLowerCase(),rows=data.records.filter(r=>!q||[r.id,r.name,...(r.aliases||[])].some(v=>String(v).toLocaleLowerCase().includes(q))),visible=rows.slice(0,100);
    select.replaceChildren(...visible.map(r=>{const option=document.createElement('option');option.value=r.id;option.textContent=`${r.name} · ${r.id}`;return option;}));
    select.disabled=!visible.length;if(visible.some(r=>r.id===preferred))select.value=preferred;
    status.textContent=`${rows.length.toLocaleString()} matching source records / ${data.recordCount.toLocaleString()} in this catalog${rows.length>100?' · first 100 listed; refine the search':''}. ${data.uniqueDisplayNames.toLocaleString()} distinct display names.`;
    show();
  }
  async function load(event){
    const product=event.detail?.selectedProduct,ticket=++generation;controller?.abort();controller=null;
    clearDownloads();chart.replaceChildren();details.replaceChildren();select.replaceChildren();data=null;byId.clear();
    window.PCSDemoCatalogRecordState=null;
    root.hidden=!product?.demoCatalog;if(root.hidden)return;
    status.textContent='Loading source catalog…';select.disabled=true;controller=new AbortController();
    try{
      const response=await fetch(product.files.JSON,{signal:controller.signal,cache:'no-cache'});
      if(!response.ok)throw Error(`Catalog HTTP ${response.status}`);const next=await response.json();
      if(ticket!==generation)return;
      if(next.productId!==product.productId||!Array.isArray(next.records)||next.recordCount!==next.records.length)throw Error('Source product identity or count mismatch');
      data=next;byId=new Map(data.records.map(r=>[r.id,r]));
      const requested=event.detail.requestedRecordId;search.value=requested&&byId.has(requested)?requested:'';filter(requested);
    }catch(error){if(ticket===generation&&error.name!=='AbortError')status.textContent=`Source chart unavailable: ${error.message}`;}
  }
  search.addEventListener('input',()=>filter(select.value));select.addEventListener('change',show);
  window.addEventListener('pcs-cartography-selection',load);
  if(window.PCSCartographySelectionState)load({detail:window.PCSCartographySelectionState});
  window.PCSDemoCatalogDebug=()=>({visible:!root.hidden,productId:data?.productId||null,recordCount:data?.recordCount||0,selectedId:select.value,status:status.textContent,chartPresent:!!chart.querySelector('svg')});
}
