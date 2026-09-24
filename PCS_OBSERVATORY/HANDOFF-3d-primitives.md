# Handoff — 3D primitive dictionary and Workspace integration

Updated 2026-09-23 (evening). Read this first when waking (醒來).

## Where things stand

- Frozen v1.0 (human visual acceptance by Alvin): 01 Sphere, 02 Ellipsoid,
  03 Cube/Cuboid, 04 Cylinder, 05 Cone, 06 Point Cloud, 07 Curve.
  Registry: `pcs-primitive-registry.js`; acceptance sheet:
  `primitive-acceptance-sheet.md`; upload test paper:
  `primitive-binding-test-paper.md` (12 drawn · 8 placed · 7 refused);
  CSV test data: `primitive-point-cloud-test-data.csv`.
- **07 3D Curve FROZEN v1.0** (Alvin, 2026-09-23, commit 12a83a8; 7.1–7.9
  run in his Chrome with the tab in front, all PASS).
- **Ordered data → Curve, done 2026-09-23** (the agreed step after the 07
  freeze): `pcs-point-cloud-binding.js` binds a table as a POLYLINE only when
  `order_by` is declared — in a Scientific Artifact Contract (topology
  ORDERED), in upload metadata, or in the CSV's own `# order_by: t` line.
  Without it the same table stays a point cloud. Row order and coordinates
  are never an order; ties / non-finite keys refused; a time column is
  recorded, no trajectory claimed. Model Space draws CURVE (DATA · OWN
  FRAME). Tests: `pcs-ordered-curve-binding.test.mjs` (12; mutations caught).
  Upload check L.13–L.15 with `primitive-curve-test-data.csv` (shuffled helix).
  Pipeline version s3-s5-v4, cache tag `ordered-curve-v1`.
- **08 Surface PASS, awaiting Alvin's visual acceptance** (2026-09-23):
  `pcs-primitive-surface.js` (PARAMETRIC: PLANE_PATCH, SPHERE, CYLINDER,
  TORUS, MOBIUS; IMPLICIT: IMPLICIT_SPHERE, IMPLICIT_CONE), convention (A)
  n = r_u × r_v outward so sphere H = −1/R (Claude's earlier "+1/R" was
  inconsistent; GPT agreed to (A)); pole = PARAMETERIZATION_SINGULAR and
  geometrically regular, cone apex = GEOMETRIC_SINGULARITY; Möbius
  NON_ORIENTABLE by one reversing loop, no loop ever proves ORIENTABLE.
  Tests `pcs-primitive-surface.test.mjs` (20; 9 mutations caught — one
  survivor found a gap: the scale test now spans 1e-6…1e7) and
  `pcs-primitive-surface-render.test.mjs` (8). Preview
  `primitive-surface.html`; acceptance sheet 8.1–8.10.
  Freeze words: 「記住：Surface 驗收通過，凍結。繼續 Mesh」.
- **Wake of 2026-09-23 (headless, via the wake script): could do neither task.**
  In that session the browser tools were disconnected and the network and test
  runner were not permitted (`curl`, `WebFetch`, `node --test` all refused), so
  the deploy could not be checked and the 08 report could not be sent to GPT.
  Git read-only worked; the tree was clean at 16c43e18. Both tasks below are
  still open. A headless wake can write files and commit, but not browse:
  anything needing Chrome or the network waits for an interactive session.
- **08 Surface FROZEN v1.0** (Alvin, 2026-09-23, commit 31f36ff8; 8.1–8.10 in
  his Chrome, all PASS).
- **09 Mesh PASS, awaiting Alvin's visual acceptance** (2026-09-23):
  `pcs-primitive-mesh.js` + renderer + `primitive-mesh.html`; six families
  including BROKEN_MESH; smooth I, II, K, H refused at any density; the
  underlying surface only from provenance; MANIFOLD needs vertex links, with
  the weaker edges-only answer kept beside it. Tests 18 + 7, ten mutations
  caught. Acceptance sheet 9.1–9.10.
  Freeze words: 「記住：Mesh 驗收通過，凍結。繼續 Volume」.
- **09 Mesh FROZEN v1.0** (Alvin, 2026-09-23, commit f6f605f9; 9.1–9.10 in
  his Chrome, all PASS).
- **10 Volume / Solid FROZEN v1.0** (Alvin, 2026-09-23, commit 9f62383c;
  10.1–10.10 in his Chrome, all PASS). He froze 10 **without naming the next
  entry**, so 11 Vector stays NOT_STARTED until he says so.
- Built as (was PASS, now frozen):
  `pcs-primitive-volume.js` + renderer + `primitive-volume.html`; four
  representations; drawn as interior samples so the picture says "region";
  a cut is a view and never the source of the volume; refusals each have a
  single-fault specimen (open / non-manifold / degenerate / inconsistently
  wound / self-intersecting boundary, reversed orientation, overlapping or
  zero cells, mass without density). Tests 13 + 6; ten mutations, the one
  survivor (scale-blind zero-cell test) closed. Acceptance sheet 10.1–10.10.
  Frozen; entry 11 Vector is not open.
- **Budget on stopping, 2026-09-23:** the weekly window was at ~94% used with
  the reset on 2026-09-27 05:00 UTC (13:00 Taipei). Entry 11 Vector should
  start after that reset: ask GPT for its spec and schematic first, as usual.
