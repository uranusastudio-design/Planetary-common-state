/** Isolated sample-only analysis. No propagation, interpolation or source mutation. */
export const METHOD_VERSION = 'pcs-orbital-samples-v1';
const admitted = new WeakSet();
const finite3 = value => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);
const text = value => typeof value === 'string' && value.trim().length > 0;
const hashPattern = /^[a-f0-9]{64}$/i;
const clone = value => structuredClone(value);
const subtract = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const dot = (a, b) => a.reduce((s, v, i) => s + v*b[i], 0);
const norm = vector => Math.hypot(...vector);
const freeze = value => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
};

export class AdmissionError extends Error {
  constructor(reasons) {
    super(reasons.join('; ')); this.name = 'AdmissionError'; this.reasons = reasons;
  }
}

/** Recursive deterministic serialization; never drops nested provenance keys. */
export function stableStringify(value) {
  const order = item => {
    if (typeof item === 'number' && !Number.isFinite(item)) throw new TypeError('Non-finite export value');
    if (item === undefined) throw new TypeError('Undefined export value');
    if (Array.isArray(item)) return item.map(order);
    if (item && typeof item === 'object') return Object.fromEntries(Object.keys(item).sort().map(key => [key, order(item[key])]));
    return item;
  };
  return JSON.stringify(order(value), null, 2) + '\n';
}

export async function sha256(value) {
  const bytes = typeof value === 'string' ? new TextEncoder().encode(value)
    : value instanceof ArrayBuffer ? new Uint8Array(value)
    : ArrayBuffer.isView(value) ? new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
    : new TextEncoder().encode(stableStringify(value));
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function verifyArtifact(bytes, expectedHash) {
  if (!hashPattern.test(expectedHash || '') || await sha256(bytes) !== expectedHash.toLowerCase()) {
    throw new AdmissionError(['SOURCE_HASH_MISMATCH']);
  }
  return expectedHash.toLowerCase();
}

function epochValue(epoch, product) {
  if (product.timeRepresentation === 'JD') return typeof epoch === 'number' && Number.isFinite(epoch) ? epoch : NaN;
  // ISO strings are UTC input only. Never parse TT/TDB as JavaScript UTC dates.
  if (product.timeRepresentation !== 'ISO_8601' || product.timeScale !== 'UTC' || typeof epoch !== 'string') return NaN;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(epoch)) return NaN;
  const timestamp = Date.parse(epoch);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString() === epoch ? timestamp : NaN;
}

