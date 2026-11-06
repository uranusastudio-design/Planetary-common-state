// §1 Origin — rough cut v0.1. Structure and narration from GPT's v0.4/v0.5 spec,
// opening from Alvin's own answer (Earth's climate and the motion of celestial bodies).
// Silent: no voice, no music. Narration appears as subtitles so timing can be judged.
// Footage lives in public/s1/ (gitignored); regenerate with scripts/record/.

export const FPS = 30;
const s = (sec) => Math.round(sec * FPS);

export const SEGMENTS = [
  {
    id: 'origin', talk: '00:20', dur: s(30), title: 'Origin: Earth and the sky',
    lines: [
      'My research began with two observations: the changing climate of Earth, and the continuous motion of celestial bodies across the universe.',
      'One unfolds around us. The other extends across distances and timescales far beyond human experience.',
      'Yet both belong to the same physical reality.',
      'I wanted to understand how we could observe them, compare them, and preserve what those observations actually mean.',
    ],
  },
  {
    id: 'times', talk: '00:50', dur: s(35), title: 'Same planet, different observation times',
    lines: [
      "To understand Earth's climate, we measure temperature, atmospheric carbon dioxide, oceans, and ice.",
      'To understand celestial motion, we observe positions, trajectories, and changes over time.',
      'These measurements come from different instruments, at different times, and across very different scales.',
      'The challenge is not simply collecting more data. It is knowing whether those observations can meaningfully be compared.',
    ],
  },
  {
    id: 'earth', talk: '01:25', dur: s(40), title: 'The first working prototype: Earth',
    lines: [
      'In July 2026, these questions began taking shape in the PCS software repository.',
      'The first prototype focused on Earth, using global temperature and atmospheric carbon dioxide records.',
      'A three-dimensional Earth viewer followed, together with NASA Earth imagery and a system for documenting the variables.',
      'The goal was not to invent missing observations or predict what the data could not support. It was to make existing evidence easier to inspect.',
    ],
  },
  {
    id: 'outward', talk: '02:05', dur: s(45), title: 'The second thread: celestial motion',
    lines: [
      'But the questions did not stop at Earth.',
      'The same curiosity extended to the Moon, the Sun, and the motion of planets.',
      'The Observatory began incorporating Solar System navigation and astronomical ephemerides — calculated positions tied to specific times.',
      'Then the visible scale expanded outward: from our Solar System to the Milky Way, nearby galaxies, and larger cosmic structures.',
      'With every change of scale, a new question emerged: what can we actually observe, and what are we only representing through a model?',
    ],
  },
  {
    id: 'time', talk: '02:50', dur: s(40), title: 'Observation time and research boundaries',
    lines: [
      'Bringing observations into one platform revealed another difficulty.',
      'An image received today may describe an event that happened earlier. Different instruments may also describe different aspects of the same physical system.',
      'So the research turned toward observation time, reference states, and explicit uncertainty.',
      'A shared display is not necessarily a shared physical state. And calibration is not prediction.',
      'When evidence is incomplete, the system must be able to say so.',
    ],
  },
  {
    id: 'reality', talk: '03:30', dur: s(30), title: 'Physical reality precedes the data',
    lines: [
      'Physical reality precedes the data.',
      'That principle became central to PCS: observations must remain connected to the physical world they describe.',
      'The Observatory is not a claim that everything in the universe has been unified or fully understood.',
      'It is an evolving research platform for making observations visible, traceable, and open to examination.',
      'And that leads to our next question: how do we make the invisible observable?',
    ],
  },
];

export const S1_DURATION = SEGMENTS.reduce((sum, seg) => sum + seg.dur, 0);

// Dates exactly as the production data-to-state list displayed them on 2026-10-13
// (browser time zone UTC+8). Not converted or reinterpreted here.
export const DATES_NOTE = 'Dates as displayed by PCS Observatory on 13 Oct 2026 (UTC+8 display)';
export const OBSERVATION_DATES = [
  {what: 'Global surface temperature', source: 'NASA GISS · GISTEMP v4', when: '2026-09-01'},
  {what: 'Atmospheric CO₂', source: 'NOAA GML · Mauna Loa', when: '2026-09-01'},
  {what: 'Global mean sea level', source: 'NOAA Lab. for Satellite Altimetry', when: '2025-02-16'},
  {what: 'Vegetation index', source: 'NASA MODIS · MOD13Q1', when: '2026-09-14'},
  {what: 'Sea ice extent', source: 'NOAA / NSIDC', when: '2026-10-11'},
  {what: 'Precipitation', source: 'NASA GES DISC · GPM IMERG', when: '2026-10-13 07:30'},
];

// Clip windows in seconds within each recording.
export const CLIPS = {
  globe: 's1/earth-globe.mp4',
  solar: 's1/solar-system.mp4',
  outward: 's1/deep-space-outward.mp4',
  layers: 's1/earth-layers@2x.png',
  provenance: 's1/earth-provenance@2x.png',
};
