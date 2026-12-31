"""Normalize only the three pinned ESO VLT/MUSE public ObsCore responses."""
import csv
import hashlib
import json
import math
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DIR = ROOT / "assets/deep-space/vlt-muse"
RAW = DIR / "raw"
RECEIPT = json.loads((RAW / "source-receipt.json").read_text())
def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
def require(condition, message):
    if not condition:
        raise ValueError(message)
def parse_date(s):
    return datetime.fromisoformat(s.replace("Z", "+00:00"))
def optional_text(v):
    return v if v.strip() else None
def number(s):
    if not s.strip():
        return None
    n = float(s)
    require(math.isfinite(n), "non-finite numeric metadata")
    return n

require(RECEIPT["schema"] == "pcs-vlt-muse-source-receipt-v1" and RECEIPT["schemaHttpStatus"] == 200, "source receipt")
require(RECEIPT["endpoint"] == "https://archive.eso.org/tap_obs/sync", "source endpoint")
require(RECEIPT["license"] == "https://creativecommons.org/licenses/by/4.0/", "license")
expected_files = {"schema.csv", "schema.adql", *[f"{q}.{ext}" for q in ("latest", "m87", "ngc253") for ext in ("csv", "adql")]}
require(set(RECEIPT["sha256"]) == expected_files, "source file set")
for name, expected in RECEIPT["sha256"].items():
    require(sha(RAW / name) == expected, "source hash mismatch: "+name)
with (RAW / "schema.csv").open(newline="") as f:
    units = {r["column_name"]: r["unit"] for r in csv.DictReader(f)}
for name, u in {"s_ra":"deg", "s_dec":"deg", "s_fov":"deg", "t_min":"d", "t_max":"d", "t_exptime":"s", "em_min":"m", "em_max":"m", "access_estsize":"kbyte"}.items():
    require(units[name] == u, "unit mismatch: "+name)
fields = "dp_id,obs_publisher_did,obs_id,target_name,facility_name,instrument_name,obs_collection,calib_level,dataproduct_type,obs_release_date,s_ra,s_dec,s_fov,t_min,t_max,t_exptime,em_min,em_max,em_res_power,bib_reference,access_estsize,obs_title".split(",")
query_keys = ("latest", "m87", "ngc253")
cutoff = parse_date(RECEIPT["cutoffUtc"])
require([q["key"] for q in RECEIPT["queries"]] == list(query_keys), "wrong source query keys")
records, queries, ids = [], [], set()
for q in RECEIPT["queries"]:
    key = q["key"]
    path = RAW / (key+".csv")
    require(q["httpStatus"] == 200 and path.stat().st_size == q["bytes"], "source receipt disagreement")
    query = (RAW / (key+".adql")).read_text().strip()
    for literal in ("facility_name='ESO-VLT-U4'", "instrument_name='MUSE'", "obs_collection='MUSE'", "dataproduct_type='cube'", "calib_level=2", "obs_release_date < '"+RECEIPT["cutoffUtc"].removesuffix("Z")+"'", "ORDER BY obs_release_date DESC,dp_id"):
        require(literal in query, "unbounded or wrong query")
    with path.open(newline="") as f:
        reader = csv.DictReader(f)
        require(reader.fieldnames == fields, "source fields changed")
        rows = list(reader)
    require(0 < len(rows) <= q["rowLimit"], "invalid bounded response")
    prior = None
    for r in rows:
        require(None not in r and all(v is not None for v in r.values()), "malformed row")
        pid = r["dp_id"]; release = parse_date(r["obs_release_date"])
        require(pid.startswith("ADP.") and pid not in ids and r["obs_publisher_did"] == "ivo://eso.org/ID?"+pid, "product identity")
        require(r["obs_id"] and r["target_name"].strip(), "missing observation/target label")
        require(r["facility_name"]=="ESO-VLT-U4" and r["instrument_name"]=="MUSE" and r["obs_collection"]=="MUSE" and r["calib_level"]=="2" and r["dataproduct_type"]=="cube", "wrong collection")
        require(release < cutoff, "not released before query cutoff")
        if prior:
            require(release <= prior[0] and (release != prior[0] or pid >= prior[1]), "query order")
        prior = (release, pid)
        permitted = {"m87":{"M87","M 87","NGC4486","NGC 4486"}, "ngc253":{"NGC253","NGC 253"}}
        if key in permitted:
            require(r["target_name"] in permitted[key], "query target mismatch")
        vals = {k:number(r[k]) for k in ("s_ra","s_dec","s_fov","t_min","t_max","t_exptime","em_min","em_max","em_res_power","access_estsize")}
        ra,dec = vals["s_ra"],vals["s_dec"]
        require(ra is not None and dec is not None and 0<=ra<360 and -90<=dec<=90,"invalid angular coordinates")
        require(vals["s_fov"] is None or 0<=vals["s_fov"]<=360, "invalid field")
        require(vals["t_min"] is not None and vals["t_max"] is not None and vals["t_min"]<=vals["t_max"], "invalid time")
        require(vals["t_exptime"] is None or vals["t_exptime"]>=0,"negative integration")
        require(vals["em_min"] is not None and vals["em_max"] is not None and 0<vals["em_min"]<=vals["em_max"],"invalid wavelength")
        require(vals["em_res_power"] is None or vals["em_res_power"]>0,"invalid resolving power")
        require(vals["access_estsize"] is None or vals["access_estsize"]>=0,"invalid estimate")
        ids.add(pid)
        records.append(dict(productId=pid,publisherId=r["obs_publisher_did"],observationId=r["obs_id"],targetName=r["target_name"],facility=r["facility_name"],instrument=r["instrument_name"],collection=r["obs_collection"],calibrationLevel=2,productType="cube",releaseUtc=r["obs_release_date"],queryKey=key,skyLabel=r["target_name"].startswith("SKY_for_"),raDeg=ra,decDeg=dec,fieldOfViewDeg=vals["s_fov"],startMjd=vals["t_min"],endMjd=vals["t_max"],integrationSecondsPerPixel=vals["t_exptime"],wavelengthMinM=vals["em_min"],wavelengthMaxM=vals["em_max"],spectralResolvingPower=vals["em_res_power"],estimatedFileSizeKbyte=vals["access_estsize"],bibliographicReference=optional_text(r["bib_reference"]),title=optional_text(r["obs_title"])))
    queries.append(dict(key=key,query=query,limit=q["rowLimit"],rowCount=len(rows),rawFile="raw/"+path.name,rawSha256=sha(path),queryFile="raw/"+key+".adql",querySha256=sha(RAW/(key+".adql"))))