export function admitProduct(input, {verifiedSourceHash} = {}) {
  const reasons = [];
  if (!input || typeof input !== 'object') throw new AdmissionError(['MISSING_CONTRACT']);
  for (const key of ['productId','canonicalObjectId','frame','origin','timeScale','timeRepresentation','positionUnits','dataLevel']) {
    if (!text(input[key]) || /^(UNKNOWN|MISSING|SOURCE_PENDING)$/i.test(input[key])) reasons.push(`MISSING_${key}`);
  }
  if (!hashPattern.test(input.provenanceHash || '') || verifiedSourceHash?.toLowerCase() !== input.provenanceHash?.toLowerCase()) reasons.push('SOURCE_HASH_NOT_VERIFIED');
  for (const key of ['url','version','license']) if (!text(input.source?.[key])) reasons.push(`MISSING_SOURCE_${key}`);
  if (input.source?.url && !/^https?:\/\//.test(input.source.url)) reasons.push('INVALID_SOURCE_URL');
  // An explicitly absent acquisition timestamp stays null. This exception needs
  // matching provenance, a source pin and a reason; a generation date is not a substitute.
  const retrieval = input.provenance?.retrievalMetadata;
  const declaredUnknownRetrieval = input.source?.retrievedAt === null
    && input.source.retrievalStatus === 'NOT_DECLARED_IN_FROZEN_METADATA'
    && text(input.source.retrievalReason) && retrieval?.status === input.source.retrievalStatus
    && retrieval.reason === input.source.retrievalReason && hashPattern.test(retrieval.sourceHash || '');
  if (input.source?.retrievalStatus === 'NOT_DECLARED_IN_FROZEN_METADATA' && input.source.retrievedAt !== null) reasons.push('CONTRADICTORY_RETRIEVAL_METADATA');
  if (!declaredUnknownRetrieval) {
    if (!text(input.source?.retrievedAt)) reasons.push('MISSING_SOURCE_retrievedAt');
    if (!Number.isFinite(Date.parse(input.source?.retrievedAt))) reasons.push('INVALID_RETRIEVAL_TIME');
  }
  if (!['UTC','TT','TDB'].includes(input.timeScale)) reasons.push('UNSUPPORTED_TIME_SCALE');
  if (!['JD','ISO_8601'].includes(input.timeRepresentation) || (input.timeRepresentation === 'ISO_8601' && input.timeScale !== 'UTC')) reasons.push('UNVERIFIED_TIME_REPRESENTATION');
  if (input.positionUnits !== 'AU') reasons.push('UNSUPPORTED_POSITION_UNITS');
  if (input.velocityUnits !== null && input.velocityUnits !== 'AU/day') reasons.push('UNSUPPORTED_VELOCITY_UNITS');
  if (input.samples?.some?.(sample => sample?.velocity != null) && !['TT','TDB'].includes(input.velocityTimeScale)) reasons.push('UNVERIFIED_VELOCITY_TIME_SCALE');
  if (!['SOURCE_MEASUREMENT','EPHEMERIS_DERIVED','MODEL_DERIVED','TEST_SYNTHETIC'].includes(input.dataLevel)) reasons.push('UNDECLARED_DATA_LEVEL');
  if (input.uncertainty === undefined || input.quality === undefined || !Array.isArray(input.limitations) || !input.limitations.length) reasons.push('MISSING_UNCERTAINTY_QUALITY_LIMITATIONS');
  const start = epochValue(input.validity?.start, input), end = epochValue(input.validity?.end, input);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) reasons.push('INVALID_VALIDITY');
  if (!Array.isArray(input.samples) || !input.samples.length) reasons.push('NO_SOURCE_SAMPLES');
  let prior = -Infinity;
  for (const [index, sample] of (Array.isArray(input.samples) ? input.samples : []).entries()) {
    const t = epochValue(sample?.epoch, input);
    if (!Number.isFinite(t) || t <= prior) reasons.push(`INVALID_OR_DUPLICATE_EPOCH_${index}`);
    if (t < start || t > end) reasons.push(`OUTSIDE_VALIDITY_${index}`);
    if (sample?.position !== null && !finite3(sample?.position)) reasons.push(`INVALID_POSITION_${index}`);
    if (sample?.velocity != null && (!finite3(sample.velocity) || input.velocityUnits !== 'AU/day' || sample.position === null)) reasons.push(`INVALID_VELOCITY_${index}`);
    prior = t;
  }
  if (reasons.length) throw new AdmissionError(reasons);
  const product = freeze(clone(input));
  admitted.add(product);
  return product;
}

function assertAdmitted(product) {
  if (!admitted.has(product)) throw new AdmissionError(['PRODUCT_NOT_ADMITTED']);
}

export function selectStoredRange(product,start,end) {
  assertAdmitted(product);
  const from=epochValue(start,product),to=epochValue(end,product);
  if(!Number.isFinite(from)||!Number.isFinite(to)||from>to)throw new AdmissionError(['INVALID_SELECTION_RANGE']);
  if(from<epochValue(product.validity.start,product)||to>epochValue(product.validity.end,product))throw new AdmissionError(['SELECTION_OUTSIDE_VALIDITY']);
  const samples=product.samples.filter(sample=>{const t=epochValue(sample.epoch,product);return t>=from&&t<=to;});
  if(!samples.length)throw new AdmissionError(['NO_SOURCE_SAMPLES_IN_RANGE']);
  return admitProduct({...product,samples,selection:{start,end,method:'EXACT_STORED_EPOCH_FILTER',parentProductId:product.productId}},
    {verifiedSourceHash:product.provenanceHash});
}

