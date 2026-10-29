import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {METHOD_VERSION,SCIENTIFIC_STATUS,analyzeSelection,compareAnalyses,descriptiveStatistics,validateWindows,stableJson,analysisCsv,analysisSvg} from './phase9-analysis-engine.mjs';

const here=dirname(fileURLToPath(import.meta.url)),hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const rows=[
  {quarter:1,bjd:10,sapFlux:1e12+1,sapFluxError:2,pdcsapFlux:100,pdcsapFluxError:1,sapRelativePpm:-2,pdcsapRelativePpm:-100,sapQuality:0},
  {quarter:1,bjd:11,sapFlux:1e12+2,sapFluxError:2,pdcsapFlux:null,pdcsapFluxError:null,sapRelativePpm:0,pdcsapRelativePpm:null,sapQuality:0},
  {quarter:1,bjd:12,sapFlux:1e12+3,sapFluxError:4,pdcsapFlux:104,pdcsapFluxError:3,sapRelativePpm:2,pdcsapRelativePpm:100,sapQuality:8},
  {quarter:2,bjd:20,sapFlux:2e12+2,sapFluxError:5,pdcsapFlux:200,pdcsapFluxError:4,sapRelativePpm:-1,pdcsapRelativePpm:-50,sapQuality:0},
  {quarter:2,bjd:21,sapFlux:2e12+4,sapFluxError:7,pdcsapFlux:204,pdcsapFluxError:6,sapRelativePpm:1,pdcsapRelativePpm:50,sapQuality:0}
];
const common={canonicalObjectId:'kepler-target:757450',sourceProductIds:['fixture'],sourceHashes:{fixture:'abc'},rows,qualitySelection:'ALL_BITMASKS',provenance:{fixture:true}};

assert.deepEqual(validateWindows([{id:'B',startBjd:20,endBjd:21},{id:'A',startBjd:10,endBjd:12}]).map(item=>item.id),['A','B']);
assert.throws(()=>validateWindows([{id:'A',startBjd:10,endBjd:12},{id:'B',startBjd:12,endBjd:13}]),/overlap/);
assert.throws(()=>validateWindows([{id:'A',startBjd:12,endBjd:10}]),/Invalid/);

const stats=descriptiveStatistics([1e12+1,1e12+2,1e12+3]);
assert.equal(stats.mean,1e12+2);assert.equal(stats.median,1e12+2);assert.ok(Math.abs(stats.populationStandardDeviation-Math.sqrt(2/3))<1e-12);assert.equal(stats.sampleStandardDeviation,1);assert.equal(stats.medianAbsoluteDeviation,1);assert.equal(stats.fluxRange,2);
const single=descriptiveStatistics([4]);assert.equal(single.populationStandardDeviation,0);assert.equal(single.sampleStandardDeviation,null);
assert.equal(descriptiveStatistics([0,0]).relativeVariability,null);assert.equal(descriptiveStatistics([null,NaN]).count,0);

const analysis=analyzeSelection({...common,analysisId:'fixture-a',selectedQuarters:[1],windows:[{id:'A',startBjd:10,endBjd:12}],variable:'PDCSAP',processingLevel:'SOURCE_FLUX'});
assert.equal(analysis.scientificStatus,SCIENTIFIC_STATUS);assert.equal(analysis.methodVersion,METHOD_VERSION);assert.equal(analysis.validSampleCount,2);assert.equal(analysis.missingSampleCount,1);assert.equal(analysis.results[0].sourceCadenceCount,3);assert.equal(analysis.results[0].statistics.mean,102);assert.equal(analysis.results[0].statistics.populationStandardDeviation,2);assert.equal(analysis.results[0].uncertainty.derivedEstimateUncertainty.status,'UNAVAILABLE');assert.equal(analysis.results[0].qualityFlagDistribution['8'],1);

const qualityZero=analyzeSelection({...common,analysisId:'fixture-q0',selectedQuarters:[1],windows:[{id:'A',startBjd:10,endBjd:12}],variable:'SAP',processingLevel:'SOURCE_FLUX',qualitySelection:'SAP_QUALITY_ZERO'});
assert.equal(qualityZero.results[0].sourceCadenceCount,3);assert.equal(qualityZero.results[0].qualitySelectedCadenceCount,2);assert.equal(qualityZero.validSampleCount,2);assert.equal(qualityZero.results[0].statistics.mean,1e12+1.5);

