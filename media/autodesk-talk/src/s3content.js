// §3 Geometry and Scale — rough cut v0.1.
// Timeline: GPT's rough-cut storyboard v0.2. Narration: GPT's §3 English draft v0.1, verbatim.
// Footage in public/s3/ (gitignored), recorded from production by scripts/record/s3rec.mjs.
// On-screen labels are copied from the page text read during recording (2026-10-14).

export const FPS = 30;
const s = (sec) => Math.round(sec * FPS);

export const SEGMENTS = [
  {
    id: 'position', talk: '09:00', dur: s(35), title: 'Geometry gives position meaning',
    lines: [
      'To understand the universe, we need more than images.',
      'We need to know where objects are, how far apart they are, and how their positions change.',
      'Geometry gives us a way to describe those relationships.',
      'But every position needs a reference frame.',
      'Without a defined reference, a point in space has no complete physical meaning.',
      'In PCS, we begin with Earth and move outward, while keeping the meaning of each representation in view.',
    ],
  },
  {
    id: 'scale', talk: '09:35', dur: s(45), title: 'Scientific scale and exhibition scale',
    lines: [
      'The Solar System presents a visual challenge.',
      'Planets differ enormously in size, and the distances between them are much greater than their diameters.',
      'If everything were displayed at the same physical scale, many objects would become difficult to see.',
      'So PCS provides an exhibition scale for exploration.',
      'It also provides a scientific scale for examining physical proportions.',
      'These are two different ways of presenting the same astronomical system.',
      'The exhibition scale helps us see.',
      'The scientific scale helps us understand the proportions.',
      'Neither display mode changes the underlying ephemeris data.',
    ],
  },
  {
    id: 'stars', talk: '10:20', dur: s(45), title: 'Beyond the Solar System',
    lines: [
      'Beyond the Solar System, distances become much larger.',
      'We move from planets to nearby stars, and from astronomical units to parsecs.',
      'A parsec is approximately 3.26 light-years.',
      'At ten parsecs, we are exploring our stellar neighborhood.',
      'At one hundred parsecs, the number of potential objects and the complexity of the view increase.',
      'But these stars are not simply points placed for decoration.',
      'Their positions depend on astronomical catalogs, measurement methods, and available distance information.',
      'As we move outward, we must continue asking what each point actually represents.',
    ],
  },
  {
    id: 'milkyway', talk: '11:05', dur: s(60), title: 'The Milky Way: reconstruction, not photography',
    lines: [
      'Now we enter the Milky Way.',
      'From Earth, we can observe the bright band of our galaxy across the night sky.',
      'But we cannot step outside the Milky Way and photograph the entire galaxy from above.',
      'The three-dimensional view you see here is an observation-derived reconstruction.',
      'It is a scientific representation built from available evidence and modeling assumptions.',
      'It helps us explore the structure of our galaxy.',
      'But it must not be mistaken for a photograph taken from outside it.',
      'This distinction matters.',
      'A visualization can represent scientific knowledge without being a direct image of reality.',
      'And as the scale increases, the limits of our observations become part of the story.',
    ],
  },
  {
    id: 'localgroup', talk: '12:05', dur: s(35), title: 'The Local Group',
    lines: [
      'Moving farther outward, we reach the Local Group.',
      'Here, our Milky Way shares a cosmic neighborhood with Andromeda, Triangulum, and many smaller galaxies.',
      'In PCS, these galaxies are represented using catalog-derived positions.',
      'We can examine their relative arrangement within a three-dimensional view.',
      'But the representation does not mean that every object has the same observational precision.',
      'Each catalog has its own coverage, methods, and uncertainties.',
      'The purpose is to make the known structure easier to examine, without hiding what remains uncertain.',
    ],
  },
  {
    id: 'evidence', talk: '12:40', dur: s(20), title: 'Scale changes evidence',
    lines: [
      'From Earth to the Local Group, the visible universe changes scale.',
      'And with each step, the meaning and limits of our data change too.',
      'Geometry helps us navigate those differences.',
      'But keeping the evidence consistent across them requires more than visualization.',
      'It requires a research process that can question, compare, and verify its own results.',
    ],
  },
].map((seg) => ({...seg, section: '§3', version: 'v0.1'}));

export const S3_DURATION = SEGMENTS.reduce((sum, seg) => sum + seg.dur, 0);

export const LABELS = {
  solar: 'LA · Precision Ephemeris · cached ephemeris, cubic Hermite state · ICRF; Earth mean ecliptic J2000.0; heliocentric',
  exhibition: 'Exhibition scale — distances visually compressed — not a single linear scale',
  scientific: 'Scientific scale — radii and distances use the same linear kilometre scale',
  stars10: 'Level 4 — Solar Neighborhood 10 pc · LB · Catalog-Derived · Gaia EDR3 / GCNS v1',
  stars100: 'Level 7 — Solar Neighborhood 100 pc · LB · Catalog-Derived · Gaia EDR3 / GCNS v1',
  milkyway: 'Level 8 — Milky Way · LC · Observation-Derived Reconstruction',
  milkywayParts: 'Observation-derived: Gaia/GCNS 1,200 · HMSFR 199 · Kepler 12,719   |   Representative density visualization: 11,450 (not observed points)',
  localgroup: 'Level 9 — Local Group · LB · Catalog-Derived · McConnachie 2012 · 102 catalog observations',
};

