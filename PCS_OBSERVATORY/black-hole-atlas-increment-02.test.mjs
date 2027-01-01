import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import crypto from 'node:crypto';
const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),'black-hole-atlas'),json=f=>JSON.parse(fs.readFileSync(path.join(dir,'data',f),'utf8'));
const g=json('gw.json'),s=json('swift-bat105-agn.json'),b=json('bass-dr2-agn.json'),r=json('increment-02-receipt.json');
const finiteOrNull=x=>x===null||Number.isFinite(x),pos=(a,d)=>Number.isFinite(a)&&a>=0&&a<360&&Number.isFinite(d)&&d>=-90&&d<=90;
test('GWTC preferred summary preserves 492 distinct versioned events, including 101 GWTC-6.0',()=>{
 assert.equal(g.crosscheckedFields,20664);assert.equal(g.records.length,492);assert.equal(Object.values(g.catalogCounts).reduce((a,b)=>a+b),492);
 assert.equal(g.catalogCounts['GWTC-6.0'],101);assert.equal(r.gw.newGWTC6,101);assert.equal(new Set(g.records.map(x=>x.canonicalName)).size,492);
 for(const x of g.records){assert.equal(x.pBBH,null);assert.equal(x.pNSBH,null);assert.equal(x.skyMapUrl,null);assert.equal(x.sourceClass,'GW_UNCLASSIFIED');assert.ok(x.pAstro===null||x.pAstro>=0&&x.pAstro<=1);assert.equal(x.sourceParameters.mass_1_source.value,x.mass1Solar);assert.equal(x.sourceParameters.chirp_mass_source.value,x.chirpMassSolar);for(const p of Object.values(x.sourceParameters)){assert.ok(finiteOrNull(p.value)&&finiteOrNull(p.lowerOffset)&&finiteOrNull(p.upperOffset));assert.ok(p.lowerOffset===null||p.lowerOffset<=0);assert.ok(p.upperOffset===null||p.upperOffset>=0);}}
 assert.equal(g.records[0].sourceParameters.mass_1_source.lowerOffset,-2.6);assert.equal(g.records.at(-1).sourceParameters.mass_1_source.upperOffset,9.9);
});
test('Swift full source class counts, strictly separate 1105 AGN and 527 excluded',()=>{
 assert.equal(s.sourceCatalogCount,1632);assert.equal(s.records.length,1105);assert.equal(s.excludedNonAGNOrUnknown,527);assert.equal(Object.values(s.classCounts).reduce((a,b)=>a+b),1632);
 assert.equal(s.records.filter(x=>x.evidence==='SWIFT_AGN_CANDIDATE').length,10);assert.equal(s.records.filter(x=>x.classCode!==80).length,947);assert.equal(s.records.filter(x=>x.classCode===80).length,158);
 assert.equal(new Set(s.records.map(x=>x.id)).size,1105);for(const x of s.records){assert.ok([40,50,60,70,80].includes(x.classCode));assert.ok(pos(x.raDeg,x.decDeg)&&pos(x.batRaDeg,x.batDecDeg));assert.equal(x.raDeg,Number(x.raw.counterpartRaDeg));assert.equal(x.decDeg,Number(x.raw.counterpartDecDeg));assert.ok(x.fluxLower90<=x.flux14to195&&x.flux14to195<=x.fluxUpper90);assert.equal(x.massSolar,undefined);}
});
test('Swift invalid source photon-index intervals fail closed and preserve raw; conflict explicitly documented',()=>{
 const invalid=s.records.filter(x=>x.photonIndexIntervalStatus==='SOURCE_INTERVAL_INVALID');assert.equal(invalid.length,11);for(const x of invalid){assert.equal(x.photonIndexLower90,null);assert.equal(x.photonIndexUpper90,null);assert.ok(Number(x.raw.photonIndexLower)>x.photonIndex||Number(x.raw.photonIndexUpper)<x.photonIndex);}
 for(const x of s.records.filter(x=>x.photonIndexIntervalStatus!=='SOURCE_INTERVAL_INVALID'))assert.ok(x.photonIndexLower90<=x.photonIndex&&x.photonIndex<=x.photonIndexUpper90);
 const x=s.records.find(x=>x.id==='swift-bat105:837');assert.deepEqual([x.raDeg,x.decDeg],[252.8339,-59.2348]);assert.deepEqual([x.alternateWebCoordinates.raDeg,x.alternateWebCoordinates.decDeg],[252.8456,-59.2345]);assert.equal(r.swift.differences.length,2);
});
test('BASS DR2 source table has 858 component-aware IDs, 790 estimates, 857 redshifts, 68 null masses',()=>{
 assert.equal(b.records.length,858);assert.equal(new Set(b.records.map(x=>x.id)).size,858);assert.equal(b.records.filter(x=>x.log10MassSolar!==null).length,790);assert.equal(b.records.filter(x=>x.redshift!==null).length,857);for(const x of b.records){assert.ok(pos(x.raDeg,x.decDeg));assert.equal(x.raDeg,Number(x.raw.RAJ2000));assert.equal(x.decDeg,Number(x.raw.DEJ2000));assert.equal(x.log10MassSolar,x.raw.logMBH?Number(x.raw.logMBH):null);assert.equal(x.evidence,x.log10MassSolar===null?'BASS_AGN_NO_MASS':'BASS_AGN_MASS_ESTIMATE');assert.equal(x.massErrorSolar,undefined);}
});
test('Exact Swift-designation cross references keep source rows distinct, not arbitrary proximity dedup',()=>{
 const m=new Map(s.records.map(x=>[x.id,x]));const links=b.records.filter(x=>x.sameSwiftDesignation);assert.equal(links.length,836);
 for(const x of links){const y=m.get(x.sameSwiftDesignation.sourceRecordId);assert.ok(y);assert.equal(y.batName.replace('SWIFT','').replaceAll(' ',''),x.batName);assert.ok(x.sameSwiftDesignation.angularSeparationArcsec>=0);assert.notEqual(x.id,y.id);}
 assert.equal(links.filter(x=>x.sameSwiftDesignation.angularSeparationArcsec<=5).length,796);
});
test('Cache token and source receipts are exact; core atlas and supplemental catalogs are distinct',()=>{
 const script=fs.readFileSync(path.join(dir,'atlas.js')),hash=crypto.createHash('sha256').update(script).digest('hex').slice(0,12);
 assert.ok(fs.readFileSync(path.join(dir,'index.html'),'utf8').includes('atlas.js?v='+hash));assert.equal(json('atlas.json').sourceRecordCount,374);
 assert.equal(r.gw.sourceSha256.json,g.sourceSha256.json);assert.equal(r.swift.sha256.ascii,s.sourceSha256.ascii);assert.equal(r.bass.sourceSha256,b.sourceSha256);
});
