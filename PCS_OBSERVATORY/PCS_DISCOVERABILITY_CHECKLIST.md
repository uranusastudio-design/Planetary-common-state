# 讓人找得到:四件事,照著點

> 2026-10-27 查證。所有數字都是當天從 API 取回的,不是推測。
> 排序照**效益**,不是照難度。第 1、2 項今天就能做完,不花錢。

## 現況(查到的,不是猜的)

| 項目 | 狀態 |
|---|---|
| Zenodo 五篇的 ORCID | ✅ **五筆全部正確掛上** `0009-0006-8999-8293` |
| ORCID 上的作品 | ✅ **21 筆** |
| ORCID 的個人網址 | ❌ **空的** —— 沒有連到任何一個站 |
| OpenAlex 索引 | ✅ 抽查 12 筆,**11 筆已索引** |
| OpenAlex 作者聚合 | ❌ **被拆成兩個實體,其中一個混進別人的論文** |
| Google Scholar 個人檔案 | ❌ 沒有 |
| arXiv | ❌ 沒有 |
| 外部引用 | **0**(DataCite 那 1 筆是 V2.0 引用你自己的 V1.5) |
| Zenodo 累計 | 547 次瀏覽 / **369 不重複** · 80 次下載 / **71 不重複** |

**71 個不重複的人下載了 PDF。** 東西在學術圖譜裡,不在圖譜外面 —— 缺的是**把它們聚合成一個找得到的「你」**,以及**放到學者每天會看的地方**。

---

## 1 · ORCID 補上網站連結(5 分鐘)

你的 ORCID 是學術圈真的會點進去看的身分頁,而它現在的 `researcher-urls` 是空的。

1. 到 https://orcid.org/my-orcid 登入
2. 找到 **Websites & Social Links** 區塊,按 **+ Add**
3. 加兩筆:

   | Name | URL |
   |---|---|
   | `PCS Observatory` | `https://planetarycommonstate.org/PCS_OBSERVATORY/` |
   | `Research site` | `https://alvin-lin-pcs.uranusastudio.chatgpt.site/` |

4. 每一筆右邊的可見度設成 **Everyone**(眼睛圖示),否則外面看不到

順手檢查:**Biography** 和 **Keywords** 也建議填。Keywords 建議放
`observational calibration`、`common-state reconstruction`、
`evidentiary grading`、`human-machine collaboration` —— 那是你想被搜到的詞,
不是你的論文標題。

---

## 2 · 建 Google Scholar 個人檔案(20 分鐘)

學者搜「某個人寫過什麼」,最常用的就是這裡。你現在沒有檔案,等於這條路上沒有你。

1. 到 https://scholar.google.com → 右上 **My profile**(用 Google 帳號登入)
2. 填:
   - **Name**:`Chunhung Lin`(建議加上 `(Alvin Lin)`,因為你兩種署名都用過)
   - **Affiliation**:`Uranus A Studio`(獨立研究者就寫工作室或 `Independent Researcher`)
   - **Email for verification**:見下面的提醒
   - **Areas of interest**:同上面的 keywords
   - **Homepage**:`https://planetarycommonstate.org/PCS_OBSERVATORY/`
3. 下一步會列出它找到的論文 → 挑出是你的,加進去
4. 找不到的用 **Add article manually**,把 DOI、標題、年份、Zenodo 當 publisher 填進去
5. 最後把個人檔案設成 **Public**(預設是私人,不設公開等於沒做)

**一個要先知道的限制:**
Google Scholar 的「驗證」要一個**機構信箱**(`.edu`、`.ac.xx` 這類)。
`uranusastudio.com` 或 Gmail **不會通過驗證**。

後果是:檔案建得起來、公開得了、用直接連結和一般 Google 搜尋找得到,
但**不會出現在 Scholar 內部的作者搜尋清單裡**。

這不是白做 —— 有檔案比沒檔案好很多,而且日後若有機構掛靠可以補驗證。
但要知道它只做到一半。

---

## 3 · 申訴 OpenAlex 的作者消歧(10 分鐘)

