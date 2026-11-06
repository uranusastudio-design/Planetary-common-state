import {mollweideDisplay,wrapLongitudeDeg} from './mollweide-projection.mjs';

const radians=degrees=>degrees*Math.PI/180;
const finite=value=>Number.isFinite(value);

export function mollweideJacobian(raDeg,decDeg,{centralMeridianDeg=180,left=120,right=1480,top=140,bottom=760}={}){
  if(!finite(raDeg)||!finite(decDeg)||Math.abs(decDeg)>=90)throw Error('Mollweide vector Jacobian is singular at the poles');
  const phi=radians(decDeg);let theta=phi;
  for(let iteration=0;iteration<30;iteration++){const next=theta-(2*theta+Math.sin(2*theta)-Math.PI*Math.sin(phi))/(2+2*Math.cos(2*theta));if(Math.abs(next-theta)<1e-15){theta=next;break;}theta=next;}
  const cosTheta=Math.cos(theta),sinTheta=Math.sin(theta);
  if(Math.abs(cosTheta)<1e-10||Math.abs(Math.cos(phi))<1e-10)throw Error('Mollweide vector Jacobian is singular at the poles');
  const lambda=radians(wrapLongitudeDeg(centralMeridianDeg-raDeg));
  const dThetaDphi=Math.PI*Math.cos(phi)/(4*cosTheta*cosTheta);
  const a=2*Math.SQRT2/Math.PI,sx=(right-left)/(4*Math.SQRT2),sy=-(bottom-top)/(2*Math.SQRT2);
  return {
    // Derivatives are display pixels per input radian. RA handedness is encoded by d(lambda)/d(alpha) = -1.
    dX_dAlpha:sx*(-a*cosTheta),
    dX_dDelta:sx*(-a*lambda*sinTheta*dThetaDphi),
    dY_dAlpha:0,
    dY_dDelta:sy*(Math.SQRT2*cosTheta*dThetaDphi),
    thetaRad:theta,
    edgeDistanceDeg:180-Math.abs(wrapLongitudeDeg(centralMeridianDeg-raDeg)),
    poleDistanceDeg:90-Math.abs(decDeg)
  };
}

export function projectProperMotionVector(record,options={}){
  const {ra,dec,pmra,pmdec}=record;
  if(![ra,dec,pmra,pmdec].every(finite))return {eligible:false,reason:'missing-required-angular-motion'};
  if(ra<0||ra>=360||dec<=-90||dec>=90)return {eligible:false,reason:'coordinate-outside-open-jacobian-domain'};
  const display=mollweideDisplay(ra,dec,options),jacobian=mollweideJacobian(ra,dec,options),cosDec=Math.cos(radians(dec));
  // Gaia pmra is mu_alpha_star = d(alpha)/dt cos(delta), so recover d(alpha)/dt before applying the map Jacobian.
  const alphaRate=pmra/cosDec,rawDx=jacobian.dX_dAlpha*alphaRate+jacobian.dX_dDelta*pmdec,rawDy=jacobian.dY_dAlpha*alphaRate+jacobian.dY_dDelta*pmdec;
  const norm=Math.hypot(rawDx,rawDy),magnitudeMasYr=Math.hypot(pmra,pmdec);
  if(!finite(norm)||norm<=0||!finite(magnitudeMasYr)||magnitudeMasYr<=0)return {eligible:false,reason:'non-finite-projected-vector'};
  const minPixels=Number(options.minPixels??8),maxPixels=Number(options.maxPixels??34),referenceMasYr=Number(options.referenceMasYr??1000);
  const lengthPixels=Math.min(maxPixels,Math.max(minPixels,minPixels+(maxPixels-minPixels)*Math.log1p(magnitudeMasYr/referenceMasYr)/Math.log1p(11000/referenceMasYr)));
  const unitX=rawDx/norm,unitY=rawDy/norm;
  return {eligible:true,display,jacobian,pmraMasYr:pmra,pmdecMasYr:pmdec,magnitudeMasYr,lengthPixels,unit:{x:unitX,y:unitY},end:{x:display.x+unitX*lengthPixels,y:display.y+unitY*lengthPixels},edgePolicy:jacobian.edgeDistanceDeg<2?'clip-at-map-boundary':jacobian.poleDistanceDeg<2?'exclude-singular-pole':'local-jacobian'};
}
