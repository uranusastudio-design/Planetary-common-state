# Angular Sky Renderer Audit

## Scientific semantics

- Mode: `ANGULAR_SKY`, opt-in.
- Observer/origin: Sun (`PCSPhase3Coordinates.FRAME.sun`) in the current Milky Way display transform.
- Direction: ICRS RA/Dec transformed through the IAU ICRS-to-Galactic matrix.
- Distance: not applied.
- `angularSkyDisplayRadiusKpc=4` is only an internal display-control input; its mapped scene radius is not an astronomical distance.
- Three low-alpha great-circle guides, dashed mode badge, white outlines, and disabled Cartesian focus distinguish angular localization from physical points.

## Runtime lifecycle

Each load removes both point and guide collections before rebuilding. Ten alternating Physical/Angular selections produced a stable primitive range of 18–19; the difference is the three-guide `PolylineCollection`, not accumulation.

Scale-aware Angular Sky acceptance rendered 96 Milky Way pulsars, 301 Milky Way XRB directions, three Magellanic pulsar/magnetar directions, and SN 1987A alone or four valid Magellanic directions combined. Galactic Center rendered zero compact directions because the current snapshot has no explicit GC compact membership. The global 21,596-row SIMBAD SN catalog is not injected into Milky Way or Galactic Center.

## Visual evidence

1. `01-milky-way-only.png`
2. `02-milky-way-gaia.png`
3. `03-milky-way-dm-3d-pulsars.png`
4. `04-milky-way-angular-pulsars.png`
5. `05-milky-way-xrb-physical.png`
6. `06-milky-way-xrb-angular.png`
7. `07-milky-way-valid-supernova-only.png`
8. `08-magellanic-valid-compact-physical.png`
9. `09-galactic-center-valid-compact-physical.png`

Evidence directory: `~/.openclaw/workspace/artifacts/milky-way-compact-spatial-repair/`.

Automated rendering proves implementation behavior, not human scientific acceptance.
