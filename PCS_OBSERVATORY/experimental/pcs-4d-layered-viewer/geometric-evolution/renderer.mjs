/** Orthographic display adapter; all computation products remain read-only. */
import Decimal from './vendor/decimal.mjs';
import {buildHistory,DEFAULT_LAYERS,normalizeLayers} from './history.mjs';
import {buildRelationDisplay} from './relation-display.mjs';

export function normalizeDisplayOptions(value={}){
  const options={relationMode:'CLOSED_CHAIN',maxHistoryFrames:64,referenceGrid:true,...value};
  if(!['NONE','CLOSED_CHAIN','ALL_PAIRS'].includes(options.relationMode))throw new TypeError('Choose a supported geometric connection mode.');
  if(!Number.isInteger(options.maxHistoryFrames)||options.maxHistoryFrames<2||options.maxHistoryFrames>64)throw new RangeError('History display density must be 2–64 frames; complete calculated samples are preserved.');
  if(typeof options.referenceGrid!=='boolean')throw new TypeError('Reference grid must be visible or hidden.');
  return {relationMode:options.relationMode,maxHistoryFrames:options.maxHistoryFrames,referenceGrid:options.referenceGrid};
}

const unit=q=>{const n=Math.hypot(...q);if(!n)throw new TypeError('Invalid camera quaternion');return q.map(x=>x/n);};
const multiply=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const axisAngle=(axis,angle)=>[...axis.map(x=>x*Math.sin(angle/2)),Math.cos(angle/2)];
const rotate=(p,q)=>multiply(multiply(q,[...p,0]),[-q[0],-q[1],-q[2],q[3]]).slice(0,3);
export const rotateDisplayPoint=(point,quaternion)=>rotate(point,unit(quaternion));
const initialCamera=()=>({q:unit([.265,-.128,.036,.955]),pan:[0,0],zoom:1,view:'free'});
const valid3=p=>Array.isArray(p)&&p.length===3&&p.every(x=>{try{return new Decimal(x).isFinite();}catch{return false;}});

/** Decimal normalization happens before binary64 conversion. No Infinity -> 0. */
export function computeNormalization(result,{currentIndex=null}={}){
  const D=Decimal.clone({precision:Math.min(1024,Math.max(40,Number(result?.precision?.digits||50)+24))});
  let lo=null,hi=null,count=0;
  const frames=currentIndex===null?result?.frames||[]:[result?.frames?.[currentIndex]];
  for(const frame of frames)for(const object of frame?.objects||[]){
    if(object.status!=='VALID')continue;
    for(const p of object.vertices||[]){if(!valid3(p))continue;const v=p.map(x=>new D(x));count++;
      if(!lo){lo=v;hi=v.slice();}else for(let i=0;i<3;i++){lo[i]=D.min(lo[i],v[i]);hi[i]=D.max(hi[i],v[i]);}
    }
  }
  if(!lo)return {minimum:['0','0','0'],maximum:['0','0','0'],span:'1',extent:['0','0','0'],pointCount:0,method:'DECIMAL_TRANSLATION_AND_UNIFORM_LINEAR_SCALE',precision:D.precision,limitations:['No valid computed coordinates to display.']};
  const extent=hi.map((x,i)=>x.minus(lo[i]));let span=D.max(...extent);
  const pointOnly=span.isZero();if(pointOnly)span=new D(1);
  if(!span.isFinite()||span.lte(0)){const error=new Error('Coordinate extent exceeds the decimal display range.');error.code='DISPLAY_RANGE_EXCEEDED';throw error;}
  return {minimum:lo.map(x=>x.toString()),maximum:hi.map(x=>x.toString()),extent:extent.map(x=>x.toString()),span:span.toString(),pointCount:count,method:'DECIMAL_TRANSLATION_AND_UNIFORM_LINEAR_SCALE',precision:D.precision,limitations:pointOnly?['Coincident points use a one-unit display reference; no measured extent is implied.']:[]};
}

