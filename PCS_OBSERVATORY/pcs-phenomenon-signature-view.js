/** Compact, evidence-inspectable S7 production view. */
const GROUPS = Object.freeze([
  ["DOMAIN", "domain"], ["SPATIAL", "spatial_character"], ["DIMENSIONAL", "dimensional_character"], ["SCALE", "scale"],
  ["QUANTITIES", "quantities"], ["BEHAVIOR", "dynamic_behaviors"],
  ["TEMPORAL", "temporal_modes"], ["DATA REQUIREMENTS", "data_requirements"],
  ["SEARCH FEATURES", "search_features"], ["EXCLUSIONS", "exclusion_features"],
]);

function text(tag, className, value) { const node=document.createElement(tag);node.className=className;node.textContent=value;return node; }

export function createPhenomenonSignatureView(container, signature, evidence = [], options = {}) {
  container.replaceChildren();
  const root=document.createElement("section");root.className="pcs-s7-signature";root.dataset.status=signature?.status||"UNAVAILABLE";
  const header=document.createElement("header");header.className="pcs-s7-header";
  const identity=document.createElement("div");identity.append(text("strong","pcs-s7-title","PHENOMENON SIGNATURE"),text("span","pcs-s7-schema","S7 · EVIDENCE-BACKED · MACHINE-READABLE"));
  const status=text("span","pcs-s7-status",signature?.status||"UNAVAILABLE");status.setAttribute("aria-label",`Signature status: ${status.textContent}`);header.append(identity,status);root.append(header);
  root.append(text("p","pcs-s7-safety","ABSTRACT SPACE ≠ PHYSICAL SPACE · UNKNOWN AND UNAVAILABLE VALUES ARE PRESERVED"));
  const layout=document.createElement("div");layout.className="pcs-s7-layout";
  const groups=document.createElement("div");groups.className="pcs-s7-groups";
  for(const [label,key] of GROUPS){const property=signature?.[key]||{values:[],evidence_ids:[]};const section=document.createElement("section");section.className="pcs-s7-group";section.append(text("h3","",label));const values=document.createElement("div");values.className="pcs-s7-values";(property.values?.length?property.values:["UNAVAILABLE"]).forEach((value)=>values.append(text("span",value==="UNAVAILABLE"?"is-unavailable":"",value)));section.append(values);if(property.source)section.append(text("p","pcs-s7-source",property.source));groups.append(section);}
  const inspector=document.createElement("aside");inspector.className="pcs-s7-evidence";inspector.setAttribute("aria-label","Phenomenon signature evidence inspector");inspector.append(text("h3","","EVIDENCE"));
  const detail=document.createElement("div");detail.className="pcs-s7-evidence-detail";detail.setAttribute("aria-live","polite");
  const valid=(signature?.evidence_ids||[]).map((id)=>evidence.find((entry)=>entry.id===id)).filter(Boolean);
  const show=(entry)=>{detail.replaceChildren();if(!entry){detail.append(text("p","is-unavailable","NO EVIDENCE AVAILABLE"));return;}[["ARTIFACT",entry.artifactId],["PAGE",entry.page??"UNKNOWN"],["SECTION",entry.section||"UNKNOWN"],["CONTEXT",entry.equation||entry.originalText||"UNAVAILABLE"],["SOURCE STATUS",entry.status||entry.detectionMethod||"UNKNOWN"]].forEach(([key,value])=>{const row=document.createElement("div");row.append(text("dt","",key),text("dd","",String(value)));detail.append(row);});options.onSelectEvidence?.(entry);};
  const list=document.createElement("div");list.className="pcs-s7-evidence-list";valid.forEach((entry,index)=>{const button=document.createElement("button");button.type="button";button.textContent=`E${index+1} · ${entry.page?`P.${entry.page}`:"PAGE UNKNOWN"}`;button.addEventListener("click",()=>show(entry));list.append(button);});inspector.append(list,detail);show(valid[0]);
  layout.append(groups,inspector);root.append(layout);container.append(root);
  return { destroy(){container.replaceChildren();} };
}
