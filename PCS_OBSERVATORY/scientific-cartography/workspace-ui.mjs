import {productMatches,readBridgeContext,trackAReturnHref} from "./workspace-core.mjs";

const manifestUrl="output/phase-1/manifest.json";
const overlaySvgUrl="output/phase-1/halley-meteor-showers-orbit.svg";
const overlayMetadataUrl="output/phase-1/halley-meteor-showers-orbit.json";
const layerSelectors=Object.freeze({orbits:".orbit",relationships:".relationship,.direction",objects:".body,.marker,.cross",labels:"text"});
const q=(selector,root=document)=>root.querySelector(selector);
const qa=(selector,root=document)=>Array.from(root.querySelectorAll(selector));

function setLayer(svg,key,visible,opacity){
  qa(layerSelectors[key],svg).forEach(node=>{node.style.visibility=visible?"visible":"hidden";node.style.opacity=String(opacity);});
}

function renderContext(){
  const context=readBridgeContext(location.search),panel=q("[data-bridge-context]"),returnLink=q("[data-return-track-a]"),halleyOverlay=q("[data-halley-overlay]");
  returnLink.href=trackAReturnHref(context);
  halleyOverlay.hidden=Boolean(context.objectId&&context.objectId!=="sbdb:1000036");
  if(context.state==="NO_SELECTION"){
    panel.dataset.state=context.state;
    panel.innerHTML="<strong>TRACK A CONTEXT</strong><span>No object or region was supplied. Browse only the published cartography registry below.</span>";
    return context;
  }
  if(context.state==="NO_COMPATIBLE_LAYER"){
    panel.dataset.state=context.state;
    panel.innerHTML=`<strong>NO COMPATIBLE SCIENTIFIC LAYER</strong><span>${context.objectId} has no declared cartography product. No substitute plot was selected.</span>`;
    return context;
  }
  const selected=context.supported;
  panel.dataset.state=context.state;
  panel.innerHTML=`<strong>${context.state}</strong><span>OBJECT / REGION: ${selected.objectId}</span><span>FRAME: ${context.requestedFrame||selected.frame}</span><span>EPOCH: ${context.requestedEpoch||selected.epoch}</span><span>SOURCE: ${context.requestedSource||selected.sources.join(" + ")}</span><span>PRODUCT: ${selected.productId}</span>`;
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

renderContext();
installOverlay();
installFilters();
