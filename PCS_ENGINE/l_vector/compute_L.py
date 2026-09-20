#!/usr/bin/env python3
"""
PCS L-vector — 可重現計算（T / C / S 三項）

provenance 分級，勿混：
  L_T  x_ref=0.0 °C      x_crit=1.5 °C     INFERRED  來自 2026-09-03 repo audit 發現的 legacy clipped formula
  L_C  x_ref=315.98 ppm  x_crit=450 ppm    INFERRED  同上
  L_S  x_ref=1979-1988 逐月氣候平均         PROPOSED  由對手(Claude Opus 5)提出，PCS 從未定義過 X_S
       x_crit=1.0e6 km^2                             作者未確認，可否決
  L_I, L_F                                 UNDEFINED 無 observable
  L_G, L_V                                 UNKNOWN   2026-07-04 八維版中的分量，全名未知

公式為 legacy A 式，非 z-score：
  L_i = clip_[0,1]( (x - x_ref) / (x_crit - x_ref) )
S 為遞減量，方向反轉：
  L_S = clip_[0,1]( (x_ref - x) / (x_ref - x_crit) )
"""
import csv, math, glob, sys, os

DATA = sys.argv[1] if len(sys.argv) > 1 else "."
clip = lambda x: max(0.0, min(1.0, x))

T = {}
rows = list(csv.reader(open(os.path.join(DATA, "gistemp.csv"))))
for r in rows[2:]:
    if r and r[0].isdigit():
        for m in range(1, 13):
            v = r[m].strip()
            if v not in ("", "***"):
                T[(int(r[0]), m)] = float(v)

C = {}
for line in open(os.path.join(DATA, "co2.txt")):
    if line.startswith("#"):
        continue
    p = line.split()
    if len(p) >= 4 and float(p[3]) > 0:
        C[(int(p[0]), int(p[1]))] = float(p[3])

S = {}
for f in sorted(glob.glob(os.path.join(DATA, "ice_*.csv"))):
    for r in csv.reader(open(f)):
        if r and r[0].strip().isdigit():
            try:
                e = float(r[4])
            except (ValueError, IndexError):
                continue
            if e > 0:
                S[(int(r[0]), int(r[1]))] = e

ref_S = {}
for m in range(1, 13):
    vs = [S[(y, m)] for y in range(1979, 1989) if (y, m) in S]
    if vs:
        ref_S[m] = sum(vs) / len(vs)

XCRIT_S = 1.0  # PROPOSED

L_T = {k: clip(v / 1.5) for k, v in T.items()}
L_C = {k: clip((v - 315.98) / (450 - 315.98)) for k, v in C.items()}
L_S = {k: clip((ref_S[k[1]] - v) / (ref_S[k[1]] - XCRIT_S))
       for k, v in S.items() if k[1] in ref_S}

keys = [k for k in sorted(set(L_T) & set(L_C) & set(L_S)) if k >= (1982, 1)]
print("year,month,L_T,L_C,L_S,norm3")
for k in keys:
    n = math.sqrt(L_T[k] ** 2 + L_C[k] ** 2 + L_S[k] ** 2)
    print(f"{k[0]},{k[1]},{L_T[k]:.4f},{L_C[k]:.4f},{L_S[k]:.4f},{n:.4f}")
