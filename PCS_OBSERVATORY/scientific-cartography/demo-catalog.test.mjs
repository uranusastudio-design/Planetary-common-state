import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import {validSky,longitudeDelta,skyWindow,cartesianGeometry,recordChart,recordExport} from './demo-record-chart.mjs';

const here=import.meta.dirname,obs=path.dirname(here),read=p=>fs.readFileSync(path.join(here,p)),json=p=>JSON.parse(read(p)),
  sha=b=>crypto.createHash('sha256').update(b).digest('hex'),registry=json('output/demo-catalog-v1/registry.json'),
  science=new Map(registry.products.map(p=>[p.objectClass, json(p.files.JSON)]));
const box={};vm.runInNewContext(read('catalog-navigation.js').toString(),box);const nav=box.PCSCartographyCatalog;

test('all declared source pins and every generated artifact match their recorded bytes',()=>{
  for(const [p,pin]of Object.entries(json('demo-source-pins.json').sources)){
    const b=fs.readFileSync(path.join(obs,p));assert.equal(b.length,pin.bytes,p);assert.equal(sha(b),pin.sha256,p);
  }
  assert.equal(registry.products.length,19);
  for(const p of registry.products){
    const m=json(p.manifestPath);assert.equal(m.productId,p.productId);
    for(const [name,expected]of Object.entries(m.checksums)){
      const b=read(path.posix.join(path.posix.dirname(p.manifestPath),name));
      assert.equal(b.length,expected.bytes);assert.equal(sha(b),expected.sha256);assert.ok(b.length<25*1024*1024);
    }
    for(const format of p.availableFormats)assert.ok(read(p.files[format]).length>0);
  }
});

test('all plotted angular values and identities are exact source values; nulls stay null',()=>{
  const sources=new Map();
  for(const [file]of Object.entries(json('demo-source-pins.json').sources)){
    const data=JSON.parse(fs.readFileSync(path.join(obs,file)));
    if(data.records)sources.set('../'+file,new Map(data.records.map(r=>[r.pcsObjectId||r.id,r])));
  }
  let plotted=0;
  for(const p of registry.products){const data=json(p.files.JSON);if(data.kind!=='sky')continue;
    assert.equal(data.recordCount,data.records.length);assert.equal(new Set(data.records.map(r=>r.id)).size,data.recordCount);
    assert.equal(data.excludedInvalidCoordinates,['GALAXY','STAR'].includes(data.objectClass)?1:0);
    assert.equal(data.excludedRecords.length,data.excludedInvalidCoordinates);
    for(const r of data.records){const original=sources.get(r.sourceAsset)?.get(r.id);assert.ok(original,r.id);
      assert.equal(r.raDeg,original.raDeg<0?original.raDeg+360:original.raDeg);assert.equal(r.decDeg,original.decDeg);assert.ok(validSky(r));
      if('sourceRaDeg'in r)assert.equal(r.sourceRaDeg,original.raDeg);
      assert.equal(r.name,original.canonicalName);if('distance'in r)assert.equal(r.distance,original.distance??null);
      plotted++;
    }
  }
  assert.equal(plotted,41074);
});

test('CHIME source rows are not conflated with distinct burst names or new duration measurements',()=>{
  const data=science.get('FAST_RADIO_BURST');assert.equal(data.recordCount,600);assert.equal(data.uniqueDisplayNames,536);
  assert.equal(new Set(data.records.map(r=>r.id)).size,600);
  assert.ok(data.records.every(r=>!('burstWidthMs'in r)&&!('scatteringMs'in r)&&!('distance'in r)));
});

test('cosmic filament vertices and void centers preserve native coordinates, units and canonical IDs',()=>{
  const original=JSON.parse(fs.readFileSync(path.join(obs,'assets/deep-space/phase-4d/cosmic-web.json'))),filaments=science.get('FILAMENT_WALL'),voids=science.get('VOID');
  assert.equal(filaments.recordCount,2306);assert.equal(voids.recordCount,1228);
  for(let i=0;i<original.filaments.length;i++){const r=filaments.records[i],s=original.filaments[i];assert.equal(r.id,`pcs:filament:tempel2014:${s[0]}`);assert.deepEqual(r.positionsMpcH,s[5]);assert.equal(r.pointCount,s[1]);assert.equal(r.lengthMpcH,s[2]);}
  for(let i=0;i<original.voids.length;i++){const r=voids.records[i],s=original.voids[i];assert.equal(r.id,`pcs:void:boss-dr12:${s[0].toLowerCase()}:${s[1]}`);assert.deepEqual(r.positionMpcH,s[13]);assert.ok(!('radius'in r));}
  assert.match(voids.limitations[0],/never encodes a void radius/);
});

