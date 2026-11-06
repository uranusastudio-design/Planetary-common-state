"""Build unsimplified angular reference contours from pinned OpenNGC exports.
Usage: python scripts/deep-space/build-openngc-outlines.py /path/to/pinned/OpenNGC
Requires the exact revision da90466031b0372c896588b85be6016c617e205b; output
retains each source checksum and no physical-boundary/3D claim is made.
"""
import csv, hashlib, json, math, pathlib, re, shutil, sys
root=pathlib.Path(__file__).resolve().parents[2]
source=pathlib.Path(sys.argv[1]); out=root/'assets/deep-space/openngc-outlines'
# Digest of relative paths and SHA-256 values from the official pinned archive.
# Include source notices so a different tree cannot acquire this commit label.
files=sorted([*source.glob('outlines/objects/*.txt'),source/'outlines/metodology.txt',source/'.reuse/dep5',source/'LICENSES/CC-BY-SA-4.0.txt'])
if len(files)!=382 or not all(p.is_file() for p in files):
    raise ValueError('Pinned OpenNGC source file set mismatch (379 contours + 3 notices required)')
tree='\n'.join(f'{p.relative_to(source).as_posix()}\0{hashlib.sha256(p.read_bytes()).hexdigest()}' for p in files)
if hashlib.sha256(tree.encode()).hexdigest()!='02bcfa0eb2ecc0dedff27fa84432f8715ccb91653f19ef001db144a036c9bf4c':
    raise ValueError('Pinned OpenNGC source checksum mismatch')
out.mkdir(parents=True,exist_ok=True)
records=[]
for p in sorted((source/'outlines/objects').glob('*.txt')):
    segments=[[]]
    for row in csv.DictReader(p.open(),delimiter='\t'):
        ra,dec=float(row['RAJ2000']),float(row['DEJ2000'])
        if not(math.isfinite(ra) and math.isfinite(dec) and 0<=ra<360 and -90<=dec<=90):raise ValueError(p.name)
        segments[-1].append([ra,dec])
        if row['Cont_Flag']=='*':segments.append([])
    level=re.search(r'_lv(\d+)',p.stem)
    records.append(dict(sourceFile=p.name,sourceSha256=hashlib.sha256(p.read_bytes()).hexdigest(),label=p.stem,brightnessLevel=int(level[1]) if level else None,segments=[s for s in segments if s]))
payload=dict(schemaVersion='pcs-openngc-angular-outlines-v1',source='https://github.com/mattiaverga/OpenNGC',commit='da90466031b0372c896588b85be6016c617e205b',license='CC-BY-SA-4.0',credit='Mattia Verga / OpenNGC; DSS2 Color; CDS Aladin',frame='Equatorial J2000 RA/Dec degrees as labelled RAJ2000/DEJ2000 by source export',classification='MANUALLY_TRACED_REFERENCE_CONTOURS',limitations=['Source outlines are drawn in Aladin from DSS2 Color at different histogram levels.','File labels are indicative; one outline can include adjacent objects.','No calibrated isophote, physical boundary, distance, 3D surface, or uncertainty is inferred.','Original vertices are retained without smoothing or simplification.'],fileCount=len(records),vertexCount=sum(len(s) for r in records for s in r['segments']),records=records)
(out/'outlines.json').write_text(json.dumps(payload,separators=(',',':'))+'\n')
for a,b in [('outlines/metodology.txt','SOURCE_METHODOLOGY.txt'),('.reuse/dep5','SOURCE_COPYRIGHT.txt'),('LICENSES/CC-BY-SA-4.0.txt','LICENSE.txt')]:shutil.copyfile(source/a,out/b)
print(json.dumps({k:payload[k] for k in ['fileCount','vertexCount','classification']}))
