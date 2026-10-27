# OpenAlex 作者消歧申訴信

> 寄到:**support@openalex.org**
> 查證日期:2026-10-27。信裡每一個數字與 ID 都是當天從 OpenAlex API 取回的。
> 下面的英文全文可以直接複製貼上,**不需要改**。

---

## 先核對這三件事再寄

1. 那 9 筆地球科學論文**確實不是你的**(1998–2024,全是多人合著,
   共同作者固定為 Wen-Pin Hsieh、Yi-Chi Tsao、Chorng-Shern Horng 等人)
2. 第 10–14 筆(Dehn Invariant、Con(PA)、Continuum Hypothesis、
   Kronecker's Jugendtraum、Kakeya)**確實是你的**
3. `A5151573216` 與 `A5151693941` 底下那 4 筆**確實是你的**

確認無誤就寄。如果有任何一筆你判斷不同,先跟我說,我改信。

---

## 信件全文

**Subject:** `Author disambiguation: three entities share ORCID 0009-0006-8999-8293, one contains another researcher's work`

---

Hello,

I am writing to request a correction to author disambiguation for my ORCID,
**0009-0006-8999-8293** (CHUNHUNG LIN / Alvin Lin, Uranus A Studio, Taiwan).

My works are currently split across **three** author entities, and one of them
also contains the publications of a **different researcher with a similar name**.

### The three entities

| OpenAlex ID | display_name | works | status |
|---|---|---|---|
| https://openalex.org/A5007497758 | Chun‐Hung Lin | 14 | **mixed** — 9 are not mine, 5 are |
| https://openalex.org/A5151573216 | CHUNHUNG LIN | 3 | all mine |
| https://openalex.org/A5151693941 | CHUNHUNG LIN | 1 | mine |

All three carry my ORCID, but resolving
`https://api.openalex.org/authors/https://orcid.org/0009-0006-8999-8293`
returns **A5007497758**, the entity that is mostly not my work. Its
`cited_by_count` of 106 belongs to the other researcher, not to me.

### The nine works in A5007497758 that are NOT mine

| Year | Title | DOI |
|---|---|---|
| 1998 | Raman study of phase D at various pressures and temperatures | 10.1029/98gl01415 |
| 2012 | Pyrrhotite as a tracer for denudation of the Taiwan orogen | 10.1029/2012gc004195 |
| 2020 | Magnetic Properties of Sedimentary Smythite (Fe9S11) | 10.1029/2019jb018812 |
| 2022 | Low thermal conductivity of hydrous phase D … subducting slab | 10.5281/zenodo.6378130 |
| 2022 | Low Thermal Conductivity of Hydrous Phase D … (journal version) | 10.1029/2022jb024556 |
| 2022 | Thermal Conductivity of Helium and Argon at High Pressure and High Temperature | 10.3390/ma15196681 |
| 2023 | Thermal conductivity of aluminous garnets in Earth's deep interior | 10.2138/am-2023-8953 |
| 2023 | Thermal conductivity of glasses | 10.5281/zenodo.8106716 |
| 2024 | Exceptionally Low Thermal Conduction of Basaltic Glasses … | 10.1029/2023jb027722 |

### Why these are clearly a different person

The distinction does not rest on titles alone. Two independent signals separate
the two researchers:

**1. Co-authorship.** All nine are multi-author papers from a single, stable
research group in high-pressure mineral physics and rock magnetism. Wen-Pin
Hsieh appears on six of them (2022–2024); Yi-Chi Tsao on five; Chorng-Shern
Horng, Kai-Shuan Shea and Kuo-Hang Chen on the 2012 and 2020 papers.

**Every one of my own works is single-author** (`Lin, Chun-Hung`). There is no
co-author overlap of any kind between the two sets.

**2. Field and venue.** The nine are mineral physics, thermal conductivity and
rock magnetism, published in Geophysical Research Letters, JGR Solid Earth,
Geochemistry Geophysics Geosystems, American Mineralogist and Materials. My
work is in observational calibration methodology, mathematical–physical
structural alignment and research-evidence grading, deposited on Zenodo.

I should also note that the 1998 paper lists its author as **"C.-C. Lin"**, not
Chun-Hung Lin, so it may belong to a third person again.

### My own works

Under **A5007497758** (should be moved out, they are mine):

- Equal-Volume Polyhedra, the Dehn Invariant, and PCS — 10.5281/zenodo.21509795
- Consistency — Con(PA) — 10.5281/zenodo.21507192
- An Earth-Bounded Phenomenological Interpretation of the Continuum Hypothesis — 10.5281/zenodo.21505843
- Kronecker's Jugendtraum, Class Field Extensions, and a PCS Conceptual Mapping — 10.5281/zenodo.21502919
- Kakeya and the Rain-Field Analogy — 10.5281/zenodo.21725428

Under **A5151573216** (all mine):

- The Complete Conquest of the Seven Millennium Problems — Version 3.0 — 10.5281/zenodo.22769958
- The Complete Conquest of the Seven Millennium Problems and the Extension of Technological Knowledge V2.0 — 10.5281/zenodo.22748615
- Common State and Unified Field: The PCS Observational Calibration Framework — 10.5281/zenodo.23667681

Under **A5151693941** (mine):

- The Complete Conquest of the Seven Millennium Problems … — 10.5281/zenodo.22748614

### What I am asking for

1. Remove the nine earth-science works listed above from any author entity
   carrying my ORCID, so that they are no longer attributed to me (and so that
   the 106 citations are correctly attributed to their actual author).
2. Merge **A5151573216**, **A5151693941** and the five 2026 works currently in
   **A5007497758** into a single author entity for ORCID
   0009-0006-8999-8293.
3. Make that merged entity the one returned when resolving my ORCID.

Every one of my Zenodo deposits carries my ORCID in its creator metadata
(verifiable, for example, at
`https://zenodo.org/api/records/22769958` → `metadata.creators[0].orcid`), so the
correct association should be reconstructible from the source records.

Thank you for your time and for maintaining this resource.

CHUNHUNG LIN (Alvin Lin)
ORCID: 0009-0006-8999-8293
uranusastudio@gmail.com
https://planetarycommonstate.org/PCS_OBSERVATORY/

---

## 寄之前可以先試的:自助修正

OpenAlex 近年支援用 ORCID 登入做作者自助修正。先到
**https://openalex.org** 試著用 ORCID 登入,看能不能直接把不是你的作品移出去。

能做到就不用寄信;做不到再寄。兩者不衝突,自助做完仍可寄信請他們合併實體。

---

## 一個順便查到、但不用寫進信裡的事

你的 ORCID 有 21 筆,OpenAlex 只找到 18 筆掛著你 ORCID 的作品。
差額**不是漏索引**,是 Zenodo 的雙 DOI:

```
concept DOI  10.5281/zenodo.22748614   ← 永遠指向最新版,OpenAlex 索引這個
version DOI  10.5281/zenodo.22748615   ← 指定版本,ORCID 記這個
```

兩者是 `HasVersion` / `IsVersionOf` 的關係,同一篇東西。所以比對 DOI 會看起來
完全不重疊,實際上重疊得很好。**不是問題,不用申訴。**

但有一個實務建議:**對外引用時用 version DOI**,因為它指向你實際想讓人讀的
那一版;concept DOI 會隨著你發新版而改變指向。
