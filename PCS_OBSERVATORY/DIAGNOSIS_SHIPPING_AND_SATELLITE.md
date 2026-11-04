# 兩個「沒有資料」的來源 · 診斷 · 2026-11-05

> **唯讀。** 沒有改任何程式、沒有部署、沒有動任何金鑰。
> 證據:正式 Worker 端點、Backend 原始碼
> (`~/Desktop/-PCS-Backend-knowledge-v2` @ `a337a57`)、
> 以及一次從一般瀏覽器發出的對照請求。

## 先更正我自己昨天給的兩個建議

昨天的清單裡我寫了兩句話,**兩句都是外行話,證據現在都否定了它們**:

| 我昨天說 | 實際 |
|---|---|
| 「AISstream 可能只差一把金鑰」 | **金鑰已經設定好了** |
| 「CelesTrak 的 403 很可能是 User-Agent,先試改 UA 比換來源便宜」 | **UA 早就改成瀏覽器的了** |

兩個都是我在沒讀 Backend 原始碼的情況下推測的。下面是讀完之後的實況。

---

## 一、`shipping` / AISstream —— 不是金鑰

### 設定早就在了

`cloudflare/src/providers/aisstream.js`:

```js
if (!env?.AISSTREAM_API_KEY)
  return stale(previous, "AISSTREAM_API_KEY is not configured", attemptedAt, "NOT_CONFIGURED");
```

沒有金鑰時狀態會是 **`NOT_CONFIGURED`**。而實際觀測到的是:

```
status        ERROR
auth_status   NOT_CONFIRMED
error         "AISstream connection opened but produced no geolocated
               vessel records during snapshot window"
```

**所以金鑰存在,而且程式走到了更後面。**

### 連線確實開了,訂閱也送了

```js
socket.addEventListener("open", () => {
  opened = true;
  socket.send(JSON.stringify({
    APIKey: env.AISSTREAM_API_KEY,
    BoundingBoxes: GLOBAL_PORT_BOUNDS,
    FilterMessageTypes: ["PositionReport", "StandardClassBPositionReport",
                         "ExtendedClassBPositionReport", "LongRangeAisBroadcastMessage"],
  }));
});
```

三件事可以從錯誤字串反推:

1. **socket 開了** —— 否則會是「closed before authentication subscription」
2. **AISstream 沒有回傳 error 封包** —— 否則會是「AISstream provider error: …」
   (金鑰無效時 AISstream 會回 error 封包,所以金鑰**很可能是有效的**)
3. **15 秒的快照視窗內,一筆符合條件的訊息都沒有**

```
durationMs   15000      快照視窗 15 秒
maxRecords   2000
BoundingBoxes            約十個港區方框(新加坡、英吉利海峽、洛杉磯、
                         台灣海峽、地中海、紐約、日本、北海…)
```

### 所以真正該查的是什麼

**不是金鑰,是「為什麼 15 秒內一筆都沒有」。** 三個候選,我沒有能力在唯讀
範圍內分辨:

* 視窗太短 —— 15 秒對一個訂閱剛建立的連線可能不夠
* 訂閱被靜默拒絕 —— AISstream 對某些格式問題不一定回 error
* Worker 的 WebSocket 收不到 —— 連線開了但訊息沒進來

**要分辨,需要一次帶記錄的診斷執行**(把前幾筆原始封包印出來),
而那是 Backend 的改動,不在本輪範圍。

**重點:在查清楚之前不該撤掉它。** 它不是「沒有來源」,是「有來源、
有金鑰、連得上、但拿不到東西」。

### 另外:`shipping` 這個圖層本身是刻意的 metadata_only

```js
{ id: "shipping", provider: "NOAA Marine Cadastre",
  endpoint: "https://marinecadastre.gov/ais/", parser: "metadata_only",
  partial_reason: "No sustainable anonymous public live vessel-position API
                   is configured; no vessel positions are inferred." }
```

它指的是一個**歷史檔案的目錄頁**,`parser` 就叫 `metadata_only`。
所以 `shipping` 跟 AISstream 是**兩件事**:前者是設計上的中介資料,
後者是另一條想取得即時船位的線。我昨天把兩者混在一起講了。

---

## 二、`satellite-observations` / CelesTrak —— UA 早就改過了

### 設定

