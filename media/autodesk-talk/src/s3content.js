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
