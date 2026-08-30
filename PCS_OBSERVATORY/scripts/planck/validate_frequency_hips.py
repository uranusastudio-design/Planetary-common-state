#!/usr/bin/env python3
"""Validate PCS numerical chunks against the cached HiPS-derived FITS fields."""
from __future__ import annotations
import json
from pathlib import Path
import healpy as hp
import numpy as np
from astropy.io import fits
from astropy.wcs import WCS

ROOT=Path(__file__).resolve().parents[2];CACHE=ROOT/".planck-cache/raw";DERIVED=ROOT/"assets/deep-space/planck/derived";REPORT=DERIVED/"frequency-validation.json"
CHANNELS=(30,44,70,100,143,217,353,545,857)
def source(freq): return CACHE/f"planck-pr3-{freq:03d}-hips2fits-1024x512.fits"
def sample_image(freq,lon,lat):
  with fits.open(source(freq),memmap=True) as archive: image=np.asarray(archive[0].data);x,y=WCS(archive[0].header).world_to_pixel_values(lon,lat)
  return float(image[int(round(float(np.asarray(y)))),int(round(float(np.asarray(x))))])
def main():
  rng=np.random.default_rng(20180830);results=[]
  for freq in CHANNELS:
    directory=DERIVED/f"frequency-{freq:03d}-pr3-i_stokes";layer=json.loads((directory/"layer.json").read_text());level=layer["levels"][0];values=[]
    for chunk in level["chunks"]: values.extend(json.loads((directory/f"nside-{level['nside']}"/chunk["file"]).read_text())["values"])
    ids=np.sort(rng.choice(len(values),size=50,replace=False));residuals=[]
    for pixel in ids:
      lon,lat=hp.pix2ang(level["nside"],pixel,nest=True,lonlat=True);expected=sample_image(freq,lon,lat);actual=values[pixel]
      if actual is not None and np.isfinite(expected): residuals.append(abs(actual-expected))
    results.append({"frequencyGHz":freq,"deterministicPixelCount":len(ids),"compared":len(residuals),"maxAbsoluteResidual":max(residuals,default=None),"meanAbsoluteResidual":float(np.mean(residuals)) if residuals else None,"units":layer["field"]["unit"]})
  landmarks={name:{"lDeg":lon,"bDeg":lat,"value353GHz":sample_image(353,lon,lat)} for name,lon,lat in [("Galactic centre",0,0),("north Galactic pole",0,90),("south Galactic pole",0,-90),("LMC",280.47,-32.89),("SMC",302.8,-44.3)]}
  payload={"schemaVersion":"pcs-planck-frequency-validation-v1","method":"50 deterministic HEALPix Nside 64 pixels per channel compared to the cached numerical Galactic CAR FITS derivative","results":results,"orientationLandmarks":landmarks,"orientationStatus":"Known Galactic coordinates sample finite source values; visual handedness remains a human screenshot gate."};REPORT.write_text(json.dumps(payload,indent=2)+"\n");print(json.dumps(payload,indent=2))
if __name__=="__main__":main()
