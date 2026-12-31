const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { createHash } = require("node:crypto");
const path = require("node:path");
const a = require("./pcs-new-year-2027.js");
const by = zone => a.regions.find(r=>r[0]===zone)[3]*1000;
const utc = (s)=>Date.parse(s);
test("418 distinct geographical reference points / 37 midnight waves",()=>{
  assert.equal(a.regions.length,418);
  assert.equal(new Set(a.regions.map(x=>x[0])).size,418);
  assert.equal(new Set(a.regions.map(x=>x[3])).size,37);
  for(const r of a.regions)assert.ok(Math.abs(r[1])<=90&&Math.abs(r[2])<=180);
});
test("all 418 midnights agree with the generation ICU timezone database",(t)=>{
  if(process.versions.tz!=="2026e"){t.skip("Exact cross-check requires generation tzdb 2026e; fixed reference cases still run.");return;}
  for(const [zone,,,t] of a.regions){
    const parts=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(t*1000).map(x=>[x.type,x.value]));
    assert.deepEqual([parts.year,parts.month,parts.day,parts.hour,parts.minute,parts.second],["2027","01","01","00","00","00"],zone);
  }
});
test("international date line, DST and fractional offsets",()=>{
  assert.equal(by("Pacific/Kiritimati"),utc("2026-12-31T10:00:00Z"));
  assert.equal(by("Pacific/Chatham"),utc("2026-12-31T10:15:00Z"));
  assert.equal(by("Asia/Tokyo"),utc("2026-12-31T15:00:00Z"));
  assert.equal(by("Asia/Seoul"),by("Asia/Tokyo"));
  assert.equal(by("Asia/Taipei"),utc("2026-12-31T16:00:00Z"));
  assert.equal(by("Australia/Eucla"),utc("2026-12-31T15:15:00Z"));
  assert.equal(by("Asia/Kathmandu"),utc("2026-12-31T18:15:00Z"));
  assert.equal(by("America/St_Johns"),utc("2027-01-01T03:30:00Z"));
  assert.equal(by("Pacific/Pago_Pago"),utc("2027-01-01T11:00:00Z"));
});
test("no advance start, replay or late firework for any reference point",()=>{
  for(const [zone,,,t] of a.regions){
    const has=ms=>a.activeAt(ms).some(r=>r[0]===zone);
    assert.equal(has(t*1000-1),false,zone);
    assert.equal(has(t*1000),true,zone);
    assert.equal(has(t*1000+a.windowMs-1),true,zone);
    assert.equal(has(t*1000+a.windowMs),false,zone);
  }
  assert.equal(a.activeAt(a.start-1).length,0);
  assert.equal(a.activeAt(a.end).length,0);
});
test("content-derived token and separate integrity admission",()=>{
  const read=name=>fs.readFileSync(path.join(__dirname,name),"utf8");
  const name="pcs-new-year-2027.js";
  const digest=createHash("sha256").update(read(name)).digest("hex");
  const token="new-year-2027-"+digest.slice(0,12);
  assert.ok(read("index.html").includes(name+"?v="+token));
  assert.deepEqual(JSON.parse(read("deploy-cache-tokens.json"))[name],{sha256:digest,token});
  const f=JSON.parse(read("frozen-assets.json"));
  assert.equal(f.assets[name],digest);
  const initial=f.additions.flatMap(e=>e.files).find(x=>x.file===name);
  assert.equal(initial.sha256,"0dbc9be6ffb0b14592ef6ea1754802bc726217ffa39c1fad4cb5ec097762ddae");
  let chain=initial.sha256;
  for(const e of f.rebaselines)for(const x of e.assets)if(x.file===name){
    assert.equal(x.baselineHash,chain);chain=x.rebaselinedHash;
  }
  assert.equal(chain,digest);
  const christmas=createHash("sha256").update(read("pcs-festive.js")).digest("hex");
  assert.equal(f.assets["pcs-festive.js"],christmas);
});
test("isolated DOM / Cesium contract: enter, Earth only, projection, reduced motion, expiry",()=>{
  const vm=require("node:vm");
  const source=fs.readFileSync(path.join(__dirname,"pcs-new-year-2027.js"),"utf8");
  let now=by("Asia/Taipei")+1000,intro=true,planet="earth",visible=true,screenX=100,drawn=[],strokes=0,timer=null,raf=null;
  const motion={matches:true};
  let doc,root;
  const elements=new Map();
  const ctx={setTransform(){},clearRect(){drawn=[];strokes=0},beginPath(){},arc(...args){drawn.push(args)},fill(){},stroke(){strokes++},moveTo(){},lineTo(){},save(){},restore(){}};
  const createElement=tag=>({tag,style:{},isConnected:false,setAttribute(){},getContext:()=>ctx,remove(){this.isConnected=false;elements.delete(this.id)}});
  const host={isConnected:true,clientWidth:390,clientHeight:500,getBoundingClientRect:()=>({width:390,height:500,bottom:500,top:0}),append(...nodes){nodes.forEach(n=>{n.isConnected=true;elements.set(n.id,n)})}};
  doc={hidden:false,documentElement:{lang:"zh-TW"},querySelector:s=>s==="#pcs-intro"?(intro?{}:null):s==="#cesium-globe"?host:null,createElement,addEventListener(){},removeEventListener(){}};
  const scene={mode:3,camera:{positionWC:{}},canvas:host};
  root={document:doc,innerHeight:844,devicePixelRatio:2,matchMedia:()=>motion,setTimeout(fn){timer=fn;return 1},clearTimeout(){timer=null},requestAnimationFrame(fn){raf=fn;return 1},cancelAnimationFrame(){raf=null},
    PCSEarthRenderOwnership:{isActive:()=>true,debug:()=>({activeCelestialTargetId:planet})},
    PCSEarthLayerRuntime:{viewerProvider:()=>({scene})},
    Cesium:{SceneMode:{SCENE3D:3},Ellipsoid:{WGS84:{}},Cartesian3:{fromDegrees:(lon,lat)=>({lon,lat})},EllipsoidalOccluder:class{isPointVisible(p){return visible&&Math.abs(p.lon-121.5)<1&&Math.abs(p.lat-25)<1}},SceneTransforms:{worldToWindowCoordinates:()=>({x:screenX,y:100})}}};
  vm.runInNewContext(source,{window:root,Date:{now:()=>now}});
  assert.equal(elements.size,0);
  const step=()=>{const f=timer||raf;timer=raf=null;assert.ok(f);f()};
  intro=false;step();
  const canvas=elements.get("pcs-new-year-fireworks"),badge=elements.get("pcs-new-year-greeting");
  assert.equal(canvas.style.pointerEvents,"none");
  assert.equal(canvas.style.display,"block");
  assert.equal(canvas.width,780);
  const allGreetings="2027 新年快樂\nHappy New Year 2027\n2027 あけましておめでとう\n2027 새해 복 많이 받으세요";
  assert.equal(badge.textContent,allGreetings);
  assert.equal(badge.style.whiteSpace,"pre-line");
  assert.equal(badge.style.bottom,"30px");
  assert.equal(strokes,0);
  assert.ok(drawn.some(p=>p[0]===100&&p[1]===100));
  screenX=180;step();assert.ok(drawn.some(p=>p[0]===180));
  motion.matches=false;step();
  assert.equal(strokes,24,"animated firework has 24 visible rays at the geographic point");
  assert.ok(drawn.some(p=>p[0]===180&&p[1]===100));
  const frame=JSON.stringify(drawn);
  now+=900;step();assert.notEqual(JSON.stringify(drawn),frame,"particles animate");
  visible=false;step();assert.equal(drawn.length,0);assert.equal(strokes,0);
  planet="mars";step();assert.equal(canvas.style.display,"none");assert.equal(badge.style.display,"none");
  planet="earth";visible=true;
  for(const lang of ["zh-TW","en","ja","ko"]){doc.documentElement.lang=lang;step();assert.equal(badge.textContent,allGreetings);}
  motion.matches=true;step();assert.equal(strokes,0);
  now=by("Asia/Taipei")+a.windowMs;step();assert.equal(canvas.style.display,"none");
  now=a.end;step();assert.equal(elements.size,0);assert.equal(timer,null);assert.equal(raf,null);
});
