#!/usr/bin/env python3
"""Extract a lightweight parameter table from the official Planck chain archive."""
from __future__ import annotations
import hashlib,json,zipfile
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2];CACHE=ROOT/".planck-cache/raw";OUT=ROOT/"assets/deep-space/planck/derived/cosmology"
ARCHIVE=CACHE/"COM_CosmoParams_base-plikHM-TTTEEE-lowl-lowE_R3.00.zip"
PREFIX="base/plikHM_TTTEEE_lowl_lowE_lensing/"
WANTED={"omegabh2","omegach2","theta","tau","logA","ns","H0*","omegal*","omegam*","sigma8*","A*"}

def main():
  with zipfile.ZipFile(ARCHIVE) as source:
    stats=source.read(PREFIX+"dist/base_plikHM_TTTEEE_lowl_lowE_lensing.margestats").decode()
    likelihoods=[line.split() for line in source.read(PREFIX+"base_plikHM_TTTEEE_lowl_lowE_lensing.likelihoods").decode().splitlines() if line.strip()]
  parameters=[]
  for line in stats.splitlines():
    parts=line.split()
    if not parts or parts[0] not in WANTED: continue
    parameters.append({"name":parts[0].rstrip("*"),"mean":float(parts[1]),"standardDeviation":float(parts[2]),"lower68":float(parts[3]),"upper68":float(parts[4]),"limitType68":parts[5],"label":" ".join(parts[12:])})
  digest=hashlib.sha256(ARCHIVE.read_bytes()).hexdigest()
  payload={"schemaVersion":"pcs-planck-parameters-v1","release":"PR3 / Planck 2018","model":"base-LambdaCDM","datasetCombination":"plikHM TTTEEE + lowl + lowE + lensing","likelihoods":[{"type":row[1],"name":row[2],"identifier":row[3]} for row in likelihoods],"centralEstimate":"posterior mean","uncertainty":"posterior standard deviation and 68% marginalized interval","sourceArchive":ARCHIVE.name,"sourceSha256":digest,"chainPath":PREFIX,"parameters":parameters}
  OUT.mkdir(parents=True,exist_ok=True);(OUT/"parameters.json").write_text(json.dumps(payload,separators=(",",":"))+"\n")
  print(json.dumps(payload,indent=2))
if __name__=="__main__":main()
