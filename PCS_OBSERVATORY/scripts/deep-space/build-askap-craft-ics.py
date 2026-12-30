#!/usr/bin/env python3
"""Normalize the transcribed, versioned CC BY 4.0 subset of Shannon+2025 A1/A2."""
from pathlib import Path
from datetime import datetime, timezone
import csv, hashlib, json, re
from decimal import Decimal

ROOT = Path(__file__).resolve().parents[2]
DIRECTORY = ROOT / "assets/deep-space/compact-transient"
RAW = DIRECTORY / "raw/askap-craft-ics-2025-subset.tsv"
DEST = DIRECTORY / "frb-askap-craft-ics-2025.json"
DOI = "https://doi.org/10.1017/pasa.2025.8"
PAPER = "Shannon et al. 2025, PASA 42, e036, Appendix A, Tables A1/A2"
LICENSE = "https://creativecommons.org/licenses/by/4.0/"
def num(s):
    return None if not s or s in ("n/a", "n/h", "p") else float(s)
def measured(s):
    m = re.fullmatch(r"(\d+(?:\.\d+)?)\((\d+)\)", s)
    if not m:
        raise ValueError(f"Invalid measurement: {s}")
    d = Decimal(m.group(1))
    return float(d), float(Decimal(m.group(2)).scaleb(d.as_tuple().exponent))
def angle(s, ra):
    if not s:
        return None
    p = s.lstrip("+-").split(":")
    assert len(p) == 3
    h, m, sec = map(float, p)
    assert 0 <= m < 60 and 0 <= sec < 60 and 0 <= h <= (23 if ra else 90)
    v = h + m / 60 + sec / 3600
    v = v * 15 if ra else (-v if s.startswith("-") else v)
    assert 0 <= v < 360 if ra else -90 <= v <= 90
    return v
def position(r, method):
    is_i = method == "I"
    if not r[f"ra{method}"] and not r[f"dec{method}"]:
        return None
    unit = "arcsec" if is_i else "arcmin"
    suffix = "arcsec" if is_i else "arcmin"
    ra, dec = angle(r[f"ra{method}"], True), angle(r[f"dec{method}"], False)
    sra, sdec = num(r[f"sigmaRa{method}{suffix}"]), num(r[f"sigmaDec{method}{suffix}"])
    assert ra is not None and dec is not None and sra > 0 and sdec > 0
    return {"method": "INTERFEROMETRIC" if is_i else "MULTI_BEAM", "frame": "J2000",
            "raSexagesimal": r[f"ra{method}"], "decSexagesimal": r[f"dec{method}"],
            "raDeg": ra, "decDeg": dec, "sigmaRa": sra, "sigmaDec": sdec, "sigmaUnit": unit,
            "errorEllipseMajorArcsec": num(r["majorArcsec"]) if is_i else None,
            "errorEllipseMinorArcsec": num(r["minorArcsec"]) if is_i else None,
            "errorEllipsePositionAngleDegEastOfNorth": num(r["paDeg"]) if is_i else None}
