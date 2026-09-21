#!/usr/bin/env python3
"""
PCS L-vector — x_crit 為明寫參數的版本

設計原則：x_crit 無法從資料導出（見 README 四之二），因此不得隱藏為常數。
本程式不輸出單一 L 值，輸出 L 對 x_crit 的一族值。
任何 L 讀數若未附其 x_crit，即為把選擇偽裝成量測。
"""
import csv, glob, os, sys, json

DATA = sys.argv[1] if len(sys.argv) > 1 else "."
clip = lambda x: max(0.0, min(1.0, x))

# --- x_crit 候選集：每一個都標明出處，沒有出處的不收 ---
XCRIT = {
    "T": [(1.5, "巴黎協定 aspirational / legacy repo 實作值"),
          (1.75, "1.5 與 2.0 之間"),
          (2.0, "巴黎協定 upper / 2026-07-30 draft"),
          (3.0, "常見 high-end 情境")],
    "C": [(450, "legacy repo 實作值"),
          (500, "中間值"),
          (560, "2x 工業革命前 280 ppm")],
    "S": [(1.0, "常見「幾乎無冰」門檻，PROPOSED BY ADVERSARY"),
          (0.0, "完全無冰，絕對下界"),
          (3.57, "2012 觀測最低值，PROPOSED")],
}
XREF = {"T": (0.0, "GISTEMP 1951-1980 基準即 0"),
        "C": (315.98, "legacy repo 實作值"),
        "S": ("clim7988", "1979-1988 逐月氣候平均，PROPOSED")}

T, C, S = {}, {}, {}
for r in list(csv.reader(open(os.path.join(DATA, "gistemp.csv"))))[2:]:
    if r and r[0].isdigit():
        for m in range(1, 13):
            v = r[m].strip()
            if v not in ("", "***"):
                T[(int(r[0]), m)] = float(v)
for line in open(os.path.join(DATA, "co2.txt")):
    if not line.startswith("#"):
        p = line.split()
        if len(p) >= 4 and float(p[3]) > 0:
            C[(int(p[0]), int(p[1]))] = float(p[3])
for f in sorted(glob.glob(os.path.join(DATA, "ice_*.csv"))):
    for r in csv.reader(open(f)):
        if r and r[0].strip().isdigit():
            try:
                e = float(r[4])
            except (ValueError, IndexError):
                continue
            if e > 0:
                S[(int(r[0]), int(r[1]))] = e
ref_S = {m: sum(S[(y, m)] for y in range(1979, 1989) if (y, m) in S) /
            len([y for y in range(1979, 1989) if (y, m) in S])
         for m in range(1, 13)}

keys = [k for k in sorted(set(T) & set(C) & set(S)) if k >= (1982, 1)]

cols = ["year", "month"]
for xc, _ in XCRIT["T"]: cols.append(f"L_T@{xc}")
for xc, _ in XCRIT["C"]: cols.append(f"L_C@{xc}")
for xc, _ in XCRIT["S"]: cols.append(f"L_S@{xc}")
print(",".join(cols))
for k in keys:
    row = [str(k[0]), str(k[1])]
    for xc, _ in XCRIT["T"]:
        row.append(f"{clip(T[k]/xc):.4f}")
    for xc, _ in XCRIT["C"]:
        row.append(f"{clip((C[k]-315.98)/(xc-315.98)):.4f}")
    for xc, _ in XCRIT["S"]:
        d = ref_S[k[1]] - xc
        row.append(f"{clip((ref_S[k[1]]-S[k])/d):.4f}" if d > 0 else "NA")
    print(",".join(row))
