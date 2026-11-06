import {open} from './common.mjs';
const {b,p} = await open(2);
const stamp = new Date().toISOString();
await p.evaluate(()=>scrollTo(0,2950)); await p.waitForTimeout(3000);
await p.screenshot({path:'out/earth-layers@2x.png', clip:{x:528,y:60,width:860,height:484}});
await p.evaluate(()=>scrollTo(0,9700)); await p.waitForTimeout(3000);
await p.screenshot({path:'out/earth-provenance@2x.png', clip:{x:96,y:140,width:1280,height:720}});
console.log('captured', stamp);
await b.close();
