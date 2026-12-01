import {MathError} from './expression.mjs';

export const MAX_SAMPLES=4096; // Work budget, never a scientific time bound.
export const TIME_PRESETS=['1','10','100','1000','10000','100000','1000000','1000000000'];
export function finiteTime(value,ctx){
  if(!['string','number'].includes(typeof value)||String(value).length>4096||!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(String(value).trim()))throw new MathError('INVALID_TIME','Enter a finite decimal time, including scientific notation. Infinity belongs to ASYMPTOTIC_ANALYSIS.');
  const n=new ctx.D(String(value));if(!n.isFinite()||(n.isZero()&&/[1-9]/.test(String(value).split(/[eE]/)[0])))throw new MathError('REPRESENTATION_LIMIT','Time exceeds the decimal library representation; no finite substitute or zero was used.');return n;
}
function count(value){const n=Number(value);if(!Number.isInteger(n)||n<2||n>MAX_SAMPLES)throw new MathError('RESOURCE_LIMIT',`Sample count must be an integer from 2 to ${MAX_SAMPLES}; time span has no fixed bound.`);return n;}
export function makeTimeGrid(config,ctx){
  const method=String(config.method||'LINEAR').toUpperCase(),warnings=[];
  if(method==='SEGMENTED'){
    if(!Array.isArray(config.segments)||!config.segments.length||config.segments.length>32)throw new MathError('INVALID_TIME','Provide 1–32 explicit time segments.');
    const times=[],breakBefore=[],segments=[];
    for(const part of config.segments){if(!['LINEAR','LOG'].includes(part.method||'LINEAR'))throw new MathError('INVALID_TIME','Segments must be linear or logarithmic.');const grid=makeTimeGrid({...part,method:part.method||'LINEAR'},ctx);const start=times.length;if(start)breakBefore.push(start);times.push(...grid.times);segments.push({startIndex:start,endIndex:times.length-1,method:grid.method});warnings.push(...grid.warnings);if(times.length>MAX_SAMPLES)throw new MathError('RESOURCE_LIMIT','Combined segments exceed the sample budget.');}
    return {method,times,segments,breakBefore,warnings:[...new Set(warnings),'Segment boundaries are explicit discontinuities; no line or derivative crosses them.'],timeDomain:'USER_DEFINED',fixedTimeLimit:null};
  }
  if(!['LINEAR','LOG','ADAPTIVE'].includes(method))throw new MathError('INVALID_TIME','Unknown sampling method.');
  const start=finiteTime(config.start??'0',ctx),end=finiteTime(config.end??'10',ctx),requested=count(config.samples??96);
  if(start.eq(end))return{method,times:[start.toString()],segments:[],breakBefore:[],warnings:['Zero-span domain has one distinct time.'],timeDomain:'USER_DEFINED',fixedTimeLimit:null};
  let n=method==='ADAPTIVE'?Math.min(requested,9):requested,interval=null;
  if(config.interval!==undefined&&String(config.interval).trim()!==''){
    if(method!=='LINEAR')throw new MathError('INVALID_TIME','A fixed interval applies only to linear sampling.');
    interval=finiteTime(config.interval,ctx);if(interval.lte(0))throw new MathError('INVALID_TIME','Sampling interval must be positive; start/end determine direction.');
    const needed=end.minus(start).abs().div(interval).ceil().plus(1);if(needed.gt(MAX_SAMPLES))throw new MathError('RESOURCE_LIMIT','Requested interval exceeds the sample budget. Increase interval; the time span remains unrestricted.');n=needed.toNumber();
    warnings.push('Interval sampling includes the exact endpoint; the final interval may be shorter.');
  }
  if(method==='LOG'&&(start.isZero()||end.isZero()||start.isNeg()!==end.isNeg()))throw new MathError('DOMAIN','Logarithmic sampling requires endpoints with the same nonzero sign. Use separate segments around zero.');
  const times=[],delta=end.minus(start),sign=end.gt(start)?1:-1;
  for(let i=0;i<n;i++){
    let t;
    if(i===0)t=start;else if(i===n-1)t=end;
    else if(interval)t=start.plus(interval.times(sign*i));
    else if(method==='LOG')t=start.abs().ln().plus(end.abs().ln().minus(start.abs().ln()).times(i).div(n-1)).exp().times(start.isNeg()?-1:1);
    else t=start.plus(delta.times(i).div(n-1));
    if(!t.isFinite())throw new MathError('REPRESENTATION_LIMIT','Sampling exceeded decimal representation.');
    if(i&&t.eq(times[i-1]))throw new MathError('PRECISION_LOSS','Adjacent times collapse at this precision. Increase precision or widen the sampling interval.');
    if(i&&(sign>0?t.lte(times[i-1]):t.gte(times[i-1])))throw new MathError('PRECISION_LOSS','Sampling order cannot be represented reliably at this precision.');
    times.push(t.toString());
  }
  if(method==='LOG')warnings.push('Logarithmic timestamps are rounded to the configured decimal precision.');
  return {method,times,requestedSamples:requested,segments:[],breakBefore:[],warnings,timeDomain:'USER_DEFINED',fixedTimeLimit:null};
}

/** Discrete presentation clock: never integrates equations and never changes times. */
export class ExtendedTimeController{
  constructor(times,{rate=4,loop=false,onFrame=()=>{}}={}){this.times=[...times];this.index=0;this.direction=1;this.loop=Boolean(loop);this.onFrame=onFrame;this.timer=null;this.setRate(rate);}
  snapshot(){return{index:this.index,t:this.times[this.index]??null,rate:this.rate,direction:this.direction,loop:this.loop,playing:this.timer!==null};}
  seek(index){if(!Number.isInteger(index)||index<0||index>=this.times.length)throw new MathError('INVALID_INDEX','Select a stored mathematical sample.');this.index=index;this.onFrame(this.snapshot());return this.snapshot();}
  step(direction=this.direction){if(!this.times.length)return this.snapshot();let next=this.index+Math.sign(direction);if(next<0||next>=this.times.length){if(this.loop)next=next<0?this.times.length-1:0;else{this.pause();next=Math.max(0,Math.min(this.times.length-1,next));}}return this.seek(next);}
  setRate(rate){const n=Number(rate);if(!Number.isFinite(n)||n<=0||n>60)throw new MathError('RESOURCE_LIMIT','Playback rate must be greater than zero and at most 60 samples/s; it does not limit scientific time.');const playing=this.timer!==null;this.pause();this.rate=n;if(playing)this.play(this.direction);}
  play(direction=1){this.pause();if(this.times.length<2)return;this.direction=direction<0?-1:1;this.timer=setInterval(()=>this.step(),1000/this.rate);}
  pause(){if(this.timer!==null)clearInterval(this.timer);this.timer=null;}
  dispose(){this.pause();this.onFrame=()=>{};}
}
