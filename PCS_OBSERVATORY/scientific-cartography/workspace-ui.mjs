import {productMatches,readBridgeContext} from "./workspace-core.mjs";
import {catalogBridge} from './catalog-bridge.mjs?v=demo-bbf0b7104208';

const manifestUrl="output/phase-1/manifest.json";
const overlaySvgUrl="output/phase-1/halley-meteor-showers-orbit.svg";
const overlayMetadataUrl="output/phase-1/halley-meteor-showers-orbit.json";
const layerSelectors=Object.freeze({orbits:".orbit",relationships:".relationship,.direction",objects:".body,.marker,.cross",labels:"text"});
const q=(selector,root=document)=>root.querySelector(selector);
const qa=(selector,root=document)=>Array.from(root.querySelectorAll(selector));

function setLayer(svg,key,visible,opacity){
  qa(layerSelectors[key],svg).forEach(node=>{node.style.visibility=visible?"visible":"hidden";node.style.opacity=String(opacity);});
}

function renderContext(event){
  const record=event?.type==='pcs-cartography-selection'?null:window.PCSDemoCatalogRecordState;
  const context=catalogBridge(location.search,window.PCSCartographySelectionState,record),panel=q("[data-bridge-context]"),returnLink=q("[data-return-track-a]"),halleyOverlay=q("[data-halley-overlay]");
  returnLink.href=context.returnHref;
  const requested=readBridgeContext(location.search);
  halleyOverlay.hidden=Boolean(requested.objectId&&requested.objectId!=="sbdb:1000036");
  panel.replaceChildren();panel.dataset.state=context.state;
  const append=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;panel.append(node);};
  if(context.fields.length){
    append('strong',context.state);
    for(const [label,value] of context.fields)append('span',`${label}: ${value??'Not declared'}`);
    return context;
  }
  if(context.state==="NO_SELECTION"){
    append('strong','TRACK A CONTEXT');append('span','No object or region was supplied. Browse only the published cartography registry below.');
    return context;
  }
  if(context.state==="NO_COMPATIBLE_LAYER"){
    append('strong','NO COMPATIBLE SCIENTIFIC LAYER');append('span',`${context.objectId} has no declared cartography product. No substitute plot was selected.`);
    return context;
  }
  const selected=context.supported;
  append('strong',context.state);
  for(const [label,value] of [['OBJECT / REGION',selected.objectId],['FRAME',context.requestedFrame||selected.frame],['EPOCH',context.requestedEpoch||selected.epoch],['SOURCE',context.requestedSource||selected.sources.join(' + ')],['PRODUCT',selected.productId]])append('span',`${label}: ${value}`);
  return context;
}

async function installOverlay(){
  const section=q("[data-halley-overlay]");if(section?.hidden)return;
  const host=q("[data-overlay-host]"),status=q("[data-overlay-status]"),provenance=q("[data-overlay-provenance]");
  try{
    const [svgText,metadata]=await Promise.all([fetch(overlaySvgUrl).then(response=>{if(!response.ok)throw new Error(`SVG ${response.status}`);return response.text();}),fetch(overlayMetadataUrl).then(response=>{if(!response.ok)throw new Error(`metadata ${response.status}`);return response.json();})]);
    const svg=new DOMParser().parseFromString(svgText,"image/svg+xml").documentElement;
    svg.removeAttribute("width");svg.removeAttribute("height");svg.setAttribute("aria-label",metadata.title);svg.setAttribute("role","img");host.replaceChildren(document.importNode(svg,true));
    const liveSvg=q("svg",host);
    qa("[data-overlay-layer]").forEach(input=>{
      const key=input.dataset.overlayLayer,opacity=q(`[data-overlay-opacity="${key}"]`);
      const update=()=>setLayer(liveSvg,key,input.checked,Number(opacity.value));
      input.addEventListener("change",update);opacity.addEventListener("input",update);update();
    });
    provenance.innerHTML=`<dt>OBJECT</dt><dd>${metadata.objectId}</dd><dt>FRAME</dt><dd>${metadata.coordinateFrame}</dd><dt>EPOCH</dt><dd>${metadata.epoch}</dd><dt>UNITS</dt><dd>${metadata.units}</dd><dt>PROJECTION</dt><dd>${metadata.projection}</dd><dt>SOURCES</dt><dd>${metadata.sourceDatasets.join(" · ")}</dd><dt>FIDELITY</dt><dd>${metadata.scientificFidelity}</dd><dt>LIMITATION</dt><dd>Meteoroid stream orbit is not deployed; relationship bands are source-supported event context, not cloned stream geometry.</dd>`;
    status.textContent="LOADED · NORMALIZED DATA → XY PROJECTION → VISIBLE SVG LAYERS · SOURCE-SPECIFIC PROVENANCE ATTACHED";
    status.dataset.state="loaded";
  }catch(error){status.textContent=`RENDERER GAP · ${error.message}`;status.dataset.state="error";host.textContent="The published static exports remain available; the interactive overlay could not be loaded.";}
}

