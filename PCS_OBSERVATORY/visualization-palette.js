(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.PCSVisualizationPalette = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";
  const PREFIX = "pcs.visual-palette.v1.";
  const DEFINITIONS = Object.freeze({
    structure: Object.freeze({ nodeFill:{label:"NODE",value:"#16466a"},nodeStroke:{label:"OUTLINE",value:"#8bd5ff"},edge:{label:"RELATION",value:"#7bc3ef"},selected:{label:"SELECTED",value:"#67e8f9"},label:{label:"LABEL",value:"#f4fbff"} }),
    mathematical: Object.freeze({ object:{label:"OBJECT",value:"#22d3ee"},trajectory:{label:"TRAJECTORY",value:"#f97316"},grid:{label:"GRID",value:"#1f4d78"},axisX:{label:"X AXIS",value:"#ef4444"},axisY:{label:"Y AXIS",value:"#22c55e"},axisZ:{label:"Z AXIS",value:"#3b82f6"} }),
  });
  const valid = (value) => /^#[0-9a-f]{6}$/i.test(String(value || ""));
  function defaults(view) { const definition=DEFINITIONS[view];if(!definition)throw new TypeError(`Unknown palette view: ${view}`);return Object.fromEntries(Object.entries(definition).map(([key,entry])=>[key,entry.value])); }
  function normalize(view,candidate){const result=defaults(view);Object.keys(result).forEach((key)=>{if(valid(candidate?.[key]))result[key]=candidate[key].toLowerCase();});return result;}
  function target(storage){if(storage)return storage;try{return typeof localStorage!=="undefined"?localStorage:null;}catch(_){return null;}}
  function load(view,storage){const store=target(storage);if(!store)return defaults(view);try{return normalize(view,JSON.parse(store.getItem(`${PREFIX}${view}`)||"null"));}catch(_){return defaults(view);}}
  function save(view,palette,storage){const value=normalize(view,palette),store=target(storage);try{store?.setItem(`${PREFIX}${view}`,JSON.stringify(value));}catch(_){}return value;}
  function reset(view,storage){const value=defaults(view),store=target(storage);try{store?.removeItem(`${PREFIX}${view}`);}catch(_){}return value;}
  function hexToRgba(hex,alpha){const value=valid(hex)?hex.slice(1):"000000",channels=[0,2,4].map((offset)=>parseInt(value.slice(offset,offset+2),16));return `rgba(${channels[0]},${channels[1]},${channels[2]},${Math.max(0,Math.min(1,Number(alpha)))})`;}
  function applyStructure(element,palette){const value=normalize("structure",palette);if(element?.style){element.style.setProperty("--pcs-structure-node-fill",value.nodeFill);element.style.setProperty("--pcs-structure-node-stroke",value.nodeStroke);element.style.setProperty("--pcs-structure-edge",hexToRgba(value.edge,.62));element.style.setProperty("--pcs-structure-selected",value.selected);element.style.setProperty("--pcs-structure-label",value.label);}return value;}
  function createEditor(view,options={}){
    if(typeof document==="undefined")return null;const definition=DEFINITIONS[view];if(!definition)throw new TypeError(`Unknown palette view: ${view}`);let value=load(view,options.storage);
    const details=document.createElement("details");details.className="pcs-palette-editor";details.dataset.paletteView=view;const summary=document.createElement("summary");summary.textContent="PALETTE";details.append(summary);
    const note=document.createElement("p");note.className="pcs-palette-note";note.textContent="USER VISUAL MAPPING · DOES NOT CHANGE SCIENTIFIC DATA";details.append(note);
    const fields=document.createElement("div");fields.className="pcs-palette-fields";Object.entries(definition).forEach(([key,entry])=>{const label=document.createElement("label"),text=document.createElement("span"),input=document.createElement("input");text.textContent=entry.label;input.type="color";input.value=value[key];input.dataset.paletteKey=key;input.setAttribute("aria-label",`${entry.label} color`);input.addEventListener("input",()=>{value=save(view,{...value,[key]:input.value},options.storage);options.onChange?.({...value});});label.append(text,input);fields.append(label);});details.append(fields);
    const button=document.createElement("button");button.type="button";button.className="framework-button pcs-palette-reset";button.textContent="RESET COLORS";button.addEventListener("click",()=>{value=reset(view,options.storage);fields.querySelectorAll("input").forEach((input)=>{input.value=value[input.dataset.paletteKey];});options.onChange?.({...value});});details.append(button);return details;
  }
  return Object.freeze({DEFINITIONS,defaults,normalize,load,save,reset,hexToRgba,applyStructure,createEditor});
});