const disjoint=analyzeSelection({...common,analysisId:'fixture-disjoint',selectedQuarters:[1,2],windows:[{id:'A',startBjd:10,endBjd:10},{id:'B',startBjd:20,endBjd:21}],variable:'SAP',processingLevel:'SOURCE_FLUX'});assert.equal(disjoint.results.length,2);assert.equal(disjoint.validSampleCount,3);
const gap=analyzeSelection({...common,analysisId:'fixture-gap',selectedQuarters:[1,2],windows:[{id:'G',startBjd:13,endBjd:19}],variable:'SAP',processingLevel:'SOURCE_FLUX'});assert.equal(gap.validSampleCount,0);assert.equal(gap.missingSampleCount,0);

const q1=analyzeSelection({...common,analysisId:'q1',selectedQuarters:[1],windows:[{id:'A',startBjd:10,endBjd:12}],variable:'SAP',processingLevel:'SOURCE_FLUX'}),q2=analyzeSelection({...common,analysisId:'q2',selectedQuarters:[2],windows:[{id:'B',startBjd:20,endBjd:21}],variable:'SAP',processingLevel:'SOURCE_FLUX'});assert.equal(compareAnalyses(q1,q2).compatibility,'TRANSFORM_REQUIRED');
const q1normalized=analyzeSelection({...common,analysisId:'q1n',selectedQuarters:[1],windows:[{id:'A',startBjd:10,endBjd:12}],variable:'SAP',processingLevel:'QUARTER_MEDIAN_RELATIVE_PPM'}),q2normalized=analyzeSelection({...common,analysisId:'q2n',selectedQuarters:[2],windows:[{id:'B',startBjd:20,endBjd:21}],variable:'SAP',processingLevel:'QUARTER_MEDIAN_RELATIVE_PPM'});assert.equal(compareAnalyses(q1normalized,q2normalized).compatibility,'TRANSFORM_REQUIRED');assert.equal(compareAnalyses(q1normalized,q2normalized).comparisonMethod,'PCS_KEPLER_QUARTER_MEDIAN_RELATIVE_PPM_V1');
const pdc=analyzeSelection({...common,analysisId:'pdc',selectedQuarters:[1],windows:[{id:'A',startBjd:10,endBjd:12}],variable:'PDCSAP',processingLevel:'SOURCE_FLUX'});assert.equal(compareAnalyses(q1,pdc).compatibility,'INCOMPATIBLE');

assert.equal(stableJson({b:1,a:2}),'{\n  "a": 2,\n  "b": 1\n}\n');assert.match(analysisCsv(analysis),/DERIVED_ANALYSIS/);assert.match(analysisSvg(analysis),/NO INTERPOLATION/);

const phase7=await readFile(resolve(here,'source-snapshots/phase7/mast-kepler-dr25-kic757450-q2.json'));assert.equal(hash(phase7),'eae0d2885dc63107792ad0472b27b4193e6dc36693f20c1b11da972230797ea5');
const catalog=await readFile(resolve(here,'source-snapshots/phase8/catalog.json'));assert.equal(hash(catalog),'e6701e98793c8f2070f1ebec06cd703f32e4f0d2f758b783d4773871e145944c');
const scientific=JSON.parse(await readFile(resolve(here,'output/phase9-temporal-analysis-v1/kepler-75-temporal-analysis/scientific.json')));assert.equal(scientific.scientificStatus,'DERIVED_ANALYSIS');assert.equal(scientific.sourceHashes.phase7Q2SnapshotSha256,'eae0d2885dc63107792ad0472b27b4193e6dc36693f20c1b11da972230797ea5');assert.equal(scientific.defaultAnalyses.length,2);assert.ok(scientific.defaultAnalyses.every(item=>item.scientificStatus==='DERIVED_ANALYSIS'));
const workspace=await readFile(resolve(here,'temporal-analysis-workspace.mjs'),'utf8'),html=await readFile(resolve(here,'index.html'),'utf8');assert.match(workspace,/if\(globalThis\.PCSCartographySelectionState\)choose/);assert.match(workspace,/phase9-analysis-engine\.mjs\?v=phase9-temporal-analysis-v2/);assert.match(html,/temporal-analysis-workspace\.mjs\?v=phase10-cross-object-comparison-v1/);
console.log(JSON.stringify({status:'PASS',checks:41,methodVersion:METHOD_VERSION,fixtureValid:analysis.validSampleCount,fixtureMissing:analysis.missingSampleCount,phase7Q2SnapshotSha256:hash(phase7),phase8CatalogSha256:hash(catalog)},null,2));
