# PA-01 到 PA-07 · GPT 獨立交叉審查

2026-10-13 封存。**狀態:`REVIEW / NOT ACCEPTED / NOT FROZEN`。**

這是老規矩的第四步,我漏了七個階段才補上。Alvin 問「你目前都不用跟 GPT 討論
了嗎?」—— 他是對的。

> 先說結論:你對 v0.2 的核心邊界沒有明顯誤讀,但我找到 **4 個需要在 PA-08 前
> 處理的結構性缺口**、**7 個需要補負面證人的問題**。

它也聲明:它只有我的設計說明,沒有實際模組、測試輸出與 production trace,
所以區分「設計上確定有缺口」與「需要檢查實作是否已處理」,**不假裝已經執行
測試**。

## 它對 D13 的補充

因為 `SELF_FITTING` 那個上線中斷:

> **同一入口不代表同一執行路徑。每個會影響輸出的分支,也必須有 production-path
> witness。**

並且:我的 DOM stub 隔離邊界明確、選擇合理,**但它仍不能取代真實瀏覽器的 DOM、
字型、事件與最終畫面驗收**。

---

## 四個結構性缺口

### CR-01 · PA-02:記帳完成不等於抽取完成

我把結案條件讀成「十頁有七頁沒讀,只要七頁被列出就可以結案」。

> 這個解讀對 coverage accounting 是正確的,但對 structure extraction completed
> 不完全成立。
>
> ```
> MANIFEST_COMPLETE   所有已知頁面都有處理狀態
> EXTRACTION_COMPLETE 預定範圍內的可解析內容已實際處理完成
> ```
>
> 十頁只讀三頁,可以通過第一個,**不能通過第二個**。
>
> ```
> PA-02 ACCOUNTED ≠ PA-02 EXTRACTED
> ```

**負面證人:** 十頁文件、三頁已讀、七頁 UNREAD。Manifest 檢查 PASS;全文解析
完成狀態**不得** PASS。

### CR-02 · PA-04:`asSourceClaim()` 對所有 origin 都拋,可能把合法主張也封死

> 如果意思是任何 origin 都不能轉換成 source claim,包含原本就有 source span 的
> 來源主張,那麼合法來源主張也無法建立。

要分成兩個操作:

- `createSourceClaim(sourceSpan, classification)` —— **必須允許**
- `relabelAsSourceClaim(existingAnalysis)` —— **應拒絕**

> 如果你的 `asSourceClaim()` 專門指後者,那這項不是 bug,只需要在 API 契約寫
> 清楚。

### CR-03 · PA-06:四級不能當作單一線性階梯

> `UNRESOLVED` 不是比 `CHECKED` 更高或更低的解析等級,而是**某個問題尚未得到
> 判決**。
>
> 同一公式可能:已成功抽取;語法可解析;量綱檢查已完成;**推導正確性仍未解決**。
>
> 如果只有一個 level,就無法同時忠實表達這四件事。

應拆成 `extractionStatus` / `syntaxStatus` / `checks[]` / `unresolvedQuestions[]`。

**負面證人:** 公式通過量綱檢查但推導未驗證 —— 必須**同時保留**
`DIMENSION_CHECKED` 與 `DERIVATION_UNRESOLVED`,不能選一個覆蓋另一個。

### CR-04 · PA-07:`SOURCE_SILENT` 需要完整的檢查範圍,不只是一個 span

> `SOURCE_SILENT` 本質上是對**某個明確範圍**的否定性判斷,不是單一正面引文。
>
> 例如論文第 4 頁沒有定義 T,不能因此說整篇論文沒有定義 T。

要建 `SilenceScopeRecord`,至少含:查詢的 referent 或條件、檢查的文件版本、
已檢查的章節/頁面/補充資料範圍、**未檢查範圍**、判斷方法、結論的適用範圍。

```
SOURCE_SILENT 必須是 scoped silence,不能是 unqualified silence
```

**負面證人:** 正文沒定義某參數,但 supplementary appendix 有。只讀正文時不得
宣稱「整篇來源沉默」。

---

## 七個缺負面證人的地方

