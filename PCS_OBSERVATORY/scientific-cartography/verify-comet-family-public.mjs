import {readFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {sha} from './multiview-engine.mjs';

const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,'output/comet-family-v1'),base=(process.env.PUBLIC_BASE||'https://planetarycommonstate.org/PCS_OBSERVATORY/scientific-cartography/output/comet-family-v1/').replace(/\/+$/,'')+'/';
const catalog=JSON.parse(await readFile(resolve(root,'catalog.json'))),jobs=[];
for(const product of catalog.products){const manifest=JSON.parse(await readFile(resolve(root,product.manifest))),prefix=product.manifest.slice(0,-'manifest.json'.length);for(const file of manifest.outputFiles)jobs.push({url:base+prefix+file,expected:manifest.checksums[file],file});}
const mime={pdf:'application/pdf',png:'image/png',svg:'image/svg+xml',json:'application/json',csv:'text/csv'};let cursor=0,verified=0,totalBytes=0;
async function worker(){for(;;){const job=jobs[cursor++];if(!job)return;const response=await fetch(job.url);if(!response.ok)throw Error(`${response.status} ${job.url}`);const bytes=Buffer.from(await response.arrayBuffer()),type=(response.headers.get('content-type')||'').toLowerCase(),expectedType=mime[job.file.split('.').pop()];if(expectedType&&!type.includes(expectedType))throw Error(`MIME ${type} ${job.url}`);if(bytes.length!==job.expected.bytes||sha(bytes)!==job.expected.sha256)throw Error(`Checksum ${job.url}`);verified++;totalBytes+=bytes.length;}}
await Promise.all(Array.from({length:16},worker));console.log(JSON.stringify({status:'PASS',products:catalog.products.length,publicArtifacts:verified,totalBytes,base}));
