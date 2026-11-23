(function exposeCatalogLayer(global) {
  'use strict';
  const GROUPS = Object.freeze({
    clusters: {label:'Clusters & associations / 星團、星協', classes:['OPEN_CLUSTER','GLOBULAR_CLUSTER','STELLAR_ASSOCIATION'], color:'#ffd166'},
    nebulae: {label:'Nebulae & H II / 星雲', classes:['PLANETARY_NEBULA','HII_REGION','NEBULA','REFLECTION_NEBULA','EMISSION_NEBULA','DARK_NEBULA','SUPERNOVA_REMNANT'], color:'#67e8f9'},
    galaxies: {label:'NGC / IC galaxies / 星系', classes:['GALAXY'], color:'#c4b5fd'},
  });
  function groupFor(record) { return Object.keys(GROUPS).find(k=>GROUPS[k].classes.includes(record.objectClass)); }
  function normalizedRa(ra) { return Number.isFinite(ra)&&ra>-360&&ra<=360?(ra<0?ra+360:ra===360?0:ra):null; }
  function validSky(r) { return normalizedRa(r.raDeg)!==null&&Number.isFinite(r.decDeg)&&Math.abs(r.decDeg)<=90; }
  function normalizedRecord(r) { const raDeg=normalizedRa(r.raDeg);return raDeg===r.raDeg?r:{...r,sourceRaDeg:r.sourceRaDeg??r.raDeg,raDeg}; }
  function coordinateReference(r) {
    const source=(r.sourceRecords||[]).find(s=>s.coordinateFrame||s.referenceEpoch)||{};
    if(r.sourceFamily==='CANTAT_GAUDIN_2020')return {frame:'ICRS',epoch:'J2015.5',equinox:null,source:'Cantat-Gaudin et al. 2020, J/A+A/640/A1 ReadMe',note:'Source mean positions; no proper-motion propagation.'};
    if(r.sourceFamily==='HARRIS')return {frame:'Equatorial; source equinox J2000',epoch:null,equinox:'J2000',source:'Harris 2010 / HEASARC GLOBCLUST',note:'Equinox does not specify the observation epoch; no proper-motion propagation.'};
    if(r.sourceFamily==='OPENNGC')return {frame:'Equatorial J2000',epoch:'J2000.0',equinox:null,source:'OpenNGC NGC_guide.txt',note:'Source catalog positions; no proper-motion propagation.'};
    return {frame:r.sourceCoordinateFrame||r.coordinateFrame||source.coordinateFrame||null,epoch:r.coordinateEpoch||r.referenceEpoch||source.referenceEpoch||null,equinox:r.coordinateEquinox||source.coordinateEquinox||null,source:source.catalog||r.sourceFamily||null,note:'Source catalog coordinates; unspecified frame or epoch remains unavailable.'};
  }
  function coordinateSummary(r) { const c=coordinateReference(r);return `${c.frame||'Frame unspecified'} · epoch ${c.epoch||'not specified'}${c.equinox?` · equinox ${c.equinox}`:''}`; }
  function distanceKpc(r) { const factor={pc:.001,kpc:1,Mpc:1000}[r.distanceUnit];return factor&&Number.isFinite(r.distance)&&r.distance>0?r.distance*factor:null; }
  function prepare(records,enabled) {
    const unique=new Map();
    for(const r of records) if(enabled.has(groupFor(r))&&validSky(r)) unique.set(r.pcsObjectId,normalizedRecord(r));
    const sky=[...unique.values()];
    // Extragalactic objects and angle-only entries must not be placed into a Galactic scene.
    const physical=sky.filter(r=>!r.rendererPresent&&r.physicalScale==='MILKY_WAY'&&distanceKpc(r)!==null&&r.positionFidelity!=='POSITION_3D_MODEL_DERIVED');
    return {sky,physical,missingDistance:sky.filter(r=>distanceKpc(r)===null).length};
  }
  function skyXY(record,width,height) { return [(360-normalizedRa(record.raDeg))/360*width,(90-record.decDeg)/180*height]; }
  class CatalogLayer {
    constructor({viewer,container,search,coordinates,select}) {
      this.viewer=viewer;this.search=search;this.coordinates=coordinates;this.select=select;
      this.enabled=new Set(Object.keys(GROUPS));this.records=[];this.outlines=null;this.generation=0;this.points=null;this.context='solar';
      this.panel=document.createElement('section');this.panel.dataset.dsCanonicalCatalog='';this.panel.hidden=true;
      const heading=document.createElement('h3');heading.textContent='Catalog layers / 目錄圖層';this.panel.append(heading);
      for(const [key,config] of Object.entries(GROUPS)) { const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=true;input.addEventListener('change',()=>{input.checked?this.enabled.add(key):this.enabled.delete(key);this.render();});label.append(input,document.createTextNode(config.label+' '));this.panel.append(label); }
      const note=document.createElement('p');note.textContent='Catalog RA 360° → 0°, Dec +90° → −90°. Source frames and epochs are retained: Cantat-Gaudin ICRS J2015.5; OpenNGC J2000; Harris equinox J2000 (epoch unspecified). No epoch propagation. Catalog markers only; not imagery, object boundaries, or a distance map. / 保留各來源座標與曆元，僅目錄點位。';this.panel.append(note);
      const outlineLabel=document.createElement('label');this.outlineToggle=document.createElement('input');this.outlineToggle.type='checkbox';this.outlineToggle.checked=true;this.outlineToggle.addEventListener('change',()=>this.render());outlineLabel.append(this.outlineToggle,document.createTextNode(' DSS2 traced reference contours / 人工描繪參考輪廓'));this.panel.append(outlineLabel);
      this.canvas=document.createElement('canvas');this.canvas.width=720;this.canvas.height=360;this.canvas.tabIndex=0;this.canvas.style.cssText='width:100%;height:auto;background:#06111e;border:1px solid #28516a;cursor:crosshair';this.canvas.setAttribute('aria-label','Catalog sky map in source equatorial coordinates; use canonical search for keyboard selection');this.panel.append(this.canvas);
      this.detail=document.createElement('p');this.panel.append(this.detail);
      this.status=document.createElement('p');this.status.setAttribute('aria-live','polite');this.panel.append(this.status);container.append(this.panel);
      this.canvas.addEventListener('click',event=>{const box=this.canvas.getBoundingClientRect(),x=(event.clientX-box.left)*720/box.width,y=(event.clientY-box.top)*360/box.height;let hit=null,best=64;for(const r of this.prepared?.sky||[]){const [px,py]=skyXY(r,720,360),d=(px-x)**2+(py-y)**2;if(d<best){best=d;hit=r;}}if(hit){this.locate(hit);this.select(hit);}});
    }
    async show(context,mode) {
      if(this.context!==context){this.selectedRecord=null;delete this.panel.dataset.selectedObjectId;this.detail.textContent='';}
      this.context=context;this.mode=mode;const generation=++this.generation;
      this.removePoints();this.panel.hidden=['solar','nearby'].includes(context);if(this.panel.hidden)return;
      this.status.textContent='Loading catalog layers…';
      this.sourceWarnings=[];
      const results=await Promise.allSettled([this.search.loadSegment('CORE_P0'),this.search.loadSegment('COMPACT')]);
      if(generation!==this.generation)return;
      this.records=[];
      for(const [index,result]of results.entries()){
        if(result.status==='fulfilled')this.records.push(...(index===0?result.value:result.value.filter(r=>r.objectClass==='SUPERNOVA_REMNANT')));
        else this.sourceWarnings.push(`${index===0?'Core catalog':'Green SNR catalog'} unavailable: ${result.reason.message}`);
      }
      this.render();
      try {
        if(!this.outlines){const response=await fetch('assets/deep-space/openngc-outlines/outlines.json',{cache:'no-cache'});if(!response.ok)throw Error(`HTTP ${response.status}`);const outlines=await response.json();if(generation!==this.generation)return;this.outlines=outlines;}
      } catch(error){if(generation!==this.generation)return;this.sourceWarnings.push(`Reference contours unavailable: ${error.message}`);}
      if(generation===this.generation)this.render();
    }
    locate(record) {
      if(!validSky(record))return false;
      this.selectedRecord=normalizedRecord(record);this.panel.dataset.selectedObjectId=record.pcsObjectId;
      const r=this.selectedRecord,size=r.sourceRecords?.find(s=>s.angularExtent)?.angularExtent;
      this.detail.textContent=`${r.canonicalName} · ${r.objectClass} · RA ${r.raDeg}°, Dec ${r.decDeg}° · ${coordinateSummary(r)}. ${r.sourceRaDeg!=null&&r.sourceRaDeg!==r.raDeg?`Source RA ${r.sourceRaDeg}° wrapped to 0–360° for display. `:''}${size?.majorArcmin!=null?`Catalog axes ${size.majorArcmin} × ${size.minorArcmin??'unknown'} arcmin; position angle ${size.positionAngleDeg??'unknown'}° (north through east). Not a 3D boundary.`:'Angular extent unavailable.'} Sky location only; no distance inferred. / 僅天空座標定位。`;
      this.render();return true;
    }
    render() {
      this.removePoints();if(this.panel.hidden)return;
      this.prepared=prepare(this.records,this.enabled);const {sky,physical,missingDistance}=this.prepared;
      const ctx=this.canvas.getContext('2d');ctx.clearRect(0,0,720,360);
      ctx.strokeStyle='#16334b';for(let x=0;x<=720;x+=120){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,360);ctx.stroke();}for(let y=0;y<=360;y+=90){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(720,y);ctx.stroke();}
      for(const r of sky){const [x,y]=skyXY(r,720,360);ctx.fillStyle=GROUPS[groupFor(r)].color;ctx.fillRect(x-1,y-1,2,2);}
      if(this.outlines&&this.outlineToggle.checked&&this.enabled.has('nebulae')){ctx.strokeStyle='#35bda2';ctx.lineWidth=.7;for(const record of this.outlines.records)for(const segment of record.segments){ctx.beginPath();let previous=null;for(const [raDeg,decDeg]of segment){const [x,y]=skyXY({raDeg,decDeg},720,360);if(!previous||Math.abs(x-previous[0])>360)ctx.moveTo(x,y);else ctx.lineTo(x,y);previous=[x,y];}ctx.stroke();}}
      if(this.selectedRecord){const [x,y]=skyXY(this.selectedRecord,720,360);ctx.strokeStyle='#ffffff';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.moveTo(x-11,y);ctx.lineTo(x+11,y);ctx.moveTo(x,y-11);ctx.lineTo(x,y+11);ctx.stroke();}
      const shown=this.context==='milky-way'?physical:[];
      if(shown.length){const C=global.Cesium;this.points=this.viewer.scene.primitives.add(new C.PointPrimitiveCollection());for(const r of shown){const position=this.coordinates.scenePosition(this.coordinates.icrsToGalactocentric(r.raDeg,r.decDeg,distanceKpc(r)),this.mode,'milky-way');this.points.add({position:new C.Cartesian3(...position),pixelSize:4,color:C.Color.fromCssColorString(GROUPS[groupFor(r)].color),id:{canonicalCatalogObject:r}});}}
      this.status.textContent=`${sky.length.toLocaleString()} sky markers · ${shown.length.toLocaleString()} additional Galactic 3D markers · ${missingDistance.toLocaleString()} without admitted distance (sky only). Source: Harris / Cantat-Gaudin / OpenNGC + linked catalogs / Green SNR. OpenNGC CC BY-SA 4.0. Source catalog entries may describe the same object; they are not a unique-object census. Click a marker or use canonical search for provenance. No inferred shape or motion.`;
      if(this.outlines&&this.outlineToggle.checked&&this.enabled.has('nebulae'))this.status.textContent+=` ${this.outlines.fileCount} source outline files: manually traced DSS2 reference contours, not measured physical boundaries. Credit: Mattia Verga / OpenNGC; CDS Aladin; CC BY-SA 4.0.`;
      if(this.sourceWarnings?.length)this.status.textContent+=' Partial coverage — '+this.sourceWarnings.join('; ');
      this.viewer.scene.requestRender();
    }
    removePoints(){if(this.points){this.viewer.scene.primitives.remove(this.points);this.points=null;}}
    clear(){++this.generation;this.removePoints();this.selectedRecord=null;if(this.panel.dataset)delete this.panel.dataset.selectedObjectId;if(this.detail)this.detail.textContent='';}
    dispose(){this.clear();this.panel.remove();}
  }
  global.PCSCanonicalCatalogLayer=Object.freeze({GROUPS,groupFor,validSky,normalizedRa,coordinateReference,coordinateSummary,distanceKpc,prepare,skyXY,CatalogLayer});
})(typeof window==='undefined'?globalThis:window);