export function comparisonContract(a, b) {
  const reasons = [];
  if (!admitted.has(a) || !admitted.has(b)) reasons.push('PRODUCT_NOT_ADMITTED');
  for (const key of ['frame','origin','timeScale','timeRepresentation','positionUnits']) {
    if (a?.[key] !== b?.[key]) reasons.push(`INCOMPATIBLE_${key}`);
  }
  return freeze({schemaVersion:'pcs-orbital-analysis-v1', status:reasons.length ? 'NOT_COMPARABLE' : 'COMPARABLE_WITH_LIMITATIONS', reasons,
    method:METHOD_VERSION, objectA:a?.canonicalObjectId ?? null, objectB:b?.canonicalObjectId ?? null,
    prohibitions:['No interpolation','No resampling','No propagation','No gap filling','No MOID or collision claim']});
}

function gate(a, b) {
  const result = comparisonContract(a, b);
  if (result.status === 'NOT_COMPARABLE') throw new AdmissionError(result.reasons);
}

function commonMetadata(a, b) {
  return {methodVersion:METHOD_VERSION, objectA:a.canonicalObjectId, objectB:b.canonicalObjectId,
    inputProducts:[a.productId,b.productId], sourceHashes:[a.provenanceHash,b.provenanceHash],
    sources:[a.source,b.source], frame:a.frame, origin:a.origin, positionUnits:a.positionUnits,
    timeScale:a.timeScale, timeRepresentation:a.timeRepresentation,
    uncertainty:[a.uncertainty,b.uncertainty], quality:[a.quality,b.quality],
    validity:[a.validity,b.validity], selections:[a.selection ?? null,b.selection ?? null], dataLevels:[a.dataLevel,b.dataLevel],
    velocityTimeScales:[a.velocityTimeScale ?? null,b.velocityTimeScale ?? null],
    velocitySourceHashes:[a.velocitySourceHash ?? a.provenanceHash,b.velocitySourceHash ?? b.provenanceHash],
    inputProvenance:[a.provenance ?? null,b.provenance ?? null]};
}

export function geometricMinimum(a, b) {
  gate(a, b);
  let minimum = null;
  for (const [i, left] of a.samples.entries()) if (finite3(left.position)) {
    for (const [j, right] of b.samples.entries()) if (finite3(right.position)) {
      const distance = norm(subtract(left.position, right.position));
      if (!minimum || distance < minimum.distance) minimum = {distance,epochA:left.epoch,epochB:right.epoch,indexA:i,indexB:j,positionA:left.position,positionB:right.position};
    }
  }
  return freeze({...commonMetadata(a,b), status:minimum ? 'SAMPLED_GEOMETRIC_MINIMUM' : 'INSUFFICIENT_DATA', minimum,
    limitations:['Minimum over the finite source sample sets; not continuous minimum or MOID.','The two epochs may differ; this is not a simultaneous encounter.',...a.limitations,...b.limitations]});
}

function relativeVelocity(a, b, productA, productB) {
  if (!finite3(a.velocity) || !finite3(b.velocity)) return null;
  if(productA.velocityTimeScale !== productB.velocityTimeScale) return null;
  const vector = subtract(b.velocity,a.velocity);
  return {vector,speed:norm(vector),units:'AU/day',velocityTimeScale:productA.velocityTimeScale,direction:'B_MINUS_A',
    sourceHashes:[productA.velocitySourceHash ?? productA.provenanceHash,productB.velocitySourceHash ?? productB.provenanceHash]};
}

