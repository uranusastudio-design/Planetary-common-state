"""Verify stored checkpoint, optionally compare every exported sample against FITS."""
import hashlib,json,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
D=json.loads((ROOT/"data/orion.json").read_text())
class Check(unittest.TestCase):
 def test_source(self):
  self.assertEqual(D["status"],"PARTIAL_LOCAL_ONLY")
  self.assertEqual(D["source_bytes"],106807680)
  self.assertEqual(D["source_sha256"],"4cd5fab944702f8571ac41e9a3db7b8f95a759077b0d75ab03e05d9d61dbfbb2")
  self.assertEqual(D["shape_zyx"],[103,360,360])
 def test_headers(self):
  for h in D["headers"]:
   b=(ROOT/h["path"]).read_bytes()
   self.assertEqual(len(b),h["bytes"])
   self.assertEqual(hashlib.sha256(b).hexdigest(),h["sha256"])
   self.assertEqual(len(b)%2880,0)
   self.assertIn(b"CHECKSUM",b);self.assertIn(b"DATASUM",b)
 def test_band(self):
  f=D["original_frequency_GHz"];m=D["in_documented_band"]
  self.assertEqual(len(f),103);self.assertEqual(sum(m),60)
  self.assertEqual(m,[130<=v<=310 for v in f])
  for a,b in zip(f,f[1:]): self.assertAlmostEqual(b-a,2.99792458,places=7)
 def test_samples(self):
  self.assertEqual(len(D["samples"]),6)
  for i,s in enumerate(D["samples"]):
   self.assertEqual(len(s["signal_K"]),103)
   self.assertEqual(len(s["rmse_K"]),103)
   self.assertTrue(all((a is None)==(b is None) for a,b in zip(s["signal_K"],s["rmse_K"])))
   self.assertTrue(all(v is None or v>=0 for v in s["rmse_K"]))
   self.assertEqual(sum(a is not None and b for a,b in zip(s["signal_K"],D["in_documented_band"])),60 if i<5 else 0)
 def test_quality(self):
  q=D["quality"]
  for s in q.values():
   if isinstance(s,dict):self.assertEqual(s["finite"]+s["missing"],s["voxels"])
  for k in ["voxels","finite","missing"]:
   self.assertEqual(q["all_channels"][k],q["in_documented_band"][k]+q["outside_documented_band"][k])
 def test_js_identity(self):
  s=(ROOT/"data/orion.js").read_text()
  self.assertEqual(json.loads(s.removeprefix("window.PCS_APEX_ORION = ").strip().removesuffix(";")),D)
 def test_fits_exact(self):
  if not FITS: self.skipTest("original FITS not supplied")
  from astropy.io import fits
  from astropy.wcs import WCS
  import numpy as np
  with open(FITS,"rb") as raw: self.assertEqual(hashlib.file_digest(raw,"sha256").hexdigest(),D["source_sha256"])
  with fits.open(FITS,checksum=True) as h,open(FITS,"rb") as raw:
   for i,a in enumerate(h):
    self.assertEqual(a.verify_checksum(),1);self.assertEqual(a.verify_datasum(),1)
    fi=a.fileinfo();raw.seek(fi["hdrLoc"])
    self.assertEqual(raw.read(fi["datLoc"]-fi["hdrLoc"]),(ROOT/D["headers"][i]["path"]).read_bytes())
   w=WCS(h[1].header,preserve_units=True)
   for s in D["samples"]:
    x,y=s["x"],s["y"]; coords=w.all_pix2world([[x,y,j] for j in range(103)],0)
    self.assertTrue(np.allclose(coords[:,2],D["original_frequency_GHz"],rtol=0,atol=1e-10))
    self.assertAlmostEqual(coords[0,0],s["ra_deg"],places=10)
    self.assertAlmostEqual(coords[0,1],s["dec_deg"],places=10)
    for hdu,k in [(1,"signal_K"),(2,"rmse_K")]:
     self.assertEqual([float(v) if np.isfinite(v) else None for v in h[hdu].data[:,y,x]],s[k])
FITS=sys.argv.pop(1) if len(sys.argv)>1 else None
unittest.main()
