/**
 * pcs-primitive-registry.js — the 3D primitive dictionary, in build order.
 *
 * The author's sequence: freeze 2D, build the complete 3D primitive
 * dictionary, then nD projection, then abstract representation. Within 3D the
 * primitives are built in order of geometric complexity, one at a time, and
 * each one is PASS, then FROZEN, before the next starts.
 *
 * PASS means the automated acceptance suite passed. FROZEN additionally needs a
 * recorded human visual acceptance: the author's practice is that a figure is
 * not accepted until a person has looked at it, and an automated check that
 * promoted itself to frozen would skip exactly that step.
 *
 * These are renderer primitives — geometry the viewer can draw. They are not
 * the 3D grammar in pcs-geometry-3d.js, which records what phenomena do. A
 * sphere here is a shape; a direction sphere in a paper is data placed on it.
 */

export const ROADMAP = Object.freeze([
  Object.freeze({ stage: "2D_VOCABULARY", status: "FROZEN" }),
  Object.freeze({ stage: "3D_PRIMITIVE_DICTIONARY", status: "FROZEN",
    note: "all sixteen frozen; currentPrimitive() is null" }),
  Object.freeze({ stage: "ND_PROJECTION", status: "IN_PROGRESS",
    note: "includes the 3D+t and 4D-source stages of the dimension ladder" }),
  Object.freeze({ stage: "ABSTRACT_REPRESENTATION", status: "NOT_STARTED" }),
]);

export const PRIMITIVE_STATUS = Object.freeze({
  NOT_STARTED: "NOT_STARTED",
  IN_PROGRESS: "IN_PROGRESS",
  PASS: "PASS",
  FROZEN: "FROZEN",
});

const entry = (order, id, zh, en, extra = {}) => Object.freeze({
  order, id: `3D.PRIMITIVE.${id}`, zh, en, status: PRIMITIVE_STATUS.NOT_STARTED, ...extra,
});

