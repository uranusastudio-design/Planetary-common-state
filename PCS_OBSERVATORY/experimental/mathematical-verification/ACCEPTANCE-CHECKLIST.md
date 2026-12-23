# MVL v1 — what to check, and what accepting it would mean

> **Record of 2026-12-18.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

For Alvin. GPT's ruling of 2026-12-18: 「完成本地驗收後提交 Alvin 實際操作」.
Ten of twelve gates pass locally; two can only be settled on the live site.
This is the part a person has to do.

**Accepting this means: the laboratory behaves as described and its limits
are stated honestly.** It does **not** mean arXiv:2611.38136v2 has been
verified, that RH is established, or that any proof has been checked.

## Running it

```bash
cd /private/tmp/claude-501/s/144978169953/scratchpad/mvl/PCS_OBSERVATORY && python3 -m http.server 4179
```

Then open `http://localhost:4179/`, press ENTER, and look in the research row
beside Scientific Cartography and 4D Viewer.

## What to check

| # | Check | Expected |
|---|---|---|
| 1 | The intro page | Unchanged. Logo, four languages, ENTER, the Clay tribute. Frozen, and nothing here touches it. |
| 2 | The research row | A fourth entry, **Mathematical Verification**, after 4D Viewer. |
| 3 | Body selection | Sun through Neptune, Deep Space: all behave exactly as before. |
| 4 | Click the new entry | The laboratory opens. |
| 5 | 中文 / EN | Switches both ways; nothing is left in the other language. |
| 6 | The breadcrumb | Returns to the observatory. |
| 7 | Paste any LaTeX | It reports statement and proof counts, never the text of what you pasted. |
| 8 | Compute something | e.g. `sqrt(2)` at 60 digits. |
| 9 | Build and download a report | Both formats. Open one: it should state what it does **not** establish. |
| 10 | "What this cannot do" | Read it. Say so if any line overstates what the page does. |
| 11 | The residual panel, Earth layers, snow and sleigh | All unchanged. |

## The judgement I cannot make for you

**Is the entry in the right place, and is its wording right?** Decided by
Alvin on 2026-12-18: it reads 「Mathematical Verification — Explore,
reproduce, and examine mathematical claims」, the wording GPT proposed. It
sits in the research row because you chose 「只加在研究導覽,首頁不動」.

The subtitle says what the page lets a reader do, and deliberately does not
say that it proves, verifies or settles anything. If a later reading finds
it still claims too much, that remains your call, not mine.

## Known limits, stated before you look

- **Lean is not installed** and the page offers no Lean interface.
- **PDF import always holds.** No text is extracted from a PDF.
- **SymPy runs only in a repository-side virtualenv.** It is not wired to the
  page and no visitor can reach it.
- **No SymPy check has been run against the paper.** Of its 2,869 displayed
  formulas, 2,802 carry no stated domain, so none is checkable without a
  human supplying one.
- **4 of the paper's 80 statements have been read.** 2 open questions, 0
  confirmed defects. 0 defects found is not 0 defects.
- **The privacy measurement is local.** Eight requests, all GET, all
  localhost, all before any input; the canary never left the browser. That is
  `VERIFIED_FOR_THIS_BUILD`, and the live site needs its own run.

## If you accept

Say so explicitly, and say whether you authorize deployment — they are two
separate decisions and GPT's ruling keeps them separate. Nothing is pushed
until you do. After deployment I re-run G08 (the canary, on the live site)
and G12 (cold and warm cache, and that rollback works), and only then is it
`PRODUCTION_FROZEN`.

If you would rather not deploy yet, the rollback plan in `ROLLBACK.md` is
written and the branch simply stays unpushed.
