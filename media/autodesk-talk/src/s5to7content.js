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
      'Any attempt to describe the whole begins from what physics has already established.',
      "Newton's Principia placed terrestrial and celestial motion within one mechanical framework.",
      "Einstein's general relativity described gravitation as spacetime geometry, and recovers Newtonian gravity in the appropriate limit.",
      'PCS does not claim to replace either. It starts by preserving that structure.',
    ],
  },
  {
    id: 'einstein', talk: '28:00', dur: s(60), title: "Einstein's unified-field question",
    lines: [
      'Einstein then spent decades asking whether gravitation and electromagnetism could share one field description.',
      'His 1925 paper on a unified field theory of gravitation and electricity is one clear point in that program.',
      'The PCS paper places a question before that one.',
      'Before asking whether the fields are unified, are the observations entering the comparison reconstructed to one common reference state?',
    ],
  },
  {
    id: 'frames', talk: '29:00', dur: s(75), title: 'Observation arrives from different times',
    lines: [
      'Every observation reaches us as information that left its source at a different moment.',
      'Light from the Moon left about a second ago, from the Sun about eight minutes ago, from Neptune about four hours ago.',
      'In an image they appear together, but they are not one moment.',
      'Each signal also carries its own reference frame, instrument, and propagation history.',
      'Before these observations can be compared, each must be returned to its own time and place.',
    ],
  },
  {
    id: 'engine', talk: '30:15', dur: s(150), title: 'OBSERVED and SYNCHRONIZED',
    lines: [
      'PCS makes this explicit with two time modes, computed by the same engine that runs on the public site.',
      'SYNCHRONIZED gives the geometric state of each body at one common reference epoch.',
      'It is not a received signal, and it is not a prediction.',
      'OBSERVED gives the state of the body at the moment its light left, for light arriving at the observer at that epoch.',
      'The engine finds that moment by iterating the light travel time, using JPL Horizons DE441 ephemerides.',
      'For the thirteenth of October 2026, light from Jupiter took forty-eight minutes to reach Earth.',
      'From Neptune it took about four hours.',
      'In that time each planet moves, so the observed and synchronized positions differ by tens of thousands of kilometres.',
      'Seen from Earth, that is only a few arcseconds. The animation exaggerates it so that it can be seen.',
      'The engine accounts for light travel time only. Aberration and relativistic corrections are not part of this calculation.',
      'The point is not the size of the shift. It is that the two states must never be silently mixed.',
    ],
  },
  {
    id: 'calibration', talk: '32:45', dur: s(90), title: 'Reconstruction and calibration',
    lines: [
      'The PCS framework writes each observation as passing through a calibration operator onto a common reference state.',
      'Only after that reconstruction is a field-level consistency test applied.',
      'Calibration here is not a new force term. It is the input condition of the comparison.',
      'Some of this is already running, such as the time modes you have just seen.',
      'Some is not. When this footage was recorded, the planetary state calculation reported itself as unavailable, because its normalization and validation were not yet configured.',
      'And reconstructed products, such as Laniakea, remain labeled as reconstructions.',
    ],
  },
  {
    id: 'paper', talk: '34:15', dur: s(90), title: 'The candidate Unified Field paper',
    lines: [
      'These ideas are written up in a candidate paper: Common State and Unified Field, version 2.0.',
      'It is not peer reviewed.',
      'Its central proposition is that observation-state mismatch must be addressed before a residual is interpreted as model deficiency or deeper physics.',
      'If calibration removes an apparent discrepancy, the discrepancy belonged to the observation layer.',
      'Only a residual that survives across sources, instruments, and epochs, beyond its uncertainty budget, becomes a candidate for physical interpretation.',
      'PCS Deep Space is proposed as the first frozen, versioned, reproducible testbed for that procedure.',
    ],
  },
  {
    id: 'limits', talk: '35:45', dur: s(75), title: 'Explicit limits',
    lines: [
      'The paper also states when it must be revised or narrowed.',
      'If the calibration cannot be defined on real data, if a coherent common state cannot be formed within its uncertainty, or if the pipeline cannot be independently recomputed.',
      'It fixes three invariants: unknown is not zero, unobserved is not reconstructed, and reconstructed is not directly observed.',
      'No experiment has yet validated this framework.',
      'It is not a completed unified field theory. It is a proposal for how such questions should be prepared.',
    ],
  },
].map((seg) => ({...seg, section: '§5', version: 'v0.1 · CLAUDE DRAFT'}));

