# Handoff — 3D primitive dictionary and Workspace integration

Updated 2026-09-23. Read this first when waking (醒來).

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
  **Next: 08 Surface** — spec, decisions and schematic in
  `primitive-surface-design-notes.md`.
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
