/* Browser-independent DOM/canvas API stub; not a real browser layout test. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const payload=fs.readFileSync(path.join(root,'data/orion.js'),'utf8');
const app=fs.readFileSync(path.join(root,'preview.js'),'utf8');
function element(){return {value:'0',children:[],textContent:'',events:{},append(x){this.children.push(x);},replaceChildren(...x){this.children=x;},addEventListener(k,f){this.events[k]=f;},getBoundingClientRect(){return {width:330,height:255}},getContext(){return new Proxy({}, {get:(_,k)=>()=>{},set:()=>true})}};}
const translated=[...html.matchAll(/data-t="([^"]+)"/g)].map(m=>({...element(),dataset:{t:m[1]}}));
let cases=0;
for(const lang of ['zh-TW','en','ja','ko']){
 const nodes=Object.fromEntries(['lang','pixel','coords','result','rows','plot'].map(k=>[k,element()]));
 const document={getElementById:k=>nodes[k],createElement:element,querySelectorAll:()=>translated,documentElement:{}};
 const window={devicePixelRatio:1,addEventListener(){}};
 const ctx=vm.createContext({window,document,location:{search:'?lang='+lang},URLSearchParams,console});
 vm.runInContext(payload,ctx);vm.runInContext(app,ctx);
 assert.equal(document.documentElement.lang,lang);
 assert.ok(translated.every(e=>typeof e.textContent==='string'&&e.textContent.length));
 assert.equal(nodes.pixel.children.length,6);
 assert.equal(nodes.rows.children.length,60);
 assert.match(nodes.result.textContent,/60 \/ 60/);
 nodes.pixel.value='5';nodes.pixel.events.change();
 assert.match(nodes.result.textContent,/0 \/ 60/);
 assert.ok(nodes.rows.children.every(row=>row.children[2].textContent==='—'&&row.children[3].textContent==='—'));
 nodes.pixel.value='1';nodes.pixel.events.change();
 assert.match(nodes.result.textContent,/60 \/ 60/);
 nodes.lang.value='en';nodes.lang.events.change();assert.equal(document.documentElement.lang,'en');
 cases++;
}
console.log(JSON.stringify({passed:cases,scope:'stub DOM/canvas logic only; not browser layout'}));