const S6 = [
  {
    id: 'hilbert', talk: '37:00', dur: s(45), title: "Hilbert's problems",
    lines: [
      'In 1900, David Hilbert set out a list of twenty-three problems that shaped much of twentieth-century mathematics.',
      'Some have been resolved, some only partly, and some remain open or were too vaguely stated to have a single answer.',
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
      'What PCS studies is narrower: the correspondences people draw between these problems and physical or engineering systems.',
      'The millennium paper, version 3.0, grades each correspondence on four levels.',
      'Level A is identity. Level B is a rigorous special case or limit, supported by a theorem.',
      'Level C is a correspondence with an explicit dictionary, where equivalence is unproven.',
      'Level D is a verbal analogy: only a name or vocabulary is shared.',
      'Only levels A and B may carry an inference. C and D may not.',
      'The levels are assigned by the author, and the paper says borderline cases may be disputed.',
    ],
  },
  {
    id: 'corrections', talk: '40:00', dur: s(75), title: 'Three corrections the grading exposed',
    lines: [
      'When the grading was applied, it caught three errors in the author\'s own earlier drafts.',
      'Yang–Mills had been linked to plasma engineering, which rests on abelian Maxwell theory and does not use the non-abelian structure.',
      'Hodge theory had been conflated with the Hodge conjecture.',
      'And the Poincaré conjecture had been conflated with the Poincaré lemma.',
      'In each case, similarity of name or notation concealed a difference of structure.',
      'These corrections are listed in the paper as part of its contribution, not hidden in an erratum.',
    ],
  },
  {
    id: 'tools', talk: '41:15', dur: s(45), title: 'Formal tools, not verdicts',
    lines: [
      'Tools such as MPLI and Lean help make individual steps checkable.',
      'They can confirm that a specific rewrite or a specific formal statement holds under stated assumptions.',
      'They cannot turn an analogy into a proof, or a grading into a solution.',
    ],
  },
].map((seg) => ({...seg, section: '§6', version: 'v0.1 · CLAUDE DRAFT'}));

const S7 = [
  {
    id: 'chain', talk: '42:00', dur: s(60), title: 'From observation to verification',
    lines: [
      'This presentation has followed one chain.',
      'Observation, then visualization, then mathematical description, then verification.',
      'At every link, PCS tries to keep visible what was measured, what was reconstructed, what was inferred, and what is still unknown.',
      'Each step can fail independently, and the interface is designed to say so.',
    ],
  },
  {
    id: 'human', talk: '43:00', dur: s(50), title: 'Human judgment and AI-assisted tools',
    lines: [
      'PCS is developed by one independent researcher, working with two AI models, Claude and GPT.',
      'The AI tools write code, test it, record evidence, and check each other.',
      'Decisions about scientific claims, and about what is released, remain human.',
      'Many parts of PCS are still proposed, pending review, or not yet connected. That is the current state of the work.',
    ],
  },
  {
    id: 'invite', talk: '43:50', dur: s(70), title: 'An invitation',
    lines: [
      'PCS is a work in progress, and it is public.',
      'We invite scientific researchers and developers to examine it: to test the engine, check the provenance, question the gradings, and find what is wrong.',
      'A correction that comes from outside is exactly the kind of result this framework is built to record.',
      'Thank you.',
    ],
  },
].map((seg) => ({...seg, section: '§7', version: 'v0.1 · CLAUDE DRAFT'}));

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