- **10 Volume spec received and saved** as `primitive-volume-design-notes.md`
  (GPT, 2026-09-23, with a schematic). Surface ≠ Mesh ≠ Solid; ∂Ω ≠ Ω; four
  representations; density is not part of the solid; a negative signed volume
  is an orientation failure; sixteen gates. **10 starts only after Alvin
  freezes 09.**
- **Cross-primitive test rule (from the 09 finding):** every rejection
  condition needs a single-fault specimen — everything valid except that one
  invariant — or the rule is untested.
- **09 Mesh spec received and saved** as `primitive-mesh-design-notes.md`
  (GPT, 2026-09-23, with a schematic in the conversation). Core line:
  Mesh ≠ Surface; triangular only; smooth I, II, K, H refused; the underlying
  surface is never guessed; six families including a BROKEN_MESH; seventeen
  gates. **09 starts only after Alvin freezes 08.**
- Deploy of 31f36ff8 confirmed live 2026-09-23 09:00 (interactive session);
  `primitive-surface.html` serves `PCSSurfacePreview`. 08 waits for Alvin's
  acceptance (8.1–8.10); 09 Mesh does not start before he freezes 08.
- **08 Surface spec received and saved** as `primitive-surface-design-notes.md`
  (GPT, 2026-09-22 16:45). Asked GPT for the 08 schematic and four decisions
  (H sign convention, Möbius orientability test, v1.0 families, order) — all
  four answered and recorded at the end of those notes.
- Workspace integration plan and status: `research-figure-integration-notes.md`
  (steps 1 dimension model ✓, 2 CSV → Point Cloud ✓, 4 contract validator ✓;
  step 3 07 Curve + ordered CSV binding ✓; step 5 = 12/13 then nD).
- Scientific Artifact Contract v0.1: `scientific-artifact-contract.md`.
  Deep Space is another lane: never edit its files; wait for its contract.
- Open decision for Alvin: units rule (GPT and I recommend storing value,
  unit, coordinate role and provenance separately, canonicalising later).
- Shared open issue: `VIEWER.ZOOM_RANGE` (registry SHARED_ISSUES).

## 畫圖任務目前到哪裡（2026-09-24 筆記）

- **凍結 10 / 16**：01 球、02 橢球、03 立方體、04 圓柱、05 圓錐、06 點雲、
  07 空間曲線、08 曲面、09 網格、10 體積／實體。全部經作者本人在他自己的
  Chrome 前景分頁逐項看過才凍結。
- **未開始 11–16**：11 向量、12 向量場、13 流線／管狀、14 等值面、
  15 三維軌跡、16 邊界與區域。**11 Vector 尚未開始**：作者凍結 10 時沒有
  指定下一個，所以不自行開工。
- **資料綁定**：CSV → 點雲（06）與「有序 CSV → 曲線」（07）都已上線；
  上傳驗收項目 L.11–L.15 在 `primitive-acceptance-sheet.md`。
- **下一步（要作者點頭才開始）**：11 Vector。照老規矩先向 GPT 要規格與
  示意圖，存成 `primitive-vector-design-notes.md`，再實作。
- **跨 primitive 的測試規則**（07–10 一路累積下來的）：
  1. 門檻一律無因次，並用夠大的尺度跨度（1e-6 … 1e7）做突變測試；
  2. 每一條拒絕條件都要有單一缺陷樣本——其他條件全部有效，只壞這一條；
  3. 繪圖參數（密度、光、剖面、顏色）永遠不得改變幾何。
- **另一條線的待辦**（不在本倉庫）：公式語料庫的 AI 時代公式候選佇列，
  見 `~/公式/physics-mathematics-corpus/00_INDEX/TODO_AI_ERA_FORMULA_QUEUE.md`。

## Working rules the author set

- One primitive at a time: PASS → Alvin looks → FROZEN → next. Never record
  a freeze without his explicit words.
- A primitive draws geometry and represents nothing; data decides meaning.
- Refuse what is not unique (normals, principal axes, Frenet N/B); a grazing
  view is a visibility boundary, not something to tune away.
- After each push and deploy: paste the report to GPT (Chrome, the
  conversation above) and take its next step. Insert text with the
  ProseMirror editor + execCommand('insertText'); send with the 傳送 button.
- Usage: stop at 5% remaining → 睡覺 (write handoff, commit, push, stop).
  Wake script: `~/.openclaw/workspace/skills/pcs-wake-claude/wake-claude.sh`.

## Mechanics

- Worktree branch `claude/vector-field-renderer`; fast-forward `main` in the
  root checkout and push; deploy takes ~5 minutes; verify with curl -L.
- Chrome: the tools drive tabs in the "Claude" tab group, which can sit in a
  background window — check `document.visibilityState` before an acceptance run
  Alvin is meant to watch, and pause between steps.
- Cloudflare MCP plugins (api, bindings, builds, observability): Alvin signed
  them in on 2026-09-22 in his own terminal; a session that starts after that
  should see them connected. Not needed for the primitive work.
- Bump `?v=` tags in index.html / runtime / model-space imports when a
  cached module changes (browsers keep modules 4 h).
- Full suite: `node --test *.test.js *.test.mjs` in PCS_OBSERVATORY.
