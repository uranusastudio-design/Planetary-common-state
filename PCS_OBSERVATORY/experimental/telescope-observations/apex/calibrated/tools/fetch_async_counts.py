import urllib.request as u, urllib.parse as p, urllib.error as e, time, pathlib,json,xml.etree.ElementTree as ET
root=pathlib.Path(__file__).parent
base='https://archive.eso.org/tap_obs/async'
where="facility_name='APEX-12m' AND obs_release_date < '2027-01-02' AND dataproduct_type IN ('spectrum','cube')"
q=f"SELECT dataproduct_type,obs_collection,COUNT(*) AS n FROM ivoa.ObsCore WHERE {where} GROUP BY dataproduct_type,obs_collection"
class NoRedirect(u.HTTPRedirectHandler):
 def redirect_request(self,*a,**kw): return None
opener=u.build_opener(NoRedirect())
def request(url,values=None,timeout=40):
 data=p.urlencode(values).encode() if values is not None else None
 req=u.Request(url,data=data,headers={'User-Agent':'PCS scientific archive validation/1.0'})
 try:
  with opener.open(req,timeout=timeout) as r:return r.status,dict(r.headers),r.read()
 except e.HTTPError as r:return r.code,dict(r.headers),r.read(10000)
try:
 status,head,b=request(base,{'REQUEST':'doQuery','LANG':'ADQL','FORMAT':'csv','QUERY':q,'MAXREC':'1500','PHASE':'RUN'})
 print('create',status,len(b),repr(b[:160]),flush=True)
 loc=next((v for k,v in head.items() if k.lower()=='location'),None)
 if status not in (200,201,303) or not loc:
  print('no confirmed job location',flush=True);raise SystemExit(2)
 job=p.urljoin(base+'/',loc)
 assert p.urlparse(job).hostname=='archive.eso.org' and '/tap_obs/async/' in job
 print('job id',job.rsplit('/',1)[-1],flush=True)
 for i in range(15):
  s,h,b=request(job+'/phase',timeout=25);print('phase',s,repr(b[:100]),flush=True)
  phase=b.decode(errors='replace').strip()
  if phase in ('ERROR','ABORTED'):break
  if phase=='PENDING':
   s,h,b=request(job+'/phase',{'PHASE':'RUN'});print('run',s,flush=True)
  if phase=='COMPLETED':
   s,h,b=request(job+'/results/result',timeout=60);print('result',s,len(b),repr(b[:150]),flush=True)
   if s==200:(root/'async-counts.csv').write_bytes(b)
   break
  time.sleep(4)
except Exception as ex: print('exception',repr(ex),flush=True)
