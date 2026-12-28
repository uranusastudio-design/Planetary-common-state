import{W,H,R,tools,adapt,alike}from'./moon.mjs';import{light3,build3,within}from'./moon-three-lights.mjs';
export const MARS=3389.5,K=R/MARS;const S='https://alasky.cds.unistra.fr/hips-image-services/hips2fits?projection=CAR&ra=0&dec=0&fov=360&hips=';
export const PHOTO=S+encodeURIComponent('CDS/P/Mars/Viking-MDIM21-color')+'&width=2048&height=1024&format=jpg';
// 高度（公里），第一列在北邊，正中間是經度 0
export const dem=async()=>{const r=await fetch(S+encodeURIComponent('CDS/P/Mars/MGS-MOLA-DEM')+`&width=${W}&height=${H}&format=fits`);if(!r.ok)throw new Error('火星 '+r.status);const b=await r.arrayBuffer(),t=new TextDecoder('latin1').decode(b.slice(0,28800)),at=(()=>{for(let i=0;i<t.length;i+=80)if(t.slice(i,i+80).trim()==='END')return Math.ceil((i+80)/2880)*2880;throw new Error('FITS')})(),get=k=>{for(let i=0;i<at;i+=80)if(t.slice(i,i+8).trim()===k)return parseFloat(t.slice(i+10,i+30))},bz=get('BZERO')??0,bs=get('BSCALE')??1;if(get('BITPIX')!==16||get('NAXIS1')!==W||get('NAXIS2')!==H)throw new Error('FITS 格式');const v=new DataView(b,at),h=new Float32Array(W*H);for(let i=0;i<H;i++)for(let j=0;j<W;j++)h[(H-1-i)*W+j]=(v.getInt16((i*W+j)*2)*bs+bz)/1000;return h};
export const setup=h=>{const I=light3(h.map(x=>x*K));return{I,Q:tools(I)}};
export const draw=(Q,n)=>{const sq=adapt(Q,n);return{sq,b:build3(Q,sq).map(x=>x/K)}};
export const cell=(la,lo)=>[Math.round((90-la)/180*H-.5),Math.round((lo+180)/360*W-.5)];
export{W,H,alike,within};