latest = max(parse_date(r["releaseUtc"]) for r in records)
out=dict(schema="pcs-vlt-muse-public-obscore-v1",dataKind="PUBLIC_ARCHIVE_METADATA",source="ESO Science Archive Facility",endpoint=RECEIPT["endpoint"],license=RECEIPT["license"],policy=RECEIPT["policy"],retrievedOn=RECEIPT["retrievedOn"],cutoffUtc=RECEIPT["cutoffUtc"],latestReleaseUtc=latest.isoformat().replace("+00:00","Z"),credit="ESO Science Archive Facility; ESO VLT UT4 / MUSE; adapted from public ObsCore metadata, CC BY 4.0. Original data files not downloaded.",sourceReceiptFile="raw/source-receipt.json",sourceReceiptSha256=sha(RAW/"source-receipt.json"),schemaFile="raw/schema.csv",schemaSha256=sha(RAW/"schema.csv"),scope="Three bounded queries; latest released MUSE products plus exact M87 and NGC 253 target-name queries. Product rows are not unique astrophysical objects, spectra, fluxes, or 3D positions. SKY_for_ labels are counted separately based on source naming only.",coordinateFrame="FK5/J2000 archive pointing; degrees; not an exact physical position.",wavelengthSemantics="Vacuum wavelength range in meters from ESO ObsCore, not samples of a spectrum or measured flux.",timeSemantics="Archive t_min/t_max MJD days; t_exptime total integration per pixel in seconds; no inferred time scale.",queries=queries,productCount=len(records),distinctObservationIdCount=len({r["observationId"] for r in records}),distinctTargetLabelCount=len({r["targetName"] for r in records}),skyLabelProductCount=sum(r["skyLabel"] for r in records),records=records)
(DIR/"vlt-muse-public-obscore-2026-12-31.json").write_text(json.dumps(out,indent=2,ensure_ascii=False)+"\n")
print(f'{out["productCount"]} product rows; {out["distinctObservationIdCount"]} obs IDs; {out["distinctTargetLabelCount"]} target labels; {out["skyLabelProductCount"]} SKY_for_ rows')
