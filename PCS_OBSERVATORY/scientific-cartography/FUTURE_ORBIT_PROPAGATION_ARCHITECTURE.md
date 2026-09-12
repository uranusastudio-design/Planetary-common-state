# FUTURE ORBIT / TRAJECTORY ARCHITECTURE — NO PROPAGATION IMPLEMENTED

This document reserves capability semantics only. It does not generate future Halley coordinates.

## Required future pipeline

`validated orbit solution → N-body integrator → planetary perturbations → comet non-gravitational A1/A2 → covariance propagation → Horizons comparison → candidate ephemeris → human review → Cartography`

Potential products: `ORBIT_PROPAGATION`, `TRAJECTORY_FORECAST`, `EPHEMERIS_TIMELINE`, `MULTI_EPOCH_ORBIT_MAP`, `UNCERTAINTY_CORRIDOR`, `POSITION_VS_TIME`, `VELOCITY_VS_TIME`.

Required fidelity: `MODEL-DERIVED / PREDICTED EPHEMERIS`, never `OBSERVED`.

| Horizon | Current status | Reason |
|---|---|---|
| +10 years | MODEL REQUIRED | Current accepted multiview is an osculating reference orbit, not a validated propagated comet ephemeris |
| +20 years | MODEL REQUIRED | Same; perturbation and uncertainty accumulation must be validated |
| +50 years | MODEL REQUIRED | Two-body propagation is insufficient for a high-precision claim |

No long-horizon coordinates or figures are created by this iteration.
