import test from 'node:test';import assert from 'node:assert/strict';import {rotateDisplayPoint} from './renderer.mjs';
const close=(a,b)=>assert(Math.abs(a-b)<1e-12,`${a} != ${b}`);
test('display rotation preserves 3D norms, distances, and right-handed quarter turns',()=>{
 const h=Math.SQRT1_2;
 for(const [q,p,expected]of [[[0,0,h,h],[1,0,0],[0,1,0]],[[h,0,0,h],[0,1,0],[0,0,1]],[[0,h,0,h],[0,0,1],[1,0,0]]])rotateDisplayPoint(p,q).forEach((v,i)=>close(v,expected[i]));
 const a=[.3,-.4,.5],b=[-.1,.7,-.8];
 for(let i=0;i<100;i++){const q=[Math.sin(i),Math.cos(i*.5),Math.sin(i*.3),Math.cos(i*.2)],ra=rotateDisplayPoint(a,q),rb=rotateDisplayPoint(b,q);close(Math.hypot(...ra),Math.hypot(...a));close(Math.hypot(...ra.map((v,j)=>v-rb[j])),Math.hypot(...a.map((v,j)=>v-b[j])));}
});
