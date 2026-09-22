# Handoff — 3D primitive dictionary and Workspace integration

Updated 2026-09-22. Read this first when waking (醒來).

## Where things stand

- Frozen v1.0 (human visual acceptance by Alvin): 01 Sphere, 02 Ellipsoid,
  03 Cube/Cuboid, 04 Cylinder, 05 Cone, 06 Point Cloud.
  Registry: `pcs-primitive-registry.js`; acceptance sheet:
  `primitive-acceptance-sheet.md`; upload test paper:
  `primitive-binding-test-paper.md` (12 drawn · 8 placed · 7 refused);
  CSV test data: `primitive-point-cloud-test-data.csv`.
- **In progress: 07 3D Curve** — spec and scope review in
  `primitive-curve-design-notes.md`. Done: `pcs-primitive-curve.js` (analytic
  families HELIX / CIRCLE / LINE_SEGMENT / CUSP / NEAR_STRAIGHT, reparam,
  POLYLINE, two arc lengths, scale-aware Frenet refusals, closure,
  self-intersections) + `pcs-primitive-curve.test.mjs` (15 pass; mutations
  for τ threshold, scale-blind thresholds, chain rule, sorted polyline all
  caught). Renderer `pcs-primitive-curve-render.js` done (fit to view,
  far-to-near segments, T/N/B only where defined, cusp marked, polyline
  vertices, no smooth frame on a polyline; 17 tests pass).
  Preview `primitive-curve.html` done; registry PASS; acceptance sheet 7.1–7.9.
  **Still to do, in order (after Alvin freezes 07):**
  preview in the PCS style of the others, registry status PASS with renderer +
  preview, acceptance sheet 7.x items, then the ordered CSV → POLYLINE binding
  (only when order is declared: metadata, a source sentence, or the reader —
  an `index` column name alone is not enough), scene support in
  `pcs-primitive-scene.js` (`drawPrimitive` case CURVE).
- **Pending read:** on 2026-09-22 the 07 report was sent to GPT with a question
  about **08 Surface** (parametric r(u,v) vs implicit F = 0, normals, first and
  second fundamental forms, K and H, singular points r_u × r_v = 0, boundary vs
  closed, orientability — Möbius band, scale-aware thresholds). Read the reply
  in the ChatGPT conversation and save it as `primitive-surface-design-notes.md`
  before building 08. 08 starts only after Alvin freezes 07.
- Workspace integration plan and status: `research-figure-integration-notes.md`
  (steps 1 dimension model ✓, 2 CSV → Point Cloud ✓, 4 contract validator ✓;
  step 3 = 07 Curve + ordered CSV binding; step 5 = 12/13 then nD).
- Scientific Artifact Contract v0.1: `scientific-artifact-contract.md`.
  Deep Space is another lane: never edit its files; wait for its contract.
- Open decision for Alvin: units rule (GPT and I recommend storing value,
  unit, coordinate role and provenance separately, canonicalising later).
- Shared open issue: `VIEWER.ZOOM_RANGE` (registry SHARED_ISSUES).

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
- Bump `?v=` tags in index.html / runtime / model-space imports when a
  cached module changes (browsers keep modules 4 h).
- Full suite: `node --test *.test.js *.test.mjs` in PCS_OBSERVATORY.
