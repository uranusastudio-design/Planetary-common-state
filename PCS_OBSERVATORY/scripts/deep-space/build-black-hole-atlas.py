"""Build a bounded source-backed atlas, never infer coordinates or identities."""
import argparse, csv, hashlib, html, json, math, pathlib, re, struct
from collections import Counter
from urllib.parse import urlencode

def text(x): return ' '.join(html.unescape(re.sub(r'<[A-Za-z/!][^>]*>',' ',x)).split())
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def readjson(p): return json.loads(p.read_text())
def dump(p,x): p.write_text(json.dumps(x,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n')
def checkpos(a,b): return math.isfinite(a) and math.isfinite(b) and 0<=a<360 and -90<=b<=90
def sex(s,ra=False):
    sign=-1 if s.startswith('-') else 1
    a,b,c=map(float,s.lstrip('+-').split(':'))
    assert a>=0 and 0<=b<60 and 0<=c<60
    return sign*(a+b/60+c/3600)*(15 if ra else 1)
def optional(s): return s or None
def detail_extract(h,idx,ra,dec):
    assert re.search(r'ID#\s*'+str(idx)+r'\s*<',h)
    raw=re.search(r'<div align="center" class="column-notes">(.*?)</div>',h,re.S)
    assert raw
    status=text(raw.group(1))
    if status=='Dynamically confirmed BH': label='DYNAMIC_CONFIRMED'
    elif 'robust mass function' in status: label='MASS_SUGGESTED'
    elif 'X-ray properties' in status: label='XRAY_SUGGESTED'
    elif 'optical properties' in status: label='OPTICAL_SUGGESTED'
    elif not status: label='CATALOG_CANDIDATE_UNSPECIFIED'
    else: raise ValueError(status)
    # The separate source detail identifies ICRS and repeats the original sexagesimal pair.
    assert re.search(re.escape(ra)+r'\s*(?:&nbsp;|\s)+\s*'+re.escape(dec),h)
    assert '(ICRS)' in h
    block=re.search(r'<caption><h4><strong>Dynamical parameters</strong></h4></caption>(.*?)</table>',h,re.S)
    fields={}
    if block:
        for row in re.findall(r'<tr\b[^>]*>(.*?)</tr>',block.group(1),re.S):
            field=re.search(r'<th\b[^>]*>(.*?)</th>',row,re.S)
            vals=re.findall(r'<td\b[^>]*>(.*?)</td>',row,re.S)
            if field and vals:
                key=text(field.group(1)); val=text(vals[0]); refs=re.findall(r'href=[\'"](https://[^\'"]+)[\'"]',vals[1]) if len(vals)>1 else []
                fields[key]={'value':optional(val),'references':refs}
    return label,fields

def blackcat(src):
    h=(src/'blackcat.html').read_text()
    rows=[]
    for style,body in re.findall(r'<tr style=font-weight:(bold|normal)>(.*?)</tr>',h,re.S):
        c=[text(x) for x in re.findall(r'<td\b[^>]*>(.*?)</td>',body,re.S)]
        assert len(c)==11
        id,name,ra,dec,l,b,magout,magquiet,dist,flux,period=c
        idx=int(id); dp=src/'blackcat-details'/f'{idx:02d}.html'
        status,fields=detail_extract(dp.read_text(),idx,ra,dec)
        assert (style=='bold')==(status=='DYNAMIC_CONFIRMED')
        a,d=sex(ra,True),sex(dec); assert checkpos(a,d)
        # independent IAU ICRS to Galactic matrix; source rounding tolerance.
        x,y,z=math.cos(math.radians(d))*math.cos(math.radians(a)),math.cos(math.radians(d))*math.sin(math.radians(a)),math.sin(math.radians(d))
        X=-.0548755604*x-.8734370902*y-.4838350155*z
        Y=.4941094279*x-.4448296300*y+.7469822445*z
        Z=-.8676661490*x-.1980763734*y+.4559837762*z
        lo=math.degrees(math.atan2(Y,X))%360; la=math.degrees(math.asin(Z))
        delta=abs((lo-float(l)+180)%360-180); db=abs(la-float(b))
        # Catalogue's Galactic columns may use slightly different coordinates/rounding, preserve and report discrepancies.
        rows.append(dict(id='blackcat:'+id,name=name,category='XRB',evidence=status,raDeg=a,decDeg=d,coordinateMeaning='ICRS counterpart/system direction',raSource=ra,decSource=dec,galacticLongitudeDeg=float(l),galacticLatitudeDeg=float(b),galacticCrosscheckDeltaDeg=[delta,db],distanceKpcSource=optional(dist),peakFlux2to10keV_erg_s_cm2=optional(flux),orbitalPeriodHoursSource=optional(period),outburstMagnitudeAB=optional(magout),quiescentMagnitudeAB=optional(magquiet),dynamicalFields=fields,sourceUrl='https://www.astro.puc.cl/BlackCAT/info.php?id='+id,detailSha256=sha(dp)))
    assert len(rows)==75 and {r['id'] for r in rows}=={f'blackcat:{i}' for i in range(1,76)}
    return rows

def fits(src):
    p=src/'BHcompilation.fits'; b=p.read_bytes()
    assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()=='ec7fb8da2ec7bd071e841f2b21b939de416340b9'
    off=2880; headers={}
    while True:
        card=b[off:off+80].decode('ascii');off+=80
        if card.startswith('END'): break
        if card[8:10]=='= ': headers[card[:8].strip()]=card[10:30].strip().strip("'").strip()
    off=((off+2879)//2880)*2880
    assert (headers['XTENSION'],headers['NAXIS1'],headers['NAXIS2'],headers['TFIELDS'])==('BINTABLE','168','294','30')
    names=[headers[f'TTYPE{i}'] for i in range(1,31)]
    fmt='>'+''.join(v[:-1]+'s' if v.endswith('A') else {'I':'h','E':'f'}[v] for v in [headers[f'TFORM{i}'] for i in range(1,31)])
    assert struct.calcsize(fmt)==168
    records=[]
    for i in range(294):
        r=dict(zip(names,[v.decode('ascii').strip() if isinstance(v,bytes) else v for v in struct.unpack_from(fmt,b,off+i*168)]))
        assert r['UPPERLIMIT'] in (0,1) and r['SELECTED'] in (-4,-3,0,1)
        haspos=checkpos(r['RA'],r['DEC']); upper=bool(r['UPPERLIMIT'])
        method=r['TYPE']; ev='UPPER_LIMIT' if upper else 'GLOBULAR_CLUSTER_CANDIDATE' if r['SELECTED']==-4 else 'REVERBERATION_ESTIMATE' if method=='reverb' else 'DYNAMICAL_COMPILATION'
        # Preserve raw MBH DMBH exactly: source stores special upper limit cases, never turn an upper limit into a measured mass.
        records.append(dict(id=f'vdb2016:{i+1}',name=r['NAME'],category='MASS',evidence=ev,raDeg=r['RA'] if haspos else None,decDeg=r['DEC'] if haspos else None,coordinateMeaning='catalog host direction; missing coordinates not plotted',relatedAnchor={'MW':'sgr-a-star','NGC4486':'m87-star'}.get(r['NAME']),method=method,upperLimit=upper,selection=r['SELECTED'],log10MassSolar=r['MBH'] if not upper else None,log10MassError=r['DMBH'] if not upper else None,distanceMpc=r['DDIST'],distanceErrorMpc=r['DISTERR'],referenceKeys=r['REF'],raw={k:(None if isinstance(v,float) and not math.isfinite(v) else v) for k,v in r.items()},sourceUrl='https://github.com/remco-space/Black-Hole-Mass-compilation'))
    assert len(records)==294
    return records

def anchors(src,base):
    s=readjson(base/'assets/deep-space/milky-way-scientific-scale/source-contract.json')['anchors']['sagittariusAStar']
    a=[dict(id='sgr-a-star',name='Sagittarius A*',category='LANDMARK',evidence='MEASURED_ANCHOR',raDeg=s['raDeg'],decDeg=s['decDeg'],coordinateMeaning=s['referenceEpoch'],massSolar=s['massSolar'],massErrorSolar=s['massUncertaintySolar'],distanceKpc=s['distanceKpc'],sourceUrl='https://doi.org/'+s['sources'][0]['doi'],massSourceUrl='https://doi.org/'+s['sources'][1]['doi'],distanceSourceUrl='https://doi.org/10.1051/0004-6361/201935656'),
       dict(id='m87-star',name='M87*',category='LANDMARK',evidence='MEASURED_ANCHOR',raDeg=sex('12:30:49.4234',True),decDeg=sex('+12:23:28.044'),coordinateMeaning='J2000 radio source assumed in EHT II Table 1',massSolar=6.5e9,massStatErrorSolar=.2e9,massSysErrorSolar=.7e9,distanceMpc=16.8,distanceErrorPlusMpc=.8,distanceErrorMinusMpc=.7,sourceUrl='https://doi.org/10.3847/2041-8213/ab0c96',massSourceUrl='https://doi.org/10.3847/2041-8213/ab1141')]
    for id,name,ra,dec,m,err,px,pxe,period,perioderr,ref in [
      ('gaia-bh1','Gaia BH1',262.17120816,-.58109202,9.62,.18,2.09,.02,185.59,.05,'https://doi.org/10.1093/mnras/stac3140'),
      ('gaia-bh2','Gaia BH2',207.56971624,-59.2390050,8.94,.34,.859,.018,1276.73,.64,'https://doi.org/10.1093/mnras/stad799'),
      ('gaia-bh3','Gaia BH3',294.8278502301,14.9309190869,32.70,.82,1.6933,.0164,4253.1,98.5,'https://doi.org/10.1051/0004-6361/202449763')]:
        a.append(dict(id=id,name=name,category='GAIA',evidence='ASTROMETRIC_DYNAMICAL',raDeg=ra,decDeg=dec,coordinateMeaning='unresolved binary or barycentre direction (publication solution)',massSolar=m,massErrorSolar=err,parallaxMas=px,parallaxErrorMas=pxe,orbitalPeriodDays=period,orbitalPeriodErrorDays=perioderr,sourceUrl=ref,limitations='Gaia BH3 dark companion may itself be a compact binary' if id=='gaia-bh3' else None))
    return a

def quaia(src):
    with (src/'quaia-bins.csv').open() as f: bins=[dict(raBin=int(r['ra_bin']),decBin=int(r['dec_bin']),count=int(r['n'])) for r in csv.DictReader(f)]
    with (src/'quaia-count.csv').open() as f: total=int(next(csv.DictReader(f))['n'])
    assert len({(r['raBin'],r['decBin']) for r in bins})==len(bins) and all(0<=r['raBin']<72 and 0<=r['decBin']<36 and r['count']>0 for r in bins)
    assert sum(r['count'] for r in bins)==total==1295502
    with (src/'quaia-sample.csv').open() as f:
        sample=[dict(sourceId=r['source_id'],raDeg=float(r['ra']),decDeg=float(r['dec']),redshift=float(r['redshift_quaia']) if r['redshift_quaia'] else None,redshiftError=float(r['redshift_quaia_err']) if r['redshift_quaia_err'] else None,gMagnitude=float(r['phot_g_mean_mag']) if r['phot_g_mean_mag'] else None) for r in csv.DictReader(f)]
    assert len(sample)==1000 and len(set(r['sourceId'] for r in sample))==1000 and all(checkpos(r['raDeg'],r['decDeg']) for r in sample)
    return dict(catalog='Quaia 1.0.0, G<20.5',total=total,binSizeDeg=5,bins=sorted(bins,key=lambda r:(r['decBin'],r['raBin'])),sample=sample,samplePolicy='First 1000 source IDs are a non-representative preview only. All 1,295,502 unique source rows, six exact CSV fields, are provided in data/quaia-full using verified RA shards; the server COUNT(*) grid covers the complete release.',sourceUrl='https://irsa.ipac.caltech.edu/data/Quaia/overview.html',doi='https://doi.org/10.5281/zenodo.10403370',license='CC BY 4.0',coordinateFrame='ICRS 2016.0')

def gw(base):
    d=readjson(base/'assets/deep-space/compact-transient/gw-events.json')
    assert len(d['records'])==391 and len({r['canonicalName'] for r in d['records']})==391
    # Retain entire existing catalogue: no source class probabilities, no event sky maps. No mass threshold as a substitute for classification.
    return dict(snapshotDate=d['retrievalDate'],catalog=d['classification']['source'],records=d['records'],sourceUrl=d['sources'][0]['url'],license='CC BY 4.0',status='EXISTING_PCS_SNAPSHOT_LIVE_REFRESH_HOLD',limitations='No pBBH/pNSBH or localization data in this snapshot. Neither mark every event as BH nor place points. Latest source requests returned 500.')

def main():
    p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('baseline',type=pathlib.Path);p.add_argument('output',type=pathlib.Path);a=p.parse_args()
    s,b,o=a.source,a.baseline,a.output;o.mkdir(parents=True,exist_ok=True)
    rows=anchors(s,b)+blackcat(s)+fits(s); q=quaia(s); g=gw(b)
    counts=dict(Counter(r['category'] for r in rows)); ev=dict(Counter(r['evidence'] for r in rows)); placed=sum(r['raDeg'] is not None for r in rows)
    for r in rows: assert (r['raDeg'] is None and r['decDeg'] is None) or checkpos(r['raDeg'],r['decDeg'])
    assert len(set(r['id'] for r in rows))==len(rows)
    for category in ['LANDMARK','GAIA','XRB','MASS']:
        dump(o/(category.lower()+'.json'),[r for r in rows if r['category']==category])
    dump(o/'atlas.json',dict(schema='pcs-black-hole-atlas-v1',snapshotDate='2027-01-01',counts=counts,evidenceCounts=ev,angularRecordCount=placed,sourceRecordCount=len(rows),limitations='Source-specific records may overlap; not a unique or complete black-hole population. Angular directions are not 3D positions.'))
    dump(o/'quaia.json',q);dump(o/'gw.json',g)
    files=['blackcat.html','blackcat-citation.html','BHcompilation.fits','LICENSE','README.md','quaia-bins.csv','quaia-count.csv','quaia-sample.csv','quaia-schema.csv','quaia-tap-schema.csv']
    dump(o/'provenance.json',dict(rawSha256={f:sha(s/f) for f in files},blackcatDetails={f.name:sha(f) for f in sorted((s/'blackcat-details').glob('*.html'))},existingGwSha256=sha(b/'assets/deep-space/compact-transient/gw-events.json'),sgrAnchorSha256=sha(b/'assets/deep-space/milky-way-scientific-scale/source-contract.json'),queries={'count':'SELECT COUNT(*) AS n FROM quaia','bins':'SELECT FLOOR(ra/5) AS ra_bin,FLOOR((dec+90)/5) AS dec_bin,COUNT(*) AS n FROM quaia GROUP BY FLOOR(ra/5),FLOOR((dec+90)/5)','sample':'SELECT TOP 1000 source_id,ra,dec,redshift_quaia,redshift_quaia_err,phot_g_mean_mag FROM quaia ORDER BY source_id'},retrievedDate='2027-01-01 Asia/Taipei',rawSourceNote='BlackCAT page HTML retained privately as acceptance evidence; public output is extracted factual data, attribution and direct source links. Source author requests citation. FITS is MIT and Quaia CC BY 4.0.'))
    print(json.dumps(dict(counts=counts,evidence=ev,placed=placed,quaiaTotal=q['total'],bins=len(q['bins']),sample=len(q['sample']),gw=len(g['records'])),ensure_ascii=False))
if __name__=='__main__':main()
