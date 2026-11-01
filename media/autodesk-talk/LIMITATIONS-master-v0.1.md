# PCS × Autodesk — working master v0.1: technical and scientific limitations

Built 2026-11-01 by Claude under the "COMPLETE THE FILM" directive (continuous execution, no
chapter-by-chapter acceptance). **Not for release.** Alvin reviews the whole film before anything
goes to Autodesk.

Files: `out/pcs-autodesk-master-v0.1.mp4` (45:00, 1920×1080, 30 fps, H.264, no audio),
`subtitles/pcs-autodesk-master-v0.1.{en,zh-Hant}.srt`, `out/pcs-autodesk-master-v0.1.manifest.json`.

## 1. Who wrote what

| Section | Time | Picture | Narration | Status |
|---|---|---|---|---|
| Cold Open | 00:00–00:20 | v1.2 | GPT | FROZEN by Alvin |
| §1 Origin | 00:20–04:00 | v0.1 | GPT | FROZEN by Alvin |
| §2 | 04:00–09:00 | v0.1 | GPT (version B, chosen by Alvin) | FROZEN by Alvin |
| §3 | 09:00–17:00 | v0.2 | GPT; one sentence corrected (§3 below) | not reviewed |
| §4 | 17:00–27:00 | v0.1 | GPT; **26:00–27:00 has none** ("Narration pending — GPT" on screen) | not reviewed |
| §5 | 27:00–37:00 | v0.1 | **Claude draft** | GPT review pending |
| §6 | 37:00–42:00 | v0.1 | **Claude draft** | GPT review pending |
| §7 | 42:00–45:00 | v0.1 | **Claude draft** | GPT review pending |

GPT could not be reached from this session (Chrome was blocked from the ChatGPT page), so §5–§7
narration and all Traditional Chinese subtitles outside the Cold Open are Claude's drafts. Every
§5–§7 slate says "CLAUDE DRAFT".

## 2. What is missing

- **No narration audio.** The only English voices on this Mac are the compact macOS ones, which
  sound robotic. Subtitles carry the narration. Options, all for Alvin to decide: Alvin records it
  (recommended; the film is first person), a macOS Premium voice (a System Settings download), or a
  paid cloud TTS.
- **§4 26:00–27:00 "Research Boundaries"**: picture done (page statements quoted verbatim), no
  narration.
- **§2 Observation Body transition**: not added; §2 is frozen and was left unchanged.
- **§5 live Deep Space time-mode footage**: not recorded. §5 shows an explanatory animation
  built from the engine's numbers instead (see §4 below).
- **Figure Verdict**: not recorded separately.
- **Unified Field paper version**: §5 cites v2.0 (Downloads/iCloud, 2026-10-26, "not peer
  reviewed"); the end card also gives the v1.5 DOI. Which version to cite is Alvin's call.

## 3. Footage provenance

- All site footage was recorded from production between 13 and 22 October 2026. origin/main has
  moved 36 commits since (Observatory phases 9 and 10), so the live site may now differ from what
  the film shows. Captions that depend on state say "as displayed … 13 Oct 2026".
- §3 Cartography narration: GPT wrote "The Scientific Cartography workspace currently includes eight
  registered products". The page says eight for Laniakea alone (Halley has 9, the Local Group 5), so
  the line reads "For Laniakea alone, the Scientific Cartography workspace registers eight products."
- The Lean round trip in §4 is the Pauli version: only `ZXZX = −I` typed, no paper named. The
  zip downloaded on camera (SHA-256 908e382a…) was built on this Mac with Lean 4.35.0 during the
  take. The build log is shown verbatim as a labelled replay, not real time.
- The re-encoded working copies in `public/` (keyframe every 15 frames, for render stability) are
  derived from the original takes in `out/*-footage/`, which are unchanged.

## 4. Scientific limits shown or stated in the film

- **Lean**: the five checked theorems are X·X = I, Z·Z = I, ZX = −XZ, Y = iXZ, XY = iZ.
  ZXZX = −I follows from them but is not one of them; the film says so on screen. A user-reported
  local build is not PCS-verified and does not prove any research claim.
- **§5 engine numbers** (data/s5-engine-2026-10-13.json): production `deep-space-temporal-state.js`
  run unchanged over cached JPL Horizons DE441; Jupiter light time 2879.74408187895 s, identical
  to the value verified on production on 2026-10-13. The engine models light travel time only:
  **no aberration, no relativistic corrections**. The animation compresses orbital radii (√AU) and
  exaggerates the OBSERVED–SYNCHRONIZED offsets; both are stated on screen.
- **Unified Field v2.0**: not peer reviewed, no experimental validation, not a completed unified
  field theory — all stated in narration and on screen, with the paper's own stopping rule and
  invariants (UNKNOWN ≠ 0 · UNOBSERVED ≠ RECONSTRUCTED · RECONSTRUCTED ≠ DIRECTLY OBSERVED).
- **§6**: PCS has not solved any Hilbert or Millennium problem; only the Poincaré conjecture is
  solved (Perelman). The A–D levels are the author's own assignments (v3.0 §13.4: borderline
  cases may be disputed); the alignment JSON is marked NEEDS_VERIFICATION.
- **Sketch pipeline**: shapes are PCS_DERIVED_SKETCH · UNSUPPORTED, not figures from the paper.
- **Laniakea**: 4,079 reconstructed voxels, not observed galaxies; source layer HUMAN_ACCEPTED,
  the cartography product HUMAN_REVIEW_PENDING, `frozen: false`.
- **52-entry reference corpus** in Formula Explorer is provisional (0 entries checked by a person).

## 5. Site bugs visible in the footage (not fixed; fixing needs Alvin's authorisation)

1. Paper Analysis reads "the Poincaré conjecture" as the authors calling something a conjecture
   (`pcs-paper-workbench.js:93`, bare `conjecture` / `猜想` in the CONJECTURE pattern). The film
   labels the row as a known misread.
2. MPLI says an expression "can be carried across" from Formula Explorer; there is no link.
3. The home-page MPLI card says 3 rewrite rules; the MPLI page says 4.

## 6. Storage

`out/` and `public/` are not in git and live inside a temporary worktree. Copy `out/` somewhere
permanent before this worktree is cleaned up.
