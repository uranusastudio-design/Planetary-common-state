// §5–§7 rough cut v0.1 (2026-11-01).
// Structure: GPT's "COMPLETE THE FILM" directive (§5 27:00–37:00, §6 37:00–42:00, §7 42:00–45:00).
// Narration: CLAUDE DRAFT, pending GPT review. GPT could not be reached when this was cut; every line
// below is to be replaced or approved by GPT. Facts come from the sources named beside them.
// Sources: PCS_CommonState_UnifiedField_v2.0_EN.pdf (10 pp., "Version 2.0, not peer reviewed",
// SHA-256 c3d5ea64…); data/s5-engine-2026-10-13.json (production temporal engine over DE441);
// millennium-v3.0.pdf (DOI 10.5281/zenodo.22769958) and PCS_CONTINUITY/03_DATA_PROVENANCE.

export const FPS = 30;
const s = (sec) => Math.round(sec * FPS);

const S5 = [
  {
    id: 'foundations', talk: '27:00', dur: s(60), title: 'Established physical foundations',
    lines: [
      'Any attempt to describe physical systems within a common framework must begin with established physics.',
      "Newton's Principia placed terrestrial and celestial motion within one mechanical framework.",
      "Einstein's general relativity described gravitation as spacetime geometry, and recovers Newtonian gravity in the appropriate limit.",
      'PCS does not claim to replace these theories. It uses established physical descriptions as foundations for examining observations.',
    ],
  },
  {
    id: 'einstein', talk: '28:00', dur: s(60), title: "Einstein's unified-field question",
    lines: [
      'Einstein then spent decades asking whether gravitation and electromagnetism could share one field description.',
      'His 1925 paper on a unified field theory of gravitation and electricity is one clear point in that program.',
      'The PCS paper begins with a related but distinct question: whether the observations being compared have been brought into a consistent reference state.',
      'Before asking whether the fields are unified, are the observations entering the comparison reconstructed to one common reference state?',
    ],
  },
  {
    id: 'frames', talk: '29:00', dur: s(75), title: 'Observation arrives from different times',
    lines: [
      'Signals reach an observer after different propagation times, depending on their sources and paths.',
      'Light from the Moon left about a second ago, from the Sun about eight minutes ago, from Neptune about four hours ago.',
      'They may appear together in a display, but they do not necessarily describe their sources at the same physical time.',
      'Each signal also carries its own reference frame, instrument, and propagation history.',
      'Before comparing them, we need to account for their observation times, locations, and reference frames.',
    ],
  },
  {
    id: 'engine', talk: '30:15', dur: s(150), title: 'OBSERVED and SYNCHRONIZED',
    lines: [
      'PCS makes this explicit with two time modes, computed by the same engine that runs on the public site.',
      'SYNCHRONIZED gives the geometric state of each body at one common reference epoch.',
      'It is not a received signal, and it is not a prediction.',
      'OBSERVED represents an estimated source state at the light-emission time corresponding to a selected reception epoch.',
      'For this demonstration, the engine uses DE441 ephemeris data and iterates the geometric light-travel time to estimate that emission epoch.',
      'In the October 13, 2026 test case, the calculated light-travel time from Jupiter to Earth was approximately 2,879.744 seconds, or forty-eight minutes.',
      'From Neptune it took about four hours.',
      'Because the bodies move during the light-travel interval, the geometric states at emission and reception epochs need not coincide.',
      'This animation enlarges the visual difference for explanation. It should not be read as a measured angular displacement.',
      'This calculation includes geometric light-travel time only. Stellar aberration and additional relativistic corrections are outside this demonstration.',
      'The point is not the size of the shift. It is that the two states must never be silently mixed.',
    ],
  },
  {
    id: 'calibration', talk: '32:45', dur: s(90), title: 'Reconstruction and calibration',
    lines: [
      'The PCS framework writes each observation as passing through a calibration operator onto a common reference state.',
      'The proposed framework then asks whether a field-level consistency test can be defined after reconstruction.',
      'Calibration here is not a new force term. It is the input condition of the comparison.',
      'A working light-time calculation illustrates one part of the problem; it does not validate the complete calibration framework.',
      'Other parts are not yet running. When this footage was recorded, the planetary state calculation reported itself as unavailable, because its normalization and validation were not yet configured.',
      'And reconstructed products, such as Laniakea, remain labeled as reconstructions.',
    ],
  },
  {
    id: 'paper', talk: '34:15', dur: s(90), title: 'The candidate Unified Field paper',
    lines: [
      'These ideas are developed in my candidate research paper, Common State and Unified Field: The PCS Observational Calibration Framework, Version 2.0.',
      'It has not undergone peer review.',
      'Its central proposition is that observation-state mismatch must be addressed before a residual is interpreted as model deficiency or deeper physics.',
      'If a discrepancy disappears after a justified calibration, it may have originated in the observation or reconstruction process.',
      'Residuals that persist across independent sources, instruments, and epochs, beyond quantified uncertainties, may warrant further physical investigation.',
      'PCS Deep Space is proposed as a versioned, reproducible testbed for investigating this procedure.',
    ],
  },
  {
    id: 'limits', talk: '35:45', dur: s(75), title: 'Explicit limits',
    lines: [
      'The paper also states when it must be revised or narrowed.',
      'The proposal would need to be revised or narrowed if calibration cannot be defined on real data, if a consistent reference state cannot be reconstructed within uncertainty, or if independent reproduction fails.',
      'It fixes three invariants: unknown is not zero, unobserved is not reconstructed, and reconstructed is not directly observed.',
      'The proposed unified-field framework has not yet been experimentally validated.',
      'It is not a completed unified field theory. It is a proposal for how such questions should be prepared.',
    ],
  },
].map((seg) => ({...seg, section: '§5', version: 'v0.2 · GPT REVIEWED'}));