export function temporalEncounters(a, b) {
  gate(a,b);
  const right = new Map(b.samples.map((sample,index) => [sample.epoch,{sample,index}]));
  const samples = [];
  for (const [i,left] of a.samples.entries()) {
    const match = right.get(left.epoch);
    if (!match || !finite3(left.position) || !finite3(match.sample.position)) continue;
    samples.push({epoch:left.epoch,distance:norm(subtract(left.position,match.sample.position)),indexA:i,indexB:match.index,
      positionA:left.position,positionB:match.sample.position,relativeVelocity:relativeVelocity(left,match.sample,a,b),
      relativeVelocityStatus:!finite3(left.velocity)||!finite3(match.sample.velocity)?'VELOCITY_UNAVAILABLE':a.velocityTimeScale!==b.velocityTimeScale?'INCOMPATIBLE_VELOCITY_TIME_SCALE':'AVAILABLE'});
  }
  const adjacent = (left,right) => right.indexA === left.indexA+1 && right.indexB === left.indexB+1
    && a.samples[left.indexA].segmentId === a.samples[right.indexA].segmentId
    && b.samples[left.indexB].segmentId === b.samples[right.indexB].segmentId;
  const events = [];
  samples.forEach((row,index) => {
    const prev = index > 0 && adjacent(samples[index-1],row) ? samples[index-1] : null;
    const next = index+1 < samples.length && adjacent(row,samples[index+1]) ? samples[index+1] : null;
    if ((!prev || row.distance <= prev.distance) && (!next || row.distance <= next.distance)) {
      events.push({...row,status:!prev || !next ? 'BOUNDARY_MINIMUM' : 'SAMPLED_TEMPORAL_MINIMUM_CANDIDATE',
        bracket:[prev?.epoch ?? row.epoch,next?.epoch ?? row.epoch],isolated:!prev && !next});
    }
  });
  const minimum = samples.reduce((best,row) => !best || row.distance < best.distance ? row : best,null);
  return freeze({...commonMetadata(a,b),status:samples.length ? 'SAMPLED_TEMPORAL_ANALYSIS' : 'NO_COMMON_VALID_SAMPLES',
    samples,events,minimum,commonSampleCount:samples.length,
    limitations:['Only exactly matching stored epochs are compared.','Candidates do not establish a continuous closest approach; events between samples can be missed.','No event is connected across explicit gaps or segment changes.','No collision or collision probability is inferred.','Relative velocity requires matching declared derivative time scales; epoch label scale is separate.',...a.limitations,...b.limitations]});
}

const planes = {XY:[0,1,2],XZ:[0,2,1],YZ:[1,2,0]};
const cross2 = (a,b) => a[0]*b[1]-a[1]*b[0];
function segmentCrossing(p,q,r,s,tolerance) {
  const u = subtract(q,p), v = subtract(s,r), w = subtract(r,p), det = cross2(u,v);
  const lengthU=norm(u),lengthV=norm(v), scale=Math.max(lengthU*lengthV,1);
  if (Math.abs(det) <= tolerance*scale) {
    // Parallel, collinear and degenerate cases are explicit; never choose an arbitrary intersection.
    if (Math.abs(cross2(w,u)) > tolerance*Math.max(norm(w)*lengthU,1) || Math.abs(cross2(w,v)) > tolerance*Math.max(norm(w)*lengthV,1)) return null;
    const lo = p.map((_,i)=>Math.max(Math.min(p[i],q[i]),Math.min(r[i],s[i])));
    const hi = p.map((_,i)=>Math.min(Math.max(p[i],q[i]),Math.max(r[i],s[i])));
    if (lo.some((x,i)=>x>hi[i]+tolerance)) return null;
    return {kind:'COLLINEAR_OR_DEGENERATE_OVERLAP',projectedBounds:{min:lo,max:hi},parameterA:null,parameterB:null,point:null};
  }
  const ta=cross2(w,v)/det,tb=cross2(w,u)/det;
  if (ta < -tolerance || ta > 1+tolerance || tb < -tolerance || tb > 1+tolerance) return null;
  const parameterA=Math.max(0,Math.min(1,ta)), parameterB=Math.max(0,Math.min(1,tb));
  return {kind:'POINT_CROSSING',parameterA,parameterB,point:p.map((x,i)=>x+parameterA*u[i])};
}