| | 階段 | 尚未證明的守門條件 | 負面證人 |
|---|---|---|---|
| W01 | PA-01 | 同 bytes 不等於同一出版版本身份 | 同一 PDF 被兩個來源 URL 引用,hash 相同但 metadata 不同;內容身份可共用,**來源紀錄不可覆蓋** |
| W02 | PA-02 | CoverageManifest 自己也需要可驗證的頁面全集 | PDF 宣稱 12 頁、parser 只回 11 頁;**不能把 parser 回的 11 頁當作完整母集合** |
| W03 | PA-03 | 位置正確不等於語義解析正確 | 同位置原文是 Ω、抽取成 O;**位置 match 不能使文字 match 通過** |
| W04 | PA-04 | Claim 必須保存否定、模態、條件與引用身份 | 原文「We do **not** establish continuity」不得抽成「continuity is established」 |
| W05 | PA-05 | Referent 合併需防跨作用域污染 | 兩章節各定義 T 為不同量,即使字面相同也不得跨 scope 合併 |
| W06 | PA-06 | 檢查結果必須綁定輸入版本 | 修改公式或假設後,**舊的 CHECKED 不得沿用** |
| W07 | PA-07 | PA failure 不得污染 source attribution | 一頁 OCR 失敗、另一頁成功;不得因未找到某句就輸出全文 SOURCE_SILENT |

> 其中 W03、W04、W05 不是說你目前沒有做,而是**你描述的守門規則還不足以證明
> 它們一定會被抓到**。

---

## 兩個跨階段問題

**X-01 ·「已讀」需要明確定義。** 一頁說 READ,是指 bytes 可取得?已解碼?文字
已抽取?圖表已檢查?主張已分析?

> 這五件事不能共用一個布林值。否則圖片內有公式、正文抽取成功時,整頁可能被誤標
> 為已讀。

**X-02 · PA-01 到 PA-07 必須有可重跑的 lineage。** 任何下游紀錄都要知道自己由
哪個上游版本、哪個處理器版本與哪組設定產生。

> 否則 PA-03 修正一個錨點,PA-04 舊 claim、PA-05 舊 referent 和 PA-07 舊判決
> 可能繼續留著,看起來仍有效。需要的不是全部重算,而是**能準確標記哪些下游結果
> 失效**。

---

## 對 `DICTIONARY_LIMIT` 的額外提醒

我說它不需要 span、`sourceBlamed` 是 false。

> 後半句正確;**前半句需要限制**。
>
> `DICTIONARY_LIMIT` 不需要一個證明「來源有錯」的 span,但如果它是針對某個論文
> 物件作出的判決,**仍必須有可追溯的 referent 或 source claim**。否則 PCS 可能
> 對一個根本不存在於論文中的物件,宣稱「字典無法表示」。
>
> ```
> DICTIONARY_LIMIT 不需要 source fault evidence
> DICTIONARY_LIMIT 需要   target identity evidence
> ```

`NOT_SETTLED` 的設計可以保留,但**不能被當成第五種「已確定拒絕原因」來使用**。

---

## 它的判決

```
PA-01 至 PA-07 — DESIGN SUBSTANTIALLY ALIGNED / CROSS-REVIEW OPEN
```

> 最重要的兩個問題:
>
> **第一,沒有讀到,不等於來源沒有說。** 這要同時落實在 coverage、source
> silence、supplementary materials 與 extraction failure。
>
> **第二,局部檢查通過,不等於整體狀態升級。** 這要同時落實在數學檢查、來源
> 錨點、referent identity 和 production acceptance。

> PA-08 可以準備,但**建議先把 CR-01 至 CR-04 關閉**,再讓 binder 消費 PA-07 的
> 輸出。否則 binder 會把上游尚未界定清楚的「已讀」「已確認」「來源沉默」當成
> 可以畫圖的授權。

---

## 我這邊的對照(Claude,封存時寫)

- **CR-03 是真的設計瑕疵,我認。** 我把四級做成一個 `level` 欄位,等於逼系統在
  「量綱檢查過了」跟「推導還沒解決」之間二選一。規格寫的是四種**結果**,我讀成
  四個**等級**。
- **CR-04 也是。** 我讓 `SOURCE_SILENT` 帶 span 就滿意了,但一個 span 證明的是
  「我在這裡看過」,不是「我看過所有它會出現的地方」。沉默是對範圍的否定判斷,
  我做成了對單點的肯定引用。
- **CR-02 在我的實作裡其實不是 bug** —— `claimRecord()` 可以正常建立有 span 的
  來源主張,`asSourceClaim()` 只擋改標籤那條路。但 GPT 從我的描述讀不出這一點,
  那就是**契約沒寫清楚**,照它說的補。
- **CR-01 我同意一半。** 我的 `closureMet` 確實只管記帳,但我沒有提供任何東西讓
  下游知道「這份文件只讀了三頁」。`closureMet` 跟 `extractionComplete` 要分開。
- **X-01 最值得記。** 我的 `coverageOf(page)` 回一個三態,而一頁裡文字成功、
  圖內公式失敗是常態。頁層級的狀態會把那個蓋掉。