const S6 = [
  {
    id: 'hilbert', talk: '37:00', dur: s(45), title: "Hilbert's problems",
    lines: [
      'In 1900, David Hilbert set out a list of twenty-three problems that shaped much of twentieth-century mathematics.',
      'The problems have different histories: some have been resolved, some remain open, and others require careful interpretation of their original formulations.',
    ],
  },
  {
    id: 'millennium', talk: '37:45', dur: s(45), title: 'The Millennium Prize Problems',
    lines: [
      'In 2000, the Clay Mathematics Institute named seven Millennium Prize Problems.',
      'Of the seven, only the Poincaré conjecture has been solved, by Grigori Perelman.',
      'PCS has not solved any of them, and does not claim to.',
    ],
  },
  {
    id: 'grading', talk: '38:30', dur: s(90), title: 'Grading every correspondence',
    lines: [
      'PCS examines proposed correspondences between these mathematical problems and structures encountered in physics and engineering.',
      'In version 3.0 of my Millennium Problems paper, I use a four-level classification to assess those correspondences. This is my research framework, not an established mathematical grading standard.',
      'Level A denotes an established identity. Level B denotes a rigorously justified special case or limiting relationship.',
      'Level C denotes a proposed correspondence with an explicit dictionary, but without a proof of equivalence.',
      'Level D denotes a verbal or notational analogy without an established structural correspondence.',
      'Within this framework, only rigorously justified relationships can support the corresponding inference, and only within their proven scope.',
      'These classifications are my assessments. They remain open to independent scrutiny and correction.',
    ],
  },
  {
    id: 'corrections', talk: '40:00', dur: s(75), title: 'Three corrections the grading exposed',
    lines: [
      'Applying this classification helped me identify three problematic correspondences in my earlier drafts.',
      'One earlier comparison linked Yang–Mills theory to conventional plasma engineering without establishing the relevance of its non-Abelian gauge structure.',
      'Hodge theory had been conflated with the Hodge conjecture.',
      'And the Poincaré conjecture had been conflated with the Poincaré lemma.',
      'In these examples, similarities in terminology or notation had obscured important differences in mathematical structure.',
      'These corrections are listed in the paper as part of its contribution, not hidden in an erratum.',
    ],
  },
  {
    id: 'tools', talk: '41:15', dur: s(45), title: 'Formal tools, not verdicts',
    lines: [
      'Tools such as MPLI and Lean help make individual steps checkable.',
      'They can check particular transformations or formal statements against specified rules, definitions, and assumptions.',
      'They cannot turn an analogy into a proof, or a grading into a solution.',
    ],
  },
].map((seg) => ({...seg, section: '§6', version: 'v0.2 · GPT REVIEWED'}));