```js
{ id: "satellite-observations", provider: "CelesTrak",
  endpoint: "https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=json",
  user_agent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) … Chrome/125.0 Safari/537.36",
  timeout_ms: 20000, retry_attempts: 2 }
```

**瀏覽器 UA、20 秒逾時、重試兩次,全都已經做了。**

而且設定檔自己把現況寫進去了:

```
authentication_requirement: "The configured CelesTrak request currently returns HTTP 403."
```

### 對照實驗:同一個網址,從一般瀏覽器

```
HTTP 200 · application/json · 7,076,324 bytes · 2,587 ms
head: [{"OBJECT_NAME":"CALSPHERE 1","OBJECT_ID":"1964-063C",
        "EPOCH":"2026-11-04T08:52:05.277792", …
```

**CelesTrak 沒壞、沒擋這個網址、2.6 秒就回 7.08 MB。**

所以阻擋發生在**別的維度**上,而不是網址或 UA:很可能是 Cloudflare Worker
的出口位址被拒、或是頻率限制,也可能是 **7 MB 的回應在 Worker 裡
20 秒內處理不完**(今天的錯誤正好是 `provider_timeout`,前天是 `403`
—— 兩種失敗都出現過)。

**我沒有辦法在唯讀範圍內確定是哪一個**,因為那需要從 Worker 內部發一次
帶記錄的請求。

### 但有一件事比修好它更重要

即使 403 修好了,**這個圖層還是畫不出來**。設定檔自己說:

```
unavailable_reason:
  "Orbital positions require validated propagation from epoch-tagged
   GP/OMM elements; the configured upstream request also currently fails."

planned_adapter_interface:
  "Validated GP/OMM records propagated by an explicit orbit model with
   epoch and uncertainty metadata."
```

GP/OMM 給的是**軌道根數**,不是位置。要畫衛星就必須有一個**軌道傳播
模型**(SGP4 之類),而那個模型 PCS 還沒有。

**所以「修好 403」跟「有衛星圖層」是兩件事,中間還缺一個軌道模型。**
這一點直接影響你的「撤掉還是換掉」決定:**換一個資料來源不會讓這個
圖層出現。**

### 還有一個 7 MB 的架構訊號

7.08 MB 的 JSON,每次請求都從 Worker 去抓 —— 這跟六輪驗收長出來的
那個結論指向同一件事:

> 走 R2 成品那條路的可以算;走即時代理那條路的受限於單次請求。

`/api/ocean` 已經在做對的事(官方 toolbox 排程下載 → 私有 R2 → 成品)。
**`satellite-observations` 如果要活,應該走同一條路**,而不是每次請求
都去拉 7 MB。

---

## 三、所以「撤掉或換掉」的選項變了

| | 昨天我說的 | 查完之後 |
|---|---|---|
| `shipping` / AISstream | 可能只差金鑰 → 先查金鑰 | **金鑰在。要查的是 15 秒視窗內為何零筆,需要一次帶記錄的診斷執行** |
| `satellite-observations` | 先試改 UA 比換來源便宜 | **UA 早就改了。而且修好上游也不會有圖層 —— 還缺一個軌道傳播模型** |

### 我的建議(不是決定)

**兩個都先不要撤。** 理由不同:

* `shipping` —— 證據顯示它離成功很近(有金鑰、連得上、無錯誤封包)。
  撤掉等於丟掉一條已經接了八成的線。
* `satellite-observations` —— 撤不撤要看**你要不要軌道模型那件事**。
  如果深空那條線未來要用軌道資料,這個來源留著;如果不要,
  那它不只是「上游壞掉」,是整個功能沒有被設計完。

**真正該改的是兩者的狀態措辭。** 現在 `satellite-observations` 顯示的是
上游錯誤,但真正的原因是「缺模型」—— 這跟 `DELAYED` 蓋住兩件事、
`LIVE` 描述擷取而非新鮮度,是同一類問題:**狀態說的不是擋住它的那件事。**

---

## 本輪沒有做的

* 沒有碰任何金鑰、沒有讀取任何金鑰的值
* 沒有改 Backend、沒有部署
* 沒有對 AISstream 或 CelesTrak 發出任何帶認證的請求
  (對 CelesTrak 的那一次是公開網址、無認證、純讀取)
