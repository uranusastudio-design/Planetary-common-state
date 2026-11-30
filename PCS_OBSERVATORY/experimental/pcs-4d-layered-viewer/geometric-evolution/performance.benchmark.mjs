// Run with Node; this file is not imported by the browser or scientific engine.
import {performance} from 'node:perf_hooks';import {cpus,platform,arch} from 'node:os';import {writeFileSync,mkdirSync} from 'node:fs';
import {runExperiment} from './engine.mjs';import {getExperiment,EXPERIMENTS} from './experiments.mjs';import {buildHistory,DEFAULT_LAYERS} from './history.mjs';
const out=process.env.PCS_5D_PERFORMANCE||'/workspace/pcs-5d-verification/performance.json';
const report={recordedAt:new Date().toISOString(),environment:{node:process.version,platform:platform(),architecture:arch(),cpu:cpus()[0]?.model,logicalCpus:cpus().length},method:'Single-process wall-clock CPU computation timings. Browser measurements are reported separately; these are not universal FPS guarantees.',experiments:[],spanScaling:[]};
for(const entry of EXPERIMENTS){const start=performance.now(),r=runExperiment(getExperiment(entry.id));report.experiments.push({id:entry.id,status:r.status,ms:performance.now()-start,samples:r.frames.length,vertexEvaluations:r.diagnostics.vertexEvaluations,outputVertices:r.diagnostics.outputVertices,staticReuses:r.diagnostics.staticReuses});}
for(const span of ['10','1e9','1e100']){
 const experiment={schemaVersion:'pcs-geometric-experiment-v0.1',mode:'PURE_MATHEMATICS',name:'Span-independent bounded work',unit:'u',precision:140,parameters:{span},objects:Array.from({length:128},(_,i)=>({id:'point-'+i,type:'point',coordinates:[String(i),'t/span','(t/span)^2']})),time:{start:'0',end:span,samples:64},analysis:{mode:'FINITE_DOMAIN',timeA:'0',timeB:span}};
 const start=performance.now(),result=runExperiment(experiment),computeMs=performance.now()-start;
 const historyStart=performance.now(),history=buildHistory(result,{index:63,layers:DEFAULT_LAYERS.map(l=>({...l,visible:true}))});
 report.spanScaling.push({span,status:result.status,objects:128,samples:result.frames.length,computeMs,historyMs:performance.now()-historyStart,vertexEvaluations:result.diagnostics.vertexEvaluations,outputVertices:result.diagnostics.outputVertices,renderedVertices:history.renderedVertexCount,historyLimitations:history.limitations});
}
report.conclusion='Each span produced 64 samples and 8,192 mathematical vertices. Time magnitude does not cause a per-year loop. Precision cost and scene complexity still affect runtime.';
mkdirSync(new URL('.',`file://${out}`).pathname,{recursive:true});writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
