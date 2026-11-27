/** Acquire an isolated Halley sample product; never rewrites a frozen source. */
import {readFile, writeFile, mkdir, access} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {parseHalleyVectors} from './halley-vectors.mjs';

const base = new URL('./', import.meta.url);
const output = new URL('./halley-source-v1/', base);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const json = value => JSON.stringify(value, null, 2) + '\n';
const requireValue = (condition, message) => { if (!condition) throw new Error(message); };
const sourcePaths = {
  timeConverter: '../../solar-system-core.js',
  epochTemplate: '../../scientific-cartography/output/temporal-4d-v1/earth/trajectory/scientific.json',
  historicalCatalog: '../../data/solar-system/normalized/comets-sbdb.js',
  historicalManifest: '../../data/solar-system/comet-manifest.json',
  historicalValidation: '../../test-results/solar-system-ss02e/authoritative-position-comparison.json'
};
const endpoint = 'https://ssd.jpl.nasa.gov/api/horizons.api';

async function inputs() {
  const bytes = Object.fromEntries(await Promise.all(Object.entries(sourcePaths).map(async ([name,path]) => [name, await readFile(new URL(path, base))])));
  const pins = Object.fromEntries(Object.entries(sourcePaths).map(([name,path]) => [name,{path,sha256:sha(bytes[name])}]));
  const window = {};
  vm.runInNewContext(bytes.timeConverter.toString(), {window,Date,Math,RangeError,Object,Map,Number,String,Boolean,Infinity});
  const core = window.PCSSolarSystemCore;
  const template = JSON.parse(bytes.epochTemplate);
  const epochs = template.scientific_coordinates.sample_epochs;
  requireValue(epochs.length === 64 && template.scientific_coordinates.object_id === 'earth', 'Unexpected epoch template');
  const timeMapping = epochs.map(epoch => {
    requireValue(core.timeConversionQuality(epoch).status === 'validated', 'UTC to TDB mapping outside validated domain');
    const requestedJdTdb = core.utcToJdTdb(epoch);
    return {epoch,requestedJdTdb,queryJdTdb:requestedJdTdb.toFixed(12)};
  });
  const catalogText = bytes.historicalCatalog.toString();
  const match = catalogText.match(/^\(function\(g\)\{"use strict";g\.PCSSolarSystemCometDataset=Object\.freeze\((\{[\s\S]*\})\);\}\)\(window\);\s*$/);
  requireValue(match, 'Unexpected historical catalog wrapper');
  const catalog = JSON.parse(match[1]);
  const historicalRecord = catalog.records.find(record => record.spkid === '1000036');
  requireValue(historicalRecord?.fullName === '1P/Halley' && historicalRecord.designation === '1P' && historicalRecord.orbitId === '75', 'Historical identity mismatch');
  const manifest = JSON.parse(bytes.historicalManifest), validation = JSON.parse(bytes.historicalValidation);
  requireValue(manifest.promotionStatus === 'validated-promoted' && manifest.validation.failures === 0 && validation.pass === true, 'Historical source evidence not admitted');
  return {pins,timeMapping,historicalRecord,catalog,manifest,validation};
}

function query(timeMapping) {
  const fields = {format:'json',COMMAND:"'DES=1P;CAP;NOFRAG'",CENTER:"'500@10'",OBJ_DATA:"'YES'",MAKE_EPHEM:"'YES'",EPHEM_TYPE:"'VECTORS'",TIME_TYPE:"'TDB'",REF_SYSTEM:"'ICRF'",REF_PLANE:"'ECLIPTIC'",OUT_UNITS:"'AU-D'",VEC_TABLE:"'2'",VEC_CORR:"'NONE'",CSV_FORMAT:"'YES'",CAL_TYPE:"'GREGORIAN'",TIME_DIGITS:"'FRACSEC'",TLIST_TYPE:"'JD'",TLIST:`'${timeMapping.map(row => row.queryJdTdb).join(',')}'`};
  const url = new URL(endpoint);
  for (const [key,value] of Object.entries(fields)) url.searchParams.set(key,value);
  return {fields,url:url.href};
}

function queryBatches(timeMapping){return [query(timeMapping.slice(0,32)),query(timeMapping.slice(32))];}

function validateResponses(rawBytes,request,input){
  const bundle=JSON.parse(rawBytes),expected=queryBatches(input.timeMapping);
  requireValue(bundle.schemaVersion==='pcs-horizons-response-bundle-v1'&&bundle.responses.length===2&&request.batches?.length===2,'Invalid query batch inventory');
  for(const [index,response]of bundle.responses.entries()){
    const batch=request.batches[index];
    requireValue(batch.url===expected[index].url&&JSON.stringify(batch.fields)===JSON.stringify(expected[index].fields),'Batch query mismatch');
    requireValue(batch.responseSha256===sha(response.body)&&batch.responseBytes===Buffer.byteLength(response.body),'Original response bytes mismatch');
    requireValue(Number.isFinite(Date.parse(batch.retrievedAt))&&Date.parse(batch.retrievedAt)>=Date.parse(batch.startedAt),'Invalid batch acquisition timestamp');
  }
  requireValue(request.retrievedAt===request.batches.at(-1).retrievedAt,'Acquisition completion mismatch');
}