這是查到的最具體的一個錯,而且**錯不在你**。

**實際狀況:**

```
A5151573216   "CHUNHUNG LIN"     3 筆   千禧年 V2/V3、統一場        ← 全是你的
A5007497758   "Chun‐Hung Lin"   14 筆   9 筆地質學 + 5 筆你的 2026  ← 混了別人
```

兩個都標著你的 ORCID,而用 ORCID 查會落到**錯的那一個**(A5007497758),
那裡有另一位 Chun-Hung Lin 的 106 次引用。`Chun-Hung Lin` 在台灣太常見,
OpenAlex 的自動消歧黏錯了。

**怎麼辦:**

1. 先看兩個頁面確認:
   - https://openalex.org/A5151573216
   - https://openalex.org/A5007497758
2. OpenAlex 支援用 ORCID 登入做**作者自助修正**(author curation),
   先到 https://openalex.org 試著用 ORCID 登入,看能不能直接把不是你的作品移出去
3. 如果介面上做不到,寄信到 **support@openalex.org**,內容照抄:

> Subject: Author disambiguation error — two entities sharing ORCID 0009-0006-8999-8293
>
> My ORCID is 0009-0006-8999-8293 (CHUNHUNG LIN / Alvin Lin, Uranus A Studio).
>
> My works are currently split across two author entities, and one of them also
> contains works by a different researcher with a similar name:
>
> - https://openalex.org/A5151573216 — 3 works, all mine
> - https://openalex.org/A5007497758 — 14 works; the 9 earth-science / mineral
>   thermal-conductivity papers (1998–2024) are NOT mine. The five 2026 works are.
>
> Could these be corrected so that only my works are associated with my ORCID,
> and merged into a single author entity? All of my records carry my ORCID in
> their Zenodo metadata (e.g. 10.5281/zenodo.22769958).
>
> Thank you.

**為什麼值得做:** OpenAlex 是 Dimensions、scite、Lens.org 這些工具的上游資料來源。
修好一處,下游全部跟著對。而且**那 106 次引用不是你的** —— 掛在你名下對你沒有好處,
被人發現反而是個問題。

---

## 4 · arXiv(最大的一槓,也最難)

前三項做完,你會**被找得到**。但被找到跟被讀到還是兩件事。

物理和數學的人每天早上刷的是 arXiv 的新論文清單。Zenodo 是**存放庫**,
不是**閱讀場所** —— 你的東西在書庫裡,但沒有上架。

arXiv 的 math / physics 分類需要 **endorsement**:要一位已在該分類發表過的人
替你背書。那是門檻,但它是這份清單裡唯一能真正改變「有沒有人讀」的那一項。

**比較可行的切入:**
不要拿七題的 122 頁去要 endorsement。拿那篇**獨立出來的分級方法論文**
(§3.3 的 A/B/C/D 加升級條件,配 §13.3 它抓到的三個錯)——
六到八頁、單一可檢查的主張、一個人審得完。

那種東西比較容易找到願意背書的人,因為對方看得懂、看得完,
而且不用替一個跨七領域的大框架背書。

---

## 不建議優先做的:網站 SEO

`planetarycommonstate.org` 的 `robots.txt` 和 `sitemap.xml` 目前都回傳 HTML
(catch-all 路由把所有路徑導到 index.html),根目錄只有 778 bytes。

這些可以修,但**效益是這份清單裡最低的**:

- 內容本身**已經可爬** —— 靜態 HTML 裡就有論文清單,不是 JS 畫出來的
- 學術圈不從一般網路搜尋找論文
- 網站是別人**聽說你之後**才會去的地方,不是他們聽說你的管道

真的要修的話隨時可以,但先做 1–3。

---

## 一句話

東西在圖譜裡、有人在下載、ORCID 掛得乾淨。
缺的不是「存在」,是**聚合**(把 21 筆變成一個「你」)和**上架**(放到有人看的地方)。

第 1、2、3 項今天做完,第 4 項慢慢找人。
