#!/usr/bin/env python3
"""Normalize official Planck PR3 TT/TE/EE numerical spectra for the browser."""
from __future__ import annotations
import hashlib,json
from pathlib import Path
import numpy as np

ROOT=Path(__file__).resolve().parents[2]
CACHE=ROOT/".planck-cache/raw"
OUT=ROOT/"assets/deep-space/planck/derived/cosmology"
FILES={kind:f"COM_PowerSpect_CMB-{kind}-full_R3.01.txt" for kind in ("TT","TE","EE")}

def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest()
def main():
  OUT.mkdir(parents=True,exist_ok=True);summary={"schemaVersion":"pcs-planck-spectra-v1","release":"PR3","spectra":{}}
  for kind,name in FILES.items():
    path=CACHE/name;data=np.loadtxt(path,comments="#")
    if data.ndim!=2 or data.shape[1]!=4: raise SystemExit(f"Unexpected spectrum columns: {name} {data.shape}")
    ell=data[:,0].astype(int)
    if not np.array_equal(ell,np.arange(ell[0],ell[-1]+1)): raise SystemExit(f"Non-contiguous multipoles: {name}")
    payload={"schemaVersion":"pcs-planck-spectrum-v1","spectrum":kind,"release":"PR3","quantity":"D_l = l(l+1)C_l / 2pi","columns":["l","Dl","minusDeltaDl","plusDeltaDl"],"sourceFilename":name,"sourceSha256":digest(path),"multipoleRange":[int(ell[0]),int(ell[-1])],"rowCount":len(data),"rows":data.tolist()}
    target=OUT/f"{kind.lower()}.json";target.write_text(json.dumps(payload,separators=(",",":"))+"\n")
    summary["spectra"][kind]={"file":target.name,"sourceFilename":name,"sourceSha256":payload["sourceSha256"],"multipoleRange":payload["multipoleRange"],"rowCount":payload["rowCount"],"quantity":payload["quantity"]}
  (OUT/"spectra.json").write_text(json.dumps(summary,separators=(",",":"))+"\n")
  print(json.dumps(summary,indent=2))
if __name__=="__main__": main()
