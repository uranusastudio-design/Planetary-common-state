# Phase 5 Track A Report — Deep Space Viewer

## Implemented batch

Track A reuses the already deployed Kepler/Gaia bundle and its canonical `kepler-target:*` identities. No new three-dimensional geometry is inferred.

- Canonical target lookup now accepts the stable record ID in addition to name, KIC, Gaia source ID, and aliases.
- A Cartography return route with `context=milky-way` restores the Milky Way context and opens the matching Kepler object card.
- Track B point selections link to the existing Track A host object.
- The return URL is removed after restoration, preserving safe refresh/back behavior.

## Scientific constraints

- Frame: Gaia-CRF3 / ICRS at J2016.0, with original KIC coordinates retained by the source bundle.
- Distance is catalog/model metadata and is not re-labelled as a direct measurement.
- Missing radial velocity remains unavailable; it is never substituted with zero.
- Exoplanets use their host-star angular catalog position. No resolved planet position, orbit, trajectory, or inferred 3D geometry is claimed.

## Verification

- Unit test: canonical `kepler-target:*` lookup and existing Kepler scientific invariants pass.
- Real browser return test: `kepler-target:757450` restores `milky-way`, opens the Kepler-75 object card, and produces zero console, HTTP, or network failures.
- Existing camera, LOD, search, and object-card behavior is preserved; this batch only adds canonical return-state resolution.

## Limitation

The viewer's general selected-body debug field remains `sun` while the Kepler object card carries the restored scientific identity. Acceptance therefore keys on context plus object-card identity, not an unrelated Solar System selection field.
