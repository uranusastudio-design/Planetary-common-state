const test=require("node:test");
const assert=require("node:assert/strict");
const {regions,profilesFor,parentOf,distanceKm,localData}=require("./pcs-local-regions.js");
const p=regions.taiwan.find(x=>x.id==="taipei");
const time="2026-12-29T09:00:00Z";
const api={profile_id:"taiwan",retrieved_at:time,earthquakes:{status:"AVAILABLE",scope_label:"CWA · past 7 days",truncated:true,events:[{id:"near",latitude:25.04,longitude:121.56},{id:"far",latitude:22.6,longitude:120.3},{id:"missing",latitude:null,longitude:121.56}]},weather:{observed_status:"STALE",observed:[{station:{id:"A"},observation_time:time,provenance:{data_class:"OBSERVED"},coordinates:{latitude:25.04,longitude:121.56}},{station:{id:"B"},observation_time:time,provenance:{data_class:"OBSERVED"},coordinates:{latitude:22.6,longitude:120.3}}],observation_point:{name:"Taipei reference",lat:25.0375,lon:121.5637},forecast:[{key:"temperature_2m",status:"AVAILABLE",data_class:"FORECAST",value:0},{status:"AVAILABLE",data_class:"OBSERVED",value:999},{status:"UNAVAILABLE",data_class:"FORECAST",value:null}]},coastal:{status:"AVAILABLE",stations:[{id:"keelung",lat:25.155,lon:121.75,status:"AVAILABLE"},{id:"kaohsiung",lat:22.616,lon:120.272,status:"AVAILABLE"}]},seasonal:[{name:"Mid-Autumn Moon Observatory",status:"SEASONAL_WINDOW",data_status:"CALENDAR_METADATA"}]};
test("39 unique, four-language reference areas across three parents",()=>{
 const pts=Object.values(regions).flat();assert.equal(pts.length,39);assert.equal(new Set(pts.map(x=>x.id)).size,39);
 for(const a of pts){assert.equal(a.name.length,4);assert.ok(a.name.every(Boolean));assert.ok(a.radiusKm>0&&a.radiusKm<=100);assert.ok(Number.isFinite(a.lat)&&Number.isFinite(a.lon));}
});
test("existing country and seasonal IDs are preserved, unsupported parents empty",()=>{
 assert.equal(profilesFor("taiwan_festivals"),regions.taiwan);assert.equal(profilesFor("japan_seasons"),regions.japan);assert.equal(parentOf("korea"),"korea");assert.deepEqual(profilesFor("global"),[]);assert.deepEqual(profilesFor("canada"),[]);
});
test("haversine radius, null coordinates rejected, antimeridian works",()=>{
 assert.equal(distanceKm(p,p),0);assert.equal(distanceKm({latitude:null,longitude:121.56},p),Infinity);assert.ok(distanceKm({lat:0,lon:179.9},{lat:0,lon:-179.9})<23);assert.ok(distanceKm({lat:25.04,lon:121.56},{lat:22.6,lon:120.3})>250);
});
test("local filter preserves original upstream scope, stale and zero forecast",()=>{
 const d=localData("taiwan",p,api);assert.deepEqual(d.quakes.map(x=>x.id),["near"]);assert.deepEqual(d.stations.map(x=>x.station.id),["A"]);assert.equal(d.observedStatus,"STALE");assert.equal(d.truncated,true);assert.equal(d.forecast.length,1);assert.equal(d.forecast[0].value,0);assert.equal(d.forecastPoint.name,"Taipei reference");assert.deepEqual(d.ports.map(x=>x.id),["keelung"]);assert.equal(d.seasonal[0].data_status,"CALENDAR_METADATA");
});
test("wrong profile, wrong place, and no payload never show local numbers",()=>{
 assert.equal(localData("japan",regions.japan[0],api),null);assert.equal(localData("taiwan_festivals",p,api),null);assert.equal(localData("taiwan",regions.japan[0],api),null);assert.equal(localData("taiwan",p,null),null);
});
test("failed feed does not turn stale events into an available count",()=>{
 const d=localData("taiwan",p,{...api,earthquakes:{...api.earthquakes,status:"UNAVAILABLE"}});assert.deepEqual(d.quakes,[]);assert.equal(d.quakeStatus,"UNAVAILABLE");
});
test("parent forecast does not leak into another local area",()=>{
 const d=localData("taiwan",regions.taiwan.find(x=>x.id==="kaohsiung"),api);assert.equal(d.forecastPoint,null);assert.deepEqual(d.forecast,[]);assert.deepEqual(d.quakes.map(x=>x.id),["far"]);
});
test("empty valid response distinguished from unavailable response",()=>{
 const d=localData("taiwan",p,{profile_id:"taiwan",earthquakes:{status:"AVAILABLE",events:[]}});assert.equal(d.quakeStatus,"AVAILABLE");assert.equal(d.quakes.length,0);assert.equal(d.observedStatus,"UNAVAILABLE");assert.equal(d.coastalStatus,"UNAVAILABLE");
});