/** The author's sixteen, in the author's order. */
export const PRIMITIVES_3D = Object.freeze([
  entry(1, "SPHERE", "球體", "Sphere", {
    status: PRIMITIVE_STATUS.FROZEN,
    version: "1.0",
    module: "pcs-primitive-sphere.js",
    renderer: "pcs-primitive-sphere-render.js",
    acceptance: "pcs-primitive-sphere.test.mjs",
    preview: "primitive-sphere.html",
    human_visual_acceptance: Object.freeze({
      by: "Alvin",
      date: "2026-09-16",
      commit: "2b269a8",
      record: "記住：Sphere 驗收通過，凍結。繼續 Ellipsoid",
    }),
  }),
  entry(2, "ELLIPSOID", "橢球體", "Ellipsoid", {
    status: PRIMITIVE_STATUS.FROZEN,
    version: "1.0",
    module: "pcs-primitive-ellipsoid.js",
    renderer: "pcs-primitive-ellipsoid-render.js",
    acceptance: "pcs-primitive-ellipsoid.test.mjs",
    preview: "primitive-ellipsoid.html",
    // Accepted as geometry, not patched: at the silhouette n·v ≈ 0, so a
    // meridian lying along it is edge-on and none of it faces the camera.
    known_boundaries: Object.freeze(["GRAZING_SILHOUETTE"]),
    human_visual_acceptance: Object.freeze({
      by: "Alvin",
      date: "2026-09-22",
      commit: "8a262b7",
      record: "記住：Ellipsoid 驗收通過，凍結。繼續 Cube/Cuboid",
    }),
  }),
  entry(3, "CUBOID", "立方體／長方體", "Cube / Cuboid", {
    status: PRIMITIVE_STATUS.FROZEN,
    version: "1.0",
    module: "pcs-primitive-cuboid.js",
    renderer: "pcs-primitive-cuboid-render.js",
    acceptance: "pcs-primitive-cuboid.test.mjs",
    preview: "primitive-cuboid.html",
    // The author's boundary policy: a face interior has one normal; on an edge
    // or a vertex it is not unique and is refused; a face seen edge-on is the
    // visibility boundary.
    known_boundaries: Object.freeze(["EDGE_NORMAL_NOT_UNIQUE", "VERTEX_NORMAL_NOT_UNIQUE", "GRAZING_FACE"]),
    human_visual_acceptance: Object.freeze({
      by: "Alvin",
      date: "2026-09-22",
      commit: "b312280",
      record: "03 Cube / Cuboid ✓ FROZEN v1.0 · NEXT 04 Cylinder · 你正式推送部署",
    }),
  }),
  entry(4, "CYLINDER", "圓柱體", "Cylinder", {
    status: PRIMITIVE_STATUS.FROZEN,
    version: "1.0",
    module: "pcs-primitive-cylinder.js",
    renderer: "pcs-primitive-cylinder-render.js",
    acceptance: "pcs-primitive-cylinder.test.mjs",
    preview: "primitive-cylinder.html",
    // A rim joins two components and has no single normal; a cap seen
    // edge-on is the visibility boundary; h → 0 and r → 0 are limits, not
    // cylinders.
    known_boundaries: Object.freeze(["RIM_NORMAL_NOT_UNIQUE", "GRAZING_CAP", "DEGENERATE_LIMITS_REFUSED"]),
    human_visual_acceptance: Object.freeze({
      by: "Alvin",
      date: "2026-09-22",
      commit: "957cb6b",
      record: "記住：Cylinder 驗收通過，凍結。繼續 Cone",
    }),
  }),
  entry(5, "CONE", "圓錐體", "Cone", {
    status: PRIMITIVE_STATUS.FROZEN,
    version: "1.0",
    module: "pcs-primitive-cone.js",
    renderer: "pcs-primitive-cone-render.js",
    acceptance: "pcs-primitive-cone.test.mjs",
    preview: "primitive-cone.html",
    design_notes: "primitive-cone-design-notes.md",
    // Geometry singularity ≠ visibility boundary: the normal is refused at
    // the vertex and on the base rim; the silhouette generators graze with a
    // unique normal. C, B and V are three roles, never synonyms.
    known_boundaries: Object.freeze(["VERTEX_NORMAL_NOT_UNIQUE", "RIM_NORMAL_NOT_UNIQUE", "SILHOUETTE_IS_VISIBILITY_BOUNDARY", "GRAZING_BASE"]),
    human_visual_acceptance: Object.freeze({
      by: "Alvin",
      date: "2026-09-22",
      commit: "a179cc7",
      record: "記住：Cone 驗收通過，凍結。繼續 Point Cloud",
    }),
  }),
  entry(6, "POINT_CLOUD", "三維點雲", "3D Point Cloud", {
    status: PRIMITIVE_STATUS.FROZEN,
    version: "1.0",
    module: "pcs-primitive-point-cloud.js",
    renderer: "pcs-primitive-point-cloud-render.js",
    acceptance: "pcs-primitive-point-cloud.test.mjs",
    preview: "primitive-point-cloud.html",
    design_notes: "primitive-point-cloud-design-notes.md",
    // Positions only: no surface, normal, inside or volume. Duplicates kept;
    // invalid rows excluded only on an explicit step; no principal axis
    // claimed where eigenvalues repeat; a drawn marker has area, a point not.
    known_boundaries: Object.freeze(["NO_SURFACE", "DUPLICATES_KEPT", "INVALID_ROWS_EXPLICIT_EXCLUSION", "PCA_AXIS_NOT_UNIQUE", "MARKER_AREA_IS_DISPLAY_ONLY"]),
    human_visual_acceptance: Object.freeze({
      by: "Alvin",
      date: "2026-09-22",
      commit: "b1ebe7e",
      record: "凍結Point Cloud（Claude 於使用者 Chrome 逐項驗收 6.1–6.10 全 PASS，使用者同步觀看）",
    }),
  }),
  entry(7, "CURVE", "空間曲線", "3D Curve", {
    status: PRIMITIVE_STATUS.FROZEN,
    version: "1.0",
    module: "pcs-primitive-curve.js",
    renderer: "pcs-primitive-curve-render.js",
    acceptance: "pcs-primitive-curve.test.mjs",
    preview: "primitive-curve.html",
    design_notes: "primitive-curve-design-notes.md",
    // t is a parameter, not time. The Frenet frame is refused where it is not
    // unique: nothing at r′ = 0, T only at κ = 0, no τ when its denominator is
    // small against the curve's own scale. A polyline has vertices, not a
    // smooth frame; a self-intersection is kept, not repaired.
    known_boundaries: Object.freeze(["NON_REGULAR_NO_FRAME", "STRAIGHT_T_ONLY", "TORSION_UNDEFINED_NEAR_ZERO_CURVATURE", "POLYLINE_NO_SMOOTH_FRAME", "SELF_INTERSECTION_KEPT"]),
    human_visual_acceptance: Object.freeze({
      by: "Alvin",
      date: "2026-09-23",
      commit: "12a83a8",
      record: "記住：Curve 驗收通過，凍結。繼續（Claude 於使用者 Chrome 前景分頁逐項驗收 7.1–7.9 全 PASS，使用者同步觀看）",
    }),
  }),
  entry(8, "SURFACE", "曲面", "Surface", {
    status: PRIMITIVE_STATUS.FROZEN,
    version: "1.0",
    module: "pcs-primitive-surface.js",
    renderer: "pcs-primitive-surface-render.js",
    acceptance: "pcs-primitive-surface.test.mjs",
    preview: "primitive-surface.html",
    design_notes: "primitive-surface-design-notes.md",
    // Two representations never merged. A chart that degenerates (the sphere's
    // poles) is not the surface's singularity; the implicit cone's apex is.
    // n = r_u × r_v outward, so sphere H = −1/R; flipping n keeps K, flips H.
    // One reversing loop proves NON_ORIENTABLE; no loop ever proves the
    // opposite. A surface is not a mesh.
    known_boundaries: Object.freeze(["PARAMETERIZATION_SINGULAR_NOT_GEOMETRIC", "IMPLICIT_REGULARITY_FAILED", "ORIENTABILITY_ONE_WAY_PROOF", "NEAR_DEGENERATE_CURVATURE_WITHHELD", "SURFACE_IS_NOT_MESH"]),
    human_visual_acceptance: Object.freeze({
      by: "Alvin",
      date: "2026-09-23",
      commit: "31f36ff8",
      record: "記住：Surface 驗收通過，凍結。繼續 Mesh（Claude 於使用者 Chrome 前景分頁逐項驗收 8.1–8.10 全 PASS，使用者同步觀看）",
    }),
  }),
  entry(9, "MESH", "網格", "Mesh", {
    status: PRIMITIVE_STATUS.FROZEN,
    version: "1.0",
    module: "pcs-primitive-mesh.js",
    renderer: "pcs-primitive-mesh-render.js",
    acceptance: "pcs-primitive-mesh.test.mjs",
    preview: "primitive-mesh.html",
    design_notes: "primitive-mesh-design-notes.md",
    // A mesh is not a surface: no smooth I, II, K or H at any density, and no
    // underlying surface without provenance. A degenerate triangle has no
    // normal; MANIFOLD needs vertex links, not just edge counts; a volume
    // needs a watertight oriented mesh, and no hole is filled to get one.
    known_boundaries: Object.freeze(["MESH_IS_NOT_SURFACE", "SMOOTH_CURVATURE_NOT_DEFINED_FROM_MESH", "UNDERLYING_SURFACE_ONLY_FROM_PROVENANCE", "DEGENERATE_TRIANGLE_NO_NORMAL", "MANIFOLD_NEEDS_VERTEX_LINKS", "VOLUME_NEEDS_WATERTIGHT_ORIENTED"]),
    human_visual_acceptance: Object.freeze({
      by: "Alvin",
      date: "2026-09-23",
      commit: "f6f605f9",
      record: "記住：Mesh 驗收通過，凍結。繼續 Volume（Claude 於使用者 Chrome 前景分頁逐項驗收 9.1–9.10 全 PASS，使用者同步觀看）",
    }),
  }),
  entry(10, "VOLUME", "體積／實體", "Volume / Solid", {
    status: PRIMITIVE_STATUS.FROZEN,
    version: "1.0",
    module: "pcs-primitive-volume.js",
    renderer: "pcs-primitive-volume-render.js",
    acceptance: "pcs-primitive-volume.test.mjs",
    preview: "primitive-volume.html",
    design_notes: "primitive-volume-design-notes.md",
    // A region, not its boundary: four representations never converted into
    // one another. A boundary that is open, non-manifold, degenerate,
    // inconsistently wound or self-intersecting defines no inside; a negative
    // signed volume is an orientation failure, not a volume; a voxel volume
    // is that voxel solid's own; and without a stated density there is no
    // mass and no physical inertia.
    known_boundaries: Object.freeze(["SOLID_IS_NOT_ITS_BOUNDARY", "BOUNDARY_ORIENTATION_REVERSED_NOT_NEGATIVE_VOLUME", "SELF_INTERSECTING_BOUNDARY_REFUSED", "RESOLUTION_IS_NOT_EXACTNESS", "OVERLAP_DETECTED_NOT_PROVEN_DISJOINT", "NO_DENSITY_NO_MASS"]),
    human_visual_acceptance: Object.freeze({
      by: "Alvin",
      date: "2026-09-23",
      commit: "9f62383c",
      record: "記住：Volume 驗收通過，凍結。（Claude 於使用者 Chrome 前景分頁逐項驗收 10.1–10.10 全 PASS，使用者同步觀看）",
    }),
  }),
  entry(11, "VECTOR", "向量", "3D Vector", {
    status: PRIMITIVE_STATUS.FROZEN,
    version: "1.0",
    module: "pcs-primitive-vector.js",
    renderer: "pcs-primitive-vector-render.js",
    acceptance: "pcs-primitive-vector.test.mjs",
    preview: "primitive-vector.html",
    design_notes: "primitive-vector-design-notes.md",
    // Where the dictionary stops describing what geometry occupies and starts
    // describing which way and how much. A vector is not an ordered triple:
    // components live in a declared basis, and bare numbers are not promoted.
    // Free and bound are separate in the data; the zero vector is valid while
    // its direction is not; a frame that states no orientation gets no cross
    // product; and the drawn arrow's length is never the vector's magnitude.
    known_boundaries: Object.freeze(["COMPONENTS_ARE_NOT_THE_VECTOR", "BASIS_REQUIRED", "FREE_IS_NOT_BOUND", "POINT_IS_NOT_VECTOR", "ZERO_IS_VALID_ITS_DIRECTION_IS_NOT", "GLYPH_LENGTH_IS_NOT_MAGNITUDE", "UNORIENTED_FRAME_NO_CROSS_PRODUCT"]),
    human_visual_acceptance: Object.freeze({
      by: "Alvin",
      date: "2026-09-25",
      commit: "7d4940ae",
      record: "記住：Vector 驗收通過，凍結。（Claude 於使用者 Chrome 前景分頁逐項驗收 11.1–11.11 全 PASS，使用者同步觀看；11.1 與 11.6 先 FAIL，修正後重驗）",
    }),
  }),
  entry(12, "VECTOR_FIELD", "向量場", "3D Vector Field", {
    status: PRIMITIVE_STATUS.FROZEN,
    version: "1.0",
    module: "pcs-primitive-vector-field.js",
    renderer: "pcs-primitive-vector-field-render.js",
    acceptance: "pcs-primitive-vector-field.test.mjs",
    preview: "primitive-vector-field.html",
    design_notes: "primitive-vector-field-design-notes.md",
    // The field is the mapping F : Ω → V; the arrows are a sampling of it.
    // Density is a rendering choice, so two densities are one field, and a
    // renderer never invents a sample. A discrete field says nothing between
    // its samples without a declared interpolation, which is a derived object
    // carrying its own provenance. Divergence, curl and flux are reserved
    // names in v1.0, so a discrete estimate can never stand in for ∇·F.
    known_boundaries: Object.freeze(["FIELD_IS_NOT_ITS_ARROWS", "SAMPLING_DENSITY_IS_A_VIEW", "NO_INTERPOLATION_NO_VALUE", "INTERPOLATED_IS_NOT_MEASURED", "GLYPH_LENGTH_IS_NOT_MAGNITUDE", "DISCRETE_ESTIMATE_IS_NOT_THE_DERIVATIVE", "UNDERSAMPLING_NEEDS_A_REFERENCE"]),
    human_visual_acceptance: Object.freeze({
      by: "Alvin",
      date: "2026-09-25",
      commit: "6afcfd07",
      record: "記住：Vector Field 驗收通過，凍結。（Claude 於使用者 Chrome 前景分頁逐項驗收 12.1–12.16 全 PASS，使用者同步觀看；12.1、12.7、12.8、12.10、12.13 先 FAIL，修正後重驗）",
    }),
  }),
  entry(13, "STREAMLINE_TUBE", "流線／管狀結構", "Streamline / Tube", {
    status: PRIMITIVE_STATUS.FROZEN,
    version: "1.0",
    module: "pcs-primitive-streamline.js",
    renderer: "pcs-primitive-streamline-render.js",
    acceptance: "pcs-primitive-streamline.test.mjs",
    preview: "primitive-streamline.html",
    design_notes: "primitive-streamline-design-notes.md",
    // An integral curve of a field, whose geometry is entry 07's. Identity is
    // three layers: field and seed fix the mathematical curve, integrator and
    // step fix one numerical approximation of it, and the tube is a third
    // thing entirely. A discrete field with no declared interpolation cannot
    // be integrated; termination is provenance, not rejection; a zero of the
    // field ends the curve without failing; and a physical streamtube — the
    // region swept by a bundle of streamlines — is not one line drawn thick.
    known_boundaries: Object.freeze(["GEOMETRY_IS_NOT_PARAMETERISATION", "STREAMLINE_IS_NOT_TRAJECTORY", "APPROXIMATION_IS_NOT_THE_CURVE", "NO_INTERPOLATION_NO_INTEGRATION", "TERMINATION_IS_NOT_REJECTION", "EQUILIBRIUM_IS_NOT_FAILURE", "TUBE_GLYPH_IS_NOT_A_STREAMTUBE", "SCREEN_OVERLAP_IS_NOT_SELF_INTERSECTION", "CONSTANT_ENCODES_NOTHING"]),
    human_visual_acceptance: Object.freeze({
      by: "Alvin",
      date: "2026-09-26",
      commit: "14ab378a",
      record: "記住：Streamline 驗收通過，凍結。（Claude 於使用者 Chrome 前景分頁逐項驗收 13.1–13.17 全 PASS，使用者同步觀看；13.6、13.11、13.14 先 FAIL，修正後重驗）",
    }),
  }),
  entry(14, "ISOSURFACE", "等值面", "Isosurface", {
    status: PRIMITIVE_STATUS.FROZEN,
    version: "1.0",
    module: "pcs-primitive-isosurface.js",
    renderer: "pcs-primitive-isosurface-render.js",
    acceptance: "pcs-primitive-isosurface.test.mjs",
    preview: "primitive-isosurface.html",
    design_notes: "primitive-isosurface-design-notes.md",
    // A level set (f, Ω, c), and a mesh that approximates it. The entry
    // refuses semantic promotion: a smooth-looking mesh is not evidence that
    // S_c is a smooth surface, an extraction is not S_c, and re-extracting at
    // a finer resolution changes the extraction, never the level set. Empty
    // and critical levels are results. The ambiguity policy decides topology,
    // so it is provenance; the three kinds of normal never share a field.
    known_boundaries: Object.freeze(["MESH_SMOOTHNESS_IS_NOT_EVIDENCE", "EXTRACTION_IS_NOT_THE_LEVEL_SET", "RESOLUTION_CHANGES_THE_EXTRACTION_ONLY", "EMPTY_AND_CRITICAL_ARE_RESULTS", "AMBIGUITY_POLICY_DECIDES_TOPOLOGY", "THREE_NORMALS_NEVER_MERGED", "NO_RECONSTRUCTION_NO_VALUES", "UNORIENTED_MESH_HAS_NO_VOLUME", "SHADING_IS_NOT_SMOOTHNESS"]),
    human_visual_acceptance: Object.freeze({
      by: "Alvin",
      date: "2026-09-26",
      commit: "b8a09a20",
      record: "記住：Isosurface 驗收通過，凍結。（Claude 於使用者 Chrome 前景分頁逐項驗收 14.1–14.14 全 PASS，使用者同步觀看；14.9、14.10 先 FAIL，修正後重驗）",
    }),
  }),
  entry(15, "TRAJECTORY", "三維軌跡", "Trajectory", {
    status: PRIMITIVE_STATUS.FROZEN,
    version: "1.0",
    module: "pcs-primitive-trajectory.js",
    renderer: "pcs-primitive-trajectory-render.js",
    acceptance: "pcs-primitive-trajectory.test.mjs",
    preview: "primitive-trajectory.html",
    design_notes: "primitive-trajectory-design-notes.md",
    // Γ = {(t, r(t))}. The first entry in which physical time enters
    // identity: t carries a unit and an origin, and an absolute origin must
    // name its scale. Dropping the time is π_space, which is lossy — one 3D
    // curve is the image of infinitely many trajectories — so the module
    // refuses to decide image equality and reports a sampled comparison that
    // says it is sampled. A finite difference is ESTIMATED even where it is
    // exact; Δtᵢ is read from the data and never assumed constant. Streamline,
    // pathline and streakline stay three identities, and playback rate is not
    // physical speed.
    known_boundaries: Object.freeze(["SAME_PATH_IS_NOT_SAME_TRAJECTORY", "PROJECTION_TO_SPACE_IS_LOSSY", "TIME_NEEDS_A_UNIT_AND_A_SCALE", "ESTIMATED_IS_NOT_ANALYTIC", "NO_ASSUMED_CONSTANT_TIMESTEP", "PATHLINE_IS_NOT_STREAMLINE", "STREAKLINE_RESERVED", "PLAYBACK_IS_NOT_SPEED", "SPATIAL_SELF_INTERSECTION_IS_A_DIAGNOSTIC", "SAMPLED_COMPARISON_IS_NOT_PROOF"]),
    human_visual_acceptance: Object.freeze({
      by: "Alvin",
      date: "2026-09-26",
      commit: "d2e9c3aa",
      record: "記住 驗收 凍結（Claude 於使用者 Chrome 前景分頁逐項驗收 15.1–15.17 含 15.7b 全 PASS，使用者同步觀看；15.6 取景以原點而非軌跡為中心、15.10 拒絕訊息誤稱「觀測」先 FAIL，修正部署為 traj-v3 後重驗）",
    }),
  }),
  entry(16, "BOUNDARY_REGION", "三維邊界與區域", "Boundary / Region", {
    status: PRIMITIVE_STATUS.FROZEN,
    version: "1.0",
    module: "pcs-primitive-boundary-region.js",
    renderer: "pcs-primitive-boundary-region-render.js",
    acceptance: "pcs-primitive-boundary-region.test.mjs",
    preview: "primitive-boundary-region.html",
    design_notes: "primitive-boundary-region-design-notes.md",
    // M = int(Ω) ⊍ ∂Ω ⊍ ext(Ω). The last entry stores a relation rather than a
    // shape: a set, its boundary, and the classifier that says which of three
    // states a point is in. Both invariants hold in both directions — region
    // identity is not boundary representation, and boundary identity is not
    // region fill. Which side is interior is declared or the region is refused;
    // a surface becomes a boundary only once the enclosure relation holds; a
    // cavity is enclosed exterior; component counts come from the construction
    // or are refused. UNKNOWN is a result, and a crease is an answer rather
    // than a failure.
    known_boundaries: Object.freeze(["REGION_IS_NOT_BOUNDARY", "BOUNDARY_IS_NOT_REGION_FILL", "INTERIOR_SIDE_IS_DECLARED", "SURFACE_IS_NOT_A_REGION_BOUNDARY", "CAVITY_IS_ENCLOSED_EXTERIOR", "VIEWPORT_EDGE_IS_NOT_BOUNDARY", "DISPLAY_THICKNESS_IS_NOT_GEOMETRY", "BOOLEAN_BOUNDARY_IS_DERIVED", "COMPONENT_COUNT_IS_NOT_SAMPLED", "UNKNOWN_IS_A_RESULT"]),
    human_visual_acceptance: Object.freeze({
      by: "Alvin",
      date: "2026-09-27",
      commit: "4a10c736",
      record: "記住 驗收 凍結（驗收方式自本關改為 Claude 跑完 16.1–16.26 並回報，使用者據報告裁決；規格 §33 指定 16.27–16.30 為人眼判斷，Claude 未代為勾選，於頁面單獨列出）",
    }),
  }),
]);

