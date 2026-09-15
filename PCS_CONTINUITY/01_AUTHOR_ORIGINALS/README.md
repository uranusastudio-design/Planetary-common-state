# 01_AUTHOR_ORIGINALS

作者原件。**唯一**可標記為 `AUTHOR_ORIGINAL` 的位置。

任何經過翻譯、摘要、重新排版、AI 重建的內容都不屬於這裡 ——
它們屬於 [`../09_DERIVED_WORKS/`](../09_DERIVED_WORKS/)。

Hash 登記於
[`../15_INTEGRITY_MANIFEST/author-originals.manifest.json`](../15_INTEGRITY_MANIFEST/author-originals.manifest.json)。
Byte-exact 保存由 repo 根目錄 `.gitattributes` 的 `-text -diff` 規則保障。

---

## 現有內容

| 檔案 | DOI | 說明 |
|---|---|---|
| `millennium-v1.0.pdf` | [10.5281/zenodo.22734129](https://doi.org/10.5281/zenodo.22734129) | 七題與對應科技知識領域。地球 / 工程 handoff |
| `millennium-v2.0.pdf` | [10.5281/zenodo.22748615](https://doi.org/10.5281/zenodo.22748615) | 第二道門:天文物理 → 航太工程 |
| `millennium-v3.0.pdf` | [10.5281/zenodo.22769958](https://doi.org/10.5281/zenodo.22769958) | 數學與幾何推導。122 頁,含附錄 D–L |

三份都已在 Zenodo 取得 DOI。**Zenodo 是外部 custodian**,本 repo 的副本是第二份,
不是唯一份 —— 這符合 [`../19_CUSTODY/PRESERVATION_MODEL.md`](../19_CUSTODY/PRESERVATION_MODEL.md)
對複本的要求。

## V3.0 的宣稱邊界(讀任何衍生內容前先讀這段)

V3.0 標題頁自己寫著:

> This work does **not** claim a proof of any of the seven problems: of the seven,
> only the Poincaré conjecture is solved, and it was solved by Perelman.
> Every chapter states its remaining mathematical gap explicitly.

論文的四級證據階梯(V3.0 新增第四級):

```text
analogy is not structural mapping
structural mapping is not physical law
physical law is not mathematical proof
numerical agreement is not a theorem
```

附錄 K.9 進一步說明「兩把不同的尺」:

> These are not two stages of one path but **two different rulers**.
> Progress in the left column can come only from proof; progress in the right
> comes from sharper correspondences and stricter grading.
> This work contributes to the right column and not to the left.

任何引用本系列的衍生內容 **MUST** 保留這個邊界。見
[`../00_PROTOCOL/EVIDENCE_STATES.md`](../00_PROTOCOL/EVIDENCE_STATES.md)。
