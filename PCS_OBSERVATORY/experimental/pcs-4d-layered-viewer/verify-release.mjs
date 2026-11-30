// Release integrity for this isolated page; never rebaselines frozen PCS assets.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('./',import.meta.url));
const names=['index.html','styles.css','viewer.mjs','data.mjs','science.mjs','data-manifest.json','archive-data.mjs','archive-viewer.mjs','archive-styles.css','archive-manifest.json','halley-data.mjs','halley-vectors.mjs','halley-source-v1/raw-response.json','halley-source-v1/request.json','halley-source-v1/product.json','halley-source-v1/verification.json'];
names.push(...['expression.mjs','geometry.mjs','time.mjs','analysis.mjs','engine.mjs','worker.mjs','experiments.mjs','history.mjs','renderer.mjs','export.mjs','lab.mjs','mode-switch.mjs','lab.css','vendor/decimal.mjs','vendor/DECIMAL-LICENCE.md','vendor/provenance.json'].map(name=>'geometric-evolution/'+name));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const assets={};
for(const name of names){
  const bytes=await readFile(path.join(root,name));assets[name]={sha256:sha(bytes),bytes:bytes.length};
  if(name.endsWith('.mjs'))for(const match of bytes.toString().matchAll(/(?<!['"\w])(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\bnew\s+URL\(\s*)['"](.+?)['"]/g)){
    const target=match[1].split('?')[0];
    if(match[0].startsWith('new')&&!target.endsWith('.mjs'))continue; // Base/data URLs are covered by their source manifests.
    const resolved=path.posix.normalize(path.posix.join(path.posix.dirname(name),target));
    if(!target.startsWith('./')||!names.includes(resolved))throw Error('Untracked executable dependency: '+name+' → '+target);
  }
}
const manifest={schemaVersion:'pcs-isolated-viewer-release-v1',entry:'index.html',assets};
const location=path.join(root,'release-manifest.json');
if(process.argv.includes('--write'))await writeFile(location,JSON.stringify(manifest,null,2)+'\n');
else {
  const expected=JSON.parse(await readFile(location,'utf8'));
  if(JSON.stringify(expected)!==JSON.stringify(manifest))throw Error('Viewer release bytes changed; inspect and record the new release manifest.');
}
console.log(JSON.stringify({status:'PASS',assets:Object.keys(assets).length,manifestSha256:sha(JSON.stringify(manifest))}));