/**
 * The 4D representation layer. Its entries are not 3D primitives and are kept
 * out of PRIMITIVES_3D deliberately: the dictionary's sixteen are complete,
 * and putting a seventeenth beside them would make currentPrimitive() point
 * back into a finished list.
 */
export const REPRESENTATION_LAYER_4D = Object.freeze([
  Object.freeze({
    order: 17,
    id: "4D.REPRESENTATION.POINT_STATE",
    zh: "四維點 / 狀態",
    en: "4D Point / State",
    status: PRIMITIVE_STATUS.FROZEN,
    version: "1.0",
    module: "pcs-primitive-4d-point-state.js",
    renderer: "pcs-primitive-4d-point-state-render.js",
    acceptance: "pcs-primitive-4d-point-state.test.mjs",
    preview: "primitive-4d-point-state.html",
    design_notes: "primitive-4d-point-state-design-notes.md",
    // Four coordinates kept whole. A 3D projection is a view of the state and
    // never the state itself; x₄ is not time unless the source says so;
    // coordinates are not a metric; hidden is not absent; encoded is not
    // spatial; equal projections are not equal sources; the camera is not the
    // 4D projection.
    known_boundaries: Object.freeze([
      "IDENTITY_IS_NOT_PROJECTION", "FOURTH_IS_NOT_TIME_BY_DEFAULT", "COORDINATES_ARE_NOT_A_METRIC",
      "HIDDEN_IS_NOT_ABSENT", "ENCODED_IS_NOT_SPATIAL", "PROJECTED_EQUALITY_IS_NOT_SOURCE_EQUALITY",
      "CAMERA_IS_NOT_THE_4D_PROJECTION",
    ]),
    human_visual_acceptance: Object.freeze({
      by: "Alvin",
      date: "2026-09-27",
      commit: "2fa56a4f",
      // Written as it happened. §58 requires the human-only gates to stay
      // distinguishable, so a blanket pass is recorded as a blanket pass.
      record: "凍結（17.43 於頁面與使用者同步逐項走過，判定 pass；17.44 設置完成但未取得個別判定；17.45–17.50 由使用者一句「17 pass」整批接受。2026-09-27 使用者在「直接凍結」與「先重走 17.44」之間選擇直接凍結，總驗收留待後面。此紀錄不得被讀成八個人眼閘門各自走過。）",
      gates: Object.freeze({
        "17.43": "WALKED_TOGETHER_PASS",
        "17.44": "NO_INDIVIDUAL_VERDICT_ACCEPTED_UNDER_BLANKET_PASS",
        "17.45-17.50": "ACCEPTED_UNDER_BLANKET_PASS",
      }),
      // Closed by Alvin on 2026-09-28, after the binder walk of that day and
      // after the machine-checkable half of 17.43 and 17.44 was shown on the
      // page's own rendering: the axes read q1 (role UNKNOWN), q2, q3 and the
      // hidden coordinate is named [4], so no axis carries a bare letter and
      // hidden is distinguishable from absent. The visual half was his.
      general_acceptance: Object.freeze({
        by: "Alvin",
        date: "2026-09-28",
        record: "17的總驗收也收掉",
        machine_evidence: "axesAreAttributed, projectionAndCameraDistinguished and readoutIsTruthfullyFormatted all pass against what the Observatory draws",
        note: "17.44 still had no individual verdict of its own; this closes it by general acceptance rather than by a separate walk, and that distinction is kept rather than smoothed away",
      }),
    }),
  }),
]);

