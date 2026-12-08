# Research & Work Journal — work record

- Date: 2026-12-08 (Asia/Taipei)
- Module: Research & Work Journal (研究與工作日誌)
- Base: `main` at `dc3d39f3`
- Status: built and locally accepted. Not yet deployed; not frozen (a freeze needs the author's word after he has seen it live).

This record is AI-generated. The journal text itself is the author's, entered as written.

## What was added

A block on the observatory's release banner, left column, directly under "PCS 原則 · HUMAN × MACHINE / 人機合作". It shows the latest journal entry: date, text, closing lines, signature. The first entry is dated 2026-12-08.

## Files

New, all under `PCS_OBSERVATORY/research-journal/`:

| File | Purpose |
| --- | --- |
| `journal-data.js` | The records. One object per entry: `id`, `date`, `category`, `title_zh`, `title_en`, `content_zh`, `content_en`, `quote_zh`, `quote_en`, `author`. |
| `journal.js` | The reader. Draws the latest entry on the home page and every entry on the archive page. |
| `index.html`, `journal.css` | The archive page (歷史日誌 / Journal Archive), newest first. |
| `journal.test.js` | Seven tests: record structure, the 2026-12-08 text, ordering and dates, placement, untouched neighbours, styling limits, archive rule. |

Changed:

| File | Change |
| --- | --- |
| `index.html` | One `<aside class="research-journal">` after the human-machine block; two script tags after `release-center.js`; the `style.css` cache token changed to `research-journal-1`. |
| `style.css` | A `.research-journal` rule set before the "Deposited papers" rules, plus one entry in the existing narrow-screen rule. Existing rules are unchanged. |

No change to `app.js`, `i18n/*.json`, `release-center.js`, the papers list, the NTNU admission record, Deep Space, 4D, 5D, PCS-GEF, Scientific Cartography or any engine, formula, value, source or validation status. No new dependency, database, admin surface or API.

## How to add an entry

Append one object to the list in `journal-data.js` and change the `?v=` token on its script tag in `index.html` and `research-journal/index.html`. Do not edit or remove earlier entries. The home page shows the newest by `date`. The "歷史日誌 → / Journal Archive →" link on the home page appears by itself once there are two or more entries.

## Decisions made while building

- Language follows the site's existing rule, as the manifesto page does: zh-TW reads the Chinese text; English, Japanese and Korean read the English text. The labels live in `journal.js`, so the shared `i18n/*.json` files are not touched.
- This entry has no title of its own (`title_zh` and `title_en` are empty); the block heading is the module name.
- The block starts hidden and is shown only after an entry has been drawn, so a failed script leaves no empty box.
- On narrow screens the left cyan line is dropped, the same as the human-machine block.

## Acceptance, local preview (`http://localhost:4178`)

| Check | Result |
| --- | --- |
| Position | Directly under the human-machine block, same column, same left line. |
| Chinese and English text | Complete; matches the supplied text. Switching language redraws the block. |
| Text overflow, 1920 / 1440 / 1280 / 768 / 375 px wide | None; no horizontal page scroll. |
| Page height, Chinese | Unchanged at 1920, 1440 and 1280: the left column stays shorter than the papers column. |
| Page height, other languages | The banner grows by about 30 px in Japanese and Korean at 1920 and in Korean at 1440, because the English text is longer. |
| 768 px and below | Columns stack, so the block adds its own height (about 300 px in Chinese). |
| Archive page | Lists the entry; link back works. |
| Console | No error from the journal. The errors seen locally (state file 404, CORS on the backend) are from the local preview server and were there before. |
| Tests | Journal 7 / 7, manifesto 7 / 7. Full suite: 4,081 tests, 4,075 pass, 5 fail. |

The five failures are in files this change does not touch: Deep Space tablet header, outline builder, `phase3b-five-layer-overlay`, `phase3e-atnf-expansion`, and `milky-way-hmsfr-phase5`. They assert on `deep-space.js` and Scientific Cartography source text.

## Effect on existing modules

None found. The journal scripts read the page language and write only inside their own block.

## Not done

- Not pushed or deployed: a change visible on the live site is the author's to release.
- Not checked on the live site, on a real phone, or with a second entry in the data (the archive link's appearance is covered by a test of the rule, not by a second real entry).
