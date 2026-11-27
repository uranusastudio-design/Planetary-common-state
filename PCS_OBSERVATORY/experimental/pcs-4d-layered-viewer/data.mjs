import {admitProduct} from './science.mjs';
import {loadHalley} from './halley-data.mjs';

const BASE = new URL('./', import.meta.url);
const fail = message => { throw new Error(message); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
async function digest(bytes) {
  return [...new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', bytes))].map(x => x.toString(16).padStart(2, '0')).join('');
}
async function getBytes(fetchImpl, path) {
  const response = await fetchImpl(new URL(path, BASE));
  if (!response.ok) fail(`SOURCE_UNAVAILABLE: ${path} (${response.status})`);
  return new Uint8Array(await response.arrayBuffer());
}
async function verified(fetchImpl, pin) {
  const bytes = await getBytes(fetchImpl, pin.path);
  if (await digest(bytes) !== pin.sha256) fail(`SOURCE_HASH_MISMATCH: ${pin.path}`);
  return new TextDecoder().decode(bytes);
}
async function scientific(fetchImpl, pin) {
  const product = JSON.parse(await verified(fetchImpl, pin));
  const hash = await digest(new TextEncoder().encode(JSON.stringify(product.scientific_coordinates)));
  if (hash !== pin.scientificHash || hash !== product.scientific_hash) fail(`SCIENTIFIC_HASH_MISMATCH: ${pin.path}`);
  return product;
}

async function interstellarEvidence(fetchImpl, family) {
  if (!family?.evidence?.length) fail('INTERSTELLAR_EVIDENCE_UNAVAILABLE');
  const records = new Map();
  for (const pin of family.evidence) records.set(pin.path, await verified(fetchImpl, pin));
  const sourcePath = '../../data/solar-system/normalized/interstellar-objects-horizons.js';
  // This generated file is a JSON container. Never execute its JavaScript wrapper.
  const json = records.get(sourcePath)?.match(/^\(function\(g\)\{"use strict";g\.PCSInterstellarObjectDataset=Object\.freeze\((\{[\s\S]*\})\);\}\)\(window\);\s*$/)?.[1];
  if (!json || !records.has('../../interstellar-objects.js') || !records.has('../../scripts/build-interstellar-objects.mjs')) fail('INTERSTELLAR_SOURCE_CONTRACT_UNAVAILABLE');
  const dataset = JSON.parse(json), validation = JSON.parse(records.get('../../test-results/interstellar-objects/authoritative-position-comparison.json') || 'null');
  if (dataset.timeScale !== 'TDB' || !Array.isArray(dataset.records) || dataset.records.length !== dataset.recordCount
    || validation?.status !== 'PASS' || !validation.comparisons?.length || validation.comparisons.some(row => row.pass !== true)) fail('INTERSTELLAR_VALIDATION_UNAVAILABLE');
  if (family.retrievalStatus !== 'NOT_DECLARED_IN_FROZEN_METADATA' || typeof family.retrievalReason !== 'string' || !family.retrievalReason.trim()) fail('RETRIEVAL_METADATA_UNDECLARED');
  return {dataset,validation,sourcePath,sourceHash:family.evidence.find(pin => pin.path === sourcePath).sha256};
}

/** Read existing products only. This adapter never calls a propagator or interpolates. */
export async function loadData({fetchImpl = globalThis.fetch} = {}) {
  const manifest = JSON.parse(new TextDecoder().decode(await getBytes(fetchImpl, 'data-manifest.json')));
  if (manifest.schemaVersion !== 'pcs-4d-read-only-source-adapter-v1') fail('UNSUPPORTED_ADAPTER_MANIFEST');
  const verifiedEvidence = new Map();
  // The original generator's UTC -> TDB mapping and validation reports are pinned,
  // not inferred from a TDB label on an ISO string ending in Z.
  for (const pin of manifest.evidence) verifiedEvidence.set(pin.path, await verified(fetchImpl, pin));
  const major = JSON.parse(verifiedEvidence.get('../../data/solar-system/ephemeris-manifest.json'));
  const dwarf = JSON.parse(verifiedEvidence.get('../../data/solar-system/small-body-manifest.json'));
  if (major.displayTimeScale !== 'UTC' || major.timeScale !== 'TDB' || major.validation.failures !== 0 || dwarf.validation.failures !== 0) fail('TIME_MAPPING_OR_VALIDATION_UNAVAILABLE');
  let interstellar, interstellarError;
  try { interstellar = await interstellarEvidence(fetchImpl, manifest.sourceFamilies?.interstellar); }
  catch (error) { interstellarError = error; }
  const products = [], pending = [...manifest.pending];
  for (const entry of manifest.artifacts) {
    try {
      if (!['major','dwarf','origin','interstellar'].includes(entry.sourceFamily)) fail('SOURCE_FAMILY_UNVERIFIED');
      const [trajectory, state] = await Promise.all([scientific(fetchImpl, entry.trajectory), scientific(fetchImpl, entry.stateVector)]);
      const t = trajectory.scientific_coordinates, v = state.scientific_coordinates;
      if (t.object_id !== entry.canonicalObjectId || v.object_id !== entry.canonicalObjectId || trajectory.product_type !== 'TRAJECTORY' || state.product_type !== 'STATE_VECTOR') fail('PRODUCT_IDENTITY_MISMATCH');
      const expectedFrame = ['major','origin'].includes(entry.sourceFamily)
        ? 'ICRF; Earth mean ecliptic at J2000.0 (IAU76/80); heliocentric origin'
        : 'ICRF; Earth mean ecliptic at J2000.0; heliocentric origin';
      if (entry.originalFrame !== expectedFrame) fail('FRAME_UNVERIFIED');
      if (t.reference_frame !== entry.originalFrame || v.frame !== entry.originalFrame || t.position_units !== 'AU' || v.position_units !== 'AU' || v.velocity_units !== 'AU/day' || v.time_standard !== 'TDB') fail('SOURCE_CONTRACT_MISMATCH');
      if (t.samples.length !== t.sample_count || !same(t.samples.map(s => s.epoch), t.sample_epochs)) fail('SOURCE_SAMPLE_INDEX_MISMATCH');
      const sourceManifest = entry.sourceFamily === 'dwarf' ? dwarf : major;
      if (entry.sourceFamily !== 'interstellar' && sourceManifest.promotionStatus !== 'validated-promoted') fail('SOURCE_VALIDATION_UNAVAILABLE');
      let interstellarRecord = null;
      if (['major','origin'].includes(entry.sourceFamily)) {
        if (major.referenceSystem !== 'ICRF' || major.referencePlane !== 'Earth mean ecliptic at J2000.0 (IAU76/80)') fail('FRAME_UNVERIFIED');
      }
      if (entry.sourceFamily === 'origin') {
        if (entry.canonicalObjectId !== 'sun' || entry.name !== 'Sun'
          || t.samples.some(sample => !same(sample.position,[0,0,0]))
          || !same([v.r_x,v.r_y,v.r_z,v.v_x,v.v_y,v.v_z],[0,0,0,0,0,0])) fail('ORIGIN_DEFINITION_MISMATCH');
      } else if (entry.sourceFamily === 'major') {
        const record = major.objects.find(r => r.objectId === entry.canonicalObjectId);
        if (entry.canonicalObjectId === 'moon' && record?.center === '500@399') fail('FRAME_CONFLICT: frozen Moon product declares heliocentric origin but its source vectors are Earth-centered (500@399); no origin conversion was applied by the original evaluator.');
        if (!record || record.center !== '500@10') fail('ORIGIN_UNVERIFIED');
      } else if (entry.sourceFamily === 'dwarf') {
        const record = dwarf.raw.find(r => r.role === 'dwarf-planet-ephemeris' && r.object === entry.name);
        if (!record) fail('SOURCE_QUERY_MISSING');
        const query = new URL(record.url).searchParams;
        for (const [key, value] of Object.entries({COMMAND:`'DES=${entry.canonicalObjectId.slice('sbdb:'.length)};'`,CENTER:"'500@10'",REF_SYSTEM:"'ICRF'",REF_PLANE:"'ECLIPTIC'",TIME_TYPE:"'TDB'",VEC_CORR:"'NONE'",OUT_UNITS:"'AU-D'"})) if (query.get(key) !== value) fail(`FRAME_OR_TIME_UNVERIFIED: ${key}`);
      } else {
        if (interstellarError) throw interstellarError;
        interstellarRecord = interstellar.dataset.records.find(record => `interstellar:${record.id}` === entry.canonicalObjectId);
        if (!interstellarRecord || interstellar.dataset.referenceFrame !== entry.originalFrame
          || interstellarRecord.referenceFrame !== entry.originalFrame || interstellarRecord.timeScale !== 'TDB'
          || !interstellarRecord.trajectorySource.includes('Sun-centered; ICRF/J2000 ecliptic; AU and AU/day')
          || interstellarRecord.catalogEphemeris !== t.source_model || interstellarRecord.catalogEphemeris !== v.source_model
          || !interstellar.validation.comparisons.some(row => row.id === interstellarRecord.id && row.pass === true)) fail('INTERSTELLAR_FRAME_TIME_OR_SOURCE_UNVERIFIED');
        if (!Array.isArray(interstellarRecord.knownLimitations) || !interstellarRecord.knownLimitations.length
          || !interstellarRecord.elementUncertainty || !interstellarRecord.firstObservation || !interstellarRecord.lastObservation) fail('INTERSTELLAR_LIMITATIONS_UNAVAILABLE');
        if (t.T_start < interstellarRecord.trajectoryCoverage.start || t.T_end > interstellarRecord.trajectoryCoverage.end) fail('OUTSIDE_SOURCE_COVERAGE');
      }
      const start = t.samples[0]?.epoch, end = t.samples.at(-1)?.epoch;
      if (start !== t.T_start || end !== t.T_end || start < manifest.timeSemantics.validatedUtcStart || end > manifest.timeSemantics.validatedUtcEnd) fail('TIME_MAPPING_OUTSIDE_VALIDATED_DOMAIN');
      const statePosition = [v.r_x, v.r_y, v.r_z];
      const stateSample = t.samples.find(s => s.epoch === v.epoch);
      if (!stateSample || !same(stateSample.position, statePosition)) fail('STATE_TRAJECTORY_MISMATCH');
      const samples = t.samples.map(s => ({epoch:s.epoch,position:[...s.position],velocity:s.epoch === v.epoch ? [v.v_x,v.v_y,v.v_z] : null}));
      const license = 'NOT_DECLARED_IN_FROZEN_METADATA — no redistribution license inferred';
      const extraSource = interstellarRecord ? {retrievedAt:null,generatedAt:interstellar.dataset.generatedAt,
        retrievalStatus:manifest.sourceFamilies.interstellar.retrievalStatus,retrievalReason:manifest.sourceFamilies.interstellar.retrievalReason} : {};
      const extraProvenance = interstellarRecord ? {
        retrievalMetadata:{status:extraSource.retrievalStatus,reason:extraSource.retrievalReason,sourceHash:interstellar.sourceHash},
        originalSourceRecord:{...interstellarRecord,samples:undefined},
        sourceDataset:{datasetId:interstellar.dataset.datasetId,generatedAt:interstellar.dataset.generatedAt,timeScale:interstellar.dataset.timeScale},
        additionalEvidence:manifest.sourceFamilies.interstellar.evidence,
        observationArc:{start:interstellarRecord.firstObservation,end:interstellarRecord.lastObservation,
          sampleStatus:'EPHEMERIS_DERIVED_OUTSIDE_OBSERVATION_ARC'},
        sourceValidation:{method:interstellar.validation.method,comparisons:interstellar.validation.comparisons.filter(row => row.id === interstellarRecord.id),
          limitation:'Withheld-epoch interpolation differences are not observational uncertainty or covariance.'}
      } : {};
      if (interstellarRecord) delete extraProvenance.originalSourceRecord.samples;
      products.push(admitProduct({
        productId:entry.productId,canonicalObjectId:entry.canonicalObjectId,name:entry.name,
        frame:manifest.frameNormalization.canonical,origin:manifest.frameNormalization.origin,
        timeScale:'UTC',timeRepresentation:'ISO_8601',positionUnits:'AU',velocityUnits:'AU/day',velocityTimeScale:'TDB',
        source:{url:'https://ssd.jpl.nasa.gov/api/horizons.api',version:t.source_model,retrievedAt:sourceManifest.lastSuccessfulSynchronization,license,...extraSource},
        provenanceHash:entry.trajectory.sha256,sourceHash:entry.trajectory.sha256,velocitySourceHash:entry.stateVector.sha256,
        dataLevel:'MODEL_DERIVED',validity:{start,end},
        uncertainty:'No position/velocity covariance supplied by this frozen product; interpolation validation is not observational uncertainty.',
        quality:'PINNED_FROZEN_PRODUCT; ORIGINAL_EVALUATOR_VALIDATED; SAMPLE_ONLY',
        limitations:['Stored model-derived samples, not direct observations.','No new interpolation, propagation, resampling or gap filling.','Only the separate stored state-vector epoch has velocity; other velocity values remain null.','No continuous closest approach or exact MOID claim.','Source license not declared in frozen metadata.',
          ...(interstellarRecord ? [extraSource.retrievalReason,'These stored samples are outside the recorded observation arc; they are model-derived ephemeris extensions.',...interstellarRecord.knownLimitations] : []),
          ...(entry.sourceFamily === 'origin' ? ['The Sun is the coordinate origin by definition; zero position and velocity are not an independent observation.'] : [])],
        provenance:{originalProduct:entry.trajectory.path,originalScientificHash:entry.trajectory.scientificHash,originalFrame:entry.originalFrame,
          stateVector:entry.stateVector,upstreamManifest:entry.sourceFamily === 'dwarf' ? '../../data/solar-system/small-body-manifest.json' : interstellarRecord ? interstellar.sourcePath : '../../data/solar-system/ephemeris-manifest.json',
          sourceCommit:manifest.sourceCommit,evidence:manifest.evidence,timeSemantics:manifest.timeSemantics,frameNormalization:manifest.frameNormalization,
          originalEvaluatorProvenance:t.provenance,license:manifest.license,scope:'This validity range covers admitted stored samples only, not a new continuous model.',...extraProvenance},
        samples
      }, {verifiedSourceHash:entry.trajectory.sha256}));
    } catch (error) {
      pending.push({canonicalObjectId:entry.canonicalObjectId,name:entry.name,status:error.message.startsWith('FRAME_CONFLICT:') ? 'FRAME_CONFLICT' : 'SOURCE_PENDING',reasons:[error.message]});
    }
  }
  try {
    products.push(await loadHalley(manifest.sourceFamilies?.halley,pin=>verified(fetchImpl,pin),manifest));
  } catch(error) {
    pending.push({canonicalObjectId:'sbdb:1000036',name:'1P/Halley',status:'SOURCE_PENDING',reasons:[error.message]});
  }
  return {products,pending,manifest};
}
export const loadProducts = loadData;