function productFor(rawBytes, request, input) {
  validateResponses(rawBytes,request,input);
  const payload = JSON.parse(rawBytes), samples = parseHalleyVectors(payload, input.timeMapping);
  const sourceHash = sha(rawBytes);
  requireValue(request.rawResponse.sha256 === sourceHash, 'Raw response hash mismatch');
  const source = {url:request.url,version:'NASA/JPL Horizons API 1.2; 1P/Halley JPL#75; center DE441',retrievedAt:request.retrievedAt,
    license:'NOT_DECLARED_IN_API_RESPONSE — no redistribution license inferred',licenseReference:'https://ssd.jpl.nasa.gov/disclaimer.html'};
  return {
    schemaVersion:'pcs-4d-halley-horizons-samples-v1',productId:'pcs-4d:halley:horizons-exact-epochs:v1',canonicalObjectId:'sbdb:1000036',name:'1P/Halley',
    frame:'ICRF; Earth mean ecliptic at J2000.0 (IAU76/80)',origin:'Sun (10)',timeScale:'UTC',timeRepresentation:'ISO_8601',positionUnits:'AU',velocityUnits:'AU/day',velocityTimeScale:'TDB',
    source,provenanceHash:sourceHash,sourceHash,velocitySourceHash:sourceHash,dataLevel:'MODEL_DERIVED',
    validity:{start:samples[0].epoch,end:samples.at(-1).epoch},
    uncertainty:'No position/velocity covariance supplied by the Horizons VEC_TABLE=2 response. Historical SBDB element sigmas are retained separately and are not uncertainty estimates for these states.',
    quality:'PINNED_DIRECT_HORIZONS_RESPONSE; VERIFIED_FRAME_TIME_IDENTITY; EXACT_REQUESTED_SAMPLES',
    limitations:[
      'Model-derived Horizons ephemeris states, not direct observations.',
      'All requested epochs are outside the recorded observation arc (1835-08-21 through 1994-01-11).',
      'No local interpolation, propagation, resampling or gap filling; runtime reads these 64 stored samples.',
      'This bounded 61-day trajectory is not the full closed Halley orbit. The archived SBDB reference orbit is separate geometry.',
      'The Sun/planet origin is preserved; no per-object coordinate scaling.',
      'UTC labels use the pinned existing naif0012.tls DELTET mapping; returned TDB serialization agrees within 0.1 ms.',
      'Source element uncertainties and historical interpolation checks are not position/velocity covariance.',
      'No continuous closest approach, exact MOID or collision prediction is established by these finite samples.',
      'No redistribution license is declared by the API response.'
    ],
    provenance:{
      originalProduct:'halley-source-v1/raw-response.json',request:'halley-source-v1/request.json',method:'Direct JPL Horizons VECTORS TLIST at existing PCS stored UTC epochs mapped to TDB; exact returned position/velocity values.',
      sourcePins:input.pins,requestFields:request.fields,acquisitionBatches:request.batches,apiSignature:JSON.parse(payload.responses[0].body).signature,
      timeSemantics:{sampleEpoch:'Original Earth trajectory UTC ISO-8601 epochs preserved exactly',evaluatorTimeScale:'TDB',method:'solar-system-core.js:utcToJdTdb; naif0012.tls DELTET; no runtime conversion',validatedUtcStart:'1972-01-01T00:00:00.000Z',validatedUtcEnd:'2026-12-31T23:59:59.999Z',returnedJdToleranceDays:1e-9,mapping:input.timeMapping},
      frameNormalization:{canonical:'ICRF; Earth mean ecliptic at J2000.0 (IAU76/80)',origin:'Sun (10)',method:'Identity coordinates; verified Horizons REF_SYSTEM=ICRF REF_PLANE=ECLIPTIC CENTER=500@10 VEC_CORR=NONE response.'},
      observationArc:{start:'1835-08-21',end:'1994-01-11',sampleStatus:'EPHEMERIS_DERIVED_OUTSIDE_OBSERVATION_ARC'},
      historicalSbdbMetadata:{datasetId:input.catalog.datasetId,generatedAt:input.catalog.generatedAt,role:'Historical identity, orbit solution, element uncertainty and non-gravitational metadata; not current state covariance',record:input.historicalRecord},
      historicalSourceValidation:{role:'Previous cache interpolation evidence only; the new product uses direct response rows and does not interpolate',method:input.validation.method,comparisons:input.validation.comparisons.filter(row => row.spkid === '1000036')},
      scope:'Validity covers the stored sample interval only. The authoritative source performs its own ephemeris integration; PCS performs no new orbit propagation.'
    },samples
  };
}

