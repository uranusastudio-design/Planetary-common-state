"""Pack all six source columns, lossless to CSV decimal precision, one RA slice per chunk."""
import argparse,csv,collections,gzip,hashlib,json,pathlib,struct
from decimal import Decimal
ROW=struct.Struct('<Qiiiii')
def scaled(s):
    d=Decimal(s)*1000000
    assert d==d.to_integral_value()
    return int(d)
def main():
    p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('bins',type=pathlib.Path);p.add_argument('boundary',type=pathlib.Path);p.add_argument('output',type=pathlib.Path);a=p.parse_args()
    out=a.output;out.mkdir(parents=True,exist_ok=True)
    receipt=list(csv.DictReader(a.boundary.open()));assert len(receipt)==1
    h=receipt[0];assert h['source_id']=='631783848086521088' and h['ra']=='140.000000' and h['ra_bin']=='27' and h['dec_bin']=='21'
    exceptions={int(h['source_id']):(int(h['ra_bin']),int(h['dec_bin']))}
    lists=[[] for _ in range(72)]; counts=collections.Counter();seen=set();n=0; sample={}
    with a.source.open() as f:
        for r in csv.DictReader(f):
            i=int(r['source_id']);ra,dec,z,err,g=(scaled(r[k]) for k in ['ra','dec','redshift_quaia','redshift_quaia_err','phot_g_mean_mag'])
            assert 0<=i<2**64 and i not in seen and 0<=ra<360000000 and -90000000<=dec<90000000 and err>=0
            seen.add(i);b=exceptions.get(i,(ra//5000000,(dec+90000000)//5000000)); counts[b]+=1
            lists[b[0]].append((i,ra,dec,z,err,g));n+=1
    expected={(int(r['ra_bin']),int(r['dec_bin'])):int(r['n']) for r in csv.DictReader(a.bins.open())}
    assert n==1295502 and len(seen)==n and dict(counts)==expected
    shards=[]
    for idx,rows in enumerate(lists):
        rows.sort();raw=b''.join(ROW.pack(*r) for r in rows)
        # Check exact round-trip and all six fields.
        assert list(ROW.iter_unpack(raw))==rows
        payload=gzip.compress(raw,compresslevel=9,mtime=0)
        name=f'q-{idx:02d}.bin';(out/name).write_bytes(payload)
        assert gzip.decompress((out/name).read_bytes())==raw
        shards.append(dict(raBin=idx,file=name,count=len(rows),bytes=len(payload),sha256=hashlib.sha256(payload).hexdigest()))
    meta=dict(schema='pcs-quaia-packed-v1',recordBytes=ROW.size,layout='little-endian uint64 Gaia source_id; int32 RA, Dec, redshift, redshift error, G magnitude; each numeric field scaled by 1e6 exactly to downloaded CSV precision',coordinateFrame='ICRS 2016.0',recordCount=n,sourceSha256=hashlib.sha256(a.source.read_bytes()).hexdigest(),roundingBoundary={'sourceId':h['source_id'],'displayRaDeg':float(h['ra']),'decDeg':float(h['dec']),'serverRaBin':27,'serverDecBin':21,'note':'Official single-source query verifies bin membership prior to CSV rounding.'},shards=shards,binCrosscheckCount=len(counts),binCrosscheckMismatches=0)
    (out/'manifest.json').write_text(json.dumps(meta,indent=2)+'\n')
    print('records',n,'full fields',n*6,'shards',len(shards),'bytes',sum(r['bytes'] for r in shards),'max', max(r['bytes'] for r in shards))
if __name__=='__main__':main()