def build():
    data = RAW.read_bytes()
    records = []
    with RAW.open(newline="", encoding="utf-8") as stream:
        for r in csv.DictReader(stream, delimiter="\t"):
            assert None not in r and all(v is not None for v in r.values())
            name = "FRB" + r["tns"]
            assert re.fullmatch(r"FRB\d{8}[A-Z]", name)
            i, m = position(r, "I"), position(r, "M")
            selected = i or m
            dm, dm_err = measured(r["dm"])
            fluence, fluence_err = measured(r["fluence"])
            z1, z2 = num(r["redshiftA1"]), num(r["redshiftA2"])
            z_conflict = z1 != z2
            # Preserve contradictory published values. Never pick a silent winner.
            host_disputed = name == "FRB20190611B"
            z = None if z_conflict or host_disputed else z2
            timestamp = datetime.fromisoformat(r["utc"].replace("Z", "+00:00"))
            assert timestamp.tzinfo == timezone.utc and timestamp.strftime("%Y%m%d") == r["tns"][:8]
            a = selected["sigmaRa"]; b = selected["sigmaDec"]; unit = selected["sigmaUnit"]
            records.append({
                "id": f"pcs-compact:frb:askap-ics:{r['tns']}",
                "canonicalName": name, "aliases": [name, f"ASKAP:{name}"],
                "catalogId": f"ASKAP:{name}", "sourceType": "FRB",
                "sourceClass": "REPEATER" if name == "FRB20190711A" else "UNKNOWN",
                "confirmationStatus": "CONFIRMED", "instrument": "ASKAP / CRAFT ICS",
                "observatoryHemisphere": "SOUTH", "observatoryCountry": "Australia",
                "catalogSource": "ASKAP CRAFT ICS 2025", "catalog": "ASKAP CRAFT ICS 2025 (selected)",
                "release": "2025-01-24; 12-record subset", "coordinateFrame": "J2000",
                "raDeg": selected["raDeg"], "decDeg": selected["decDeg"],
                "astrometry": {"selectedMethod": selected["method"], "interferometric": i, "multiBeam": m},
                "positionPrecision": "ARCSEC" if i else "ARCMIN",
                "localizationUncertainty": f"RA sigma {a:g} {unit}; Dec sigma {b:g} {unit} ({selected['method']})",
                "utcTime": r["utc"], "discoveryDate": r["utc"][:10],
                "detectionMJD": timestamp.timestamp() / 86400 + 40587,
                "dispersionMeasure": dm, "dispersionMeasureError": dm_err, "dispersionMeasureUnit": "pc cm^-3",
                "galacticDiskDmNE2001": num(r["dmMW"]), "dmExcessNE2001": None, "dmExcessYMW16": None,
                "centralFrequencyMHz": num(r["freqMHz"]), "antennaCount": int(r["antennas"]),
                "snr": num(r["snr"]), "burstWidthMs": num(r["widthMs"]),
                "fluenceJyMs": fluence, "fluenceErrorJyMs": fluence_err,
                "redshift": z, "redshiftTableA1": z1, "redshiftTableA2": z2,
                "redshiftStatus": "SOURCE_TABLE_DISAGREEMENT" if z_conflict else "HOST_ASSOCIATION_DISPUTED" if host_disputed else "UNAVAILABLE_ARCMIN_LOCALIZATION" if z is None else "PUBLISHED_HOST_REDSHIFT",
                "redshiftUncertainty": None, "distanceKpc": None, "distanceMpc": None,
                "distanceMethod": None, "positionFidelity": "POSITION_ANGULAR_ONLY",
                "references": [DOI], "provenance": {"provider": "ASKAP/CRAFT", "source": PAPER,
                   "sourceUrl": DOI, "license": "CC BY 4.0", "licenseUrl": LICENSE, "sourceRow": r["tns"],
                   "dataKind": "PUBLISHED_OBSERVATION_METADATA", "retrievalDate": "2026-12-30",
                   "status": "FIXED_SOURCE_SUBSET", "derivedFields": ["raDeg","decDeg","detectionMJD"]}
            })
    assert len(records) == len({r["id"] for r in records}) == 12
    return {"schemaVersion":"pcs-compact-transient-v1", "datasetId":"pcs-ct-askap-craft-ics-2025-subset-v1",
        "retrievalDate":"2026-12-30", "classification":{"type":"FRB","source":PAPER},
        "counts":{"total":len(records),"interferometric":sum(r["astrometry"]["interferometric"] is not None for r in records),
                  "multiBeamOnly":sum(r["astrometry"]["interferometric"] is None for r in records),
                  "redshiftTableDisagreement":sum(r["redshiftStatus"]=="SOURCE_TABLE_DISAGREEMENT" for r in records),
                  "redshiftAvailable":sum(r["redshift"] is not None for r in records)},
        "sources":{"name":"ASKAP CRAFT ICS selected records","reference":PAPER,"url":DOI,"license":"CC BY 4.0","licenseUrl":LICENSE,
                   "sourcePublicationDate":"2025-01-24","surveyReportedCount":43,"sourceTables":["A1","A2"],
                   "transcribedSourceSha256":hashlib.sha256(data).hexdigest()},
        "knownLimitations":"12 selected rows from the 43-source paper, not the current survey or real-time archive. Interferometric direction preferred, multibeam direction retained with uncertainty. No physical distance or exact 3D Focus. FRB20190611B host association questioned in source; FRB20220610A redshift conflicts between A1 and A2, so PCS displays no single selected redshift. UNKNOWN repetition is not non-repetition.",
        "records":records}
if __name__ == "__main__":
    DEST.write_text(json.dumps(build(), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
