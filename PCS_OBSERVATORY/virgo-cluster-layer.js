(function exposeVirgoCluster(global){
  "use strict";
  const Coordinates=global.PCSPhase4Coordinates;
  if(!Coordinates)return;
  const BASE="./assets/deep-space/phase-4b/";
  const MAJOR=new Set(["M84","M86","M49","M87","M60"]);
  const LABEL_PRIORITY=Object.freeze(["M87","M49","M60","M86","M84"]);
  const COLORS=Object.freeze({cluster:"#ffcf75",member:"#b9d7ff",possible:"#a99bd8",major:"#fff1bd",selected:"#ffffff"});
  const scene=(record,mode)=>new Cesium.Cartesian3(...Coordinates.scenePosition(record.supergalacticCartesianMpc||record.representativeSupergalacticCartesianMpc,mode,"virgo"));
  const names=record=>[record.canonicalName,...(record.aliases||[]),...(record.catalogIds||[])];
  const isMajor=record=>record.aliases?.some(alias=>MAJOR.has(alias));
  const majorName=record=>record.aliases?.find(alias=>MAJOR.has(alias))||record.canonicalName;
  const lodForRatio=(ratio,current="far",force=false)=>force?(ratio>2.2?"far":ratio>.55?"mid":"near"):current==="far"?(ratio<2.05?(ratio<.48?"near":"mid"):"far"):current==="near"?(ratio>.62?(ratio>2.35?"far":"mid"):"near"):(ratio>2.35?"far":ratio<.48?"near":"mid");
  const boxesOverlap=(a,b,padding=6)=>!(a.right+padding<=b.left||b.right+padding<=a.left||a.bottom+padding<=b.top||b.bottom+padding<=a.top);
  function collisionLayout(items,padding=6){
    const accepted=[],visible=[];
    for(const item of items){const hidden=accepted.some(box=>boxesOverlap(item.box,box,padding));visible.push({id:item.id,show:!hidden});if(!hidden)accepted.push(item.box);}
    return visible;
  }
  class VirgoCatalog{
    constructor(base=BASE){this.base=base;this.abort=null;this.bundle=null;this.cluster=null;this.galaxies=[];this.byId=new Map();}
    async load(){if(this.bundle)return this.bundle;this.abort?.abort();this.abort=new AbortController();const response=await fetch(this.base+"virgo-cluster.json",{signal:this.abort.signal,cache:"force-cache"});if(!response.ok)throw new Error(`Phase 4B catalog missing (${response.status})`);const bundle=await response.json();if(bundle.galaxyCount!==1589||bundle.memberCount!==1028||bundle.possibleMemberCount!==561)throw new Error("Phase 4B catalog count mismatch");this.bundle=bundle;this.cluster=bundle.cluster;this.galaxies=bundle.galaxies;this.byId=new Map([[this.cluster.id,this.cluster],...this.galaxies.map(record=>[record.id,record])]);return bundle;}
    search(term){const needle=String(term||"").trim().toLowerCase();if(!needle)return null;const records=[this.cluster,...this.galaxies].filter(Boolean),exact=record=>names(record).some(value=>String(value).toLowerCase()===needle);return records.find(exact)||records.find(record=>names(record).some(value=>String(value).toLowerCase().includes(needle)))||null;}
    get(id){return this.byId.get(id)||null;}
    unload(){this.abort?.abort();this.abort=null;this.bundle=null;this.cluster=null;this.galaxies=[];this.byId=new Map();}
  }
  class VirgoClusterLayer{
    constructor(viewer){this.viewer=viewer;this.clusterPoint=null;this.majorPoints=null;this.catalogPoints=null;this.labels=null;this.labelEntries=[];this.cluster=null;this.galaxies=[];this.mode="exhibition";this.lod="far";this.selectedId=null;this.cameraRemover=null;this.cameraMoveEndRemover=null;this.labelLayoutRemover=null;this.catalogVisible=true;this.labelsVisible=true;this.lastReconciliation=null;}
    load(bundle,mode="exhibition"){
      this.unload();this.mode=mode;this.cluster=bundle.cluster;this.galaxies=bundle.galaxies;this.clusterPoint=this.viewer.scene.primitives.add(new Cesium.PointPrimitiveCollection());this.majorPoints=this.viewer.scene.primitives.add(new Cesium.PointPrimitiveCollection());this.catalogPoints=this.viewer.scene.primitives.add(new Cesium.PointPrimitiveCollection());this.labels=this.viewer.scene.primitives.add(new Cesium.LabelCollection());
      const clusterPosition=scene(this.cluster,mode);this.clusterPoint.add({position:clusterPosition,pixelSize:18,color:Cesium.Color.fromCssColorString(COLORS.cluster),outlineColor:Cesium.Color.BLACK,outlineWidth:3,id:{phase4Object:this.cluster}});
      for(const record of this.galaxies){const position=scene(record,mode),major=isMajor(record),color=record.membershipCode==="M"?COLORS.member:COLORS.possible;this.catalogPoints.add({position,pixelSize:major?7:3,color:Cesium.Color.fromCssColorString(color).withAlpha(record.membershipCode==="M"?.9:.62),outlineColor:Cesium.Color.BLACK,outlineWidth:major?2:0,id:{phase4Object:record}});if(major){this.majorPoints.add({position,pixelSize:11,color:Cesium.Color.fromCssColorString(COLORS.major),outlineColor:Cesium.Color.BLACK,outlineWidth:2,id:{phase4Object:record}});const name=majorName(record),label=this.labels.add({position,text:name,font:"13px system-ui",fillColor:Cesium.Color.fromCssColorString(COLORS.major),outlineColor:Cesium.Color.BLACK,outlineWidth:3,style:Cesium.LabelStyle.FILL_AND_OUTLINE,horizontalOrigin:Cesium.HorizontalOrigin.LEFT,verticalOrigin:Cesium.VerticalOrigin.CENTER,pixelOffset:new Cesium.Cartesian2(10,-9)});this.labelEntries.push({record,name,label,position});}}
      this.cameraRemover=this.viewer.camera.changed.addEventListener(()=>this.updateLod());this.cameraMoveEndRemover=this.viewer.camera.moveEnd.addEventListener(()=>this.reconcileFinalCameraState("camera.moveEnd"));this.labelLayoutRemover=this.viewer.scene.postRender.addEventListener(()=>this.updateLabelLayout());this.reconcileFinalCameraState("load");return this.debug();
    }
    lodState(){if(!this.clusterPoint)return{lod:this.lod,ratio:null,distance:null,unit:null};const center=scene(this.cluster,this.mode),distance=Cesium.Cartesian3.distance(this.viewer.camera.positionWC,center),unit=Coordinates.sceneRadiusMpc(5,this.mode,"virgo"),ratio=distance/unit;return{lod:lodForRatio(ratio,this.lod,true),ratio,distance,unit};}
    updateLod(force=false){const state=this.lodState();if(state.ratio==null)return this.lod;const next=lodForRatio(state.ratio,this.lod,force);if(!force&&next===this.lod)return this.lod;this.setLod(next);return next;}
    reconcileFinalCameraState(reason="explicit"){if(!this.clusterPoint)return this.lod;const previous=this.lod,state=this.lodState();this.setLod(state.lod);this.lastReconciliation={reason,previous,lod:this.lod,ratio:state.ratio};return this.lod;}
    setLod(value){this.lod=["far","mid","near"].includes(value)?value:"far";this.clusterPoint.show=this.catalogVisible;this.majorPoints.show=this.catalogVisible;this.catalogPoints.show=this.catalogVisible;this.applySelection();this.updateLabelLayout();this.viewer.scene.requestRender();return this.lod;}
    select(record){this.selectedId=record?.id||null;this.applySelection();this.updateLabelLayout();this.viewer.scene.requestRender();return record;}
    applySelection(){for(const collection of [this.clusterPoint,this.majorPoints,this.catalogPoints]){for(let i=0;i<(collection?.length||0);i++){const point=collection.get(i),record=point.id?.phase4Object,selected=record?.id===this.selectedId;if(selected){point.show=true;point.pixelSize=record.objectType==="Galaxy Cluster"?20:13;point.color=Cesium.Color.fromCssColorString(COLORS.selected);point.outlineWidth=3;}else if(collection===this.clusterPoint){point.pixelSize=18;point.color=Cesium.Color.fromCssColorString(COLORS.cluster);point.show=this.catalogVisible&&this.lod==="far";}else if(collection===this.majorPoints){point.pixelSize=11;point.color=Cesium.Color.fromCssColorString(COLORS.major);point.show=this.catalogVisible&&this.lod==="mid";}else{point.pixelSize=isMajor(record)?7:3;point.color=Cesium.Color.fromCssColorString(record.membershipCode==="M"?COLORS.member:COLORS.possible).withAlpha(record.membershipCode==="M"?.9:.62);point.show=this.catalogVisible&&this.lod==="near";}}}}
    updateLabelLayout(){
      let changed=false;const setShow=(target,value)=>{value=Boolean(value);if(target&&target.show!==value){target.show=value;changed=true;}};
      if(!this.labels||!this.labelsVisible){for(const entry of this.labelEntries)setShow(entry.label,false);setShow(this.labels,false);if(changed)this.viewer.scene.requestRender();return [];}
      const candidates=this.lod==="far"?this.labelEntries.filter(entry=>entry.record.id===this.selectedId):this.labelEntries;setShow(this.labels,candidates.length>0);for(const entry of this.labelEntries)setShow(entry.label,candidates.includes(entry));
      const priority=new Map(LABEL_PRIORITY.map((name,index)=>[name,index])),items=candidates.map(entry=>{const projected=Cesium.SceneTransforms.worldToWindowCoordinates(this.viewer.scene,entry.position,new Cesium.Cartesian2()),screen=projected&&new Cesium.Cartesian2(projected.x+10,projected.y-9);if(!screen||!Number.isFinite(screen.x)||!Number.isFinite(screen.y)){entry.label.show=false;return null;}const width=Math.max(34,entry.name.length*8+12);return{...entry,id:entry.record.id,selected:entry.record.id===this.selectedId,box:{left:screen.x-4,right:screen.x+width,top:screen.y-12,bottom:screen.y+12}};}).filter(Boolean).sort((a,b)=>Number(b.selected)-Number(a.selected)||(priority.get(a.name)??99)-(priority.get(b.name)??99)||a.record.id.localeCompare(b.record.id));
      const layout=collisionLayout(items,6),visibility=new Map(layout.map(item=>[item.id,item.show]));
      for(const entry of this.labelEntries)setShow(entry.label,visibility.get(entry.record.id));
      if(changed)this.viewer.scene.requestRender();return layout;
    }
    setLabels(value){this.labelsVisible=Boolean(value);this.updateLabelLayout();this.viewer.scene.requestRender();}
    setCatalog(value){this.catalogVisible=Boolean(value);this.setLod(this.lod);}
    unload(){this.cameraRemover?.();this.cameraRemover=null;this.cameraMoveEndRemover?.();this.cameraMoveEndRemover=null;this.labelLayoutRemover?.();this.labelLayoutRemover=null;for(const key of ["clusterPoint","majorPoints","catalogPoints","labels"]){if(this[key]){this.viewer.scene.primitives.remove(this[key]);this[key]=null;}}this.labelEntries=[];this.cluster=null;this.galaxies=[];this.selectedId=null;this.lod="far";this.lastReconciliation=null;}
    dispose(){this.unload();this.viewer=null;}
    debug(){const renderedCatalogMarks=Array.from({length:this.catalogPoints?.length||0},(_,index)=>this.catalogPoints.get(index)).filter(point=>point.show).length,renderedMajorMarks=Array.from({length:this.majorPoints?.length||0},(_,index)=>this.majorPoints.get(index)).filter(point=>point.show).length;return {clusterPoints:this.clusterPoint?.length||0,majorPoints:this.majorPoints?.length||0,catalogPoints:this.catalogPoints?.length||0,renderedCatalogMarks,renderedMajorMarks,labels:this.labels?.length||0,visibleLabels:this.labelEntries.filter(entry=>entry.label.show).map(entry=>entry.name),lod:this.lod,selectedId:this.selectedId,cameraListenerActive:Boolean(this.cameraRemover),cameraMoveEndListenerActive:Boolean(this.cameraMoveEndRemover),labelLayoutListenerActive:Boolean(this.labelLayoutRemover),catalogVisible:this.catalogVisible,lastReconciliation:this.lastReconciliation};}
  }
  global.PCSVirgoCluster=Object.freeze({BASE,MAJOR,LABEL_PRIORITY,COLORS,isMajor,majorName,lodForRatio,boxesOverlap,collisionLayout,scene,VirgoCatalog,VirgoClusterLayer});
})(window);