async function installFilters(){
  const controls=qa("[data-registry-filter]"),cards=qa("[data-product-card]"),status=q("[data-filter-status]");
  if(!controls.length||!cards.length||!status)return;
  let products=[];
  try{const response=await fetch(manifestUrl);if(!response.ok)throw new Error(`manifest ${response.status}`);products=(await response.json()).products;}catch(error){status.textContent=`FILTER DATA ERROR · ${error.message}`;return;}
  const update=()=>{
    const filters=Object.fromEntries(controls.map(control=>[control.dataset.registryFilter,control.value]));let visible=0;
    cards.forEach(card=>{const product=products.find(entry=>entry.productId===card.dataset.productCard),show=Boolean(product&&productMatches(product,filters));card.hidden=!show;if(show)visible++;});
    status.textContent=`${visible} / ${cards.length} PUBLISHED PRODUCTS · FILTERS APPLY ONLY TO DECLARED METADATA`;
  };
  controls.forEach(control=>control.addEventListener("change",update));update();
}

window.addEventListener('pcs-cartography-selection',renderContext);
window.addEventListener('pcs-cartography-record-selection',renderContext);
renderContext();
installOverlay();
installFilters();

async function installPaperChart(){
  const host=q("[data-paper-chart-host]"),status=q("[data-paper-chart-status]"),provenance=q("[data-paper-chart-provenance]");if(!host||!status||!provenance)return;
  try{
    const base="output/paper-analysis-reid2019-hmsfr-v1/",[svgText,scientific]=await Promise.all([fetch(base+"composition.svg").then(r=>{if(!r.ok)throw Error(`SVG ${r.status}`);return r.text();}),fetch(base+"scientific.json").then(r=>{if(!r.ok)throw Error(`contract ${r.status}`);return r.json();})]);
    if(scientific.composition?.mode!=="OVERLAY"||scientific.recordCount!==199)throw Error("contract composition rejected");
    const svg=new DOMParser().parseFromString(svgText,"image/svg+xml").documentElement;host.replaceChildren(document.importNode(svg,true));const live=q("svg",host);
    qa("[data-paper-layer]").forEach(input=>{const key=input.dataset.paperLayer,range=q(`[data-paper-opacity="${key}"]`),selector=key==="paper"?".paper-layer":".cartography-layer";const update=()=>{const layer=q(selector,live);if(layer){layer.style.visibility=input.checked?"visible":"hidden";layer.style.opacity=range.value;}};input.addEventListener("change",update);range.addEventListener("input",update);update();});
    const chart=scientific.paperChart;provenance.innerHTML=`<dt>CHART ID</dt><dd>${chart.chartId}</dd><dt>TARGET</dt><dd>${chart.canonicalTargetId}</dd><dt>FRAME</dt><dd>${chart.coordinateFrame}</dd><dt>TIME</dt><dd>${chart.temporalReference}</dd><dt>VARIABLE / UNIT</dt><dd>${chart.variableName} · ${chart.valueUnits}</dd><dt>UNCERTAINTY</dt><dd>${chart.uncertainty}</dd><dt>MISSING DATA</dt><dd>${chart.missingData}</dd><dt>CITATION</dt><dd>${chart.citation}</dd>`;
    status.textContent="OVERLAY ACCEPTED · 199 / 199 SOURCE ROWS · TWO INDEPENDENT LAYERS · RAW TABLE + PROVENANCE PRESERVED";status.dataset.state="loaded";
  }catch(error){host.textContent="Contract-validated composition is unavailable.";status.textContent=`HOLD · ${error.message}`;status.dataset.state="error";}
}
installPaperChart();
