import {interpolate, spring} from 'remotion';

export const COLORS = {
  bg: '#030712',
  ink: '#e6f1ff',
  dim: '#8aa4c2',
  teal: '#2dd4bf',
  sky: '#38bdf8',
  violet: '#a78bfa',
  card: 'rgba(15, 30, 55, 0.62)',
  line: 'rgba(125, 211, 252, 0.35)',
};

export const FONT = 'Inter, "WenQuanYi Zen Hei", sans-serif';
export const FONT_ZH = '"WenQuanYi Zen Hei", Inter, sans-serif';

// Opacity envelope for a scene of `duration` frames (local frame).
export const fadeInOut = (frame, duration, fadeIn = 12, fadeOut = 12) =>
  interpolate(frame, [0, fadeIn, duration - fadeOut, duration], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

// Smooth, non-bouncy entrance starting at `delay` frames.
export const enter = (frame, fps, delay = 0, damping = 200) =>
  spring({frame: frame - delay, fps, config: {damping}});