/**
 * Issues in the layer every primitive shares — the viewer and its camera —
 * recorded here so that they are neither silently inherited by each new
 * primitive nor made a blocker for one that did not introduce them.
 */
export const SHARED_ISSUES = Object.freeze([
  Object.freeze({
    id: "VIEWER.ZOOM_RANGE",
    layer: "pcs-math-renderer-3d.js · project / zoomCamera",
    status: "OPEN",
    summary: "Zoom changes the drawn size by only about 5%: fov 800 against camera distances of 0.5–40 makes the projection nearly orthographic, so moving the camera barely scales the scene.",
    found_in: "3D.PRIMITIVE.SPHERE",
    blocks: null,
  }),
]);

export const primitive = (id) => PRIMITIVES_3D.find((p) => p.id === id) ?? null;

/** The one primitive currently being worked on: the first that is not frozen. */
export function currentPrimitive() {
  return PRIMITIVES_3D.find((p) => p.status !== PRIMITIVE_STATUS.FROZEN) ?? null;
}

/**
 * Violations of the build order. A primitive past NOT_STARTED while an
 * earlier one is not frozen means two are open at once, which is what the
 * one-at-a-time order exists to prevent.
 */
export function orderViolations() {
  const out = [];
  for (let i = 1; i < PRIMITIVES_3D.length; i += 1) {
    const here = PRIMITIVES_3D[i];
    const before = PRIMITIVES_3D[i - 1];
    if (here.status !== PRIMITIVE_STATUS.NOT_STARTED && before.status !== PRIMITIVE_STATUS.FROZEN) {
      out.push(Object.freeze({ primitive: here.id, blocked_by: before.id, status: before.status }));
    }
  }
  for (const p of PRIMITIVES_3D) {
    if (p.status === PRIMITIVE_STATUS.FROZEN && !p.human_visual_acceptance) {
      out.push(Object.freeze({ primitive: p.id, missing: "human_visual_acceptance" }));
    }
  }
  return Object.freeze(out);
}
