import { deriveBehaviorRelations, layoutBehaviorNodes, relatedBehaviorIds } from "./pcs-dynamic-behavior-map.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const svg = (name, attrs = {}) => { const element = document.createElementNS(SVG_NS, name); Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, String(value))); return element; };
const family = (behavior) => (behavior.behavior_family?.value || "UNKNOWN").replace(/_/g, " ");

export function createBehaviorMapView(container, behaviors, options = {}) {
  if (!container) throw new TypeError("container required");
  const profiles = behaviors || [], relations = deriveBehaviorRelations(profiles), positions = layoutBehaviorNodes(profiles);
  const disposers = [];
  container.replaceChildren();
  const shell = document.createElement("section"); shell.className = "pcs-beh-map"; shell.setAttribute("aria-label", "Dynamic Behavior Map");
  const heading = document.createElement("div"); heading.className = "pcs-beh-map-heading";
  heading.innerHTML = `<div><strong>DYNAMIC BEHAVIOR MAP</strong><span>BEHAVIOR RELATIONS — NOT PHYSICAL TRAJECTORIES</span></div>`;
  const controls = document.createElement("div"); controls.className = "pcs-beh-map-controls"; controls.setAttribute("role", "group"); controls.setAttribute("aria-label", "Behavior map view controls");
  const fitButton = document.createElement("button"); fitButton.type = "button"; fitButton.textContent = "FIT"; fitButton.setAttribute("aria-label", "Fit all behavior nodes");
  const resetButton = document.createElement("button"); resetButton.type = "button"; resetButton.textContent = "RESET"; resetButton.setAttribute("aria-label", "Reset behavior map view"); controls.append(fitButton, resetButton); heading.append(controls); shell.append(heading);
  const viewport = document.createElement("div"); viewport.className = "pcs-beh-map-viewport";
  const graphic = svg("svg", { viewBox:"0 0 900 560", role:"img", "aria-label":`${profiles.length} evidence-backed dynamic behavior nodes` });
  const scene = svg("g", { class:"pcs-beh-map-scene" }); graphic.append(scene); viewport.append(graphic); shell.append(viewport); container.append(shell);
  let camera = { x:0, y:0, scale:1 }, selectedId = options.selectedBehaviorId || profiles[0]?.behavior_id || null, dragging = null;
  const applyCamera = () => scene.setAttribute("transform", `translate(${camera.x} ${camera.y}) scale(${camera.scale})`);
  const relationLayer = svg("g", { class:"pcs-beh-map-relations" });
  relations.forEach((relation) => { const a=positions.get(relation.source_behavior_id), b=positions.get(relation.target_behavior_id);if(!a||!b)return;const line=svg("line",{x1:a.x,y1:a.y,x2:b.x,y2:b.y,"data-beh-relation":relation.relation_id});const title=svg("title");title.textContent=`${relation.relation_type}: ${relation.context || "evidence-backed relation"}`;line.append(title);relationLayer.append(line); });
  scene.append(relationLayer);
  const nodeLayer = svg("g", { class:"pcs-beh-map-nodes" }); scene.append(nodeLayer);
  const renderSelection = () => { const related=relatedBehaviorIds(selectedId,relations);nodeLayer.querySelectorAll("[data-behavior-id]").forEach((node)=>{const id=node.dataset.behaviorId;node.classList.toggle("is-selected",id===selectedId);node.classList.toggle("is-related",id!==selectedId&&related.has(id));node.classList.toggle("is-unrelated",Boolean(selectedId)&&!related.has(id));});relationLayer.querySelectorAll("line").forEach((line)=>{const relation=relations.find((entry)=>entry.relation_id===line.dataset.behRelation);line.classList.toggle("is-related",Boolean(relation)&&(relation.source_behavior_id===selectedId||relation.target_behavior_id===selectedId));}); };
  profiles.forEach((behavior) => { const pos=positions.get(behavior.behavior_id);const node=svg("g",{class:"pcs-beh-map-node",transform:`translate(${pos.x} ${pos.y})`,tabindex:"0",role:"button","aria-label":`${family(behavior)} behavior. Select evidence-backed behavior details.`,"data-behavior-id":behavior.behavior_id});node.append(svg("rect",{x:-92,y:-34,width:184,height:68,rx:9}));const label=svg("text",{y:-3,"text-anchor":"middle",class:"pcs-beh-map-node-label"});label.textContent=family(behavior).slice(0,25);node.append(label);const domain=svg("text",{y:17,"text-anchor":"middle",class:"pcs-beh-map-node-domain"});domain.textContent=(behavior.dynamic_domain?.value||"UNKNOWN").replace(/_/g," ").slice(0,28);node.append(domain);const select=()=>{selectedId=behavior.behavior_id;renderSelection();options.onSelectBehavior?.(behavior,relations);};const keydown=(event)=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();select();}};node.addEventListener("click",select);node.addEventListener("keydown",keydown);disposers.push(()=>node.removeEventListener("click",select),()=>node.removeEventListener("keydown",keydown));nodeLayer.append(node); });
  const reset=()=>{camera={x:0,y:0,scale:1};applyCamera();};
  const fit=()=>reset();
  const wheel=(event)=>{event.preventDefault();camera.scale=Math.max(.65,Math.min(2.4,camera.scale*(event.deltaY<0?1.1:.9)));applyCamera();};
  const pointerDown=(event)=>{if(event.target.closest?.("[data-behavior-id]"))return;dragging={x:event.clientX,y:event.clientY,originX:camera.x,originY:camera.y};viewport.setPointerCapture?.(event.pointerId);};
  const pointerMove=(event)=>{if(!dragging)return;camera.x=dragging.originX+(event.clientX-dragging.x);camera.y=dragging.originY+(event.clientY-dragging.y);applyCamera();};
  const pointerUp=()=>{dragging=null;};
  fitButton.addEventListener("click",fit);resetButton.addEventListener("click",reset);viewport.addEventListener("wheel",wheel,{passive:false});viewport.addEventListener("pointerdown",pointerDown);viewport.addEventListener("pointermove",pointerMove);viewport.addEventListener("pointerup",pointerUp);viewport.addEventListener("pointercancel",pointerUp);
  disposers.push(()=>fitButton.removeEventListener("click",fit),()=>resetButton.removeEventListener("click",reset),()=>viewport.removeEventListener("wheel",wheel),()=>viewport.removeEventListener("pointerdown",pointerDown),()=>viewport.removeEventListener("pointermove",pointerMove),()=>viewport.removeEventListener("pointerup",pointerUp),()=>viewport.removeEventListener("pointercancel",pointerUp));
  applyCamera();renderSelection();
  return { relations, select(id){const behavior=profiles.find((entry)=>entry.behavior_id===id);if(!behavior)return false;selectedId=id;renderSelection();options.onSelectBehavior?.(behavior,relations);return true;}, fit, reset, destroy(){disposers.splice(0).forEach((dispose)=>dispose());container.replaceChildren();} };
}