function positionNormalizer(normalization){
  const D=Decimal.clone({precision:normalization.precision||74}),span=new D(normalization.span),origin=normalization.minimum.map(x=>new D(x)),offset=normalization.extent.map(x=>new D(x).div(span).div(2));
  return point=>{
    if(!valid3(point))return {status:'UNDEFINED',position:null,reason:'Non-finite or missing input coordinate.'};
    const position=[];
    for(let i=0;i<3;i++){
      const ratio=new D(point[i]).minus(origin[i]).div(span).minus(offset[i]),value=ratio.toNumber();
      if(!Number.isFinite(value)||(!ratio.isZero()&&value===0))return {status:'DISPLAY_RANGE_EXCEEDED',position:null,reason:'A normalized coordinate cannot be represented as a finite binary64 display value.'};
      position.push(value);
    }
    return {status:'VALID',position};
  };
}
export function normalizePosition(point,normalization){return positionNormalizer(normalization)(point);}

export function createRenderer(canvas,{onChange,camera:restoredCamera}={}){
  if(!canvas?.getContext)throw new TypeError('A canvas is required.');
  const ctx=canvas.getContext('2d');if(!ctx)throw new TypeError('Canvas 2D is unavailable.');
  let result=null,index=0,layers=normalizeLayers(DEFAULT_LAYERS),history={items:[],limitations:[]},normalization=null,camera=initialCamera(),active=true,destroyed=false,frameHandle=0;
  let commands=[],issues=[],size={width:1,height:1},pointerState=null,normalize=null,normalizedPoints=new WeakMap(),displayRadius=.5,displayOptions=normalizeDisplayOptions(),relationCache=null;
  const pointers=new Map(),abort=new AbortController();
  const raf=globalThis.requestAnimationFrame||((fn)=>setTimeout(fn,0)),caf=globalThis.cancelAnimationFrame||clearTimeout;
  const requestDraw=()=>{if(!active||destroyed||frameHandle)return;frameHandle=raf(()=>{frameHandle=0;draw();});};
  const seeded=()=>result?.dataMode==='PURE_MATHEMATICS'&&result?.experiment?.initialConditions?.kind==='CELESTIAL_SNAPSHOT';
  const rebuild=()=>{if(result){if(seeded()&&(relationCache?.source!==result||relationCache?.mode!==displayOptions.relationMode))relationCache={source:result,mode:displayOptions.relationMode,...buildRelationDisplay(result,{mode:displayOptions.relationMode})};const display=seeded()?relationCache:{result,limitations:[]};history=buildHistory(display.result,{index,layers,maxHistoryFrames:displayOptions.maxHistoryFrames});history.limitations.push(...display.limitations);}else history={items:[],limitations:[]};};
  function snapshot(){return structuredClone({index,layers,camera,displayOptions,active,destroyed,render:{commands,viewport:size,normalization,limitations:[...(history.limitations||[]),...(normalization?.limitations||[]),...issues],renderedVertexCount:history.renderedVertexCount||0,sourceFrameCount:result?.frames?.length||0,projection:'ORTHOGRAPHIC',displayScale:'UNIFORM_LINEAR',quantitySpace:'DISPLAY_SPACE',sourceCoordinateSpace:'TRUE_3D',binaryDisplayPrecision:'IEEE-754 binary64 after decimal normalization',time:result?.frames?.[index]?.t??null,epoch:result?.frames?.[index]?.epoch??null,timeScale:result?.time?.timeScale??null,dataMode:result?.dataMode??null,positionUnit:result?.positionUnit||'u'}});}
  function restoreCamera(value){
    if(!value||!Array.isArray(value.q)||value.q.length!==4||!value.q.every(Number.isFinite)||!Array.isArray(value.pan)||value.pan.length!==2||!value.pan.every(Number.isFinite)||!Number.isFinite(value.zoom))throw new TypeError('Invalid camera state.');
    camera={q:unit(value.q),pan:[...value.pan],zoom:Math.max(.02,Math.min(100,value.zoom)),view:['free','xy','xz','yz'].includes(value.view)?value.view:'free'};requestDraw();
  }
  if(restoredCamera)restoreCamera(restoredCamera);
  function project(p){const v=rotate(p,camera.q),scale=Math.min(size.width,size.height)*.42/displayRadius*camera.zoom;return {x:size.width/2+camera.pan[0]+v[0]*scale,y:size.height/2+camera.pan[1]-v[1]*scale,z:v[2]};}
  function draw(){
    if(!active||destroyed)return;
    size={width:Math.max(1,canvas.clientWidth||canvas.parentElement?.clientWidth||800),height:Math.max(1,canvas.clientHeight||500)};
    const dpr=Math.max(1,Math.min(globalThis.devicePixelRatio||1,2)),width=Math.round(size.width*dpr),height=Math.round(size.height*dpr);
    if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#080f13';ctx.fillRect(0,0,size.width,size.height);commands=[];issues=[];
    if(normalization){
      const push=command=>{if(commands.length<30000)commands.push(command);};
      for(const item of history.items){
        const positions=item.vertices.map(p=>{let normalized=normalizedPoints.get(p);if(!normalized){normalized=normalize(p);normalizedPoints.set(p,normalized);}if(!normalized.position){issues.push(normalized.status+': '+normalized.reason);return null;}return project(normalized.position);});
        const common={color:item.color,opacity:item.opacity,lineWidth:item.lineWidth,layerId:item.layerId,objectId:item.objectId,displayOrder:item.displayOrder};
        for(const face of item.faces){const p=face.map(i=>positions[i]);if(p.length>=3&&p.every(Boolean))push({...common,kind:'polygon',points:p,z:p.reduce((sum,x)=>sum+x.z,0)/p.length,opacity:common.opacity*.13});}
        for(const edge of item.edges){const [a,b]=edge.map(i=>positions[i]);if(a&&b)push({...common,kind:'line',a,b,z:(a.z+b.z)/2});}
        const outlineHistory=seeded()&&displayOptions.relationMode!=='NONE'&&item.layerId!=='CURRENT'&&item.kind==='geometry'&&positions.length===1;
        if(!outlineHistory&&item.objectId!=='pcs:display:geometric-relations'&&(!item.edges.length||item.kind==='geometry'))for(const p of positions)if(p)push({...common,kind:'point',p,r:item.kind==='geometry'?2.5:1.5,z:p.z});
        if((result?.dataMode==='EPHEMERIS_MODEL'||result?.experiment?.initialConditions?.kind==='CELESTIAL_SNAPSHOT')&&item.layerId==='CURRENT'&&item.kind==='geometry'&&positions.length===1&&positions[0]){
          const object=result.frames[index].objects.find(object=>object.id===item.objectId),p=positions[0];
          const seedSources=result.experiment?.initialConditions?.sources,seedSource=Array.isArray(seedSources)?seedSources.find(source=>source.geometryObjectId===item.objectId):null;
          if(item.objectId!=='pcs:display:geometric-relations')push({...common,kind:'label',text:seedSource?(seedSource.name||item.objectId)+' · geometry':object?.name||object?.canonicalObjectId||item.objectId,p:{x:p.x+7,y:p.y-7},z:p.z});
        }
      }
      if(seeded()&&displayOptions.referenceGrid){
        const origin=normalize(['0','0','0']).position;
        if(origin&&origin.every(value=>Math.abs(value)<10)){
          const common={color:'#52657b',opacity:.3,lineWidth:1,layerId:'DISPLAY_REFERENCE_GRID',objectId:null,displayOrder:-1};
          for(const radius of [.125,.25,.375,.5])for(let i=0;i<64;i++){
            const vertex=n=>project([origin[0]+radius*Math.cos(n*Math.PI/32),origin[1]+radius*Math.sin(n*Math.PI/32),origin[2]]),a=vertex(i),b=vertex(i+1);
            push({...common,kind:'line',a,b,z:(a.z+b.z)/2});
          }
          for(const axis of [0,1]){const left=[...origin],right=[...origin];left[axis]-=.55;right[axis]+=.55;const a=project(left),b=project(right);push({...common,kind:'line',a,b,z:(a.z+b.z)/2});}
          const p=project(origin);push({...common,kind:'point',p,r:4,color:'#e6be67',opacity:.85,z:p.z});
          issues.push('Reference rings lie in the mathematical XY plane around zero; they are display guides, not orbital paths.');
        }else issues.push('Reference origin is outside the useful display range; reference grid omitted without changing geometry.');
      }
      if(commands.length>=30000)issues.push('DISPLAY_RESOURCE_LIMIT: command budget reached; complete coordinates remain in scientific exports.');
      commands.sort((a,b)=>a.displayOrder-b.displayOrder||a.z-b.z);
      for(const c of commands){ctx.globalAlpha=c.opacity;ctx.fillStyle=c.color;ctx.strokeStyle=c.color;ctx.lineWidth=c.lineWidth;if(c.kind==='line'){ctx.beginPath();ctx.moveTo(c.a.x,c.a.y);ctx.lineTo(c.b.x,c.b.y);ctx.stroke();}else if(c.kind==='point'){ctx.beginPath();ctx.arc(c.p.x,c.p.y,c.r,0,Math.PI*2);ctx.fill();}else if(c.kind==='polygon'){ctx.beginPath();c.points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fill();}else if(c.kind==='label'){ctx.font='12px sans-serif';ctx.fillText(c.text,c.p.x,c.p.y);}}
    }
    ctx.globalAlpha=1;ctx.fillStyle='#a3c8bd';ctx.font='11px ui-monospace, monospace';
    const astronomical=result?.dataMode==='EPHEMERIS_MODEL',isSeeded=seeded(),frame=result?.frames?.[index];
    const title=`${astronomical?'EPHEMERIS MODEL':isSeeded?'FREE GEOMETRY / PURE MATHEMATICS':'PURE MATHEMATICS'} · ${camera.view.toUpperCase()} / ORTHOGRAPHIC`;
    ctx.fillText(title,14,23);ctx.fillText(astronomical?`${frame?.epoch??'—'} · UTC · stored model samples`:`t = ${frame?.t??'—'} · ${result?.time?.unit&&result.time.unit!=='dimensionless'?'model '+result.time.unit:'mathematical parameter'}`,14,size.height-16);
    if(normalization)ctx.fillText(`Normalized full span: ${normalization.span} ${result?.positionUnit||'u'}`,14,42);
    if(!commands.length)ctx.fillText('No valid geometry at this sample / 此樣本無有效幾何',14,66);
    issues=[...new Set(issues)];onChange?.(snapshot());
  }
  function setNormalization(value){normalization=value;normalize=value?positionNormalizer(value):null;normalizedPoints=new WeakMap();displayRadius=value?Math.hypot(...value.extent.map(x=>new Decimal(x).div(value.span).toNumber()))/2||.5:.5;}
  function fit({current=false}={}){if(result)setNormalization(computeNormalization(result,{currentIndex:current?index:null}));camera.pan=[0,0];camera.zoom=1;requestDraw();}
  function setData(value,options={}){result=value;index=Math.max(0,Math.min((result?.frames?.length||1)-1,options.index??index));if(options.layers)layers=normalizeLayers(options.layers);rebuild();setNormalization(value?computeNormalization(value):null);if(options.camera)restoreCamera(options.camera);requestDraw();}
  function setFrame(value){index=Math.max(0,Math.min((result?.frames?.length||1)-1,Math.trunc(value)||0));rebuild();requestDraw();}
  function setLayers(value){
    const next=normalizeLayers(value);
    layers=next.map(layer=>{const before=layers.find(x=>x.id===layer.id);return before?.locked&&layer.locked?{...before}:layer;});rebuild();requestDraw();
  }
  function setDisplayOptions(value){const next=normalizeDisplayOptions({...displayOptions,...value});if(seeded()&&(relationCache?.source!==result||relationCache?.mode!==next.relationMode))relationCache={source:result,mode:next.relationMode,...buildRelationDisplay(result,{mode:next.relationMode})};displayOptions=next;rebuild();requestDraw();}
  function setView(view){const presets={xy:[0,0,0,1],xz:axisAngle([1,0,0],Math.PI/2),yz:axisAngle([0,1,0],-Math.PI/2),free:initialCamera().q};if(!presets[view])return;camera.q=presets[view];camera.view=view;requestDraw();}
  function zoom(factor){if(!Number.isFinite(factor)||factor<=0)return;camera.zoom=Math.max(.02,Math.min(100,camera.zoom*factor));requestDraw();}
  function pan(dx,dy){if(!Number.isFinite(dx)||!Number.isFinite(dy))return;camera.pan[0]+=dx;camera.pan[1]+=dy;requestDraw();}
  const listen=(event,handler,options={})=>canvas.addEventListener(event,handler,{...options,signal:abort.signal});
  const gesture=()=>{const pts=[...pointers.values()];if(pts.length<2)return null;return {x:(pts[0].x+pts[1].x)/2,y:(pts[0].y+pts[1].y)/2,distance:Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y)};};
  listen('pointerdown',event=>{if(!active||destroyed||event.button>2)return;pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});canvas.setPointerCapture?.(event.pointerId);pointerState=gesture();event.preventDefault();});
  listen('pointermove',event=>{
    if(!active||!pointers.has(event.pointerId))return;
    const before=pointers.get(event.pointerId),dx=event.clientX-before.x,dy=event.clientY-before.y;pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    const multi=gesture();
    if(multi&&pointerState){if(pointerState.distance>0)zoom(multi.distance/pointerState.distance);pan(multi.x-pointerState.x,multi.y-pointerState.y);}
    else if(pointers.size===1){if(event.shiftKey||event.buttons===2)pan(dx,dy);else{camera.q=unit(multiply(axisAngle([1,0,0],dy*.008),multiply(axisAngle([0,1,0],dx*.008),camera.q)));camera.view='free';requestDraw();}}
    pointerState=multi;event.preventDefault();
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])listen(name,event=>{pointers.delete(event.pointerId);pointerState=gesture();});
  listen('contextmenu',event=>{if(active)event.preventDefault();});
  listen('wheel',event=>{if(active){event.preventDefault();zoom(Math.exp(-event.deltaY*.001));}},{passive:false});
  listen('keydown',event=>{
    if(!active)return;const keys={ArrowLeft:[0,-.12],ArrowRight:[0,.12],ArrowUp:[.12,0],ArrowDown:[-.12,0]};
    if(keys[event.key]){event.preventDefault();const [x,y]=keys[event.key];if(event.shiftKey)pan(y*100,x*100);else{camera.q=unit(multiply(axisAngle([1,0,0],x),multiply(axisAngle([0,1,0],y),camera.q)));camera.view='free';requestDraw();}}
    if(['+','=','-'].includes(event.key)){event.preventDefault();zoom(event.key==='-'?1/1.2:1.2);}
  });
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(requestDraw):null;
  observer?.observe(canvas);
  function setActive(value){active=Boolean(value)&&!destroyed;if(!active){if(frameHandle)caf(frameHandle);frameHandle=0;observer?.disconnect();pointers.clear();pointerState=null;}else{observer?.observe(canvas);requestDraw();}}
  function destroy(){if(destroyed)return;setActive(false);destroyed=true;abort.abort();observer?.disconnect();result=null;relationCache=null;commands=[];history={items:[],limitations:[]};setNormalization(null);}
  return Object.freeze({setData,setFrame,setLayers,setDisplayOptions,setView,fit,zoom,pan,draw,snapshot,setActive,restoreCamera,destroy});
}
