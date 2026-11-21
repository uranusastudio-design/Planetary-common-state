# LI-P08B:GDACS 官方語意稽核

2026-11-20（台北）。唯讀查證:讀官方文件與 GDACS 自己的封存檔,沒有改任何資料。
結果寫在 `cloudflare/src/pcs/change-classification.js` 的 `GDACS_SEMANTICS_AUDIT`,
測試 `test/change-classification.test.js`(21 條)。

## 查了哪些來源

1. GDACS 官方 API quickstart v1 / v2(`gdacs.org/Documents/2025/`)
2. IFRC Monty STAC extension 的 GDACS 對應(第三方,但寫得最仔細)
3. **GDACS 自己的逐 episode 封存檔**,直接讀:
   `gdacs.org/contentdata/resources/{type}/{eventid}/rss_{eventid}_{episode}.xml`

官方 quickstart 只把 `fromdate` / `todate` / `alertlevel` / `eventlist` 當查詢參數列出來,
**沒有定義任何回應欄位**。真正有用的是第 3 項。

## 逐欄裁定

| 欄位 | 官方有無定義 | 裁定 |
|---|---|---|
| `episodeid` | 部分 | 事件的一個 episode;`(eventid, episodeid)` 是單位 → `EVENT_DESCRIPTOR` |
| `datemodified` | **沒有** | 任何來源都查不到定義。行為上是刷新時鐘 → 維持修訂時間、語意 `UPDATED` |
| `fromdate` | 有 | 事件起始時刻 → `HISTORICAL_FACT` |
| `todate` | 部分 | Monty 說是事件結束時刻;本處當**有效窗口的代理**使用 → 標 `PROXY_UNDOCUMENTED` |
| `region`(`country`) | **沒有** | GDACS 只定義 `iso3`;人類可讀的國家清單沒有定義、沒有修訂規則 → **維持 `UNDECLARED`** |
| `title`(`name`) | 很弱 | Monty 只說「事件名稱」,沒有說何時可以改名 → **維持 `UNDECLARED`** |

GPT 的指示是「沒有足夠證據前維持 UNDECLARED,不得自行填補」。`region` 與 `title` 就留著,
那些步驟會永遠是 `UNRESOLVED`,而那是證據不足的結果,不是程式錯誤。

`todate` 的代理身分有實證:FL-1104081 的 episode 15 與 16 **共用同一個 `todate`**(9/3),
episode 17 才推進到 9/7;EQ-1573141 的 `fromdate` 等於 `todate`,是一個瞬間。
行為符合「有效窗口的結束」,但沒有任何官方文字這樣寫,所以標成代理。

## 四個發現

### 一、PCS 漏掉的 73 個 episode,**全部**可以從 GDACS 自己的封存取回

逐一測過:**73 / 73 回 HTTP 200,每一筆都是完整記錄。**

這改變了 LI-P07 Task A 那個數字的身分。45.9% 量的是**即時輪詢**捕捉到多少,
而漏掉的 54.1% **不是消失了,是沒去拿**。

> **那是取樣缺口,不是證據缺口。**

這也修正了 LI-P06B 的措辭:報告裡說「中間那 73 版發生過什麼,PCS 沒有資料,
也不可能回填」—— 後半句錯了,對 GDACS 而言是可以回填的。
(對 USGS 仍然不行:USGS 沒有版本識別。)

把捕捉率從 62/135 拉到 135/135 是一個新的工作項目,需要授權,本輪沒有做。

### 二、封存檔有逐 episode 的 `pubDate`,即時端點沒有

FL-1104081:episode 15 = 9/3 06:59、16 = 9/4 10:52、17 = 9/6 06:24 GMT。

這是**每一版自己的發布時刻** —— 相當於 NOAA 的 `sent`。
PCS 用的 `geteventlist` 只給 `datemodified`,拿不到它。
也就是說 **GDACS 其實有 SENT 語意的時間,PCS 沒有在收。**
若要把 GDACS 納入與 NOAA 可比較的延遲序列,這是關鍵的一塊。

### 三、`alertlevel` 不是單調的,儘管文件說它是「至今所有 episode 的最高級」

Monty 寫:事件層級的 `alertlevel`「是至今所有 episode 的最高級」。
但 EQ-1573141 在 PCS 的語料裡從 **Red(3)降到 Orange(2)**,
而現在封存檔顯示的是 `alertlevel = Red`、`alertscore = 2.07`。

**它是一個會被重算的量,而且會往下掉。** 不可以當成跑動最大值。

### 四、PCS 讀的是事件層級的 `alertlevel`,不是 `episodealertlevel`

`providers/gdacs.js` 用 `p.alertlevel` 與 `p.alertscore` 組出 `why_it_matters`。
但封存檔顯示兩者會不同 —— FL-1104081 的 `alertlevel` 是 Orange,
`episodealertlevel` 卻是 Green。

所以 **PCS 存的不是那一版的嚴重度**。這是一個對應錯誤,
但修它要動擷取路徑,需要明確授權,本輪只記錄。

## 仍然不確定的

- `datemodified` 由什麼觸發
- `region` 是會被**修正**還是只會**擴張**
- 改名算更正還是換名
- episode 在什麼條件下被建立

這四項沒有任何來源說明。維持 `UNDECLARED`,分類器維持 `UNRESOLVED`。

## 建議(未執行,需授權)

1. **GDACS episode 封存回填** —— 73 版可取,能把捕捉率補到 135/135,
   並且順便取得逐版 `pubDate`。
2. **改收 `episodealertlevel` 與 `episodealertscore`**,並把它們存成來源欄位而非 PCS 文案;
   存成來源欄位之後,它們的變動才能用有效時間判斷是升級(演變)還是重算(修訂)。
3. 兩項都會動到擷取路徑,屬於 Gate 2,不在本輪。

## 本輪沒有做

不執行 0014 或 0015、不修改 production D1、不改 `jobs.js`、不部署、
不自行填補未知定義、不解除 `L_I` 或 `F_theta` 的 HOLD。
