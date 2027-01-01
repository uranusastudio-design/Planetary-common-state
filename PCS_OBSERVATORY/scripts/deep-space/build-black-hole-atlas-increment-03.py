"""Build only the independent X-ray companion to the PCS Black Hole Atlas.
Usage: python build-black-hole-atlas-increment-03.py SOURCE_DIR OUTPUT_DATA_DIR
Retains source strings verbatim (trim padding only), blank -> null. No inferred masses.
"""
import collections, hashlib, json, math, pathlib, re, sys
src, out = map(pathlib.Path, sys.argv[1:3])
out.mkdir(parents=True, exist_ok=True)
urls=json.loads((src/'urls.json').read_text())
def digest(b): return hashlib.sha256(b).hexdigest()
def dump(name,data):
    b=(json.dumps(data,ensure_ascii=False,allow_nan=False,separators=(',',':'))+'\n').encode()
    (out/name).write_bytes(b)
    return {'file':name,'sha256':digest(b),'bytes':len(b)}
def tsv(name,expected):
    text=(src/name).read_text()
    lines=[l.split('\t') for l in text.splitlines() if l and not l.startswith('#')]
    head=lines[0]; units=dict(zip(head,map(str.strip,lines[1])))
    assert len(head)==len(set(head)) and len(lines[3:])==expected
    assert all(len(l)==len(head) for l in lines[3:])
    rows=[dict(zip(head,(x.strip() or None for x in l))) for l in lines[3:]]
    return rows,units
def mrt(name,expected):
    lines=(src/name).read_text().splitlines()
    borders=[i for i,l in enumerate(lines) if re.fullmatch(r'-{50,}',l)]
    cols={}
    for l in lines[borders[1]+1:borders[2]]:
        m=re.match(r'^\s*(\d+)\s*-\s*(\d+)\s+\S+\s+(\S+)\s+(\S+)\s+',l)
        if m: cols[m[4]]=(int(m[1])-1,int(m[2]),m[3])
    assert len(cols)==170
    rows=[{k:l[a:b].strip() or None for k,(a,b,u) in cols.items()} for l in lines[borders[-1]+1:] if l.strip()]
    assert len(rows)==expected
    return rows,{k:u for k,(a,b,u) in cols.items()}
def validz(v):
    if v is None or v=='-':return None
    n=float(v)
    return n if math.isfinite(n) and n>=0 else None
def batch(key,name,rows,units,fields,idf,coord,zf,clf,source, expected, **extra):
    assert len(rows)==expected
    data=[]; ids=set()
    for r in rows:
        id=idf(r); assert id not in ids;ids.add(id)
        ra,dec=map(float,[r[coord[0]],r[coord[1]]])
        assert math.isfinite(ra) and math.isfinite(dec) and 0<=ra<360 and -90<=dec<=90
        data.append([id,ra,dec,validz(r[zf]),clf(r),*[r[k] for k in fields]])
    parts=[]
    for i,start in enumerate(range(0,len(data),5000)):
        part=data[start:start+5000]
        parts.append({**dump(f'{key}-{i:02d}.json',part),'rows':len(part)})
    return {'key':key,'title':source[0],'citation':source[1],'doi':source[2],
            'archive':urls[name],'inputSha256':digest((src/name).read_bytes()),'sourceRows':extra.pop('sourceRows',expected),
            'rows':len(rows),'coordFields':list(coord),'redshiftField':zf,
            'fields':[{'key':f,'sourceUnit':units[f]} for f in fields],
            'classes':dict(collections.Counter(r[4] for r in data)),
            'parts':parts,**extra}
a,u=tsv('efeds',22079)
assert len({r['ID-SRC'] for r in a})==22079 and {r['CTPClass'] for r in a}=={'2','3'}
e=batch('erosita','efeds',a,u,list(a[0]),lambda r:'eFEDS:'+r['ID-SRC'],('RAc','DEc'),'CTPz',lambda r:'catalogAGN',
    ('eROSITA eFEDS AGN','Liu et al. 2022, A&A 661 A5; CDS VizieR J/A+A/661/A5/table1','https://doi.org/10.1051/0004-6361/202141643'),22079,
    version='Published table 1; CDS table retrieval 2027-01-01 (not MPE V18.1)',rights='CC BY 4.0',counterpartClasses=dict(collections.Counter(r['CTPClass'] for r in a)),redshiftGrades=dict(collections.Counter(r['CTPzgrade'] for r in a)))
