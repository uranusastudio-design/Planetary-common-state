# R3 · ACLED 連接器診斷

> 2026-11-16 · 依 GPT 當日裁示 R3:**獨立調查、保留錯誤證據、未恢復前不得以其他來源冒充。**
> **沒有使用任何 ACLED 憑證、沒有部署。** 上游探測全部用明顯無效的佔位值。

## 結論

**`ACLED_OAUTH_UPSTREAM_ERROR` 是一個分類不足造成的籠統標籤。**
實際狀態是 **HTTP 400**,而 ACLED 依 RFC 6749,
**把「帳號被拒」也回成 400 `invalid_grant`,不是 401。**

PCS 的分類器只特判 401 與 403,所以**每一次憑證被拒都落進那個通用桶子**,
連接器從來說不出「請求錯了」與「帳號不被接受」的差別。

---

## 一、線上證據

```
GET /health/acled
{
  "configured": true,          ← 憑證有設定
  "oauth_ok": false,
  "upstream_status": 400,      ← 不是 401、不是 403、不是 Cloudflare 挑戰
  "upstream_ok": false,
  "records": 0,
  "error_code": "ACLED_OAUTH_UPSTREAM_ERROR"
}
```

對照同時間其他來源:

```
/health/gdelt   upstream_ok true  · 3,138 筆 · last_success 2026-11-16T07:00:45Z
/health/gdacs   upstream_ok true  ·     8 筆 · last_success 2026-11-16T06:01:02Z
/health/openweather  upstream_status 200
```

---

## 二、上游探測(不帶任何真實憑證)

| 送出的 | 回應 |
|---|---|
| 缺 `username` | `400 {"error":"invalid_request","hint":"Check the \`username\` parameter"}` |
| 佔位帳密 + 完整參數 | `400 {"error":"invalid_grant","error_description":"The user credentials were incorrect."}` |
| 佔位帳密 + 拿掉 `scope` | **同樣的憑證錯誤** |

**兩件事因此確定:**

1. **端點還活著,而且 PCS 送的請求結構是合法的。**
   拿掉 `scope` 得到同一個憑證錯誤,表示 `client_id=acled` 與參數形狀都被接受。
2. **ACLED 用 400 + `invalid_grant` 表示憑證被拒。**

---

## 三、最可能的原因 —— 以及我**沒有**證明的部分

**證據指向:儲存的 `ACLED_EMAIL` / `ACLED_PASSWORD` 不再被接受**
(過期、改過、或帳號需要重新註冊)。

**但我沒有證明它。** 要證明就得用真實憑證去打那個端點,**我不碰密鑰**。
而且 PCS 自己把能證明的那一行丟掉了:

```js
// classifyFailure 有抓到 bodySummary,但快取只存 errorCode
error: oauth.errorCode,
```

所以線上看得到的只有代碼,看不到 ACLED 說了什麼。

**依 GPT 的標準,這一段是推論,不是已確認根因。**

---

## 四、最小修復(已寫、已測、未部署)

### 4.1 分類 `invalid_grant` 與 `invalid_request`

```js
const errorCode = oauthError?.error === "invalid_grant"  ? "ACLED_OAUTH_INVALID_GRANT"
                : oauthError?.error === "invalid_request" ? "ACLED_OAUTH_INVALID_REQUEST"
                : "ACLED_OAUTH_UPSTREAM_ERROR";
```

### 4.2 `/health/acled` 帶出三個結構化欄位

只取 JSON body 的 `error` / `error_description` / `hint`,
**原始 body 仍然永不外露**,而且再過一層帳密遮蔽:

```js
// 這三個欄位指的是參數名或帳號未被接受,都不是憑證本身。
// 仍然遮蔽,因為「目前還沒回傳過秘密」與「不可能回傳秘密」是兩回事。
function redactCredentials(oauthError, env) { … }
```

### 4.3 四個回歸測試

| | 鎖住什麼 |
|---|---|
| T1 | 帳號被拒 → `ACLED_OAUTH_INVALID_GRANT`,**不再是通用錯誤** |
| T2 | 請求格式錯 → `ACLED_OAUTH_INVALID_REQUEST`,並帶出 `hint` |
| T3 | 無法辨識的 400 → 仍是通用錯誤,`upstream_error` 為 null |
| T4 | **帳密不得從那三個欄位漏出去**(餵一個把帳密寫進 description 的回應,輸出必須是 `[REDACTED]`) |

```
acled-connection  17 測試 · fail 0
cloudflare 全套   375 · pass 373 · fail 0 · skipped 2
```

---

## 五、部署之後會知道什麼

`/health/acled` 會從

```json
{"error_code": "ACLED_OAUTH_UPSTREAM_ERROR"}
```

變成其中之一:

* `ACLED_OAUTH_INVALID_GRANT` + `"The user credentials were incorrect."`
  → **憑證問題,要你去 ACLED 重新取得並更新 secret**
* `ACLED_OAUTH_INVALID_REQUEST` + `hint: "Check the X parameter"`
  → **API 契約變了,要改程式**

**在那之前不要猜是哪一個。**

---

## 六、GPT 的另一條要求:不得冒充

> 未恢復前不得以其他來源冒充 ACLED 或宣稱 PARADE 資料完整。

現況**已經符合**,而且 R2 的契約把它變成有測試保護的:

```
category_status.PARADE = { state: "BROKEN_PIPELINE", reason: "acled: BROKEN" }
```

R2 的 `DATA_STATE` 把 `SOURCE_UNAVAILABLE` 與 `ZERO_IN_SCOPE` 分開,
並有一條測試明寫:**ACLED 壞掉時,PARADE 不得讀成「沒有遊行發生」。**

---

## 七、順帶更正稽核報告的一筆

[`PCS-LI-P01-DATA-AUDIT.md`](PCS-LI-P01-DATA-AUDIT.md) 把 **GDACS 標成 `NOT YET VERIFIED`**,
理由是一次觀察分不出「沒有災害」與「擷取停了」。

**`/health/gdacs` 回答了這個問題:**

```
upstream_ok true · records_received 8 · last_success_at 2026-11-16T06:01:02Z
```

**擷取是成功的,今天早上收到 8 筆。** 之所以 D1 沒有新列,
是那 8 筆都已經存在。**GDACS 應改判 PASS。**

我當時沒有想到去看 `/health/*` 那一組端點 —— 它們一直都在。
