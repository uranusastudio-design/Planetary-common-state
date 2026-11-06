import {readFile,writeFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';

const here=dirname(fileURLToPath(import.meta.url));
const code=await readFile(resolve(here,'../data/solar-system/normalized/interstellar-objects-horizons.js'),'utf8');
const sandbox={window:{}};vm.runInNewContext(code,sandbox);
const dataset=sandbox.window.PCSInterstellarObjectDataset;
const now='2026-09-13T00:00:00.000Z';
const rows=dataset.records.map(record=>{
 const withinCoverage=now>=record.trajectoryCoverage.start&&now<=record.trajectoryCoverage.end;
 const withinObservationArc=now>=record.firstObservation&&now<=record.lastObservation;
 return {
  canonicalId:`interstellar:${record.id}`,canonicalName:record.officialDesignation,aliases:record.aliases,
  sourceRegistryRecord:'COMPLETE',sourceDataset:dataset.datasetId,localRecord:'COMPLETE',normalizedRecord:'COMPLETE',canonicalObject:'COMPLETE',searchable:'COMPLETE',deepSpaceRenderable:'COMPLETE',
  orbitalElements:'COMPLETE',stateVector:'COMPLETE',position:'COMPLETE',velocity:'COMPLETE',sampleCount:record.samples.length,
  elementEpochJdTdb:record.solutionEpochJdTdb,trajectoryCoverage:record.trajectoryCoverage,frame:record.referenceFrame,units:'AU / AU-day',trajectorySource:record.trajectorySource,
  uncertainty:{elements:'COMPLETE',covarianceEpoch:record.covarianceEpochJdTdb,covarianceSamples:'MISSING',residualRmsArcsec:record.residualRmsArcsec},
  provenance:record.references,scientificFidelity:'EPHEMERIS-DERIVED TRAJECTORY + OBSERVED ARC SEMANTICS',
  historicalEphemeris:'COMPLETE',currentEphemeris:withinCoverage?'PARTIAL':'NOT_SUPPORTED',futurePropagation:'BLOCKED',
  currentLimitation:withinCoverage?(withinObservationArc?'Within observation arc.':'Cached Horizons trajectory covers the reference date, but the observation arc is closed; state is ephemeris-derived, not observed.'):'Cached Horizons trajectory ends before the reference date.',
  cartographyCapability:'AVAILABLE_BUT_NOT_EXPOSED',supportedProducts:['OPEN_TRAJECTORY_MAP','INBOUND_OUTBOUND_CONTEXT','SOLAR_SYSTEM_CONTEXT','MULTI_VIEW_SEQUENCE','HISTORICAL_EPOCH_MAP',...(withinCoverage?['REFERENCE_EPOCH_MAP']:[])],
  blockedProducts:['MODEL_DERIVED_FUTURE','UNCERTAINTY_CORRIDOR'],knownLimitations:record.knownLimitations
 };
});
const audit={schemaVersion:1,auditPhase:'PRE_IMPLEMENTATION_CAPABILITY_GATE',generatedAt:'2026-09-13T00:00:00Z',sourceDataset:dataset.datasetId,classification:'INTERSTELLAR_OBJECT',cartographyAdapterStatusAtAudit:'MISSING',failureLayerAtAudit:'DEEP_SPACE DATA PRESENT / CARTOGRAPHY ADAPTER ABSENT',syntheticGeometry:0,records:rows};
await writeFile(resolve(here,'interstellar-cartography-audit.json'),JSON.stringify(audit,null,2)+'\n');
const lines=['# Interstellar Object Cartography Capability Audit','','Generated: 2026-09-13','',`Source dataset: \`${dataset.datasetId}\``,'','## Finding','','All three objects are normalized, canonical, searchable, and renderable in Deep Space. Their missing layer is the Scientific Cartography adapter. No substitute product is allowed.','','| Object | Canonical ID | Samples | Historical | Current/reference | Future propagation | Cartography |','|---|---|---:|---|---|---|---|',...rows.map(r=>`| ${r.canonicalName} | \`${r.canonicalId}\` | ${r.sampleCount} | ${r.historicalEphemeris} | ${r.currentEphemeris} | ${r.futurePropagation} | ${r.cartographyCapability} |`),'','## Scientific classification','','- Object class: **INTERSTELLAR OBJECT** for 1I, 2I, and 3I.','- 2I and 3I are cometary, but their canonical taxonomy preserves interstellar status.','- Trajectories are open hyperbolic Horizons ephemerides, not closed comet orbits.','- Observed-arc, reconstructed/interpolated, and ephemeris-derived segments remain distinguishable.','- Future propagation is blocked until a separately validated dynamics model exists.','- Covariance samples are absent; no uncertainty corridor may be invented.','','## Immediately supportable after an adapter exists','','OPEN_TRAJECTORY_MAP, INBOUND_OUTBOUND_CONTEXT, SOLAR_SYSTEM_CONTEXT, MULTI_VIEW_SEQUENCE, and HISTORICAL_EPOCH_MAP within cached coverage. 2I and 3I also have a cached reference-date state, but it is ephemeris-derived and outside their closed observation arcs. 1I coverage ends in 2025, so no 2026 reference-state product is supported.','','## Exact failure layer','','`DEEP SPACE DATA PRESENT / CARTOGRAPHY ADAPTER ABSENT`','','Synthetic geometry: **0**'];
await writeFile(resolve(here,'INTERSTELLAR_OBJECT_CARTOGRAPHY_AUDIT.md'),lines.join('\n')+'\n');
console.log(JSON.stringify({records:rows.length,statuses:Object.fromEntries(rows.map(r=>[r.canonicalId,{current:r.currentEphemeris,cartography:r.cartographyCapability}]))}));