a,u=tsv('chandra',1135)
f='ObjID imag zph pr(zph) zph0 zph1 zbest r_zbest CXOMP ChaMPid OAA Xct e_Xct Exp nHgal nHintr nHup nHlo Gam Gam.up Gam.lo Fxb logLx logL2500 aox F20cm n_F20cm RL Cl Target RAJ2000 DEJ2000'.split()
c=batch('chandra','chandra',a,u,f,lambda r:'SDSS:'+r['ObjID'],('RAJ2000','DEJ2000'),'zbest',lambda r:'detectedQSO',
    ('Chandra ChaMP / SDSS quasars','Green et al. 2009, ApJ 690 644; CDS VizieR J/ApJ/690/644/table2; NASA HEASARC SDSSCXOQSO','https://doi.org/10.1088/0004-637X/690/1/644'),1135,
    version='Table 2: X-ray detected quasars',rights='Published factual data; NASA HEASARC data policy; cite Green et al. and CDS',redshiftReferences=dict(collections.Counter(r['r_zbest'] or 'photometric' for r in a)))
a,u=tsv('xmm',792)
f='SDSS XMMid z NHgal SNRX ExpTime OAA Cnet Cbkg RL BAL FsoftO FhardO FsoftR FhardR LsoftR LhardR aox Xfit Gam Gam.l Gam.u NH NH.l NH.u chi2 dof _RA _DE'.split()
x=batch('xmm','xmm',a,u,f,lambda r:'SDSS:'+r['SDSS'],('_RA','_DE'),'z',lambda r:'upperQSO' if r['Xfit']=='-1' else 'detectedQSO',
    ('XMM-Newton / SDSS DR5 quasars','Young et al. 2009, ApJS 183 17; corrected tables, ApJS 185 250; CDS VizieR J/ApJS/183/17/Xqso; NASA HEASARC SDSSXMMQSO','https://doi.org/10.1088/0067-0049/183/1/17'),792,
    version='Corrected combined table 1 and 2',rights='Scientific non-commercial use only; ESA and NASA acknowledgment; cite Young et al. and CDS',fitFlags=dict(collections.Counter(r['Xfit'] for r in a)),roundedSNR2=sum(float(r['SNRX'])>=2 for r in a),roundedSNR6=sum(float(r['SNRX'])>=6 for r in a))
a,u=mrt('nustar80-t11',1285)
assert len({r['ID'] for r in a})==1274 and sum(r['MainCAT']=='1' for r in a)==1274
eligible={'BL':'broad','BL?':'broadCandidate','BLC':'broadCandidate','NL':'narrow','NL?':'narrowCandidate','BL_Lac?':'blLacCandidate'}
counts=collections.Counter(r['ID'] for r in a if r['Class'] in eligible)
admitted=[dict(r,_row=str(i+1)) for i,r in enumerate(a) if r['Class'] in eligible]
f='ID NSS80 Serendip IDL17 RAdeg DEdeg SFlag HFlag FFlag gamma SdbFlux err-SdbFlux HdbFlux err-HdbFlux FdbFlux err-FdbFlux NWAY-RFlag MainCAT SpecCAT RAdeg-spec DEdeg-spec zspec zQuality Class Class-extra Cpart-RFlag L10-40keV CTFlag'.split()
n=batch('nustar','nustar80-t11',admitted,u,f,lambda r:'NSS80:'+r['ID']+':row'+r['_row'],('RAdeg','DEdeg'),'zspec',lambda r:eligible[r['Class']],
    ('NuSTAR NSS80','Greenwell et al. 2024, ApJS 273 20; primary catalogue table 11','https://doi.org/10.3847/1538-4365/ad4a71'),492,
    version='80-month primary catalogue revision2; class-filtered',rights='CC BY 4.0; attribute Greenwell et al. 2024, title, journal, DOI',sourceRows=1285,sourceUnique=1274,selectedUnique=len(counts),excludedRows=1285-492,rawClasses=dict(collections.Counter(r['Class'] for r in admitted)),
    sourceClassCounts=dict(collections.Counter(r['Class'] for r in a)),mainFlagRows=dict(collections.Counter(r['MainCAT'] for r in admitted)))
assert x['classes']=={'upperQSO':111,'detectedQSO':681} or x['classes']=={'detectedQSO':681,'upperQSO':111}
assert n['selectedUnique']==484
m={'schema':'pcs-xray-catalog-v1','date':'2027-01-01','frame':'J2000/FK5, source-specific coordinate types','catalogs':[e,c,x,n],'rowFormat':['id','raDeg','decDeg','sourceRedshift','evidence','...rawFields'],'notUniqueAcrossSources':True,'notConfirmedBHCounts':True}
dump('manifest.json',m)
for cat in m['catalogs']: print(cat['key'],cat['rows'],cat['classes'],cat['sourceRows'])
