#!/usr/bin/env python3
"""Verify prior Table 1 TSV against publisher's version of record and CC license metadata."""
import argparse,csv,hashlib,json,re
from html.parser import HTMLParser
from pathlib import Path
DOI="10.1093/mnras/stad2841"
VOR_URL="https://oup.silverchair-cdn.com/article-minimal/7276629"
LICENSE="https://creativecommons.org/licenses/by/4.0/"
class Tables(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tables=[];self.table=None;self.row=None;self.cell=None
    def handle_starttag(self,tag,attrs):
        if tag=="table":
            if self.table is not None:raise ValueError("Unexpected nested table")
            self.table=[]
        elif self.table is not None and tag=="tr":self.row=[]
        elif self.row is not None and tag=="td":self.cell=[]
    def handle_data(self,text):
        if self.cell is not None:self.cell.append(text)
    def handle_endtag(self,tag):
        if tag=="td" and self.cell is not None:
            self.row.append("".join(self.cell));self.cell=None
        elif tag=="tr" and self.row is not None:
            self.table.append(self.row);self.row=None
        elif tag=="table" and self.table is not None:
            self.tables.append(self.table);self.table=None

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def norm(s):return re.sub(r"\s+","",s.translate(str.maketrans({"−":"-","–":"-"})))
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("html",type=Path);ap.add_argument("crossref",type=Path);ap.add_argument("tsv",type=Path);ap.add_argument("output",type=Path)
    a=ap.parse_args()
    html=a.html.read_text()
    assert DOI in html and LICENSE in html and "Creative Commons Attribution License" in html, "Publication identity or license absent"
    cr=json.loads(a.crossref.read_text())["message"]
    assert cr["DOI"]==DOI
    assert any(x["URL"]==LICENSE and x["content-version"]=="vor" for x in cr["license"]), "Crossref VOR CC BY 4.0 absent"
    parser=Tables();parser.feed(html)
    candidates=[]
    for table in parser.tables:
        rows=[[norm(c) for c in r] for r in table if len(r)==13]
        if len(rows)==89 and all(re.fullmatch(r"J\d{4}[+-]\d{4}",r[0]) for r in rows):candidates.append(rows)
    assert candidates and all(candidates[0]==rows for rows in candidates), "Duplicate HTML Table 1 views disagree"
    with a.tsv.open(newline="") as f:
        origin=list(csv.reader(f,delimiter="\t"))
    header,old=origin[0],origin[1:]
    assert len(old)==89 and len(header)==13 and len({r[0] for r in old})==89
    published={r[0]:r for r in candidates[0]}
    assert len(published)==89 and set(published)=={r[0] for r in old}
    mismatches=[]
    for row in old:
        for h,v,y in zip(header,row,published[row[0]]):
            if v!=y:mismatches.append({"pulsar":row[0],"field":h,"preprint":v,"published":y})
    assert not mismatches,mismatches
    report={"schema":"pcs-meerkat-table1-vor-comparison-v1","checkedOn":"2026-12-31","publicationDoi":DOI,"publisherUrl":VOR_URL,"publisherHtmlSha256":sha(a.html),
            "crossrefUrl":"https://api.crossref.org/works/"+DOI,"crossrefMetadataSha256":sha(a.crossref),"publicationLicense":LICENSE,
            "publicationLicenseScope":"Version of record article including Table 1; does not establish exact license version of separately deposited eight-band dataset",
            "priorExtractSha256":sha(a.tsv),"sourceTable":1,"sourceRows":89,"fieldsPerRow":13,"comparedFields":1157,"mismatches":0,
            "identicalPublisherTableViews":len(candidates),"normalization":"Whitespace and Unicode dash only; no numeric rounding or interpolation",
            "bandFrequenciesMHz":[944,1429,1625],"bandSummaryCount":267,"completeEightBandDatasetRetrieved":False}
    a.output.write_text(json.dumps(report,indent=2,ensure_ascii=False)+"\n")
    print(json.dumps(report,indent=2))
if __name__=="__main__":main()
