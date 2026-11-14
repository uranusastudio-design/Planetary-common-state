import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const here=import.meta.dirname,read=p=>fs.readFileSync(path.resolve(here,p)),json=p=>JSON.parse(read(p));
const registry=json('output/demo-catalog-v1/registry.json'),products=new Map(registry.products.map(p=>[p.objectClass,json(p.files.JSON)]));

test('Gaia open-cluster reference epoch is retained and is not relabelled J2000 or propagated',()=>{
  const documentation=read('../assets/deep-space/canonical-search/raw/cantat-gaudin-2020-ReadMe').toString();
  assert.match(documentation,/Mean right ascension of members \(ICRS\)\s+at Ep=2015\.5/);
  const catalog=products.get('OPEN_CLUSTER'),gaia=catalog.records.filter(r=>r.sourceFamily==='CANTAT_GAUDIN_2020');
  assert.equal(gaia.length,2017);
  assert.match(catalog.coordinateFrame,/source frames and epochs vary/);
  assert.match(catalog.referenceEpoch,/no common-epoch propagation/);
  const original=new Map([1,2].flatMap(i=>json(`../assets/deep-space/canonical-search/derived/canonical-core-p0-00${i}.json`).records).map(r=>[r.pcsObjectId,r]));
  for(const row of gaia){
    assert.equal(row.coordinateEpoch,'J2015.5');assert.equal(row.sourceCoordinateFrame,'ICRS');
    assert.equal(row.coordinateEquinox,null);assert.equal(row.sourceRaDeg,original.get(row.id).raDeg);
    assert.equal(row.decDeg,original.get(row.id).decDeg);
  }
});

test('Harris equinox is not substituted for an unknown coordinate observation epoch',()=>{
  const doc=zlib.gunzipSync(read('../assets/deep-space/canonical-search/raw/heasarc_globclust.tdat.gz')).toString();
  assert.match(doc,/equinox = 2000/);
  const harris=products.get('GLOBULAR_CLUSTER').records.filter(r=>r.sourceFamily==='HARRIS');
  assert.equal(harris.length,157);
  for(const row of harris){assert.equal(row.coordinateEquinox,'J2000');assert.equal(row.coordinateEpoch,null);}
});

test('core row coordinate references are verifiable source documentation, with citations and precision retained',()=>{
  const guide=read('../assets/deep-space/canonical-search/raw/openngc-NGC_guide.txt').toString();
  assert.match(guide,/Right Ascension in J2000 Epoch/);
  const original=new Map([1,2].flatMap(i=>json(`../assets/deep-space/canonical-search/derived/canonical-core-p0-00${i}.json`).records).map(r=>[r.pcsObjectId,r]));
  const checked=new Set();
  for(const catalog of products.values())for(const row of catalog.records){
    if(!original.has(row.id))continue;
    const source=original.get(row.id);assert.equal(row.positionPrecision,source.positionPrecision);assert.deepEqual(row.references,source.references);
    const ref=row.sourceCoordinateReference;assert.ok(ref?.asset&&ref.sha256,row.id);
    if(!checked.has(ref.asset)){
      assert.equal(crypto.createHash('sha256').update(read(ref.asset)).digest('hex'),ref.sha256);
      checked.add(ref.asset);
    }
    if(row.sourceFamily==='OPENNGC'){assert.equal(row.coordinateEpoch,'J2000.0');assert.equal(row.sourceCoordinateFrame,'Equatorial J2000');}
  }
  assert.equal(checked.size,3);
});

test('compact object native epochs, candidate classifications and provenance survive record export data',()=>{
  for(const [name,kind]of [['supernovae','SUPERNOVA'],['frb-chime-catalog1','FAST_RADIO_BURST'],['pulsars','PULSAR'],['neutron-stars','NEUTRON_STAR'],['snr-green-catalog','SUPERNOVA_REMNANT']]){
    const source=json(`../assets/deep-space/compact-transient/${name}.json`),catalog=products.get(kind),byId=new Map(source.records.map(r=>[r.id,r]));
    assert.match(catalog.referenceEpoch,/retrieval, not coordinate epoch/);
    assert.deepEqual(catalog.sourceMetadata.knownLimitations,source.knownLimitations);
    for(const row of catalog.records){
      const original=byId.get(row.id);assert.equal(row.coordinateEpoch,original.referenceEpoch??null);
      assert.deepEqual(row.provenance,original.provenance??null);assert.deepEqual(row.references,original.references??[]);
      assert.equal(row.confirmationStatus,original.confirmationStatus);assert.equal(row.catalogSourceType,original.catalogSourceType??null);
      assert.equal(row.positionPrecision,original.positionPrecision??null);
    }
  }
  assert.equal(products.get('NEUTRON_STAR').records.filter(r=>r.confirmationStatus==='CANDIDATE').length,1);
});

test('cosmic plots preserve distinct source cosmologies and explicitly identify filament selection',()=>{
  const cosmic=json('../assets/deep-space/phase-4d/cosmic-web.json'),contract=json('../assets/deep-space/phase-4d/source-contract.json');
  for(const kind of ['FILAMENT_WALL','VOID']){
    const catalog=products.get(kind);assert.deepEqual(catalog.coordinateContract,cosmic.coordinateContract);assert.deepEqual(catalog.sourceContract,contract);
    assert.equal(catalog.units,cosmic.coordinateContract.renderUnit);assert.equal(catalog.coordinateFrame,cosmic.coordinateContract.renderFrame);
    assert.ok(catalog.sourceSnapshots.some(s=>s.asset==='../assets/deep-space/phase-4d/source-contract.json'));
  }
  const filaments=products.get('FILAMENT_WALL');
  assert.match(filaments.limitations.join(' '),/2,306 of 15,421 source filaments/);
  assert.match(filaments.limitations.join(' '),/length >= 15 Mpc\/h/);
  assert.ok(filaments.records.every(r=>r.lengthMpcH>=15));
});
