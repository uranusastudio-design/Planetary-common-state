# Dual-Track Integration Report

Date: 2026-10-26 (Asia/Taipei)  
Status: implementation and production verification complete; human acceptance pending.

## Interface contract

Track A → Track B transfers only declared fields:

| Field | Halley value | Rule |
|---|---|---|
| canonical object ID | `sbdb:1000036` | exact identity; no name-only substitution |
| coordinate frame | `HELIOCENTRIC_ECLIPTIC_J2000` | must match the selected product |
| epoch | active Track A ISO epoch | retained on return |
| source | `NASA/JPL SBDB` | displayed as request provenance |
| context | `solar` | determines the bounded return route |
| product | `solar-system-context` | registry hint, not a fallback license |

Track B validates the request against its supported-context table. A supported object with a mismatched frame reports `CONTEXT_MISMATCH`; an unsupported object reports `NO_COMPATIBLE_LAYER`. Neither state selects a related substitute.

## Return behavior

The return link adds a one-shot `cartographyReturn=1` request plus object/context/epoch. Track A waits for its asynchronous ephemeris loader, opens the shared Deep Space viewer, selects Halley, restores the epoch, pauses time evolution, renders the Object Card and then removes the return query. Navigation state is therefore restored without claiming browser-history reconstruction beyond these declared fields.

Laniakea also has a declared bridge contract (`pcs:watershed:laniakea`, Supergalactic Cartesian, source snapshot, Cosmicflows-4). Production QA verifies that its eight registered products are selected and the incompatible Halley overlay is hidden. The exact bidirectional restored-state acceptance target remains Halley; no broader cross-track compatibility is claimed.

## Failure behavior

- Missing object: browse registry with `NO_SELECTION`.
- Unsupported object: `NO_COMPATIBLE_LAYER` and no substitute view.
- Incompatible frame: `CONTEXT_MISMATCH` and no overlay promotion.
- Unsafe external return URL: ignored; return remains same-origin relative.
- Overlay asset failure: static published exports remain linked and the renderer reports an explicit gap.

## Local evidence

- Three viewport Cartography workflow: PASS at 1440×900, 768×1024 and 390×844.
- Compatible Halley context: PASS.
- Unsupported-object fail-closed behavior: PASS.
- Independent layer visibility/opacity: PASS.
- No horizontal overflow: PASS.
- Console/runtime errors and required-asset failures: 0/0.
- Track B → Track A exact return: PASS after fixing an asynchronous ephemeris-loader race.

Human acceptance: **PENDING**. Formal freeze: **NO**.
