#!/usr/bin/env python3
"""Cache ESA-created Planck PR3 HiPS-derived numerical all-sky products.

The authoritative master remains ESA's HEALPix/HiPS product. CDS hosts the
public mirror and hips2fits service. PCS stores a deterministic Galactic CAR
intermediate and builds scalar HEALPix runtime chunks; no RGB is sampled.
"""
from __future__ import annotations
import hashlib,json,urllib.parse,urllib.request
from pathlib import Path
import healpy as hp
import numpy as np
from astropy.io import fits
from astropy.wcs import WCS

ROOT=Path(__file__).resolve().parents[2];CACHE=ROOT/".planck-cache/raw";OUT=ROOT/"assets/deep-space/planck/derived";CHUNK=4096
CHANNELS=[(30,"LFI",1024),(44,"LFI",1024),(70,"LFI",1024),(100,"HFI",2048),(143,"HFI",2048),(217,"HFI",2048),(353,"HFI",2048),(545,"HFI",2048),(857,"HFI",2048)]
# IAU Galactic -> ICRS/J2000 rotation (transpose of the standard ICRS -> Galactic matrix).
GALACTIC_TO_ICRS=np.array([[-0.0548755604,0.4941094279,-0.8676661490],[-0.8734370902,-0.4448296300,-0.1980763734],[-0.4838350155,0.7469822445,0.4559837762]])
def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()
def write(path,data): path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(data,separators=(",",":"))+"\n")
def hips_url(freq,instrument):
  if instrument=="HFI": return f"https://alasky.cds.unistra.fr/PLANCK/R3/HFI_SkyMap_{freq}_R3"
  return f"https://alasky.cds.unistra.fr/ESAC/ESAVO_P_PLANCK_{instrument}-{freq:03d}"
def cache_car(freq,instrument):
  target=CACHE/f"planck-pr3-{freq:03d}-hips2fits-1024x512.fits"
  if target.is_file(): return target
  query=urllib.parse.urlencode({"hips":hips_url(freq,instrument),"width":1024,"height":512,"fov":360,"projection":"CAR","coordsys":"galactic","format":"fits","ra":0,"dec":0})
  with urllib.request.urlopen("https://alasky.cds.unistra.fr/hips-image-services/hips2fits?"+query,timeout=180) as response: target.write_bytes(response.read())
  return target
def main():
  registry={"schemaVersion":"pcs-planck-frequency-registry-v1","release":"PR3","layers":[]}
  for freq,instrument,native_nside in CHANNELS:
    source=cache_car(freq,instrument)
    with fits.open(source,memmap=True) as archive: image=np.asarray(archive[0].data,dtype=np.float64);wcs=WCS(archive[0].header)
    nside=64;pixels=np.arange(hp.nside2npix(nside));lon,lat=hp.pix2ang(nside,pixels,nest=True,lonlat=True);x,y=wcs.world_to_pixel_values(lon,lat);xi=np.rint(x).astype(int);yi=np.rint(y).astype(int);valid=(xi>=0)&(xi<image.shape[1])&(yi>=0)&(yi<image.shape[0]);values=np.full(len(pixels),np.nan);values[valid]=image[yi[valid],xi[valid]];valid&=np.isfinite(values);vectors=np.asarray(hp.pix2vec(nside,pixels,nest=True)).T;vectors_icrs=vectors@GALACTIC_TO_ICRS.T
    layer_id=f"frequency-{freq:03d}-pr3-i_stokes";directory=OUT/layer_id/f"nside-{nside}";chunks=[]
    for start in range(0,len(values),CHUNK):
      stop=min(len(values),start+CHUNK);name=f"chunk-{start//CHUNK:04d}.json";write(directory/name,{"startPixel":start,"values":[float(np.float32(v)) if valid[i] else None for i,v in enumerate(values[start:stop],start)],"unitVectorsGalactic":np.float32(vectors[start:stop]).reshape(-1).tolist(),"unitVectorsIcrs":np.float32(vectors_icrs[start:stop]).reshape(-1).tolist()});chunks.append({"file":name,"startPixel":start,"count":stop-start})
    finite=values[valid];low,high=np.percentile(finite,(1,99));unit="K_CMB" if freq<=353 else "MJy/sr (IRAS convention)"
    layer={"schemaVersion":"pcs-planck-healpix-layer-v1","layerId":layer_id,"productId":f"frequency-{freq:03d}-pr3-hips","sourceFilename":source.name,"sourceSha256":sha(source),"authoritativeMaster":f"ESA Planck PR3 {instrument} {freq} GHz HEALPix frequency map","hipsSource":hips_url(freq,instrument),"release":"PR3","family":"frequency","instrument":instrument,"frequencyGHz":freq,"scientificStatus":"OBSERVED / CALIBRATED MAP PRODUCT","field":{"field":0,"name":"I_STOKES","unit":unit},"native":{"nside":native_nside,"ordering":"RING","coordinateSystem":"GALACTIC","pixelCount":12*native_nside*native_nside},"levels":[{"nside":nside,"ordering":"NESTED","npix":len(values),"nativeNside":native_nside,"aggregation":"CDS HiPS true-value FITS -> Galactic CAR -> nearest PCS HEALPix centre","validPixels":int(valid.sum()),"maskedPixels":int((~valid).sum()),"chunks":chunks}],"preview":{"displayStretch":{"kind":"1-99 percentile","min":float(low),"max":float(high)},"scienceLookup":"numerical HEALPix chunks only"}}
    write(OUT/layer_id/"layer.json",layer);registry["layers"].append({"layerId":layer_id,"frequencyGHz":freq,"instrument":instrument,"release":"PR3","unit":unit,"sourceSha256":layer["sourceSha256"]})
  write(OUT/"frequency-registry.json",registry);print(json.dumps(registry,indent=2))
if __name__=="__main__":main()
