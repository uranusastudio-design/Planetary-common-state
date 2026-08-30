(function exposePointerAnchoredNavigation(global){
  "use strict";
  const MIN_SCALE=.78,MAX_SCALE=1.28;
  const WHEEL_PROFILES=Object.freeze({
    "mouse-wheel":Object.freeze({gain:.00115,min:.84,max:1.19}),
    "trackpad-scroll":Object.freeze({gain:.00105,min:.94,max:1.06}),
    "trackpad-pinch":Object.freeze({gain:.0024,min:.9,max:1.11})
  });
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  function classifyWheelInput(event={}){
    if(event.ctrlKey)return "trackpad-pinch";
    const delta=Math.abs(Number(event.deltaY)||0),mode=Number(event.deltaMode)||0;
    return mode===0&&delta<50?"trackpad-scroll":"mouse-wheel";
  }
  function wheelScale(deltaY,inputType="mouse-wheel",attenuation=1){const profile=WHEEL_PROFILES[inputType]||WHEEL_PROFILES["mouse-wheel"],delta=Number(deltaY)||0,factor=Number.isFinite(attenuation)?clamp(attenuation,0,1):1;return clamp(Math.exp(delta*profile.gain*factor),profile.min,profile.max);}
  function wheelGesture(previous,event={}){
    const inputType=classifyWheelInput(event),delta=Number(event.deltaY)||0,time=Number(event.timeStamp)||0,prior=previous&&typeof previous==="object"?previous:null,gap=prior?time-prior.time:Number.POSITIVE_INFINITY,sameDirection=prior&&Math.sign(delta)===Math.sign(prior.delta),decaying=inputType==="trackpad-scroll"&&gap>=0&&gap<90&&sameDirection&&Math.abs(delta)<Math.abs(prior.delta)*.86,attenuation=decaying ? .55 : 1;
    return Object.freeze({inputType,scale:wheelScale(delta,inputType,attenuation),attenuation,state:Object.freeze({inputType,delta,time})});
  }
  function pointerMovementThreshold(pointerType="mouse"){return pointerType==="touch"?10:pointerType==="pen"?7:5;}
  function gestureCooldown(inputType){return inputType==="trackpad-pinch"||inputType==="trackpad-scroll"?320:180;}
  function pinchScale(previousDistance,currentDistance){if(!(previousDistance>0&&currentDistance>0))return 1;return clamp(previousDistance/currentDistance,MIN_SCALE,MAX_SCALE);}
  function anchoredPosition(cameraPosition,anchorPosition,scale,minDistance=1,maxDistance=Number.POSITIVE_INFINITY){
    const vector=anchorPosition.map((value,index)=>value-cameraPosition[index]),distance=Math.hypot(...vector);
    if(!(distance>0)||!vector.every(Number.isFinite))return null;
    const targetDistance=clamp(distance*clamp(scale,MIN_SCALE,MAX_SCALE),Math.max(1,minDistance),Math.max(minDistance,maxDistance));
    const unit=vector.map(value=>value/distance);
    return Object.freeze({position:Object.freeze(anchorPosition.map((value,index)=>value-unit[index]*targetDistance)),distance,targetDistance,scale:targetDistance/distance});
  }
  function viewPlaneAnchor(cameraPosition,rayDirection,planePoint,planeNormal){
    const origin=Array.from(cameraPosition||[],Number),direction=Array.from(rayDirection||[],Number),point=Array.from(planePoint||[],Number),normal=Array.from(planeNormal||[],Number);
    if([origin,direction,point,normal].some(value=>value.length!==3||value.some(item=>!Number.isFinite(item))))return null;
    const denominator=direction.reduce((sum,value,index)=>sum+value*normal[index],0);
    if(Math.abs(denominator)<1e-9)return null;
    const distance=point.reduce((sum,value,index)=>sum+(value-origin[index])*normal[index],0)/denominator;
    if(!(distance>0))return null;
    return Object.freeze(origin.map((value,index)=>value+direction[index]*distance));
  }
  function touchMetrics(touches,rect){if(!touches||touches.length<2)return null;const first=touches[0],second=touches[1],x1=first.clientX-rect.left,y1=first.clientY-rect.top,x2=second.clientX-rect.left,y2=second.clientY-rect.top;return Object.freeze({center:Object.freeze([(x1+x2)/2,(y1+y2)/2]),distance:Math.hypot(x2-x1,y2-y1)});}
  global.PCSPointerAnchoredNavigation=Object.freeze({MIN_SCALE,MAX_SCALE,WHEEL_PROFILES,classifyWheelInput,wheelScale,wheelGesture,pointerMovementThreshold,gestureCooldown,pinchScale,anchoredPosition,viewPlaneAnchor,touchMetrics});
})(window);
