// §2 Making the Invisible Observable — rough cut v0.1.
// Timeline: GPT's rough-cut spec v0.3. Narration: GPT's "English Narration v0.3", verbatim, with
// 05:35 and 07:15 replaced by GPT's revision after Alvin's correction (07:15 = version B, Alvin's choice).
// Footage in public/s2/ (gitignored), recorded from production by scripts/record/s2*.mjs.

export const FPS = 30;
const s = (sec) => Math.round(sec * FPS);

export const SEGMENTS = [
  {
    id: 'effects', talk: '04:00', dur: s(45), title: 'Visible effects, invisible quantities',
    lines: [
      'We can watch clouds move across Earth.',
      'We can see oceans change, and planets move across the night sky.',
      'But much of the physics behind these events is not directly visible.',
      'We cannot simply look at the air and see its temperature field.',
      'We cannot see gravity itself.',
      'What we can observe are physical effects.',
      'And from those effects, we begin to measure and understand the processes behind them.',
    ],
  },
  {
    id: 'measurement', talk: '04:45', dur: s(50), title: 'A measurement is never just a number',
    lines: [
      'A satellite records radiation.',
      'A weather station measures temperature.',
      'A telescope captures light that has traveled through space.',
      'Each instrument extends what humans can observe.',
      'But a measurement is never just a number.',
      'It has a location, a time, a method, and uncertainty.',
      'Before combining observations, we need to understand those conditions.',
    ],
  },
  {
    id: 'models', talk: '05:35', dur: s(50), title: 'From measurements to spatial representation',
    lines: [
      "We begin with observations of the physical world.",
      "But individual measurements do not always reveal the larger pattern.",
      "In PCS, satellite-derived observations can be displayed across the surface of Earth.",
      "MODIS land surface temperature reveals spatial variations in surface temperature.",
      "Vegetation indices reveal patterns in vegetation conditions.",
      "Carbon dioxide station measurements provide another view of the atmosphere.",
      "These visualizations make differences across space easier to examine.",
      "But each layer has its own measurement method, spatial coverage, and limitations.",
      "Making data visible does not remove those limitations.",
    ],
  },
  {
    id: 'geometry', talk: '06:25', dur: s(50), title: 'Mathematics and geometry',
    lines: [
      'Mathematics gives us a precise language for quantities and relationships.',
      'Geometry helps us understand where things are, how they move, and how structures change.',
      'A list of positions can become a trajectory.',
      'A set of measurements can become a spatial representation.',
      'For PCS, visualization is not decoration.',
      'It is a way to make scientific descriptions easier to examine — while keeping their limitations visible.',
    ],
  },
  {
    id: 'refusal', talk: '07:15', dur: s(60), title: 'Evidence, limitations, and refusal',
    lines: [
      "The observations are already reaching PCS.",
      "We can visualize temperature, vegetation, and carbon dioxide data.",
      "But the pipeline connecting those observations to the PCS state calculation is still under development.",
      "At the time of recording, only one of five required inputs is reported as complete.",
      "This project is being built by one independent researcher, working with two AI models: Claude and GPT.",
      "That collaboration helps turn research ideas into working tools.",
      "But it does not make unfinished work complete.",
      "So PCS does not present an incomplete state calculation as a scientific result.",
      "It reports the state as unavailable.",
      "The observations are visible.",
      "The integration is still in progress.",
      "And the distinction remains explicit.",
    ],
  },
  {
    id: 'return', talk: '08:15', dur: s(45), title: 'Returning to phenomena',
    lines: [
      'The purpose of this process is not to turn nature into a collection of graphics.',
      'It is to connect what we see, what we measure, what we calculate, and what we can verify.',
      'We begin with physical phenomena.',
      'We use observations, models, mathematics, and geometry to understand them.',
      'Then we return to the physical world to test what those descriptions actually mean.',
      'And when we move from Earth to the Solar System, and beyond, one more challenge becomes impossible to ignore: scale.',
    ],
  },
].map((seg) => ({...seg, section: '§2', version: 'v0.1'}));

export const S2_DURATION = SEGMENTS.reduce((sum, seg) => sum + seg.dur, 0);

// One record from the production data-to-state list (captured 2026-10-13, UTC+8 display).
// Values copied from the page text; the uncertainty belongs to this record only.
export const GML_RECORD = [
  ['Source', 'NOAA GML · Mauna Loa monthly mean CO₂'],
  ['Time', '9/1/2026, 8:00:00 AM (as displayed, UTC+8)'],
  ['Method', 'provider_published_monthly_mean_dry_air_mole_fraction'],
  ['Uncertainty', 'NOAA reported monthly mean uncertainty: 0.23 ppm'],
];
// NOAA GML line in the 2560×1440 capture, in display pixels at 1920 wide.
export const GML_BAND = {top: 300, height: 68};

// Real Earth-system layers, one production page load each, 2x stills of the Earth panel.
// Recording only: globe lighting off and camera framed on the data (Asia; Mauna Loa for CO2).
export const LAYERS = [
  {file: 's2/s2-layer-base@2x.png', label: 'Base imagery'},
  {file: 's2/s2-layer-gt@2x.png', label: 'Global Temperature layer · MODIS/Terra MOD21 Land Surface Temperature (Day, TES) · K'},
  {file: 's2/s2-layer-ndvi@2x.png', label: 'NDVI layer · MODIS/Terra MOD13Q1 NDVI 16-day composite'},
  {file: 's2/s2-layer-co2@2x.png', label: 'CO₂ layer · NOAA GML station observation · Mauna Loa Observatory · 426.07 ppm'},
];

export const CLIPS = {
  quakes: 's2/s2-earth-clouds-quakes.mp4',
  state: 's2/s2-state-unavailable.mp4',
  trajectory: 's2/s2-trajectory-primitive.mp4',
  provenance: 's2/earth-provenance@2x.png',
  globe: 's1/earth-globe.mp4',
  solar: 's1/solar-system.mp4',
  outward: 's1/deep-space-outward.mp4',
};