export function projectedCrossings(a,b,{plane='XY',tolerance=1e-12}={}) {
  gate(a,b);
  if (!planes[plane] || !Number.isFinite(tolerance) || tolerance<=0 || tolerance>1e-6) throw new RangeError('Invalid projection or tolerance');
  const [x,y,z]=planes[plane], candidates=[], pointCandidates=new Map();
  const validSegment=(product,index)=>finite3(product.samples[index].position)&&finite3(product.samples[index+1].position)
    && product.samples[index].segmentId===product.samples[index+1].segmentId;
  for(let i=0;i<a.samples.length-1;i++)if(validSegment(a,i))for(let j=0;j<b.samples.length-1;j++)if(validSegment(b,j)){
    const [p,q,r,s]=[a.samples[i],a.samples[i+1],b.samples[j],b.samples[j+1]].map(sample=>sample.position);
    const result=segmentCrossing([p[x],p[y]],[q[x],q[y]],[r[x],r[y]],[s[x],s[y]],tolerance);
    if(!result)continue;
    const displayDepthA=result.parameterA===null?null:p[z]+result.parameterA*(q[z]-p[z]);
    const displayDepthB=result.parameterB===null?null:r[z]+result.parameterB*(s[z]-r[z]);
    const candidate={status:'PROJECTED_CROSSING',semantics:'DISPLAY_POLYLINE_CANDIDATE',segmentA:[i,i+1],segmentB:[j,j+1],...result,
      displayDepthA,displayDepthB,displayDepthDifference:displayDepthA===null?null:displayDepthB-displayDepthA};
    // A shared vertex belongs to both neighbouring segments. Count its source
    // parameter pair once, retaining all segment references without merging
    // different epochs that happen to project onto the same location.
    if(result.kind==='POINT_CROSSING'){
      const snapped=p=>p<=tolerance?0:p>=1-tolerance?1:p;
      const key=`${i+snapped(result.parameterA)}|${j+snapped(result.parameterB)}`;
      const previous=pointCandidates.get(key);
      if(previous){previous.supportingSegments.push({segmentA:[i,i+1],segmentB:[j,j+1]});continue;}
      candidate.supportingSegments=[{segmentA:[i,i+1],segmentB:[j,j+1]}];pointCandidates.set(key,candidate);
    }
    candidates.push(candidate);
  }
  return freeze({...commonMetadata(a,b),status:'PROJECTED_CROSSING_ANALYSIS',plane,tolerance,candidates,
    limitations:['Intersections of displayed sample-connectivity segments only; no new scientific sample is created.','A projected crossing does not establish a 3D intersection, simultaneous encounter, or collision.','Floating-point tolerance is recorded; collinear cases are reported as overlap candidates.',...a.limitations,...b.limitations]});
}

export function velocityAt(product,epoch) {
  assertAdmitted(product);
  const sample=product.samples.find(item=>item.epoch===epoch);
  if(!sample || !finite3(sample.position) || !finite3(sample.velocity))return freeze({status:'VELOCITY_UNAVAILABLE',epoch,vector:null,speed:null});
  return freeze({status:'SOURCE_STATE_VECTOR',epoch,vector:sample.velocity,speed:norm(sample.velocity),units:'AU/day',timeScale:product.timeScale,velocityTimeScale:product.velocityTimeScale,frame:product.frame,origin:product.origin,sourceHash:product.velocitySourceHash ?? product.provenanceHash});
}

export function orbitalGeometry(product,epoch,{normal=[0,0,1],name='Declared reference plane'}={}) {
  assertAdmitted(product);
  if(!finite3(normal)||norm(normal)===0||!text(name))throw new RangeError('A nonzero reference-plane normal and name are required');
  const sample=product.samples.find(item=>item.epoch===epoch), base={epoch,plane:{normal:[...normal],name,origin:product.origin},frame:product.frame,timeScale:product.timeScale,velocityTimeScale:product.velocityTimeScale ?? null};
  if(!sample||!finite3(sample.position)||!finite3(sample.velocity))return freeze({...base,status:'INSUFFICIENT_STATE_VECTOR',inclinationDeg:null,node:null});
  const h=cross(sample.position,sample.velocity),magnitude=norm(h),n=norm(normal),planePosition=dot(sample.position,normal)/n,planeVelocity=dot(sample.velocity,normal)/n;
  if(!magnitude)return freeze({...base,status:'DEGENERATE_ANGULAR_MOMENTUM',inclinationDeg:null,node:null});
  return freeze({...base,status:'INSTANTANEOUS_STATE_GEOMETRY',inclinationDeg:Math.acos(Math.max(-1,Math.min(1,dot(h,normal)/(magnitude*n))))*180/Math.PI,
    node:planePosition===0&&planeVelocity!==0?(planeVelocity>0?'ASCENDING_NODE_AT_SAMPLE':'DESCENDING_NODE_AT_SAMPLE'):null,
    signedPlaneDistanceAu:planePosition,normalVelocityAuPerDay:planeVelocity,
    limitations:['Node labels require a source sample exactly on the declared plane; no interpolation or osculating orbit fit is performed.']});
}