const S7 = [
  {
    id: 'chain', talk: '42:00', dur: s(60), title: 'From observation to verification',
    lines: [
      'This presentation has followed one chain.',
      'Observation, visualization, mathematical description, and verification form a research process, with feedback and revision at every stage.',
      'At every link, PCS tries to keep visible what was measured, what was reconstructed, what was inferred, and what is still unknown.',
      'Each stage has its own failure modes, and PCS is designed to make those limitations visible rather than conceal them.',
    ],
  },
  {
    id: 'human', talk: '43:00', dur: s(50), title: 'Human judgment and AI-assisted tools',
    lines: [
      'PCS is developed by one independent researcher, working with two AI models, Claude and GPT.',
      'Claude and GPT assist with coding, testing, documentation, analysis, and cross-checking. Their outputs still require independent scrutiny.',
      'Responsibility for scientific interpretation, research decisions, and public release remains with the human researcher.',
      'Many parts of PCS are still proposed, pending review, or not yet connected. That is the current state of the work.',
    ],
  },
  {
    id: 'invite', talk: '43:50', dur: s(70), title: 'An invitation',
    lines: [
      'Parts of PCS are publicly accessible, while some source code, research materials, and development components remain private.',
      'I invite researchers and developers to examine the available work: test reproducible calculations, inspect provenance, challenge classifications, and identify errors.',
      'An independent correction is not a failure of the project. It is evidence that the research process can be examined and improved.',
      'Thank you.',
    ],
  },
].map((seg) => ({...seg, section: '§7', version: 'v0.2 · GPT REVIEWED'}));

export const SEGMENTS = [...S5, ...S6, ...S7];
export const S5TO7_DURATION = SEGMENTS.reduce((sum, seg) => sum + seg.dur, 0);

export const CLIPS = {
  solar: 's1/solar-system.mp4',
  globe: 's1/earth-globe.mp4',
  outward: 's1/deep-space-outward.mp4',
  state: 's2/s2-state-unavailable.mp4',
  laniakea: 's3/s3-cartography-laniakea-close.mp4',
  mpli: 's6/s4-mpli.mp4',
  paperP1: 's5/uf-v2.0-p1.png',
  paperP8: 's5/uf-v2.0-p8.png',
  v3p16: 's6/millennium-v3.0_pdf-p16.png',
  v3p63: 's6/millennium-v3.0_pdf-p63.png',
};

export const MILLENNIUM = [
  ['Birch and Swinnerton-Dyer conjecture', 'open'],
  ['Hodge conjecture', 'open'],
  ['Navier–Stokes existence and smoothness', 'open'],
  ['P versus NP', 'open'],
  ['Poincaré conjecture', 'solved · G. Perelman'],
  ['Riemann hypothesis', 'open'],
  ['Yang–Mills existence and mass gap', 'open'],
];

// millennium-v3-alignment-levels.json · level_definitions (author's own levels, §3.3 of v3.0).
export const LEVELS = [
  ['A', 'identity', 'may carry inference'],
  ['B', 'rigorous specialisation or limit', 'may carry inference'],
  ['C', 'correspondence with an explicit dictionary', 'may not carry inference'],
  ['D', 'verbal analogy', 'may not carry inference'],
];
