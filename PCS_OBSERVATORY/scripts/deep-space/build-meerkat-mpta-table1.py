#!/usr/bin/env python3
"""Normalize all 89 published pulsar summary records transcribed from Table 1, arXiv:2309.07564v1."""
import csv, hashlib, json, re
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2] / "assets/deep-space/meerkat-mpta"
RAW = ROOT / "raw/gitika-2023-v1-table1-all89.tsv"
VOR = ROOT / "raw/published-table1-verification.json"
FREQS = (944, 1429, 1625)
RAW_SHA256 = "412a4847801c19a3724c1d102076ba1f0ddf0b49632751226ea05ce40af47322"

def parse_notation(raw):
    """Astronomy parenthetical reported uncertainty in last displayed digits."""
    m = re.fullmatch(r"(-?\d+(?:\.\d+)?)\((\d+)\)", raw)
    if not m:
        raise ValueError(f"Unexpected parenthetical notation: {raw}")
    value = Decimal(m.group(1))
    uncertainty = Decimal(m.group(2)) * Decimal(10) ** value.as_tuple().exponent
    return {"value": float(value), "reportedUncertainty": float(uncertainty), "sourceNotation": raw}

def build():
    verification = json.loads(VOR.read_text())
    if (verification["priorExtractSha256"] != RAW_SHA256 or verification["publicationDoi"] != "10.1093/mnras/stad2841" or verification["publicationLicense"] != "https://creativecommons.org/licenses/by/4.0/" or verification["comparedFields"] != 1157 or verification["mismatches"] != 0 or verification["completeEightBandDatasetRetrieved"] is not False):
        raise ValueError("Invalid published Table 1 verification receipt")
    records = []
    with RAW.open(newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f, delimiter="\t"))
    names = [row["pulsar"] for row in rows]
    if hashlib.sha256(RAW.read_bytes()).hexdigest() != RAW_SHA256 or len(names) != 89 or len(set(names)) != 89 or not all(re.fullmatch(r"J\d{4}[+-]\d{4}", name) for name in names):
        raise ValueError("Invalid or unpinned full Table 1 source rows")
    for row in rows:
        record = {"pulsar": row["pulsar"], "observationCount": int(row["n_obs"]),
                  "dispersionMeasurePcCm3": float(Decimal(row["dm_pc_cm3"])),
                  "bands": [], "spectralIndexFit": parse_notation(row["spectral_index"])}
        if record["observationCount"] <= 0 or record["dispersionMeasurePcCm3"] < 0:
            raise ValueError("Invalid source summary")
        for f in FREQS:
            flux = parse_notation(row[f"s{f}_mjy"])
            modulation = parse_notation(row[f"m{f}"])
            ratio = float(Decimal(row[f"r{f}"]))
            if min(flux["value"], flux["reportedUncertainty"], modulation["value"], modulation["reportedUncertainty"]) < 0 or ratio < 1:
                raise ValueError("Invalid band summary")
            record["bands"].append({"frequencyMHz": f, "meanFluxDensityMjy": flux,
                                     "modulationIndex": modulation, "maxToMedianFluxRatio": ratio})
        records.append(record)
    return {"schema": "pcs-meerkat-mpta-table1-v2", "dataKind": "PUBLISHED_MEASUREMENT_SUMMARY",
            "facility": "MeerKAT, South Africa", "survey": "MeerKAT Pulsar Timing Array (MPTA)",
            "observationSpanYears": "2019–2022", "retrievedOn": "2026-12-30",
            "source": {"title": "Flux density monitoring of 89 millisecond pulsars with MeerKAT",
                       "authors": "P. Gitika et al. (2023)", "sourceVersion": "arXiv:2309.07564v1, Table 1, pages 4–5",
                       "pdfUrl": "https://arxiv.org/pdf/2309.07564v1",
                       "pdfSha256": "8926ba41cfc4bee6a54aa239183a94ed817f98ef29c4b9c9366a93810978835e",
                       "accessedUrl": "https://arxiv.org/pdf/2309.07564",
                       "publicationDoi": "10.1093/mnras/stad2841",
                       "publishedTable1VerifiedOn": verification["checkedOn"],
                       "publicationLicense": verification["publicationLicense"],
                       "publisherUrl": verification["publisherUrl"],
                       "publishedTable1ComparedFields": verification["comparedFields"],
                       "publishedTable1Mismatches": verification["mismatches"],
                       "publishedTable1VerificationFile": "raw/published-table1-verification.json",
                       "publishedTable1VerificationSha256": hashlib.sha256(VOR.read_bytes()).hexdigest(),
                       "attribution": "Adapted from P. Gitika et al., MNRAS 526 (2023) 3370–3385, DOI 10.1093/mnras/stad2841, Table 1, CC BY 4.0. Normalized identifiers and notation with explicit uncertainties; no numerical changes.",
                       "companionDataDoi": "10.26185/6487ea315602c",
                       "companionDataLicense": "CC BY (portal metadata cc-by; exact version unspecified)",
                       "companionDataAccess": "Full 8-band CSV, CKAN metadata and datastore unavailable (HTTP 503); not ingested. DataCite metadata verified; alternate public portal offers reprocessed observation products, not the fixed publication table.",
                       "dataCiteMetadataUrl": "https://api.datacite.org/dois/10.26185/6487ea315602c",
                       "dataCiteMetadataSha256": "a26a6dbac8c7bf3ea9d3537a4d786ae22763b8c840adf17b04c51de5550c4810",
                       "rawFactExtract": "raw/gitika-2023-v1-table1-all89.tsv",
                       "rawFactExtractSha256": hashlib.sha256(RAW.read_bytes()).hexdigest()},
            "scope": "All 89 Table 1 pulsars; three of eight reported sub-bands, not the 8-band file, not per-epoch data, not a current census.",
            "uncertaintySemantics": "Reported values and parenthetical uncertainty in last displayed digits; no inferred confidence level. Spectral index is the source's power-law fit across all eight sub-bands, not re-fit here.",
            "placementPolicy": "No exact coordinates, distances or physical 3D positions supplied by this table extract. Names are source identifiers, not astrometric solutions.",
            "bandFrequenciesMHz": list(FREQS), "sourceReportedPulsarCount": 89, "admittedPulsarCount": len(records),
            "bandMeasurementCount": len(records)*len(FREQS), "records": records}

if __name__ == "__main__":
    dest = ROOT / "meerkat-mpta-table1-all89-2023.json"
    dest.write_text(json.dumps(build(), ensure_ascii=False, indent=2, allow_nan=False) + "\n")
    print(dest.name)
