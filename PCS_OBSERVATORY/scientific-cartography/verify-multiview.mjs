import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {COUNTS,sha} from './multiview-engine.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const root=resolve(process.env.MULTIVIEW_OUTPUT||resolve(here,'output/laniakea-multiview-v2'));
const source=await readFile(resolve(here,'../assets/deep-space/local-cosmic-web/laniakea-watershed-voxels.json'));
const data=JSON.parse(source),products=[];
const catalog=JSON.parse(await readFile(resolve(root,'catalog.json')));
assert.deepEqual(catalog.availableCounts,COUNTS);
for(const count of COUNTS){
 const folder=resolve(root,String(count));
 const manifest=JSON.parse(await readFile(resolve(folder,'manifest.json')));
 const spec=JSON.parse(await readFile(resolve(folder,'view-manifest.json')));
 assert.equal(spec.sourceSha256,sha(source));
 assert.equal(sha(await readFile(resolve(folder,spec.sourceAsset))),sha(source));
 assert.equal(spec.viewCount,count);assert.equal(spec.views.length,count);
 assert.equal(spec.diagnostics.length,7);assert.equal(spec.voxelCount,data.voxels.length);
 const csv=(await readFile(resolve(folder,'data.csv'),'utf8')).trim().split(/\r?\n/);
 assert.equal(csv.length,4080);
 csv.slice(1).forEach((row,i)=>assert.deepEqual(row.split(',').slice(3,6).map(Number),data.voxels[i].supergalacticHinvMpc));
 for(const [file,expected] of Object.entries(manifest.checksums)){
  const bytes=await readFile(resolve(folder,file));assert.equal(bytes.length,expected.bytes,file);assert.equal(sha(bytes),expected.sha256,file);
 }
 for(const view of [...spec.views,...spec.diagnostics]){
  assert.deepEqual(view.cameraTarget,spec.cameraTarget);assert.deepEqual(view.dataBounds,spec.dataBounds);
  assert.equal(view.scalePixelsPerMpcH,spec.scalePixelsPerMpcH);
  const svg=await readFile(resolve(folder,view.svg),'utf8'),png=await readFile(resolve(folder,view.png));
  assert.equal((svg.match(/<use data-source-index=/g)||[]).length,4079);
  assert.match(svg,/<circle id="voxel-point"/);
  assert.equal(sha(png),view.renderChecksum);assert.equal(sha(svg),view.svgChecksum);
  assert.equal(png.subarray(1,4).toString(),'PNG');assert.equal(png.readUInt32BE(16),1920);assert.equal(png.readUInt32BE(20),1080);
 }
 const pdf=await readFile(resolve(folder,'product.pdf'));
 assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
 const info=execFileSync('pdfinfo',[resolve(folder,'product.pdf')],{encoding:'utf8'});
 assert.equal(Number(info.match(/^Pages:\s+(\d+)/m)[1]),count+1);
 assert.equal((pdf.toString('latin1').match(/\/Subtype\s*\/Image\b/g)||[]).length,0,'Whole-page rasterization prohibited');
 products.push({count,sequenceFrames:count,diagnosticFrames:7,files:manifest.outputFiles.length+1,pdfPages:count+1,pdfBytes:pdf.length,vectorPdf:true,checksumStatus:'PASS'});
}
const result={status:'PASS',sourceSha256:sha(source),voxelCount:4079,products};
if(process.env.BUNDLE_VERIFICATION_REPORT)await writeFile(resolve(process.env.BUNDLE_VERIFICATION_REPORT),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
