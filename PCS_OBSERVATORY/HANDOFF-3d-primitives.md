# Handoff — 3D primitive dictionary and Workspace integration

Updated 2026-09-22. Read this first when waking (醒來).

## Where things stand

- Frozen v1.0 (human visual acceptance by Alvin): 01 Sphere, 02 Ellipsoid,
  03 Cube/Cuboid, 04 Cylinder, 05 Cone, 06 Point Cloud.
  Registry: `pcs-primitive-registry.js`; acceptance sheet:
  `primitive-acceptance-sheet.md`; upload test paper:
  `primitive-binding-test-paper.md` (12 drawn · 8 placed · 7 refused);
  CSV test data: `primitive-point-cloud-test-data.csv`.
- **Next: 07 3D Curve** — spec in `primitive-curve-design-notes.md`
  (open since Point Cloud froze). Scope asked of GPT on 2026-09-22 (answer in
  the ChatGPT conversation 「圓錐下一步與示意圖」).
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