test('record bridge includes every admitted source identity with the correct parent chart',()=>{
  const index=json('output/demo-catalog-v1/record-index.json').records;
  for(const p of registry.products)for(const r of json(p.files.JSON).records){assert.equal(index[r.id].canonicalObjectId,p.canonicalObjectId);assert.equal(index[r.id].productType,p.productType);}
});

test('angular chart rejects absent values and wraps correctly across RA zero and celestial poles',()=>{
  assert.equal(validSky({raDeg:null,decDeg:0}),false);assert.equal(validSky({raDeg:0,decDeg:NaN}),false);
  assert.ok(Math.abs(longitudeDelta(359.9,.1)+.2)<1e-9);
  const row={id:'center',raDeg:.1,decDeg:90},other={id:'nearby',raDeg:359.9,decDeg:89.9},view=skyWindow(row,[row,other,{id:'bad',raDeg:null,decDeg:0}]);
  assert.equal(view.points.length,2);assert.ok(view.points[1].x>view.points[0].x);assert.ok(view.points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
  assert.throws(()=>skyWindow({raDeg:null,decDeg:null},[]));
});

test('Cartesian selected-record chart uses equal physical scale on both axes',()=>{
  const g=cartesianGeometry({positionsMpcH:[[0,0,0],[3,0,0],[3,3,2]]});
  assert.ok(Math.abs((g.projected[1][0]-g.projected[0][0])-(g.projected[1][1]-g.projected[2][1]))<1e-5);
  assert.match(g.labels.join(' '),/Mpc\/h/);assert.throws(()=>cartesianGeometry({positionMpcH:[null,0,0]}));
});

test('selected record SVG escapes labels and its export retains exact source provenance',()=>{
  const data=science.get('GLOBULAR_CLUSTER'),row={...data.records[0],name:'<img onerror="bad">'};
  const svg=recordChart(row,data);assert.ok(!svg.includes('<img'));assert.ok(svg.includes('&lt;img'));
  const out=recordExport(row,data);assert.deepEqual(out.record,row);assert.deepEqual(out.sourceSnapshots,data.sourceSnapshots);
  assert.equal(out.referenceEpoch,data.referenceEpoch);assert.equal(out.record.distance,row.distance);
});

test('navigation derives scale/class availability from products, including multi-scale objects',()=>{
  const fixture={objects:[{canonicalObjectId:'x',canonicalName:'Context',physicalScale:'A',objectClass:'SURVEY_REGION'}],objectClasses:[{id:'SURVEY_REGION'},{id:'VOID'},{id:'OTHER'}],products:[{canonicalObjectId:'x',physicalScale:'A',objectClass:'SURVEY_REGION'},{canonicalObjectId:'x',physicalScale:'B',objectClass:'VOID'}]};
  assert.deepEqual(Array.from(nav.classes(fixture,'B'),x=>x.id),['VOID']);
  assert.equal(nav.objects(fixture,'B','VOID')[0].physicalScale,'B');
  assert.deepEqual(Array.from(nav.classes(fixture),x=>x.id),['SURVEY_REGION','VOID']);
  assert.equal(nav.summary(fixture).unregisteredClasses[0].id,'OTHER');
});

test('accepted base and temporal products remain unchanged',()=>{
  assert.equal(sha(read('product-gallery-registry.json')),'eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7');
  assert.equal(sha(read('output/temporal-4d-v1/registry.json')),'ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24');
});

test('changed browser assets and their imports are named by content digests',()=>{
  const manifest=json('demo-assets.json').files,html=read('index.html').toString();
  for(const [file,record]of Object.entries(manifest)){
    const body=read(file),hash=sha(body);assert.equal(record.sha256,hash,file);assert.equal(record.token,'demo-'+hash.slice(0,12));
    if(html.includes('"'+file+'?'))assert.ok(html.includes('"'+file+'?v='+record.token+'"'),file);
    for(const match of body.toString().matchAll(/['"]\.\/([^'"?]+\.(?:mjs|js))\?v=([^'"]+)['"]/g)){
      if(manifest[match[1]])assert.equal(match[2],manifest[match[1]].token,`${file} imports ${match[1]}`);
    }
  }
});

test('all registered previews and exports resolve, and source filters can represent every collection',()=>{
  const gallery=read('product-gallery.js').toString(),paths=[...gallery.matchAll(/'([^']*registry.json)\?/g)].map(m=>m[1]);
  const products=paths.flatMap(p=>json(p).products);assert.equal(products.length,218);
  assert.equal(new Set(products.map(p=>p.objectClass)).size,34);
  for(const product of products){
    assert.ok(fs.existsSync(path.join(here,product.previewPath)),product.previewPath);
    for(const file of Object.values(product.files))assert.ok(fs.existsSync(path.join(here,file)),file);
  }
  assert.match(gallery,/refresh\(source,available.flatMap/);
});
