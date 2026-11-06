# Observation Body freeze

User directive recorded 2026-11-06 (Asia/Taipei): Observation Body has been reviewed and is frozen, except **Deep Space** and **Scientific Cartography**.

- Preserve the existing behavior, appearance, controls, body selection, imagery, lighting, ephemeris values, units, provenance, and unavailable/error states for the Sun, planets, Moon, and other selectable satellites in Observation Body.
- Do not refactor, redesign, replace assets, change calculations, or change API contracts for those frozen features during unrelated fixes or construction. A future explicit user instruction targeting a frozen feature is required to change it.
- Deep Space and `PCS_OBSERVATORY/scientific-cartography/` remain open for development. Their exemption does not authorize changes to the other Observation Body targets.
- Shared files such as `PCS_OBSERVATORY/app.js`, `index.html`, styles, rendering utilities, and backend consumers are not frozen wholesale. Changes for exempt or unrelated features must leave frozen behavior intact; inspect the affected call paths and run relevant existing regression tests before committing.
- Normal live data refresh remains enabled. This is a development-scope freeze, not a freeze of observation timestamps or a claim that numerical data has received independent scientific validation.
- Do not remove or weaken frozen-feature tests to make later changes pass. If a shared change cannot preserve the frozen behavior, stop that part and obtain explicit user direction.

Reference frontend baseline: `e82bb0bf` (imagery recovery fix). Backend companion baseline: `b983fd4` in `uranusastudio-design/-PCS-Backend`. These identify the accepted development baseline; they do not attest to deployed versions.
