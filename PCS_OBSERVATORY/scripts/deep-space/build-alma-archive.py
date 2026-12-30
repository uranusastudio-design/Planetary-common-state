#!/usr/bin/env python3
"""Build a bounded ALMA public archive metadata snapshot, never a flux catalog."""
import csv
import hashlib
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2] / "assets/deep-space/alma-archive"
RAW = ROOT / "raw"
FIELDS = ("obs_publisher_did", "obs_id", "member_ous_uid", "target_name",
          "s_ra", "s_dec", "scan_intent", "data_rights", "band_list",
          "t_min", "t_max", "t_exptime", "s_fov", "frequency_support")
SOURCES = (("hl-tau", "HL Tau"), ("m87", "M87"), ("ngc-253", "NGC 253"),
           ("sgr-a", "Sgr A*"))

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def required(ok, message):
    if not ok:
        raise ValueError(message)

def number(row, field):
    raw = row[field]
    if not raw:
        return None
    n = float(raw)
    required(math.isfinite(n), field)
    return n

def build():
    records, queries, seen = [], [], set()
    for stem, target in SOURCES:
        path = RAW / f"{stem}.csv"
        adql = RAW / f"{stem}.adql"
        expected_query = ("SELECT TOP 6 " + ",".join(FIELDS) +
            " FROM ivoa.obscore WHERE data_rights='Public' AND scan_intent='TARGET'"
            f" AND target_name='{target}' ORDER BY obs_id,t_min")
        required(adql.read_text().strip() == expected_query, "query provenance")
        with path.open(newline="", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            required(tuple(reader.fieldnames or ()) == FIELDS, "unexpected CSV columns")
            rows = list(reader)
        required(len(rows) <= 6, "bounded query")
        queries.append({"targetName": target, "query": expected_query, "rowCount": len(rows),
                        "rawFile": f"raw/{path.name}", "rawSha256": sha(path),
                        "queryFile": f"raw/{adql.name}", "querySha256": sha(adql)})
        for row in rows:
            required(row["target_name"] == target and row["data_rights"] == "Public"
                     and row["scan_intent"] == "TARGET", "non-public or non-target row")
            required(row["obs_id"] and row["obs_id"] not in seen and
                     row["member_ous_uid"] and row["obs_publisher_did"], "invalid product identity")
            seen.add(row["obs_id"])
            ra, dec = number(row, "s_ra"), number(row, "s_dec")
            start, end = number(row, "t_min"), number(row, "t_max")
            exposure, fov = number(row, "t_exptime"), number(row, "s_fov")
            required(ra is not None and 0 <= ra < 360 and dec is not None and -90 <= dec <= 90,
                     "coordinate bounds")
            required(start is None or end is None or start <= end, "time order")
            required(exposure is None or exposure >= 0, "exposure")
            required(fov is None or 0 <= fov <= 360, "field of view")
            records.append({"productId": row["obs_id"], "publisherId": row["obs_publisher_did"],
                "memberOusUid": row["member_ous_uid"], "targetName": target,
                "raDeg": ra, "decDeg": dec, "startMjd": start, "endMjd": end,
                "exposureSeconds": exposure, "fieldOfViewDeg": fov,
                "bandList": row["band_list"] or None, "frequencySupport": row["frequency_support"] or None,
                "rights": row["data_rights"], "scanIntent": row["scan_intent"]})
    required(records, "empty sample")
    return {"schema": "pcs-alma-archive-metadata-v1", "dataKind": "PUBLIC_ARCHIVE_METADATA",
        "retrievedOn": "2026-12-30", "facility": "ALMA, Chajnantor, Chile",
        "archiveUrl": "https://almascience.eso.org/aq/",
        "tapEndpoint": "https://almascience.eso.org/tap/sync",
        "metadataPolicy": "https://almascience.hq.eso.org/documents-and-tools/cycle13/science-archive-manual",
        "acknowledgementUrl": "https://help.almascience.org/kb/articles/what-is-the-appropriate-acknowledgement-to-use-in-our-publication",
        "schemaFile": "raw/tap-schema.csv", "schemaSha256": sha(RAW / "tap-schema.csv"),
        "scope": "Bounded exact-target TOP 6 sample, ordered by obs_id and t_min; not a complete or latest archive census. Multiple spectral windows can share an observation and pointing. Zero rows do not prove no observations exist.",
        "coordinateSemantics": "Archive central RA/Dec in degrees; visualized only as angular pointings, not distance or 3D position.",
        "frequencySemantics": "Original frequency_support instrument configuration, including noise estimates; not measured source flux.",
        "queries": queries, "productCount": len(records),
        "targetCount": len({r["targetName"] for r in records}),
        "memberOusCount": len({r["memberOusUid"] for r in records}),
        "records": records}

if __name__ == "__main__":
    output = ROOT / "alma-archive-public-target-sample-2026-12-30.json"
    output.write_text(json.dumps(build(), indent=2, ensure_ascii=False, allow_nan=False) + "\n")
    print(output.name)
