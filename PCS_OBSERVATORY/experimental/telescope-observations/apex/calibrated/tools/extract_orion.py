"""Reproducible exact-pixel extraction from ESO Phase 3 CONCERTO Orion FITS.
Run: python extract_orion.py /path/ADP.2025-10-10T09:56:12.681.fits
Requires astropy and numpy. No science calibration or missing-value substitution.
"""
from pathlib import Path
import hashlib, json, sys
import numpy as np
from astropy.io import fits
from astropy.wcs import WCS

ROOT = Path(__file__).resolve().parents[1]
ID = "ADP.2025-10-10T09:56:12.681"
SHA = "4cd5fab944702f8571ac41e9a3db7b8f95a759077b0d75ab03e05d9d61dbfbb2"
POSITIONS = [(179,179),(150,179),(210,179),(179,150),(179,210),(90,90)]
def digest(path):
    with open(path, "rb") as f:
        return hashlib.file_digest(f,"sha256").hexdigest()
def vals(a):
    return [float(v) if np.isfinite(v) else None for v in a]
def stats(d,e):
    mask=np.isfinite(d); emask=np.isfinite(e)
    assert np.array_equal(mask,emask)
    assert not np.isinf(d).any() and not np.isinf(e).any()
    assert np.all(e[emask]>=0)
    return {"voxels":int(d.size),"finite":int(mask.sum()),"missing":int(np.isnan(d).sum()),
            "signal_min_K":float(np.nanmin(d)),"signal_max_K":float(np.nanmax(d)),
            "rmse_min_K":float(np.nanmin(e)),"rmse_max_K":float(np.nanmax(e)),
            "rmse_median_K":float(np.nanmedian(e))}
def extract(path):
    assert path.stat().st_size==106807680 and digest(path)==SHA
    with fits.open(path,memmap=True,checksum=True) as h, path.open("rb") as raw:
        h.verify("exception"); assert len(h)==3
        headers=[]
        for i,a in enumerate(h):
            assert a.verify_checksum()==1 and a.verify_datasum()==1
            fi=a.fileinfo(); raw.seek(fi["hdrLoc"]); b=raw.read(fi["datLoc"]-fi["hdrLoc"])
            fn=f"source/{ID}.HDU{i}.header.fits"
            (ROOT/fn).write_bytes(b)
            headers.append({"hdu":i,"path":fn,"offset":fi["hdrLoc"],"bytes":len(b),
                            "sha256":hashlib.sha256(b).hexdigest(),"checksum":a.header["CHECKSUM"],"datasum":a.header["DATASUM"]})
        primary=h[0].header
        assert primary["ARCFILE"]==ID+".fits"
        d,e=h["DATA_EXT"].data,h["STAT_EXT"].data
        dh,eh=h["DATA_EXT"].header,h["STAT_EXT"].header
        assert d.shape==e.shape==(103,360,360)
        assert dh["BUNIT"]==eh["BUNIT"]=="K" and eh["HDUCLAS3"]=="RMSE"
        assert dh["ERRDATA"]=="STAT_EXT" and eh["SCIDATA"]=="DATA_EXT"
        w,z=WCS(dh,preserve_units=True),WCS(eh,preserve_units=True)
        assert w.world_axis_units==["deg","deg","GHz"]
        assert w.world_axis_physical_types==["pos.eq.ra","pos.eq.dec","em.freq"]
        pix=np.array([[179,179,j] for j in range(d.shape[0])])
        world=w.all_pix2world(pix,0); f=world[:,2]
        assert np.allclose(world,z.all_pix2world(pix,0),atol=1e-10)
        assert np.allclose(w.all_world2pix(world,0),pix,atol=1e-7)
        assert np.allclose(np.diff(f),dh["CD3_3"],atol=1e-12)
        band=(f>=130)&(f<=310)
        assert band.sum()==60
        samples=[]
        for x,y in POSITIONS:
            pix=np.array([[x,y,j] for j in range(d.shape[0])])
            coords=w.all_pix2world(pix,0)
            assert np.allclose(coords,z.all_pix2world(pix,0),atol=1e-10)
            assert np.allclose(coords[:,:2],coords[0,:2],atol=1e-10)
            assert np.allclose(coords[:,2],f,atol=1e-10)
            assert np.allclose(w.all_world2pix(coords,0),pix,atol=1e-7)
            samples.append({"x":x,"y":y,"ra_deg":float(coords[0,0]),"dec_deg":float(coords[0,1]),
                            "signal_K":vals(d[:,y,x]),"rmse_K":vals(e[:,y,x])})
        out={"status":"PARTIAL_LOCAL_ONLY","product_id":ID,
             "source_url":"https://dataportal.eso.org/dataPortal/file/"+ID,
             "doi":"https://doi.org/10.18727/archive/103",
             "release_description":"https://www.eso.org/rm/api/v1/public/releaseDescriptions/239",
             "reference":"Désert et al. 2025, A&A, 701, A210",
             "license":"https://creativecommons.org/licenses/by/4.0/",
             "acknowledgement":"Based on data obtained from the ESO Science Archive Facility with DOI: https://doi.org/10.18727/archive/103",
             "source_bytes":path.stat().st_size,"source_sha256":SHA,"headers":headers,
             "source_program_fits":primary["PROG_ID"],"source_collection":"110.23NK",
             "date_obs":primary["DATE-OBS"],"shape_zyx":list(d.shape),
             "units":{"frequency":"GHz","signal":"K (brightness temperature)","rmse":"K"},
             "spectral_frame":dh["SPECSYS"],"sky_frame":dh["RADESYS"],
             "original_frequency_GHz":vals(f),"documented_band_GHz":[130,310],
             "in_documented_band":[bool(v) for v in band],
             "source_fluxerr_fraction":primary["FLUXERR"],
             "quality":{"all_channels":stats(d,e),"in_documented_band":stats(d[band],e[band]),
                        "outside_documented_band":stats(d[~band],e[~band]),
                        "note":"Finite values are not proof of physical validity. Extreme values also occur within the documented band; no automatic clipping, calibration or scientific quality claim. The displayed six positions are fixed sample pixels, not a representative sky survey."},
             "samples":samples}
    s=json.dumps(out,ensure_ascii=False,allow_nan=False,indent=2)+"\n"
    (ROOT/"data/orion.json").write_text(s,encoding="utf-8")
    (ROOT/"data/orion.js").write_text("window.PCS_APEX_ORION = "+s.rstrip()+";\n",encoding="utf-8")
    return out
if __name__=="__main__":
    d=extract(Path(sys.argv[1]))
    print(json.dumps({k:d[k] for k in ["product_id","source_bytes","source_sha256","shape_zyx","quality"]},indent=2))
