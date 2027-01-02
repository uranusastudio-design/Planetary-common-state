const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const root=path.join(__dirname,'experimental/telescope-observations/apex/calibrated'),read=n=>fs.readFileSync(path.join(root,n)),json=n=>JSON.parse(read('data/'+n+'.json'));
const cat=json('catalogue'),spectra=json('spectra'),cut=json('cutouts'),m=json('catalogue-manifest');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
test('APEX calibrated 1117 unique public source rows and independent count by collection',()=>{
 a.equal(cat.length,1117);a.equal(new Set(cat.map(v=>v.id)).size,1117);a.equal(hash(read('source/eso-obscore.csv')),m.index_sha256);a.equal(hash(read('source/eso-counts.csv')),m.count_sha256);
 const groups={};for(const v of cat){groups[v.collection]=(groups[v.collection]||0)+1;a.match(v.id,/^ADP\.[0-9T:.\-]+$/);a.ok(v.release<'2027-01-02');a.equal(v.source_url,'https://archive.eso.org/datalink/links?ID=ivo://eso.org/ID?'+v.id);a.equal(v.data_url,'https://dataportal.eso.org/dataPortal/file/'+v.id);a.ok(v.ra===null||v.ra>=0&&v.ra<360);a.ok(v.dec===null||v.dec>=-90&&v.dec<=90);}
 a.deepEqual(groups,{'ALLSMOG':88,'198.A-0708':165,'ALCOHOLS':5,'SEDIGISM':858,'110.23NK':1});a.equal(cat.filter(v=>v.type==='cube').length,864);
});
test('every one-dimensional product has exact original byte identity and native units',()=>{
 let samples=0,missing=0,ds=0;const expected=cat.filter(v=>v.type==='spectrum');a.equal(expected.length,253);a.equal(Object.keys(spectra).length,253);
 for(const r of expected){const v=spectra[r.id];a.ok(v);const b=read(v.source_file);a.equal(b.length,v.bytes);a.equal(hash(b),v.sha256);a.equal(v.frequency.length,r.em_xel);a.equal(v.frequency.length,v.flux.length);a.equal(v.frequency.length,v.error.length);a.equal(v.frequency_unit,'GHz');a.equal(v.flux_unit,r.collection==='ALLSMOG'?'mJy':'Jy');a.ok(v.frequency.every(f=>f>0&&Number.isFinite(f)));a.ok(v.error.every(e=>e>0&&Number.isFinite(e)));a.ok(v.flux.every(f=>f===null||Number.isFinite(f)));a.equal(v.checks.length,2);a.ok(v.checks.every(c=>c.datasum==='PASS'&&c.checksum==='ABSENT'));ds+=v.checks.length;samples+=v.frequency.length;missing+=v.flux.filter(v=>v===null).length;}
 a.equal(samples,21364);a.equal(missing,1);a.equal(ds,506);
});
test('source cutouts are exactly saved, bounded and explicitly not full cubes',()=>{
 a.equal(Object.keys(cut).length,2);for(const [id,v] of Object.entries(cut)){a.equal(cat.find(x=>x.id===id).type,'cube');const b=read(v.source_file);a.equal(hash(b),v.sha256);a.equal(b.length,v.bytes);a.ok(v.checks.every(x=>x.checksum==='PASS'&&x.datasum==='PASS'));a.equal(v.velocity.length,v.shape_zyx[0]);a.equal(v.velocity.length,v.flux.length);a.equal(v.velocity.length,v.error.length);a.equal(v.axis_unit,'m/s');a.equal(v.frame,'LSRK');a.ok(v.error.every(x=>x>=0));a.match(v.note,/not the original complete cube/);}
});
test('JS data identical to JSON, source rights and limits are explicit',()=>{for(const n of ['catalogue','spectra','cutouts','catalogue-manifest']){const box={window:{}};vm.runInNewContext(read('data/'+n+'.js').toString(),box);a.equal(JSON.stringify(box.window['PCS_APEX_'+n.toUpperCase().replace('-','_')]),JSON.stringify(json(n)));}a.equal(Object.keys(m.releases).length,5);a.match(m.cube_policy,/No full-cube archive mirror/);a.equal(m.license,'https://creativecommons.org/licenses/by/4.0/');a.match(read('catalogue.html').toString(),/MPIfR/);a.match(fs.readFileSync(path.join(root,'../index.html'),'utf8'),/calibrated\/catalogue.html/);});
