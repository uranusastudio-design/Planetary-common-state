/** Display-only history selection. Scientific frames are never rewritten. */
import Decimal from './vendor/decimal.mjs';

const definitions = [
  ['CURRENT', 'Current geometry / 當前幾何', true, 1, '#9ae3bf'],
  ['HISTORICAL', 'Historical geometry / 歷史幾何', false, .22, '#8eb9ef'],
  ['ACCUMULATED', 'Accumulated geometry / 累積幾何', false, .16, '#c3a5f0'],
  ['TRAILS', 'Geometry trails / 幾何軌跡', true, .65, '#f1a073'],
  ['ENVELOPE', 'Sampled bounding box / 取樣包圍盒', false, .5, '#f2d88b'],
  ['TIME_GRADIENT', 'Time gradient / 時間漸層', false, .35, '#8eb9ef'],
  ['PERIODIC_COMPARISON', 'Two-time comparison / 兩時刻比較', false, .75, '#eaa4c8'],
];
export const DEFAULT_LAYERS = Object.freeze(definitions.map(([id,name,visible,opacity,color], displayOrder) => Object.freeze({id,name,visible,opacity,color,lineWidth:1.2,displayOrder,locked:false,timeStart:null,timeEnd:null})));

function fail(code,message) { const error = new Error(message); error.code=code; throw error; }
export function normalizeLayers(layers=DEFAULT_LAYERS) {
  if (!Array.isArray(layers) || layers.length !== DEFAULT_LAYERS.length) fail('INVALID_LAYERS','Exactly seven named history layers are required.');
  const ids=new Set(),orders=new Set();
  return layers.map(item=>{
    const base=DEFAULT_LAYERS.find(x=>x.id===item.id);
    if(!base||ids.has(item.id))fail('INVALID_LAYERS','Unknown or duplicate history layer ID.');
    ids.add(item.id);
    const layer={...base,...structuredClone(item)};
    if(!Number.isFinite(layer.opacity)||layer.opacity<0||layer.opacity>1||!Number.isFinite(layer.lineWidth)||layer.lineWidth<.1||layer.lineWidth>20||!Number.isInteger(layer.displayOrder)||layer.displayOrder<0||layer.displayOrder>=DEFAULT_LAYERS.length||orders.has(layer.displayOrder))fail('INVALID_LAYERS','Opacity and line width must be finite; layer orders must be a unique permutation of 0–6.');
    orders.add(layer.displayOrder);
    if(!/^#[0-9a-f]{6}$/i.test(layer.color))fail('INVALID_LAYERS','Layer color must be a six-digit hexadecimal color.');
    layer.visible=Boolean(layer.visible);layer.locked=Boolean(layer.locked);
    for(const key of ['timeStart','timeEnd'])if(layer[key]!==null&&layer[key]!==''){
      try{if(!new Decimal(layer[key]).isFinite())throw Error();}catch{fail('INVALID_LAYER_TIME_RANGE','Layer time bounds must be finite decimal strings.');}
      layer[key]=String(layer[key]);
    }else layer[key]=null;
    return layer;
  });
}

function usable(object){return object?.status==='VALID'&&Array.isArray(object.vertices)&&object.vertices.length>0&&object.vertices.every(p=>Array.isArray(p)&&p.length===3&&p.every(v=>{try{return new Decimal(v).isFinite();}catch{return false;}}));}
function inRange(frame,layer){
  const t=new Decimal(frame.t),a=layer.timeStart===null?null:new Decimal(layer.timeStart),b=layer.timeEnd===null?null:new Decimal(layer.timeEnd);
  if(a&&b){const lo=Decimal.min(a,b),hi=Decimal.max(a,b);return t.gte(lo)&&t.lte(hi);}
  return (!a||t.gte(a))&&(!b||t.lte(b));
}
function reduced(indices,max){
  if(indices.length<=max)return indices;
  if(max===1)return [indices.at(-1)];
  return Array.from(new Set(Array.from({length:max},(_,i)=>indices[Math.round(i*(indices.length-1)/(max-1))])));
}
const boxEdges=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
const gradient=(index,count)=>{const f=count<2?0:index/(count-1);return '#'+[Math.round(111+115*f),Math.round(181-31*f),Math.round(230-100*f)].map(x=>x.toString(16).padStart(2,'0')).join('');};

export function buildHistory(result,{index=0,layers=DEFAULT_LAYERS,maxVertices=12000,maxHistoryFrames=64}={}) {
  if(!Array.isArray(result?.frames))fail('INVALID_RESULT','A computed result with frames is required.');
  if(!Number.isInteger(maxVertices)||maxVertices<8||maxVertices>12000||!Number.isInteger(maxHistoryFrames)||maxHistoryFrames<2||maxHistoryFrames>64)fail('RESOURCE_LIMIT','Display budgets are 8–12,000 vertices and 2–64 history frames.');
  const settings=normalizeLayers(layers),frames=result.frames,selected=Math.max(0,Math.min(frames.length-1,Math.trunc(index)||0)),items=[],limitations=[];
  const breakBefore=new Set(result.time?.breakBefore||[]);
  let renderedVertexCount=0,omittedItems=0;
  const push=(item)=>{
    if(renderedVertexCount+item.vertices.length>maxVertices){omittedItems++;return;}
    renderedVertexCount+=item.vertices.length;items.push(item);
  };
  const itemFor=(object,layer,frameIndex,color=layer.color)=>({kind:'geometry',objectId:object.id,frameIndex,t:frames[frameIndex].t,vertices:object.vertices,edges:object.edges||[],faces:object.faces||[],layerId:layer.id,color,opacity:layer.opacity,lineWidth:layer.lineWidth,displayOrder:layer.displayOrder,sourceLayer:object.layer||null});
  const addFrame=(frameIndex,layer,color)=>{
    for(const object of frames[frameIndex]?.objects||[])if(usable(object)&&object.layer?.visible!==false){
      const item=itemFor(object,layer,frameIndex,color);
      const opacity=object.layer?.opacity;
      if(Number.isFinite(opacity))item.opacity*=Math.min(1,Math.max(0,opacity));
      push(item);
    }
  };
  const chosenFrames={};
  // Current geometry has budget priority, even when another layer draws first.
  const active=settings.filter(x=>x.visible).sort((a,b)=>(a.id==='CURRENT'?-1:b.id==='CURRENT'?1:0)||a.displayOrder-b.displayOrder);
  for(const layer of active){
    let indices=frames.map((_,i)=>i).filter(i=>inRange(frames[i],layer));
    if(layer.id==='CURRENT')indices=indices.includes(selected)?[selected]:[];
    if(['HISTORICAL','ACCUMULATED','TRAILS','ENVELOPE','TIME_GRADIENT'].includes(layer.id))indices=indices.filter(i=>layer.id==='HISTORICAL'?i<selected:i<=selected);
    if(layer.id==='PERIODIC_COMPARISON')indices=indices.length>1?[indices[0],indices.at(-1)]:indices;
    const sampled=reduced(indices,maxHistoryFrames);chosenFrames[layer.id]=sampled;
    if(sampled.length<indices.length)limitations.push(`${layer.id}: ${sampled.length}/${indices.length} frames drawn; display-only level of detail.`);
    if(['CURRENT','HISTORICAL','ACCUMULATED','TIME_GRADIENT','PERIODIC_COMPARISON'].includes(layer.id)){
      sampled.forEach((i,n)=>addFrame(i,layer,layer.id==='TIME_GRADIENT'?gradient(n,sampled.length):layer.color));
      if(layer.id==='PERIODIC_COMPARISON')limitations.push('PERIODIC_COMPARISON compares two stored finite times; it does not establish periodicity.');
    }
    if(layer.id==='TRAILS'){
      const ids=new Set(indices.flatMap(i=>(frames[i].objects||[]).map(x=>x.id)));
      for(const id of ids){
        const objects=frames.map(frame=>(frame.objects||[]).find(x=>x.id===id));
        for(let n=1;n<sampled.length;n++){
          const left=sampled[n-1],right=sampled[n],a=objects[left],b=objects[right];
          if(!usable(a)||!usable(b)||a.layer?.visible===false||b.layer?.visible===false||a.vertices.length!==b.vertices.length)continue;
          let broken=false;
          for(let k=left+1;k<=right;k++)if(breakBefore.has(k)||!usable(objects[k])||objects[k].vertices.length!==a.vertices.length||!inRange(frames[k],layer)){broken=true;break;}
          if(broken)continue;
          for(let point=0;point<a.vertices.length;point++)push({kind:'trail',objectId:id,vertexIndex:point,frameIndex:right,t:frames[right].t,vertices:[a.vertices[point],b.vertices[point]],edges:[[0,1]],faces:[],layerId:layer.id,color:layer.color,opacity:layer.opacity,lineWidth:layer.lineWidth,displayOrder:layer.displayOrder});
        }
      }
      limitations.push('Trails connect displayed valid sample endpoints only; they do not certify continuous motion or resolve unsampled singularities.');
    }
    if(layer.id==='ENVELOPE'){
      const vertices=indices.flatMap(i=>(frames[i].objects||[]).filter(usable).filter(o=>o.layer?.visible!==false).flatMap(o=>o.vertices));
      if(vertices.length){
        const lo=vertices[0].map(x=>new Decimal(x)),hi=vertices[0].map(x=>new Decimal(x));
        for(const vertex of vertices)for(let i=0;i<3;i++){lo[i]=Decimal.min(lo[i],vertex[i]);hi[i]=Decimal.max(hi[i],vertex[i]);}
        const corners=Array.from({length:8},(_,mask)=>[0,1,2].map(i=>(mask&(1<<i)?hi[i]:lo[i]).toString()));
        push({kind:'envelope',objectId:null,frameIndex:selected,t:frames[selected]?.t??null,vertices:corners,edges:boxEdges,faces:[],layerId:layer.id,color:layer.color,opacity:layer.opacity,lineWidth:layer.lineWidth,displayOrder:layer.displayOrder,status:'APPROXIMATE',method:'AABB_OF_COMPUTED_SAMPLES'});
      }
      limitations.push('ENVELOPE is an axis-aligned bounding box of computed samples, not a continuous geometry envelope or proof of boundedness.');
    }
  }
  if(omittedItems)limitations.push(`DISPLAY_RESOURCE_LIMIT: ${omittedItems} drawing items omitted after the ${maxVertices}-vertex budget; full calculations remain in the result/export.`);
  items.sort((a,b)=>a.displayOrder-b.displayOrder);
  return {items,layers:settings,index:selected,chosenFrames,sourceFrameCount:frames.length,renderedVertexCount,omittedItems,limitations:[...new Set(limitations)],status:omittedItems?'APPROXIMATE':'NUMERICALLY_OBSERVED'};
}
