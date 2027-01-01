#!/usr/bin/env python3
"""Reproduce PCS MWA observation-night index from Ross+ 2024, Table A1.
The catalogue and observing summary are distinct data products.
Requires exact published PDF and poppler pdftotext. No network / no inferred values.
"""
import argparse, datetime, decimal, hashlib, json, pathlib, re, subprocess
PDF_SHA="f2205ee635c40a01e964707a3dddc8dff447fb00e1a59dd10c08304d741bb382"
URL="https://www.cambridge.org/core/services/aop-cambridge-core/content/view/BEF389DEA9333E8323BCB16CBC3024B5/S1323358024000572a.pdf/div-class-title-galactic-and-extragalactic-all-sky-murchison-widefield-array-extended-gleamx-survey-ii-second-data-release-div.pdf"
ROW=re.compile(r"(2020-\d\d-\d\d)(∗?)\s+([−+]?\d+)\s+([−+]\d+)\s+(\d+\.\d+)")
def build(pdf):
    body=pdf.read_bytes()
    if hashlib.sha256(body).hexdigest()!=PDF_SHA: raise ValueError("PDF hash differs from the reviewed publication")
    records=[]
    for page in (12,13):
        text=subprocess.check_output(["pdftotext","-f",str(page),"-l",str(page),"-layout",str(pdf),"-"],text=True)
        if "Table A1." not in text: raise ValueError("Table A1 missing")
        for date,star,ha,dec,duration in ROW.findall(text):
            records.append(dict(date=date,hourAngleHours=int(ha.replace("−","-")),declinationDeg=int(dec.replace("−","-")),observingHours=float(duration),highIonosphericActivityMarked=bool(star),sourcePage=page,sourceCells=[date+star,ha,dec,duration]))
    if len(records)!=28 or [r["date"] for r in records]!=[(datetime.date(2020,9,28)+datetime.timedelta(days=i)).isoformat() for i in range(28)]: raise ValueError("unexpected night dates or count")
    if any(r["hourAngleHours"] not in (-1,0,1) or not -90<=r["declinationDeg"]<=90 or not 0<r["observingHours"]<=24 for r in records): raise ValueError("invalid published field")
    total=sum(decimal.Decimal(r["sourceCells"][3]) for r in records)
    flagged=sum(r["highIonosphericActivityMarked"] for r in records)
    if total!=decimal.Decimal("253.9") or flagged!=7: raise ValueError("Table A1 total or markers differ")
    return {"schema":"pcs-mwa-gleamx-dr2-observing-nights-v1","dataKind":"PUBLISHED_OBSERVING_NIGHT_SUMMARY","release":"GLEAM-X DR2","telescope":"MWA Phase-II","source":{"title":"GaLactic and Extragalactic All-sky Murchison Widefield Array eXtended (GLEAM-X) survey II: Second Data Release","authors":"Ross et al. (2024)","doi":"10.1017/pasa.2024.57","url":URL,"pdfSha256":PDF_SHA,"locator":"Table A1, pp. 12–13; Section 2 for HA units","license":"CC BY 4.0","licenseUrl":"https://creativecommons.org/licenses/by/4.0/","retrievedUtcDate":"2027-01-01"},"recordCount":len(records),"totalObservingHours":float(total),"markedHighIonosphericNightCount":flagged,"surveyFrequencyMHz":[72,231],"widebandSourceFindingMHz":[170,231],"surveyFrequencyBandCount":20,"catalogContext":{"publishedComponentCount":624866,"admittedComponentRows":0,"status":"SOURCE_ACCESS_HOLD","catalogUrl":"https://cdsarc.cds.unistra.fr/viz-bin/cat/VIII/113"},"semantics":{"date":"Source night date; no absolute start, end or time zone supplied in Table A1","hourAngle":"Fixed hour angle in hours, not right ascension","declination":"Fixed declination in degrees; sky drifts during observation","duration":"Published observing time per night in hours, not per-source exposure","flag":"Asterisk marks nights identified as high ionospheric activity; unmarked is not a validated clean night","scope":"Observing summary only, not catalogue detections, flux, spectra, inferred distance or sky coordinates."},"records":records}
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--pdf",type=pathlib.Path,required=True);p.add_argument("--out",type=pathlib.Path,required=True);a=p.parse_args()
    a.out.parent.mkdir(parents=True,exist_ok=True);a.out.write_text(json.dumps(build(a.pdf),ensure_ascii=False,indent=2)+"\n")
