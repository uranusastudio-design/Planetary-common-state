// Cold Open v1.2 — storyboard agreed with GPT and chosen by Alvin (Poincaré case).
// Four beats of 150 frames (5 s at 30 fps). Silent preview: no music, no voice yet.
// Subtitle text is the narration; `zh` is the Traditional Chinese subtitle track.

export const FPS = 30;

export const SOURCE = {
  paper: 'millennium-v3.0',
  version: 'Version 3.0 · September 2026',
  doi: '10.5281/zenodo.22769958',
  section: '§13.3',
  printedPage: 61,
  pdfPage: 63,
  image: 'millennium-v3.0_pdf-p63.png',
  imageSize: {w: 2481, h: 3508},
  // Bands in the original 300 dpi page, located by eye on the render.
  levelDRow: {top: 1785, bottom: 2012},
  correction3: {top: 2940, bottom: 3090},
};

export const BEATS = [
  {
    id: 'same-name',
    dur: 150,
    en: 'Two ideas can share a name, yet describe different mathematical structures.',
    zh: '兩個概念可以共用一個名字，描述的卻是不同的數學結構。',
  },
  {
    id: 'no-inference',
    dur: 150,
    en: 'But similarity alone cannot justify an inference.',
    zh: '但光是相似，不足以支持推論。',
  },
  {
    id: 'evidence',
    dur: 150,
    en: 'My own research review identified a boundary requiring correction.',
    zh: '我自己的研究檢查，找出了一條需要修正的邊界。',
  },
  {
    id: 'question',
    dur: 150,
    en: 'How can we explore new connections while respecting their limits?',
    zh: '我們要如何探索新的連結，同時尊重它們的界限？',
  },
];

export const COLD_OPEN_DURATION = BEATS.reduce((sum, b) => sum + b.dur, 0);

export const LEMMA = {
  title: 'Poincaré Lemma',
  field: 'Differential forms',
  formula: '∮ F · dr = 0',
  statement: 'On a simply connected domain, closed 1-forms are exact.',
};

export const CONJECTURE = {
  title: 'Poincaré Conjecture',
  field: 'Topology of 3-manifolds',
  formula: 'M³ ≅ S³',
  statement:
    'Every simply connected, closed 3-manifold\nis homeomorphic to the 3-sphere.',
  note: 'Proved by Perelman (2002–2003)',
};
