import {AbsoluteFill, random, useCurrentFrame} from 'remotion';

const STARS = Array.from({length: 260}, (_, i) => ({
  x: random(`sx${i}`) * 1920,
  y: random(`sy${i}`) * 1080,
  r: 0.4 + random(`sr${i}`) ** 3 * 1.8,
  phase: random(`sp${i}`) * Math.PI * 2,
  depth: 0.2 + random(`sd${i}`) * 0.8,
}));

export const Backdrop = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse at 50% 40%, #0b1f3a 0%, #050c1c 55%, #02040b 100%)',
        }}
      />
      <svg width={1920} height={1080} style={{position: 'absolute'}}>
        {STARS.map((s, i) => {
          // Slow parallax drift to the left; nearer stars move faster.
          const x = (((s.x - frame * 0.25 * s.depth) % 1920) + 1920) % 1920;
          const twinkle = 0.55 + 0.45 * Math.sin(frame / 18 + s.phase);
          return (
            <circle key={i} cx={x} cy={s.y} r={s.r} fill="#cfe8ff" opacity={twinkle * s.depth} />
          );
        })}
      </svg>
      {/* Vignette */}
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.65) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};
