(function exposePlanckHealpix(global){
  "use strict";

  const DEG=Math.PI/180;
  const ICRS_TO_GALACTIC=Object.freeze([
    Object.freeze([-0.0548755604,-0.8734370902,-0.4838350155]),
    Object.freeze([0.4941094279,-0.4448296300,0.7469822445]),
    Object.freeze([-0.8676661490,-0.1980763734,0.4559837762]),
  ]);

  function normalizeLongitude(value){return ((Number(value)%360)+360)%360;}
  function clampLatitude(value){return Math.max(-90,Math.min(90,Number(value)));}
  function vectorFromLonLat(longitudeDeg,latitudeDeg){
    const longitude=normalizeLongitude(longitudeDeg)*DEG,latitude=clampLatitude(latitudeDeg)*DEG,cosLatitude=Math.cos(latitude);
    return [cosLatitude*Math.cos(longitude),cosLatitude*Math.sin(longitude),Math.sin(latitude)];
  }
  function lonLatFromVector(vector){
    const magnitude=Math.hypot(vector[0],vector[1],vector[2])||1,x=vector[0]/magnitude,y=vector[1]/magnitude,z=vector[2]/magnitude;
    return {longitudeDeg:normalizeLongitude(Math.atan2(y,x)/DEG),latitudeDeg:Math.asin(Math.max(-1,Math.min(1,z)))/DEG};
  }
  function matrixVector(matrix,vector){return matrix.map(row=>row[0]*vector[0]+row[1]*vector[1]+row[2]*vector[2]);}
  function transpose(matrix){return matrix[0].map((_,column)=>matrix.map(row=>row[column]));}
  function icrsToGalactic(raDeg,decDeg){
    const result=lonLatFromVector(matrixVector(ICRS_TO_GALACTIC,vectorFromLonLat(raDeg,decDeg)));
    return {lDeg:result.longitudeDeg,bDeg:result.latitudeDeg};
  }
  function galacticToIcrs(lDeg,bDeg){
    const result=lonLatFromVector(matrixVector(transpose(ICRS_TO_GALACTIC),vectorFromLonLat(lDeg,bDeg)));
    return {raDeg:result.longitudeDeg,decDeg:result.latitudeDeg};
  }
  function isPowerOfTwo(value){return Number.isInteger(value)&&value>0&&(value&(value-1))===0;}
  function spreadBits(value){
    let output=0;
    for(let bit=0;bit<16;bit++)output|=((value>>>bit)&1)<<(bit*2);
    return output>>>0;
  }
  function xyfToNest(nside,ix,iy,face){return face*nside*nside+spreadBits(ix)+(spreadBits(iy)*2);}
  function ang2pixNest(nside,longitudeDeg,latitudeDeg){
    if(!isPowerOfTwo(nside))throw new RangeError("Nside must be a positive power of two");
    const phi=normalizeLongitude(longitudeDeg)*DEG,z=Math.cos((90-clampLatitude(latitudeDeg))*DEG),za=Math.abs(z),tt=phi/(0.5*Math.PI);
    let face,ix,iy;
    if(za<=2/3){
      const temp1=nside*(0.5+tt),temp2=nside*(z*0.75),jp=Math.floor(temp1-temp2),jm=Math.floor(temp1+temp2),ifp=Math.floor(jp/nside),ifm=Math.floor(jm/nside);
      if(ifp===ifm)face=(ifp&3)+4;
      else if(ifp<ifm)face=ifp&3;
      else face=(ifm&3)+8;
      ix=jm&(nside-1);
      iy=nside-(jp&(nside-1))-1;
    }else{
      const ntt=Math.min(3,Math.floor(tt)),tp=tt-ntt,tmp=nside*Math.sqrt(3*(1-za));
      const jp=Math.min(nside-1,Math.floor(tp*tmp)),jm=Math.min(nside-1,Math.floor((1-tp)*tmp));
      if(z>=0){face=ntt;ix=nside-jm-1;iy=nside-jp-1;}
      else{face=ntt+8;ix=jp;iy=jm;}
    }
    return xyfToNest(nside,ix,iy,face);
  }
  function textureUvFromGalactic(lDeg,bDeg){return {u:normalizeLongitude(lDeg)/360,v:(clampLatitude(bDeg)+90)/180};}

  global.PCSPlanckHealpix=Object.freeze({
    ICRS_TO_GALACTIC,normalizeLongitude,clampLatitude,vectorFromLonLat,lonLatFromVector,
    icrsToGalactic,galacticToIcrs,ang2pixNest,textureUvFromGalactic,
  });
})(typeof window!=="undefined"?window:globalThis);