// Seconds into s3-scale-toggle.mp4 where the view visibly changes scale (read off a 1 fps strip).
export const TOGGLE = {scientificAt: 10.3, exhibitionAt: 21.0};

export const CLIPS = {
  globe: 's1/earth-globe.mp4',
  solar: 's1/solar-system.mp4',
  toggle: 's3/s3-scale-toggle.mp4',
  stars: 's3/s3-nearby-stars.mp4',
  milkyway: 's3/s3-milky-way.mp4',
  localgroup: 's3/s3-local-group.mp4',
};

// §3 rough cut v0.2 (2026-10-22): v0.1's four minutes, then Scientific Cartography 13:00–17:00.
// Timeline and narration: GPT's reply to RECORDING BATCH 01 REPORT, verbatim
// (gpt/batch01-reply-2026-10-22.md). Not yet timed to voice.
// Footage recorded from production by scripts/record/s3carto-rec.mjs and s3carto-stills.mjs.
const CARTO = [
  {
    id: 'cIntro', talk: '13:00', dur: s(30), title: 'From Geometry to Scientific Cartography',
    lines: [
      'Visualizing the universe requires more than placing objects in three-dimensional space.',
      'Every scientific representation depends on its source data, coordinate system, physical scale, and observation time.',
      'In PCS, scientific cartography is where these constraints become visible.',
    ],
  },
  {
    id: 'cSolarMw', talk: '13:30', dur: s(40), title: 'Solar System and Milky Way',
    lines: [
      "At the Solar System scale, we can examine orbital information, including the trajectory of Halley's Comet, within a defined heliocentric reference frame.",
      'Moving outward to the Milky Way, we encounter a different kind of evidence: astronomical measurements and catalog records.',
      'These datasets cannot simply be treated as interchangeable images. Each has its own reference system, units, and limitations.',
    ],
  },
  {
    id: 'cLocalGroup', talk: '14:10', dur: s(35), title: 'Local Group',
    lines: [
      'At the scale of the Local Group, PCS uses catalog-based galaxy positions.',
      'The visualization records its reference frame and distance units, allowing us to distinguish catalog information from visual presentation.',
      'The purpose is not to make the universe look complete. It is to make the available evidence understandable.',
    ],
  },
  {
    id: 'cLaniakea', talk: '14:45', dur: s(60), title: 'Laniakea',
    lines: [
      'Laniakea presents an important distinction.',
      'The displayed structure is based on reconstructed basin-membership data, not a direct observation of thousands of galaxies.',
      'The viewer provides a sequence of precomputed perspectives. It does not calculate previously unseen geometry during playback.',
      'The underlying source-forensic layer has passed human review, while the cartography product itself remains pending human review.',
      'These distinctions matter because a convincing visualization is not, by itself, scientific validation.',
    ],
  },
  {
    id: 'cProvenance', talk: '15:45', dur: s(45), title: 'Provenance',
    lines: [
      'PCS currently registers multiple scientific cartography products.',
      'Each product is accompanied by information about its coordinates, units, fidelity, source manifest, and provenance.',
      'Some planned capabilities are not deployed, and the interface identifies those limits.',
      'This is intentional. Missing evidence should remain visible rather than being replaced by an invented picture.',
    ],
  },
  {
    id: 'cTransition', talk: '16:30', dur: s(30), title: 'Transition',
    lines: [
      'Once we can examine where scientific information comes from, another question emerges.',
      'Can we apply the same discipline to research papers, mathematical expressions, and proposed relationships?',
      'This question leads to the next part of PCS: AI-assisted research tools.',
    ],
  },
];

// v0.1's closing card names §4; in v0.2 Cartography follows it, so that line is dropped there.
export const SEGMENTS_V2 = [
  ...SEGMENTS.map((seg) => ({...seg, version: 'v0.2', ...(seg.id === 'evidence' ? {next: null} : {})})),
  ...CARTO.map((seg) => ({...seg, section: '§3', version: 'v0.2'})),
];
export const S3V2_DURATION = SEGMENTS_V2.reduce((sum, seg) => sum + seg.dur, 0);

// Seconds into s3-cartography.mp4, from the recorder's marks (s3-cartography.notes.txt).
export const CARTO_AT = {title: 0, solar: 14.2, milkyway: 30.2, localGroup: 46.2, laniakea: 62.3, play: 73.3, footer: 87.3, products: 97.2, pageEnd: 107.8, end: 115};

export const CARTO_LABELS = {
  localGroup: 'Local Group galaxy catalog · ICRS/J2000 + heliocentric Galactic Cartesian · kpc · OBSERVED / CATALOG',
  laniakea: 'Laniakea CF4 · 4,079 reconstructed basin-membership voxels, not observed galaxies · RECONSTRUCTED',
  review: 'Source forensic layer: HUMAN ACCEPTED  |  This Cartography product: HUMAN REVIEW PENDING',
  provenance: 'provenance.json · acceptance: cartography HUMAN_REVIEW_PENDING · release LOCAL_CANDIDATE · frozen false',
};

export const CARTO_CLIPS = {
  tour: 's3/s3-cartography.mp4',
  close: 's3/s3-cartography-laniakea-close.mp4',
  products: 's3/s3-carto-products.png',
  provenance: 's3/s3-carto-provenance.png',
};
