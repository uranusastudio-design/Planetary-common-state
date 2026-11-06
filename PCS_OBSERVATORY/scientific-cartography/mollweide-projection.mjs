const radians=degrees=>degrees*Math.PI/180;
const round=value=>Number(value.toFixed(6));

export function wrapLongitudeDeg(value){
  const wrapped=((value+180)%360+360)%360-180;
  return wrapped===-180&&value>0?180:wrapped;
}

export function mollweideRaw(raDeg,decDeg,centralMeridianDeg=180){
  if(!Number.isFinite(raDeg)||!Number.isFinite(decDeg)||decDeg < -90||decDeg > 90)throw Error('Invalid ICRS angular coordinate');
  // Astronomical handedness: right ascension increases to the left.
  const longitude=radians(wrapLongitudeDeg(centralMeridianDeg-raDeg));
  const latitude=radians(decDeg);
  let theta;
  if(Math.abs(Math.abs(decDeg)-90)<1e-12)theta=Math.sign(decDeg)*Math.PI/2;
  else{
    theta=latitude;
    for(let iteration=0;iteration<20;iteration++){
      const numerator=2*theta+Math.sin(2*theta)-Math.PI*Math.sin(latitude);
      const denominator=2+2*Math.cos(2*theta);
      const next=theta-numerator/denominator;
      if(Math.abs(next-theta)<1e-14){theta=next;break;}
      theta=next;
    }
  }
  return {x:round(2*Math.SQRT2/Math.PI*longitude*Math.cos(theta)),y:round(Math.SQRT2*Math.sin(theta))};
}

export function mollweideDisplay(raDeg,decDeg,{centralMeridianDeg=180,left=120,right=1480,top=140,bottom=760}={}){
  const raw=mollweideRaw(raDeg,decDeg,centralMeridianDeg);
  const snap=(value,a,b)=>Math.abs(value-a)<1e-4?a:Math.abs(value-b)<1e-4?b:round(value);
  const x=left+(raw.x+2*Math.SQRT2)/(4*Math.SQRT2)*(right-left);
  const y=top+(Math.SQRT2-raw.y)/(2*Math.SQRT2)*(bottom-top);
  return {
    x:snap(x,left,right),
    y:snap(y,top,bottom)
  };
}
