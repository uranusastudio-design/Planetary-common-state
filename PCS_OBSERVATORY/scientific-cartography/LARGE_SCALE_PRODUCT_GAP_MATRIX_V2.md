# PCS Scientific Cartography — Large-Scale Product Gap Matrix v2

Status: GAP INVENTORY COMPLETE / IMPLEMENTATION GATE

Backbone: canonical/source data → product filter → render input → Cartography output → Observatory UI.

Evidence rule: `CAN GENERATE = YES` means the existing deployed source/canonical files contain the required values. It does not create a new scientific claim. `NO` remains absent and fail-closed.

| Scale | Available canonical data | Current validated products | Missing supported products | Source | Frame | Units | Fidelity | Render type | Can generate | Blocker / limitation |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Local Group | 102 catalog members; 101 distances/Cartesian positions; 86 radial velocities; MW/M31/Rest subgroup labels | Galaxy catalog | Subgroup map; distance map; radial-velocity map; composite plate | McConnachie 2012 | ICRS/J2000 + heliocentric Galactic Cartesian | deg; kpc; km/s | Observed/catalog | 3D points, scalar-coded points, composite | YES | One record lacks distance/3D; 16 lack radial velocity; never fill them |
| Nearby Galaxy Groups | 77 group centres with catalog distances/velocities; 456 member galaxies, 228 with individual distance/3D | Group catalog; group-member catalog | Group distance map; group velocity map; member distance map; group/member composite | Kourkchi & Tully 2017 | ICRS/J2000 + Supergalactic Cartesian | Mpc; km/s | Observed/catalog + published derived distance | 3D points, scalar-coded points, composite | YES | Keep group aggregates distinct from individual galaxies; 228 galaxy distances remain unavailable |
| Virgo Cluster | 1,589 sky positions, M/P membership labels and radial velocities/redshift; cluster reference centre | Cluster member catalog | Membership-class map; radial-velocity/redshift sky map; cluster-centre context; composite | EVCC | ICRS/J2000 | deg; km/s; dimensionless z | Observed/catalog; membership model classification | Celestial point map, scalar-coded sky map, context/composite | YES | No individual distances; no 3D envelope; reference 16.5 Mpc is not per-member distance; no supported substructure geometry |
| Laniakea | 2,387 CF2 positions and peculiar velocities; 4,079 CF4 watershed voxels; CF4 attractor anchor | CF2 radial-velocity context; CF4 watershed voxels | CF2 catalog map; CF2 peculiar-velocity map; CF4 attractor anchor; observed/reconstructed composite | Cosmicflows-2; Cosmicflows-4 | Supergalactic Cartesian | Mpc; Mpc/h; km/s | Observed/catalog vs observation-derived reconstruction | 3D points/vectors, anchor, composite | YES | Observed and reconstructed layers must remain explicitly distinct; no rigid synthetic envelope |
| Local Cosmic Web | 6,643 CF4 galaxies; 7,924 groups; 4,361 2MRS points; 512 reconstructed velocity samples; 9 anchors; watershed/repeller boundaries | Watersheds; repellers; CF4 group catalog; reconstructed velocity | CF4 galaxy catalog; 2MRS context; reference anchors; composite | Cosmicflows-4 / 2MRS | Supergalactic Cartesian | Mpc; Mpc/h; km/s | Observed/catalog vs reconstructed | 3D points/vectors/boundaries, composite | YES | Density field is not exposed as a validated canonical render set; zone of avoidance remains unfilled |
| Cosmic Web | 48,041 galaxies; 2,686 groups; 18,054 density cells; 2,306 filament spines; 1,228 ZOBOV centres | Galaxy catalog; group catalog; density; filaments; void centres | Composite scientific plate | SDSS DR8 / BOSS DR12 | Observer-centred ICRS Cartesian | comoving Mpc/h | Observed/catalog + derived/reconstructed products | Multi-layer 3D composite | YES | Wall geometry unavailable; ZOBOV supports centres only, never boundary/volume |
| Observable Universe | Epoch/horizon/landmark context; representative CMB; Planck PR3 30–857 GHz maps; SMICA temperature and masks; TT/TE/EE spectra | Epochs; horizons; landmarks; representative CMB; 143/857 GHz; SMICA; TT/TE/EE | 30/44/70/100/217/353/545 GHz maps; SMICA confidence coverage; observational-context composite | Planck18/JADES; ESA Planck PR3 | ICRS radial; Galactic HEALPix; multipole space | Mpc; Gyr; K_CMB; MJy/sr; D_l | Model-derived, observed/calibrated, component-separated, representative/synthetic kept distinct | Radial context, sky projection, mask map, spectral plot, composite | YES | No all-sky survey footprint for the sparse JADES landmarks; masked/unobserved sky must remain unfilled |

## Justified absent products

- Local Group: a velocity product excludes the 16 members without measured radial velocity; no values are inferred.
- Nearby Galaxy Groups: no per-member distance product for the 228 galaxies without individual distances.
- Virgo: no individual-distance map, Cartesian member distribution, synthetic cluster envelope, or substructure map.
- Laniakea: no direct-observation watershed claim and no synthetic rigid boundary around CF2 points.
- Local Cosmic Web: no density map until a validated canonical density render set is registered; no zone-of-avoidance completion.
- Cosmic Web: no wall map; ZOBOV centre markers do not imply radius, boundary, or volume.
- Observable Universe: no completed all-sky survey footprint from two JADES landmarks; no masked/unobserved completion; spectra remain non-spatial.

## Implementation set

The supported expansion contains 30 products: Local Group 4, Nearby Galaxy Groups 4, Virgo 4, Laniakea 4, Local Cosmic Web 4, Cosmic Web 1, Observable Universe 9.

Existing 25-product freeze states are preserved. New product scientific validation and Cartography human-view acceptance remain separate.
