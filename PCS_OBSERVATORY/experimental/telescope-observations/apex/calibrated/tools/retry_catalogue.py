"""Resume source gate only. Do not promote any incomplete result to the site."""
from pathlib import Path
import argparse,csv,io,urllib.parse,urllib.request,hashlib,json
from collections import Counter
BASE="https://archive.eso.org/tap_obs/sync"
WHERE="facility_name='APEX-12m' AND obs_release_date < '2027-01-02' AND dataproduct_type IN ('spectrum','cube')"
COUNT=f"SELECT dataproduct_type,COUNT(*) AS n FROM ivoa.ObsCore WHERE {WHERE} GROUP BY dataproduct_type"
CAT=f"SELECT TOP 1500 obs_publisher_did,obs_id,obs_collection,dataproduct_type,calib_level,facility_name,instrument_name,target_name,s_ra,s_dec,s_fov,t_min,t_max,em_min,em_max,em_xel,em_res_power,access_estsize,obs_release_date,proposal_id,access_url FROM ivoa.ObsCore WHERE {WHERE} ORDER BY obs_publisher_did"
def get(query):
    url=BASE+'?'+urllib.parse.urlencode({'REQUEST':'doQuery','LANG':'ADQL','FORMAT':'csv','QUERY':query})
    with urllib.request.urlopen(url,timeout=75) as response:
        assert response.status==200
        b=response.read()
    rows=list(csv.DictReader(io.StringIO(b.decode("utf-8-sig"))))
    assert rows and not b.lstrip().startswith((b"<",b"{"))
    return b,rows
def main():
    p=argparse.ArgumentParser();p.add_argument("output",type=Path);a=p.parse_args()
    cb,counts=get(COUNT);b,rows=get(CAT)
    expected={r['dataproduct_type']:int(r['n']) for r in counts}
    actual=Counter(r['dataproduct_type'] for r in rows)
    assert actual==expected,(expected,actual)
    ids=[r["obs_publisher_did"] for r in rows]
    assert all(ids) and len(ids)==len(set(ids)) and len(rows)<1500
    a.output.mkdir(parents=True,exist_ok=True)
    for fn,blob,q in [('counts',cb,COUNT),('catalogue',b,CAT)]:
        (a.output/(fn+'.csv')).write_bytes(blob)
        (a.output/(fn+'.adql')).write_text(q+'\n')
    (a.output/"source-gate.json").write_text(json.dumps({"status":"INDEX_ONLY","count":expected,"prior_count_reference":{"cube":864,"spectrum":253},"sha256":hashlib.sha256(b).hexdigest(),"note":"The catalogue gate does not verify FITS data, rights, or deployment."},indent=2)+'\n')
if __name__=="__main__":main()
