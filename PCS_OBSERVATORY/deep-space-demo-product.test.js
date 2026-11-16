const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(`${__dirname}/deep-space.js`,'utf8');
const fn=name=>{const begin=source.indexOf(`  function ${name}(`);assert.ok(begin>=0,name);return source.slice(begin,source.indexOf('\n  function ',begin+1));};
function temporal(context){
 const elements=new Map(),q=selector=>{if(!elements.has(selector))elements.set(selector,{textContent:'',disabled:false,setAttribute(){}});return elements.get(selector);};
 const box={q,scaleContext:context,Evolution:{authoritativeDomain:()=>({start:'2026-01-01',end:'2026-12-31'})},displayEpoch:()=>new Date('2026-11-16'),evolutionReferenceEpoch:null,TEMPORAL_EVOLUTION_COPY:{en:{heading:'Temporal mode',scientific:'Scientific epoch',reference:'Reference',reset:'Reset'}},global:{},Date};
 vm.runInNewContext(fn('updateEvolutionControls')+';updateEvolutionControls();',box);return{box,q};
}
test('all static cosmic scales reject solar time controls and cannot claim ephemeris motion',()=>{
 for(const scale of ['local-group','galaxy-groups','virgo','laniakea','local-cosmic-web','cosmic-web','observable-universe']){
  const {q}=temporal(scale);assert.equal(q('[data-ds-time-scrubber]').disabled,true,scale);assert.equal(q('[data-ds-reference-reset]').disabled,true,scale);
  assert.match(q('[data-ds-temporal-mode]').textContent,/STATIC_REFERENCE/);assert.doesNotMatch(q('[data-ds-temporal-mode]').textContent,/EPHEMERIS_PROPAGATED|MODEL_EVOLVED/);
 }
});
test('solar epochs remain enabled; stellar astrometry and Milky Way model have their own controls',()=>{
 const solar=temporal('solar');assert.equal(solar.q('[data-ds-time-scrubber]').disabled,false);assert.match(solar.q('[data-ds-temporal-mode]').textContent,/EPHEMERIS_PROPAGATED/);
 for(const scale of ['nearby','milky-way']){const {q}=temporal(scale);assert.equal(q('[data-ds-time-scrubber]').disabled,true);assert.match(q('[data-ds-reference-epoch]').textContent,/controls/);assert.doesNotMatch(q('[data-ds-temporal-mode]').textContent,/EPHEMERIS_PROPAGATED/);}
});
test('background solar clock does not advance while inspecting static scales',()=>{
 const calls=[],box={performance:{now:()=>20},lastTick:10,scaleContext:'cosmic-web',paused:false,playbackDaysPerSecond:1,SolarCore:{DAY_MS:86400000},advanceSolarTime:()=>calls.push('advance'),updatePositions:()=>calls.push('render')};
 vm.runInNewContext(fn('onTick')+';onTick();',box);assert.deepEqual(calls,[]);
 box.scaleContext='solar';vm.runInNewContext('onTick();',box);assert.deepEqual(calls,['advance','render']);
});
test('retry stays within every requested scale, including Local Cosmic Web',()=>{
 const routes={'nearby':'enterNearby','milky-way':'enterMilkyWay','local-group':'enterLocalGroup','galaxy-groups':'enterGalaxyGroups','virgo':'enterVirgo','laniakea':'enterLaniakea','local-cosmic-web':'enterLocalCosmicWeb','cosmic-web':'enterCosmicWeb','observable-universe':'enterObservableUniverse'};
 for(const [scale,expected] of Object.entries(routes)){
  const calls=[],box={scaleContext:scale,nearbyTier:'50pc',milkyWayView:'magellanic'};
  for(const method of Object.values(routes))box[method]=(...args)=>calls.push({method,args});
  vm.runInNewContext(fn('retryCurrentScale')+';retryCurrentScale();',box);assert.equal(calls.length,1);assert.equal(calls[0].method,expected);
  if(scale==='nearby')assert.equal(calls[0].args[0],'50pc');if(scale==='milky-way')assert.equal(calls[0].args[0].view,'magellanic');
 }
});
test('reduced catalog action appears only where a reduced source exists',()=>{
 for(const scale of ['nearby','milky-way','local-group','local-cosmic-web','cosmic-web','observable-universe']){
  const nodes={},q=s=>nodes[s]??=( {} );const box={q,scaleContext:scale};vm.runInNewContext(fn('showScaleError')+';showScaleError(new Error("503"));',box);
  assert.equal(q('[data-ds-reduced]').hidden,!['nearby','milky-way','local-group'].includes(scale));assert.match(q('[data-ds-error-message]').textContent,/503/);
 }
});
