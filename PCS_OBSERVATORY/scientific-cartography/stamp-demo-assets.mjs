// Version the changed Cartography assets by their actual bytes, including new imports.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const here=import.meta.dirname,sha=body=>crypto.createHash('sha256').update(body).digest('hex');
const names=['demo-record-chart.mjs','catalog-navigation.js','catalog-bridge.mjs','demo-catalog-viewer.js','product-gallery.js','workspace-ui.mjs'];
const original=new Set(names),versions=new Map(),visiting=new Set();
function stamp(name){
  if(versions.has(name))return versions.get(name);
  if(visiting.has(name))throw Error('Cyclic demo imports: '+name);
  visiting.add(name);
  const file=path.join(here,name);let body=fs.readFileSync(file,'utf8');
  body=body.replace(/(['"])\.\/([^'"?]+\.(?:mjs|js))(?:\?v=[^'"]+)?\1/g,(match,quote,dependency)=>{
    // Existing unmodified common modules keep their published URLs.
    if(!original.has(dependency)&&!dependency.startsWith('demo-'))return match;
    return `${quote}./${dependency}?v=${stamp(dependency).token}${quote}`;
  });
  fs.writeFileSync(file,body);
  const hash=sha(Buffer.from(body)),record={sha256:hash,token:'demo-'+hash.slice(0,12)};
  versions.set(name,record);visiting.delete(name);return record;
}
for(const name of names)stamp(name);
const index=path.join(here,'index.html');let html=fs.readFileSync(index,'utf8');
for(const [name,record]of versions){
  const escaped=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  html=html.replace(new RegExp(`(["'])${escaped}(?:\\?v=[^"']+)?\\1`,'g'),`"${name}?v=${record.token}"`);
}
fs.writeFileSync(index,html);
fs.writeFileSync(path.join(here,'demo-assets.json'),JSON.stringify({schemaVersion:'pcs-demo-assets-v1',files:Object.fromEntries([...versions].sort())},null,2)+'\n');
console.log(`Stamped ${versions.size} Cartography assets.`);