function verification(rawBytes, requestBytes, productBytes, product) {
  return {schemaVersion:'pcs-4d-halley-source-verification-v1',status:'PASS',checks:['Canonical 1P/Halley / SBDB 1000036 identity','JPL#75; Sun (10), DE441; ICRF J2000 ecliptic; AU and AU/day; geometric vectors','64 original UTC epochs, pinned validated UTC to TDB mapping, <= 0.1 ms returned-JD serialization error','All 64 positions and velocities copied exactly from raw response','No interpolation, missing-value filling, inferred epochs or original artifact replacement'],
    samples:product.samples.length,scientificHash:sha(JSON.stringify(product.samples)),
    files:{'raw-response.json':{sha256:sha(rawBytes),bytes:rawBytes.length},'request.json':{sha256:sha(requestBytes),bytes:requestBytes.length},'product.json':{sha256:sha(productBytes),bytes:productBytes.length}},
    limitation:'Software/source-contract validation; not independent scientific or human acceptance.'};
}

async function main() {
  const input = await inputs(), expectedQuery = query(input.timeMapping);
  if (process.argv.includes('--acquire')) {
    let exists = true; try { await access(new URL('raw-response.json',output)); } catch { exists = false; }
    requireValue(!exists, 'Versioned source exists; use --check. New acquisition requires a separate version.');
    const startedAt = new Date().toISOString();
    const batches=[],responses=[];
    for(const batchQuery of queryBatches(input.timeMapping)){
      const batchStartedAt=new Date().toISOString();
      const body=execFileSync('curl',['--fail','--silent','--show-error','--max-time','45','--retry','1',batchQuery.url],{maxBuffer:8*1024*1024}).toString('utf8');
      batches.push({...batchQuery,startedAt:batchStartedAt,retrievedAt:new Date().toISOString(),responseSha256:sha(body),responseBytes:Buffer.byteLength(body)});
      responses.push({body});
    }
    const retrievedAt = batches.at(-1).retrievedAt;
    const rawBytes=Buffer.from(json({schemaVersion:'pcs-horizons-response-bundle-v1',responses}));
    // Parse and validate before creating any accepted product.
    parseHalleyVectors(JSON.parse(rawBytes),input.timeMapping);
    const request = {schemaVersion:'pcs-4d-halley-horizons-request-v1',startedAt,retrievedAt,endpoint,...expectedQuery,
      rawResponse:{path:'raw-response.json',sha256:sha(rawBytes),bytes:rawBytes.length},sourcePins:input.pins,timeMapping:input.timeMapping,batches,
      acquisition:'Two live HTTPS GET requests of 32 epochs each; exact UTF-8 response bodies preserved in a JSON bundle. Top-level URL describes the complete epoch selection; batch URLs record the actual requests. No original catalog files modified.'};
    const product = productFor(rawBytes,request,input),requestBytes=Buffer.from(json(request)),productBytes=Buffer.from(json(product));
    const report = verification(rawBytes,requestBytes,productBytes,product);
    await mkdir(output,{recursive:true});
    for (const [name,bytes] of Object.entries({'raw-response.json':rawBytes,'request.json':requestBytes,'product.json':productBytes,'verification.json':json(report)})) await writeFile(new URL(name,output),bytes,{flag:'wx'});
    console.log(json({status:'PASS',samples:64,sourceHash:sha(rawBytes),retrievedAt}));
    return;
  }
  const [rawBytes,requestBytes,productBytes,reportBytes] = await Promise.all(['raw-response.json','request.json','product.json','verification.json'].map(name => readFile(new URL(name,output))));
  const request = JSON.parse(requestBytes);
  requireValue(request.url === expectedQuery.url && JSON.stringify(request.fields) === JSON.stringify(expectedQuery.fields), 'Request differs from exact epoch query');
  requireValue(JSON.stringify(request.sourcePins) === JSON.stringify(input.pins) && JSON.stringify(request.timeMapping) === JSON.stringify(input.timeMapping), 'Frozen input/time mapping changed');
  requireValue(Number.isFinite(Date.parse(request.retrievedAt)) && Date.parse(request.retrievedAt) >= Date.parse(request.startedAt), 'Invalid acquisition timestamp');
  const product = productFor(rawBytes,request,input);
  requireValue(productBytes.toString() === json(product), 'Normalized product does not reproduce exactly');
  requireValue(reportBytes.toString() === json(verification(rawBytes,requestBytes,productBytes,product)), 'Verification record does not reproduce exactly');
  console.log(json({status:'PASS',samples:product.samples.length,sourceHash:sha(rawBytes),mode:'offline-reproduction'}));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fileURLToPath(new URL(`file://${process.argv[1]}`))) await main();
