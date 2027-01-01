#!/usr/bin/env python3
"""Build the separately versioned GWTC-6.0 / Swift-BAT / BASS DR2 extension.
Input: archived original GWOSC JSON+CSV, Swift dated ASCII+HTML, CDS VizieR table 9 TSV.
No network; independently compare source representations before admission.
"""
import argparse, csv, datetime as dt, hashlib, json, math, re
from collections import Counter
from pathlib import Path
from urllib.parse import urljoin
from lxml import html

GW='https://gwosc.org/eventapi/json/GWTC/'
GWCSV='https://gwosc.org/eventapi/csv/GWTC/'
GWDOC='https://gwosc.org/GWTC-6.0/'
BAT='https://swift.gsfc.nasa.gov/results/bs105mon/'
BATASCII='https://swift.gsfc.nasa.gov/bat_survey/bs105mon/data/BAT_105m_catalog_07jul2019.txt'
BASS='https://doi.org/10.3847/1538-4365/ac6c05'
CDS='https://doi.org/10.26093/cds/vizier.22610002'
BASSQUERY='https://vizier.idia.ac.za/viz-bin/asu-tsv?-source=J%2FApJS%2F261%2F2%2Ftable9&-out.all=1&-out.max=unlimited'
PARAMS=['mass_1_source','mass_2_source','network_matched_filter_snr','luminosity_distance','chi_eff','total_mass_source','chirp_mass_source','chirp_mass','redshift','far','p_astro','final_mass_source']
BAT_KEYS=['sourceNumber','batName','batRaDeg','batDecDeg','snr','counterpartName','otherName','counterpartRaDeg','counterpartDecDeg','flux','fluxLower','fluxUpper','contamination','photonIndex','photonIndexLower','photonIndexUpper','reducedChiSquare','redshift','logLuminosity','associationStrength','classCode','type']
AGN_CLASSES={40:'SWIFT_SEYFERT',50:'SWIFT_SEYFERT',60:'SWIFT_LINER',70:'SWIFT_AGN_UNTYPED',80:'SWIFT_BEAMED_AGN'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def numeric(v):return None if v in ('','?','--',None) else float(v)
def position(ra,dec):return isinstance(ra,(float,int)) and isinstance(dec,(float,int)) and math.isfinite(ra) and math.isfinite(dec) and 0<=ra<360 and -90<=dec<=90
def gps_to_utc(g):
    # GWTC begins 2015-09 after the 2015-06 leap second; next offset change
    # 2017-01-01 UTC = GPS 1167264018. No event at leap second itself.
    assert g>=1119744017 and g!=1167264017
    offset=18 if g>=1167264018 else 17
    return (dt.datetime(1980,1,6,tzinfo=dt.timezone.utc)+dt.timedelta(seconds=g-offset)).isoformat(timespec='milliseconds').replace('+00:00','Z')
def dump(p,obj):p.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n')
def angular_separation(ra,dec,ra2,dec2):
    a,b,c,d=map(math.radians,(ra,dec,ra2,dec2))
    return math.degrees(2*math.asin(min(1,math.sqrt(math.sin((b-d)/2)**2+math.cos(b)*math.cos(d)*math.sin((a-c)/2)**2))))*3600
def build(src,out):
    out.mkdir(parents=True,exist_ok=True)
    d=json.loads((src/'gw-api1').read_text())['events']; c={r['id']:r for r in csv.DictReader((src/'gw-csv').open())}
    assert len(d)==len(c)==492 and set(d)==set(c)
    checked=0
    for id,row in d.items():
        for key,v in c[id].items():
            if key=='id':continue
            x=row[key]
            assert (v=='' if x is None else float(v)==float(x) if isinstance(x,(int,float)) else v==str(x)),(id,key,v,x)
            checked+=1
    assert len({r['commonName'] for r in d.values()})==492
    assert Counter(r['catalog.shortName'] for r in d.values())['GWTC-6.0']==101
    gw=[]
    for id,r in sorted(d.items(),key=lambda kv:kv[1]['GPS']):
        ps={}
        for f in PARAMS:
            v,l,u,unit=(r[f],r[f+'_lower'],r[f+'_upper'],r[f+'_unit'])
            assert all(vv is None or isinstance(vv,(int,float)) and math.isfinite(vv) for vv in (v,l,u))
            ps[f]={'value':v,'lowerOffset':l,'upperOffset':u,'unit':unit}
        gw.append(dict(id='pcs-transient:gw:'+id.lower(),canonicalName=r['commonName'],version=r['version'],sourceType='GW_EVENT',sourceClass='GW_UNCLASSIFIED',confirmationStatus='GWTC_PUBLISHED_CANDIDATE',catalog=r['catalog.shortName'],gpsTime=r['GPS'],utcTime=gps_to_utc(r['GPS']),mass1Solar=r['mass_1_source'],mass2Solar=r['mass_2_source'],chirpMassSolar=r['chirp_mass_source'],totalMassSolar=r['total_mass_source'],finalMassSolar=r['final_mass_source'],luminosityDistanceMpc=r['luminosity_distance'],redshift=r['redshift'],networkSNR=r['network_matched_filter_snr'],far=r['far'],pAstro=r['p_astro'],pBBH=None,pBNS=None,pNSBH=None,pTerrestrial=None,skyArea50DegSq=None,skyArea90DegSq=None,skyMapUrl=None,positionPrecision='SKYPDF',sourceUrl=r['jsonurl'],referenceUrl=urljoin('https://gwosc.org/',r['reference']),sourceParameters=ps))
    assert all(r['pAstro'] is None or 0<=r['pAstro']<=1 for r in gw)
    counts=dict(Counter(r['catalog'] for r in gw))
    dump(out/'gw.json',dict(schema='pcs-gwtc-event-summary-v2',snapshotDate='2027-01-01',catalog='GWOSC cumulative GWTC through GWTC-6.0',recordCount=492,catalogCounts=counts,records=gw,sourceUrl=GW,csvSourceUrl=GWCSV,releaseUrl=GWDOC,license='CC BY 4.0',status='VERIFIED_CUMULATIVE_CATALOG_SNAPSHOT',limitations='Published compact-binary event candidates; not all are black holes. P_astro is not P_BBH. No source-class probabilities or sky localization data in this summary; do not plot point locations. The source CSV and JSON are compared field by field; raw asymmetric offsets are retained.',sourceSha256={'json':sha(src/'gw-api1'),'csv':sha(src/'gw-csv')},crosscheckedFields=checked))
    asci=[[x.strip() for x in l.split('|')] for l in (src/'bat-ascii').read_text().splitlines() if re.match(r'^\s*\d+\|',l)]
    h=html.parse(str(src/'bat-original'))
    hrows=[[y.text_content().strip() for y in x.xpath('./td')] for x in h.xpath('//table[@id="batsurvey"]//tbody/tr')]
    assert len(asci)==len(hrows)==1632 and all(len(r)==22 for r in asci)
    assert len({r[0] for r in asci})==1632
    hm={r[0]:r for r in hrows};mapping={0:0,1:1,2:2,3:3,4:4,5:5,6:7,7:8,8:9,10:13,12:16,13:17,14:18,15:19,16:20,17:21}
    diffs=[(a[0],hk,hm[a[0]][hk],a[ak]) for a in asci for hk,ak in mapping.items() if hm[a[0]][hk]!=a[ak]]
    assert diffs==[('837',6,'252.8456','252.8339'),('837',7,'-59.2345','-59.2348')],diffs
    # ASCII is the 2019-07-07 dated release linked by the source; keep alternate display coords.
    all_class_counts=dict(Counter(int(r[20]) for r in asci))
    bat=[]
    for v in asci:
        raw=dict(zip(BAT_KEYS,v)); cls=int(v[20])
        if cls not in AGN_CLASSES:continue
        r={'id':'swift-bat105:'+v[0],'name':v[5],'sourceId':v[0],'batName':v[1],'category':'SWIFT_BAT_AGN','evidence':'SWIFT_AGN_CANDIDATE' if 'candidate' in v[21].lower() else AGN_CLASSES[cls],'raDeg':numeric(v[7]),'decDeg':numeric(v[8]),'batRaDeg':numeric(v[2]),'batDecDeg':numeric(v[3]),'coordinateFrame':'FK5 / J2000 as published','coordinateMeaning':'Published counterpart direction, not resolved BH position','sourceTypeLabel':v[21],'classCode':cls,'redshift':numeric(v[17]),'snr':numeric(v[4]),'flux14to195':numeric(v[9]),'fluxLower90':numeric(v[10]),'fluxUpper90':numeric(v[11]),'photonIndex':numeric(v[13]),'photonIndexLower90':numeric(v[14]),'photonIndexUpper90':numeric(v[15]),'reducedChiSquare':numeric(v[16]),'logLuminosity14to195':numeric(v[18]),'sourceUrl':urljoin(BAT,v[0]),'raw':raw}
        assert position(r['raDeg'],r['decDeg']) and position(r['batRaDeg'],r['batDecDeg'])
        if not (r['photonIndexLower90'] is not None and r['photonIndexUpper90'] is not None and r['photonIndexLower90']<=r['photonIndex']<=r['photonIndexUpper90']):
            r['photonIndexIntervalStatus']='SOURCE_INTERVAL_INVALID'
            r['photonIndexLower90']=None
            r['photonIndexUpper90']=None
        else:r['photonIndexIntervalStatus']='SOURCE_INTERVAL_CONTAINS_VALUE'
        assert r['fluxLower90']<=r['flux14to195']<=r['fluxUpper90']
        if v[0]=='837':r['alternateWebCoordinates']={'raDeg':252.8456,'decDeg':-59.2345,'note':'Website display differs; dated 2019-07-07 ASCII is the selected source.'}
        bat.append(r)
    assert len(bat)==1105 and len({r['id'] for r in bat})==1105 and sum(r['evidence']=='SWIFT_AGN_CANDIDATE' for r in bat)==10
    assert sum(r['classCode']!=80 for r in bat)==947
    assert sum(r['photonIndexIntervalStatus']=='SOURCE_INTERVAL_INVALID' for r in bat)==11
    dump(out/'swift-bat105-agn.json',dict(schema='pcs-swift-bat105-agn-v1',snapshotDate='2027-01-01',catalog='Swift/BAT 105-month',sourceCatalogCount=1632,recordCount=1105,excludedNonAGNOrUnknown=527,classCounts=all_class_counts,sourceUrl=BAT,asciiSourceUrl=BATASCII,sourceSha256={'ascii':sha(src/'bat-ascii'),'html':sha(src/'bat-original')},publication='Oh et al. 2018, ApJS 235, 4',rights='NASA scientific data policy; cite NASA/Swift BAT survey and Oh et al. 2018; no raw HTML redistributed',rightsUrl='https://science.data.nasa.gov/about/license',coordinateFrame='FK5 J2000 as published',sourceNotes='Dated ASCII data, 2019-07-07. AGN classes 40/50/60/70/80 only; ten explicitly candidate rows. 527 other classes excluded. Flux 14–195 keV in 10^-12 erg cm^-2 s^-1; errors are 90% bounds. 11 photon-index intervals excluding their point values are null in the normalized interval, original values retained in raw. HTML/ASCII differing counterpart coordinates for ID 837 retained. Not masses or individually confirmed black holes.',records=bat))
    lines=[l.rstrip('\n') for l in (src/'bass-viz-idia').open() if not l.startswith('#') and l.strip()]
    b=[{k:v.strip() for k,v in r.items()} for r in csv.DictReader([lines[0],*lines[3:]],delimiter='\t')]
    assert len(b)==858 and len({(r['ID'],r['m_ID']) for r in b})==858
    assert all(len(r)==21 and None not in r for r in b)
    # Exact name links only, not physical identity or merged objects.
    byname={r['batName'].replace('SWIFT','').replace(' ',''):r for r in bat}
    bass=[]
    for v in b:
        ident=v['ID']+v['m_ID']; r={'id':'bass-dr2:'+ident,'name':v['CName'],'sourceId':ident,'batName':v['SWIFT'],'category':'BASS_DR2_AGN','evidence':'BASS_AGN_MASS_ESTIMATE' if v['logMBH'] else 'BASS_AGN_NO_MASS','raDeg':numeric(v['RAJ2000']),'decDeg':numeric(v['DEJ2000']),'coordinateFrame':'FK5 / J2000 as published','coordinateMeaning':'Optical counterpart direction; not resolved BH location','sourceTypeLabel':v['Type'],'redshift':numeric(v['z']),'redshiftMethod':v['ztype'] or None,'distanceMpcSource':numeric(v['Dist']),'log10MassSolar':numeric(v['logMBH']),'method':v['Method'] or None,'logBolometricLuminosity':numeric(v['logLbol']),'logEddingtonRatio':numeric(v['logEdd']),'spectroscopyCount':int(v['Nobs']),'sourceUrl':CDS,'publicationUrl':BASS,'raw':{k:v[k] for k in ['ID','m_ID','CName','RAJ2000','DEJ2000','Type','n_z','z','ztype','Dist','logMBH','Method','logLbol','logEdd','DR1','Nobs','SWIFT']}}
        assert position(r['raDeg'],r['decDeg'])
        # VizieR adds the SWIFT column and component flags; retain only this factual cross-ID.
        if v['SWIFT'] in byname:
            match=byname[v['SWIFT']]
            r['sameSwiftDesignation']={'sourceRecordId':match['id'],'angularSeparationArcsec':round(angular_separation(r['raDeg'],r['decDeg'],match['raDeg'],match['decDeg']),6),'note':'Exact Swift designation match only; not a physical deduplication.'}
        bass.append(r)
    assert sum(r['log10MassSolar'] is not None for r in bass)==790 and sum(r['redshift'] is not None for r in bass)==857
    assert sum('sameSwiftDesignation' in r for r in bass)==836
    dump(out/'bass-dr2-agn.json',dict(schema='pcs-bass-dr2-agn-v1',snapshotDate='2027-01-01',catalog='BASS DR2 Table 9 (CDS VizieR)',recordCount=858,massEstimateCount=790,redshiftCount=857,designationLinkCount=836,sourceUrl=CDS,publicationUrl=BASS,queryUrl=BASSQUERY,sourceSha256=sha(src/'bass-viz-idia'),publication='Koss et al. 2022, ApJS 261, 2',rights='Original paper and published Table 9: CC BY 4.0; cite Koss et al. and CDS VizieR (10.26093/cds/vizier.22610002). Derived factual fields, not raw mirror TSV; CDS rights URI recorded separately.',rightsUrl='https://creativecommons.org/licenses/by/4.0/',mirrorRightsUrl='https://cds.unistra.fr/vizier-org/licences_vizier.html',coordinateFrame='FK5 J2000 as published',sourceNotes='858 rows; 790 nonblank mass estimates in actual accessed table (not the paper abstract summary of 780); black-hole mass is log10(M/M_sun), source method retained; no mass errors in Table 9. Distance is source-provided Mpc, not a reconstructed 3D coordinate. Exact Swift labels linked without merging objects.',records=bass))
    dump(out/'increment-02-receipt.json',dict(snapshotDate='2027-01-01',sourceCommits={'previousRelease':'574c23be7b1ef4864859f589a68213151bee7797'},gw={'rows':len(gw),'jsonCsvFieldsCompared':checked,'newGWTC6':101,'releaseCounts':counts,'sourceSha256':{'json':sha(src/'gw-api1'),'csv':sha(src/'gw-csv')}},swift={'sourceRows':1632,'agnRows':1105,'excludedRows':527,'classCounts':all_class_counts,'candidateRows':10,'invalidPhotonIndexIntervalRows':11,'htmlAsciiComparedColumns':len(mapping),'differences':diffs,'selectedSource':'Dated 2019-07-07 ASCII','sha256':{'ascii':sha(src/'bat-ascii'),'html':sha(src/'bat-original')}},bass={'rows':858,'massNonNull':790,'redshiftNonNull':857,'exactSwiftDesignationLinks':836,'sourceSha256':sha(src/'bass-viz-idia')},status='Verified source data; source records overlap and are not a census of distinct black holes.'))
    print('PASS GW',len(gw),'fields',checked,'BAT',len(bat),'BASS',len(bass))
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('source',type=Path);ap.add_argument('out',type=Path);a=ap.parse_args();build(a.source,a.out)
