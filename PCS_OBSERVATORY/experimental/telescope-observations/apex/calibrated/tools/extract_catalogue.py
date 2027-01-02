"""Validate the bounded ESO Phase 3 index + all spectra and 2 source cutouts.
Source FITS files are unmodified. No data values are recast to a different unit.
"""
import csv, json, hashlib, re
from pathlib import Path
from collections import Counter
import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from astropy.coordinates import SkyCoord
from astropy import units as u
ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'source'
DATA=ROOT/'data'
EXPECTED={('cube','110.23NK'):1,('cube','ALCOHOLS'):5,('cube','SEDIGISM'):858,('spectrum','ALLSMOG'):88,('spectrum','198.A-0708'):165}
LICENSE='https://creativecommons.org/licenses/by/4.0/'
RELEASES={
 'ALLSMOG':('103','Cicone et al. (2017), A&A, 604, A53; DOI 10.1051/0004-6361/201730605','ESO programme 192.A-0359'),
 '198.A-0708':('188','Koss et al. (2021), ApJS, 252, 29','ESO programmes E198.A-0708(A), C097.F-9705(A); individual archive programme IDs preserved'),
 'ALCOHOLS':('199','Stanke et al. (2022), A&A, 658, A178','ESO 094.C-0935(A) and Swedish programme 094.F-9343; DOI 10.18727/archive/80'),
 'SEDIGISM':('237','Schuller et al. (2021), MNRAS, 500, 3064','ESO programme 097.C-0349; DOI 10.18727/archive/102'),
 '110.23NK':('239','Désert et al. (2025), A&A, 701, A210','ESO archive DOI 10.18727/archive/103; exact FITS programme ID retained')}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def dump(p,obj):p.write_text(json.dumps(obj,ensure_ascii=False,allow_nan=False,separators=(',',':'))+'\n')
def arr(a):return [float(v) if np.isfinite(v) else None for v in np.asarray(a).flatten()]
def checks(h):
 h.verify('exception')
 rows=[]
 for a in h:
  assert a.verify_datasum()==1
  q=a.verify_checksum()
  assert q in (1,2)
  assert ('CHECKSUM' in a.header)==(q==1)
  rows.append({'hdu':a.name,'datasum':'PASS','checksum':'PASS' if q==1 else 'ABSENT'})
 return rows
def raw_id(row):
 ident=row['obs_publisher_did'].split('?')[-1]
 assert re.fullmatch(r'ADP\.\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}',ident)
 assert row['obs_publisher_did']=='ivo://eso.org/ID?'+ident
 assert row['facility_name']=='APEX-12m' and row['calib_level']=='2'
 assert row['obs_release_date']<'2027-01-02'
 assert row['access_url']=='https://archive.eso.org/datalink/links?ID='+row['obs_publisher_did']
 return ident
