/** Diagrammatic S6 composition view. Placement is explicitly non-scientific. */
const SVG_NS = "http://www.w3.org/2000/svg";

export function layoutIntegratedComponents(model, width = 1000, height = 620) {
  const components = model?.components || [];
  const groups = [
    components.filter((entry) => entry.type === "MATHEMATICAL_OBJECT"),
    components.filter((entry) => entry.type === "PHENOMENON_CONCEPT"),
    components.filter((entry) => entry.type === "BEHAVIOR_PROCESS"),
  ];
  const xs = [width * 0.18, width * 0.5, width * 0.82];
  const positions = new Map();
  groups.forEach((group, column) => group.forEach((entry, index) => {
    const step = height / Math.max(group.length + 1, 2);
    positions.set(entry.component_id, { x: xs[column], y: step * (index + 1), width: 210, height: 72, placement: "DIAGRAMMATIC" });
  }));
  return positions;
}

function svg(name, attrs = {}) {
  const element = document.createElementNS(SVG_NS, name);
  Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, String(value)));
  return element;
}

export function createIntegratedModelView(container, model, options = {}) {
  if (!container) throw new TypeError("container required");
  const disposers = [];
  container.replaceChildren();
  const shell = document.createElement("div"); shell.className = "pcs-s6-model"; shell.dataset.status = model?.status || "UNAVAILABLE";
  const header = document.createElement("div"); header.className = "pcs-s6-model-header";
  header.innerHTML = `<strong>INTEGRATED VISUAL MODEL</strong><span>${model?.representation_mode || "UNAVAILABLE"}</span><span>${model?.status || "UNAVAILABLE"}</span>`;
  shell.append(header);
  if (!model || model.status === "UNAVAILABLE" || !model.components.length) {
    const unavailable = document.createElement("div"); unavailable.className = "pcs-gms-production-unavailable";
    unavailable.innerHTML = "<strong>INTEGRATED VISUAL MODEL UNAVAILABLE</strong><p>No evidence-backed scientific components were detected.</p><span>NO MODEL WAS INVENTED</span>";
    shell.append(unavailable); container.append(shell); return { destroy(){ container.replaceChildren(); }, step(){ return 0; }, reset(){ return 0; } };
  }

  const safety = document.createElement("p"); safety.className = "pcs-s6-safety";
  safety.textContent = "MODEL SPACE · DIAGRAMMATIC COMPOSITION — NO SHARED SCIENTIFIC COORDINATES";
  shell.append(safety);
  if (model.dimensionality) {
    const dimensions = document.createElement("p"); dimensions.className = "pcs-s6-dimensions";
    dimensions.textContent = `${model.dimensionality}D SOURCE SPACE DETECTED · VISIBLE PROJECTION: NONE · EXTRA DIMENSION ENCODING: NONE`;
    shell.append(dimensions);
  }
  const viewport = document.createElement("div"); viewport.className = "pcs-s6-viewport";
  const graphic = svg("svg", { viewBox: "0 0 1000 620", role: "img", "aria-label": model.title });
  const positions = layoutIntegratedComponents(model);
  const relationLayer = svg("g", { class: "pcs-s6-relations" });
  for (const relation of model.relations) {
    const a = positions.get(relation.source_component_id), b = positions.get(relation.target_component_id); if (!a || !b) continue;
    const line = svg("line", { x1:a.x, y1:a.y, x2:b.x, y2:b.y, "data-s6-relation":relation.relation_id });
    const title = svg("title"); title.textContent = relation.type; line.append(title); relationLayer.append(line);
  }
  graphic.append(relationLayer);
  const componentLayer = svg("g", { class:"pcs-s6-components" });
  for (const component of model.components) {
    const pos=positions.get(component.component_id);if(!pos)continue;
    const group=svg("g",{class:`pcs-s6-component is-${component.type.toLowerCase()}`,transform:`translate(${pos.x} ${pos.y})`,tabindex:"0",role:"button","aria-label":`${component.label}. ${component.component_type || component.type}. Open supporting evidence.`,"data-s6-component":component.component_id});
    if ((component.source_structure_node_ids||[]).includes(options.selectedNodeId)) group.classList.add("is-cross-highlighted");
    group.append(svg("rect",{x:-pos.width/2,y:-pos.height/2,width:pos.width,height:pos.height,rx:10}));
    const label=svg("text",{y:-5,"text-anchor":"middle",class:"pcs-s6-component-label"});label.textContent=component.label.slice(0,32);group.append(label);
    const source=svg("text",{y:16,"text-anchor":"middle",class:"pcs-s6-component-source"});source.textContent=component.visual_source.replace(/_/g," ").slice(0,34);group.append(source);
    const select=()=>{componentLayer.querySelectorAll(".is-selected").forEach((entry)=>entry.classList.remove("is-selected"));group.classList.add("is-selected");options.onSelectComponent?.(component);};
    const onKeydown=event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();select();}};
    group.addEventListener("click",select);group.addEventListener("keydown",onKeydown);
    disposers.push(()=>{group.removeEventListener("click",select);group.removeEventListener("keydown",onKeydown);});componentLayer.append(group);
  }
  graphic.append(componentLayer); viewport.append(graphic); shell.append(viewport);

  let stepIndex=0;
  const dynamic=model.behavior_bindings||[];
  if(dynamic.length){const controls=document.createElement("div");controls.className="pcs-s6-dynamic-controls";controls.setAttribute("aria-label","Evidence-backed discrete behavior controls");const label=document.createElement("span");label.textContent="DISCRETE EVIDENCE STATE · NO INTERPOLATION";const step=document.createElement("button");step.type="button";step.textContent="NEXT EVIDENCE STATE";step.setAttribute("aria-label","Advance to the next evidence-backed behavior state");const reset=document.createElement("button");reset.type="button";reset.textContent="RESET";reset.setAttribute("aria-label","Reset evidence-backed behavior state");const update=()=>{componentLayer.querySelectorAll(".is-step-active").forEach(e=>e.classList.remove("is-step-active"));const binding=dynamic[stepIndex];if(binding)componentLayer.querySelector(`[data-s6-component="${CSS.escape(binding.component_id)}"]`)?.classList.add("is-step-active");};const onStep=()=>{stepIndex=(stepIndex+1)%dynamic.length;update();};const onReset=()=>{stepIndex=0;update();};step.addEventListener("click",onStep);reset.addEventListener("click",onReset);disposers.push(()=>step.removeEventListener("click",onStep),()=>reset.removeEventListener("click",onReset));controls.append(label,step,reset);shell.append(controls);update();}
  const provenance=document.createElement("div");provenance.className="pcs-s6-provenance";provenance.textContent=`${model.components.length} COMPONENTS · ${model.relations.length} RELATIONS · ${model.evidence_bindings.reduce((sum,entry)=>sum+entry.evidence_ids.length,0)} EVIDENCE BINDINGS · ${model.completeness.status}`;shell.append(provenance);
  container.append(shell);
  return { destroy(){disposers.splice(0).forEach(fn=>fn());container.replaceChildren();}, step(){if(!dynamic.length)return 0;stepIndex=(stepIndex+1)%dynamic.length;return stepIndex;}, reset(){stepIndex=0;return stepIndex;} };
}
