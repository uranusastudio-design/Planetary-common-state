/**
 * pcs-public-submission-id.mjs — 提交者的加鹽雜湊
 *
 * 這個函式本來住在 pcs-public-submission.mjs 裡,搬出來的理由是一個具體的
 * 失敗:
 *
 *   它需要 `node:crypto`,而那是一個**頂層 import**。ESM 的頂層 import 會
 *   被提升並在模組求值前解析,所以整支 pcs-public-submission.mjs 在瀏覽器
 *   裡直接載不進來 —— 即使瀏覽器永遠不會呼叫這個函式。
 *
 *   結果是 pcs-submit-controller.js(它只需要 minimiseForSharing)在頁面上
 *   一行都跑不了,而它的 18 個測試全部在 Node 裡通過。那些測試測到的是
 *   「這段邏輯對」,不是「這段邏輯在它要跑的地方跑得起來」。
 *
 * 所以 Node 專用的東西搬到 Node 專用的檔案,共用的那支留在兩邊都載得進來
 * 的狀態。
 *
 * 目前產品程式沒有任何一處呼叫它 —— 後端用自己的 src/knowledge/identity.js
 * (HMAC + Web Crypto,帶 salt_version),那份註解也明寫它刻意不用這一支。
 * 這裡保留它,是因為它是那個設計的參考實作,而且測試用它產生成對的身分。
 */
import { createHash } from "node:crypto";

/** 提交者身分:加鹽雜湊,夠做速率限制與審計,不夠還原是誰。 */
export function submitterId(raw, salt) {
  if (!salt) throw new TypeError("提交者雜湊需要鹽;把鹽寫死在程式裡等於沒有鹽");
  return createHash("sha256").update(`${salt}:${String(raw ?? "")}`).digest("hex").slice(0, 24);
}