def main():
 rows=list(csv.DictReader((SOURCE/'eso-obscore.csv').open()))
 counts={(r['dataproduct_type'],r['obs_collection']):int(r['n']) for r in csv.DictReader((SOURCE/'eso-counts.csv').open())}
 assert counts==EXPECTED==Counter((r['dataproduct_type'],r['obs_collection']) for r in rows)
 ids={raw_id(r):r for r in rows};assert len(ids)==len(rows)==1117
 assert len(list((SOURCE/'spectra').glob('*.fits')))==253
 products={}; cat=[];stats=Counter();per={}
 for ident,row in ids.items():
  col=row['obs_collection'];typ=row['dataproduct_type']
  a=float(row['s_ra']) if row['s_ra'] else None;d=float(row['s_dec']) if row['s_dec'] else None
  assert a is None or 0<=a<360;assert d is None or -90<=d<=90
  cat.append({'id':ident,'collection':col,'type':typ,'target':row['target_name'],'ra':a,'dec':d,'programme':row['proposal_id'],'release':row['obs_release_date'],'kb':int(row['access_estsize']),'em_xel':int(row['em_xel']) if row['em_xel'] else None,'em_min_m':float(row['em_min']) if row['em_min'] else None,'em_max_m':float(row['em_max']) if row['em_max'] else None,'fov_deg':float(row['s_fov']) if row['s_fov'] else None,'source_url':row['access_url'],'data_url':'https://dataportal.eso.org/dataPortal/file/'+ident})
  if typ!='spectrum':continue
  p=SOURCE/'spectra'/(ident+'.fits')
  with fits.open(p) as h:
   c=checks(h);assert len(h)==2 and h[1].name=='SPECTRUM'
   ph=h[0].header;t=h[1];th=t.header
   assert ph['ARCFILE']==p.name and ph['PRODCATG']=='SCIENCE.SPECTRUM' and ph['TELESCOP']=='APEX-12m'
   assert ph['PROG_ID']==row['proposal_id'] and ph['SPECSYS']=='TOPOCENT'
   assert abs(float(ph['RA'])-a)<0.001 and abs(float(ph['DEC'])-d)<0.001
   expected_unit='mJy' if col=='ALLSMOG' else 'Jy'
   assert [(x.name,x.unit) for x in t.columns]==[('FREQ','GHz'),('FLUX',expected_unit),('ERR',expected_unit)]
   f=np.asarray(t.data['FREQ']).flatten().astype(float);s=np.asarray(t.data['FLUX']).flatten().astype(float);e=np.asarray(t.data['ERR']).flatten().astype(float)
   assert len(f)==len(s)==len(e)==int(th['NELEM'])==int(row['em_xel'])
   assert np.all(np.isfinite(f)) and np.all(f>0)
   assert np.all(np.diff(f)>0) or np.all(np.diff(f)<0)
   assert not np.isinf(s).any() and np.all(np.isfinite(e)) and np.all(e>0)
   diff=max(abs(299792458/float(row['em_max'])/1e9-f.min()),abs(299792458/float(row['em_min'])/1e9-f.max()))
   assert diff<0.001
   missing=int(np.isnan(s).sum())
   st=per.setdefault(col,{'products':0,'channels':0,'missing_flux':0,'datasum_pass':0,'checksum_absent':0,'max_endpoint_difference_GHz':0})
   st['products']+=1;st['channels']+=len(f);st['missing_flux']+=missing;st['datasum_pass']+=sum(x['datasum']=='PASS' for x in c);st['checksum_absent']+=sum(x['checksum']=='ABSENT' for x in c);st['max_endpoint_difference_GHz']=max(st['max_endpoint_difference_GHz'],diff)
   products[ident]={'id':ident,'collection':col,'source_file':'source/spectra/'+p.name,'sha256':sha(p),'bytes':p.stat().st_size,'checks':c,'target':ph['OBJECT'],'frame':ph['SPECSYS'],'radecsys':ph.get('RADESYS'),'flux_unit':expected_unit,'frequency_unit':'GHz','fluxcal':ph.get('FLUXCAL'),'fluxerr_percent':ph.get('FLUXERR'),'header_snr':ph.get('SNR'),'reference':ph.get('REFERENC'),'frequency':arr(f),'flux':arr(s),'error':arr(e),'missing_flux':missing}
 assert len(products)==253 and sum(v['channels'] for v in per.values())==21364 and sum(v['missing_flux'] for v in per.values())==1
 cutouts={}
 for col in ('SEDIGISM','ALCOHOLS'):
  p=SOURCE/'cutouts'/(col+'-cutout.fits');url=(SOURCE/'cutouts'/(col+'-cutout-url.txt')).read_text().strip()
  with fits.open(p) as h:
   c=checks(h);assert len(c)==3 and all(x['checksum']=='PASS' for x in c)
   ident=h[0].header['ARCFILE'].removesuffix('.fits');assert ids[ident]['obs_collection']==col
   d=h['DATA_EXT'].data;e=h['STAT_EXT'].data
   dh=h['DATA_EXT'].header;eh=h['STAT_EXT'].header
   assert d.shape==e.shape and d.ndim==3 and dh['BUNIT']==eh['BUNIT']=='K' and eh['HDUCLAS3']=='RMSE'
   assert dh['SPECSYS']=='LSRK' and dh['CTYPE3']=='VRAD'
   assert np.all(np.isfinite(d)) and np.all(np.isfinite(e)) and np.all(e>=0)
   w=WCS(dh,preserve_units=True);z=WCS(eh,preserve_units=True)
   x=d.shape[2]//2;y=d.shape[1]//2; pix=np.array([[x,y,j] for j in range(d.shape[0])])
   world=w.all_pix2world(pix,0);assert np.allclose(world,z.all_pix2world(pix,0),atol=1e-6)
   assert np.allclose(w.all_world2pix(world,0),pix,atol=1e-5)
   assert np.all(np.diff(world[:,2])>0) or np.all(np.diff(world[:,2])<0)
   cutouts[ident]={'collection':col,'source_url':url,'source_file':'source/cutouts/'+p.name,'sha256':sha(p),'bytes':p.stat().st_size,'checks':c,'shape_zyx':list(d.shape),'sample_xy':[x,y],'native_sky_axes':w.world_axis_physical_types[:2],'native_coordinate_deg':world[0,:2].tolist(),'axis_unit':'m/s','frame':'LSRK','flux_unit':'K','velocity':arr(world[:,2]),'flux':arr(d[:,y,x]),'error':arr(e[:,y,x]),'finite_voxels':int(np.isfinite(d).sum()),'note':'ESO SODA cutout, not the original complete cube. WCS library normalized legacy GLS projection; FITS untouched.'}
 manifest={'status':'SOURCE_VALIDATED_INDEX_AND_SPECTRA','source_cutoff_utc':'2027-01-02','count':len(cat),'count_by_collection':{k[1]:v for k,v in counts.items()},'cube_index_count':864,'spectrum_file_count':253,'cube_total_estimated_kB':sum(x['kb'] for x in cat if x['type']=='cube'),'spectrum_statistics':per,'index_sha256':sha(SOURCE/'eso-obscore.csv'),'count_sha256':sha(SOURCE/'eso-counts.csv'),'license':LICENSE,'releases':{k:{'description':'https://www.eso.org/rm/api/v1/public/releaseDescriptions/'+v[0],'reference':v[1],'attribution':v[2]} for k,v in RELEASES.items()},'cutout_count':len(cutouts),'full_cube_download_count':1,'cube_policy':'864 index entries; original full FITS links plus source SODA on-demand cutout. 2 representative cutouts + earlier complete Orion FITS. No full-cube archive mirror; no per-voxel validation of undownloaded cubes. MPIfR post-2022 access independently pending.'}
 for name,obj in [('catalogue',cat),('spectra',products),('cutouts',cutouts),('catalogue-manifest',manifest)]:
  dump(DATA/(name+'.json'),obj)
  (DATA/(name+'.js')).write_text('window.PCS_APEX_'+name.upper().replace('-','_')+'='+json.dumps(obj,ensure_ascii=False,allow_nan=False,separators=(',',':'))+';\n')
 print(json.dumps(manifest,indent=2))
if __name__=='__main__':main()
