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
// Timeline: GPT's reply to RECORDING BATCH 01 REPORT (gpt/batch01-reply-2026-10-22.md). Narration: GPT's
// revised 13:00–17:00 text in its reply to Batch 02 (gpt/batch02-reply-2026-10-22.md), verbatim except
// the one corrected count noted below. Not yet timed to voice.
// Footage recorded from production by scripts/record/s3carto-rec.mjs and s3carto-stills.mjs.
const CARTO = [
  {
    id: 'cIntro', talk: '13:00', dur: s(30), title: 'From Geometry to Scientific Cartography',
    lines: [
      'When we move from geometry to scientific cartography, the question changes.',
      'We are no longer asking only where an object appears in a visual scene.',
      'We must also ask where the information came from, which coordinate system was used, when the observation was made, and what physical assumptions support the representation.',
      'In PCS, these questions are part of the visualization itself.',
    ],
  },
  {
    id: 'cSolarMw', talk: '13:30', dur: s(40), title: 'Solar System and Milky Way',
    lines: [
      'At the Solar System scale, PCS presents orbital information within explicitly defined reference systems.',
      "Here, Halley's Comet is represented using a heliocentric ecliptic coordinate framework, with distances expressed in astronomical units.",
      'Moving outward to the Milky Way, we encounter another type of evidence.',
      'The displayed distribution draws on astronomical measurements, including the high-mass star-forming region data associated with Reid and colleagues.',
      'These are not interchangeable pictures of space.',
      'They describe different physical objects, measurement procedures, reference systems, and uncertainties.',
      'A useful scientific visualization must preserve those differences, even when the final images appear visually similar.',
    ],
  },
  {
    id: 'cLocalGroup', talk: '14:10', dur: s(35), title: 'Local Group',
    lines: [
      'At the scale of the Local Group, the available information becomes more sparse.',
      'PCS uses catalog-based galaxy positions, with distances expressed in kiloparsecs and coordinates identified using the ICRS and J2000 reference conventions.',
      'The resulting picture may appear less visually impressive than an artistic rendering.',
      'But scientific visualization should not fill missing observations with invented objects merely to make the scene look complete.',
      'An incomplete but traceable representation can be more useful than a beautiful image whose scientific meaning is unclear.',
    ],
  },
  {
    id: 'cLaniakea', talk: '14:45', dur: s(60), title: 'Laniakea',
    lines: [
      'Laniakea illustrates an especially important distinction between observation and reconstruction.',
      'The PCS product references 4,079 reconstructed basin-membership voxels from the Cosmicflows-4 context.',
      'These voxels are not 4,079 directly observed galaxies.',
      'They belong to a reconstructed representation, and their scientific meaning depends on the underlying model and source interpretation.',
      'The viewer displays 32 precomputed perspectives of this representation.',
      'Playing these perspectives does not generate new physical measurements, calculate previously unseen geometry, or simulate the evolution of Laniakea through time.',
      'It changes the viewing perspective of an existing representation.',
      'PCS also distinguishes between different levels of review.',
      'The source-forensic layer has a recorded human acceptance, while the Scientific Cartography product remains pending human review.',
      'One accepted source layer does not automatically validate every visualization derived from it.',
      'This is why provenance and acceptance status must remain visible alongside the image.',
    ],
  },
  {
    id: 'cProvenance', talk: '15:45', dur: s(45), title: 'Provenance and Scientific Boundaries',
    lines: [
      // GPT wrote "The Scientific Cartography workspace currently includes eight registered products."
      // The page says "8 registered products for Laniakea watershed"; Halley has 9, the Local Group 5.
      'For Laniakea alone, the Scientific Cartography workspace registers eight products.',
      'Each product carries information about its coordinate reference, physical units, fidelity, manifest, and provenance.',
      'These details help us examine what a visual representation actually means.',
      'The interface also identifies capabilities that are not deployed.',
      'A missing feature should not be replaced with an artificial demonstration.',
      'Likewise, detecting a mathematical or spatial structure does not automatically provide enough evidence to reconstruct its physical appearance.',
      'Our objective is to keep the distinction between measured data, catalog information, reconstruction, and visualization clear.',
    ],
  },
  {
    id: 'cTransition', talk: '16:30', dur: s(30), title: 'Transition to Research Tools',
    lines: [
      'Scientific cartography gives us a way to inspect the relationship between data and visual representation.',
      'But research also depends on written arguments, mathematical expressions, definitions, and evidence.',
      'What happens when we apply similar principles of traceability and explicit limitations to scientific papers?',
      'Can we make mathematical transformations easier to inspect without pretending that visualization itself is proof?',
      'These questions lead us to the next part of PCS: AI-assisted research tools.',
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
  // The lower part of provenance.json, laid out so the acceptance block sits above the subtitle band.
  provenance: 's3/s3-carto-provenance-acceptance.png',
};
