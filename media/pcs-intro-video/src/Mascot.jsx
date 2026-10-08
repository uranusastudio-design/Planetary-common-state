import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';

// Idle loop for the channel mascot (public/mascot.png, 384x384 cut-out).
// Head and body are the same image clipped at the neck, so they can move
// separately. Every motion completes whole cycles in LOOP frames, so the
// render loops seamlessly in an editor.

export const MASCOT_LOOP = 120; // 4 s at 30 fps

const SRC = 384;
const PIVOT = {x: 192, y: 206}; // where the head turns
const EYES = [
  {x: 141, y: 152},
  {x: 243, y: 152},
];
const EYE_R = 17;
const EYE_HOLES =
  "path('M 120 152 a 21 21 0 1 0 42 0 a 21 21 0 1 0 -42 0 Z M 222 152 a 21 21 0 1 0 42 0 a 21 21 0 1 0 -42 0 Z')";
// Head cut-out follows the jaw, so the collar never turns with the head.
const HEAD_CLIP = "path('M 70 0 H 314 V 180 C 314 210 270 217 192 217 C 114 217 70 210 70 180 Z')";
// Body keeps only the neck above the collar, never the cheeks beside it.
const BODY_CLIP = 'polygon(0 217px, 168px 217px, 168px 205px, 216px 205px, 216px 217px, 384px 217px, 384px 384px, 0 384px)';
const BLINKS = [28, 92]; // frames at which a blink starts

const blinkAt = (f) =>
  Math.max(
    0,
    ...BLINKS.map((b) => interpolate(f, [b, b + 3, b + 5, b + 9], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})),
  );

// Draws the mascot at `scale` (1 = 384 px tall box). Use inside any composition.
export const MascotFigure = ({frame, scale = 1}) => {
  const t = ((frame % MASCOT_LOOP) / MASCOT_LOOP) * Math.PI * 2;
  const breathe = 1 + 0.014 * Math.sin(t * 2);
  const tilt = 4 * Math.sin(t);
  const bob = 2.5 * Math.sin(t * 2 + 0.8);
  const blink = blinkAt(frame % MASCOT_LOOP);
  const img = {position: 'absolute', left: 0, top: 0, width: SRC, height: SRC};

  return (
    <div style={{position: 'relative', width: SRC * scale, height: SRC * scale}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: SRC, height: SRC, transform: `scale(${scale})`, transformOrigin: '0 0'}}>
        {/* Ground shadow tightens as the figure rises. */}
        <div
          style={{
            position: 'absolute',
            left: 192 - 78,
            top: 352,
            width: 156,
            height: 18,
            borderRadius: '50%',
            background: 'radial-gradient(ellipse, rgba(0,0,0,0.38), rgba(0,0,0,0) 70%)',
            transform: `scaleX(${1 - bob * 0.01})`,
          }}
        />
        {/* Body: breathes from the feet up. */}
        <Img
          src={staticFile('mascot.png')}
          style={{...img, clipPath: BODY_CLIP, transform: `scaleY(${breathe})`, transformOrigin: '192px 362px'}}
        />
        {/* Head: tilts about the neck and bobs, riding on the breathing body. */}
        <div
          style={{
            ...img,
            transform: `translateY(${bob - (breathe - 1) * 150}px) rotate(${tilt}deg)`,
            transformOrigin: `${PIVOT.x}px ${PIVOT.y}px`,
          }}
        >
          <Img src={staticFile('mascot.png')} style={{...img, clipPath: HEAD_CLIP}} />
          {/* Blink: the eye-less face (public/mascot-noeyes.png, skin inpainted
              over the eyes) shows through while each eye squashes to a line. */}
          {blink > 0 && (
            <>
              <Img src={staticFile('mascot-noeyes.png')} style={{...img, clipPath: EYE_HOLES}} />
              {EYES.map((e, i) => (
                <div key={i} style={{...img, transform: `scaleY(${1 - 0.94 * blink})`, transformOrigin: `${e.x}px ${e.y + EYE_R * 0.55}px`}}>
                  <Img src={staticFile('mascot.png')} style={{...img, clipPath: `circle(${EYE_R}px at ${e.x}px ${e.y}px)`}} />
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// Transparent 512x512 loop for overlaying in an editor.
export const Mascot = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 6}}>
      <MascotFigure frame={frame} scale={1.3} />
    </AbsoluteFill>
  );
};