test("mounted panel: state transition, translated selection, focus, stale isolation and historical hiding",()=>{
 // Minimal DOM fixture exercises the actual mount function, not a copy of it.
 class N {
  constructor(tag,doc){this.tagName=tag;this.ownerDocument=doc;this.children=[];this.listeners={};this.style={};this.hidden=false;this._text="";this.value="";this.attrs={};}
  set textContent(v){this._text=String(v);this.children=[];}
  get textContent(){return this._text+this.children.map(x=>x.textContent).join("");}
  setAttribute(k,v){this.attrs[k]=v;}
  append(...nodes){for(const x of nodes){x.parentNode=this;this.children.push(x);}}
  prepend(x){x.parentNode=this;this.children.unshift(x);}
  after(x){x.parentNode=this.parentNode;this.parentNode.children.splice(this.parentNode.children.indexOf(this)+1,0,x);}
  replaceChildren(...nodes){this.children=[];this._text="";this.append(...nodes);}
  get options(){return this.children;}
  querySelector(s){const id=s.slice(1);for(const x of this.children){if(x.id===id)return x;const found=x.querySelector(s);if(found)return found;}return null;}
  addEventListener(name,fn){this.listeners[name]=fn;}
  fire(name){this.listeners[name]?.();}
 }
 const doc={createElement:t=>new N(t,doc),createTextNode:v=>{const n=new N("#text",doc);n.textContent=v;return n;}};
 const panel=doc.createElement("article"), anchor=doc.createElement("p");anchor.id="regional-suggestions";anchor.textContent="UNCHANGED";panel.append(anchor);
 const {mount}=require("./pcs-local-regions.js");let state={regionId:"taiwan",language:"zh-TW",live:true,earth:true,payload:api,status:"AVAILABLE"};let focused;
 const x=mount(panel,{state:()=>state,focus:p=>{focused=p.id;return true;}});
 assert.equal(x.select.options.length,15);assert.match(x.panel.textContent,/中秋節/);
 x.select.value="taipei";x.select.fire("change");assert.match(x.panel.textContent,/CWA · past 7 days/);
 x.panel.children.find(n=>n.tagName==="button").fire("click");assert.equal(focused,"taipei");
 state={...state,regionId:"japan",payload:api,status:"LOADING"};x.sync();assert.equal(x.select.options.length,14);assert.equal(x.select.value,"");
 x.select.value="fuji";x.select.fire("change");assert.match(x.panel.textContent,/富士山/);assert.doesNotMatch(x.panel.textContent,/CWA · past 7 days/);
 state={...state,language:"ko"};x.sync();assert.equal(x.select.value,"fuji");assert.match(x.panel.textContent,/후지산/);
 state={...state,regionId:"korea",language:"zh-TW",payload:null};x.sync();assert.equal(x.select.options.length,13);x.select.value="jeju";x.select.fire("change");assert.match(x.panel.textContent,/秋夕/);
 state={...state,live:false};x.sync();assert.equal(x.panel.hidden,true);
 state={...state,live:true,earth:false};x.sync();assert.equal(x.panel.hidden,true);
 state={...state,earth:true,regionId:"global"};x.sync();assert.equal(x.panel.hidden,true);
 assert.equal(anchor.textContent,"UNCHANGED");assert.equal(mount(panel,{state:()=>state}),null);
});
test("new module is admitted to independent asset integrity guard and loaded after app",()=>{
 const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
 const file="pcs-local-regions.js",sha=crypto.createHash("sha256").update(read(file)).digest("hex");
 const manifest=JSON.parse(read("deploy-cache-tokens.json")),frozen=JSON.parse(read("frozen-assets.json"));
 const token="local-regions-"+sha.slice(0,12);
 assert.deepEqual(manifest[file],{sha256:sha,token});
 assert.equal(frozen.assets[file],sha);
 assert.equal(frozen.count,Object.keys(frozen.assets).length);
 assert.ok(frozen.additions.some(a=>a.files.some(f=>f.file===file&&f.sha256===sha)));
 const html=read("index.html");
 assert.ok(html.indexOf("app.js?v=")<html.indexOf(file+"?v="+token));
 assert.equal(html.split(file+"?v="+token).length,2);
});
