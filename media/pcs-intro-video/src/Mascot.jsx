import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';

// Channel mascot built from one cut-out (public/mascot.png, 384x384) split into
// head, body and right arm layers. Each action is a seamless loop: every motion
// starts and ends at the rest pose, or completes whole cycles.

export const MASCOT_ACTIONS = {
  idle: 120, // 4 s: breathing, head sway, two blinks
  wave: 90, // 3 s: raise arm, wave three times, lower
  talk: 120, // 4 s: speech-rhythm head nods and body sway
  jump: 60, // 2 s: crouch, jump, land, settle
};

const SRC = 384;
const PIVOT = {x: 192, y: 206}; // head pivot (neck)
const SHOULDER = {x: 246, y: 241}; // right-arm pivot, inside the sleeve
const FEET = {x: 192, y: 362};
const EYES = [
  {x: 141, y: 152},
  {x: 243, y: 152},
];
const EYE_R = 17;
const EYE_HOLES =
  "path('M 120 152 a 21 21 0 1 0 42 0 a 21 21 0 1 0 -42 0 Z M 222 152 a 21 21 0 1 0 42 0 a 21 21 0 1 0 -42 0 Z')";
// Head cut-out follows the jaw, so the collar never turns with the head.
const HEAD_CLIP = "path('M 70 0 H 314 V 180 C 314 210 270 217 192 217 C 114 217 70 210 70 180 Z')";
// Body (public/mascot-body.png = cut-out minus the right arm): below the
// collar plus the neck. The arm (public/mascot-arm.png) was separated pixel
// by pixel along the transparent gap beside the torso, and carries an
// upper-arm stub that hides inside the sleeve; see scripts/split_mascot.py.
const BODY_CLIP = "polygon(0 217px, 168px 217px, 168px 205px, 216px 205px, 216px 217px, 384px 217px, 384px 384px, 0 384px)";

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const ease = Easing.inOut(Easing.cubic);
const TAU = Math.PI * 2;

const blinkPulse = (f, starts) =>
  Math.max(0, ...starts.map((b) => interpolate(f, [b, b + 3, b + 5, b + 9], [0, 1, 1, 0], clamp)));

// Pose for an action at frame f (already wrapped to the loop length).
const poseFor = (action, f) => {
  const n = MASCOT_ACTIONS[action];
  const t = (f / n) * TAU;
  const p = {breathe: 1 + 0.014 * Math.sin(t * 2), tilt: 0, bob: 0, arm: 0, lift: 0, sx: 1, sy: 1, blink: 0};

  if (action === 'idle') {
    p.tilt = 4 * Math.sin(t);
    p.bob = 2.5 * Math.sin(t * 2 + 0.8);
    p.blink = blinkPulse(f, [28, 92]);
  }

  if (action === 'wave') {
    const up = interpolate(f, [0, 14, 76, 90], [0, 1, 1, 0], {...clamp, easing: ease});
    const wag = interpolate(f, [14, 76], [0, 3 * TAU], clamp); // three waves
    p.arm = up * -140 + up * 18 * Math.sin(wag);
    p.tilt = up * -5 + 1.5 * Math.sin(wag);
    p.bob = 1.5 * Math.sin(t * 2);
    p.blink = blinkPulse(f, [40]);
  }

  if (action === 'talk') {
    // Syllable pulses (10 per loop) under a phrase envelope (3 per loop):
    // both are whole cycles of the loop, so the loop is seamless.
    const syll = Math.max(0, Math.sin(t * 10));
    const phrase = 0.55 + 0.45 * Math.sin(t * 3 - 1);
    p.bob = -4 * syll * phrase;
    p.tilt = 3 * Math.sin(t * 2) + 1.2 * syll * phrase * Math.sin(t * 5);
    p.sx = 1 + 0.01 * syll * phrase;
    p.sy = 1 - 0.012 * syll * phrase;
    p.arm = -12 * Math.max(0, Math.sin(t * 3 - 0.5)) ** 2; // small gesture on each phrase
    p.blink = blinkPulse(f, [52, 104]);
  }

  if (action === 'jump') {
    // crouch 0-10, air 10-34, land 34-40, settle 40-56
    const crouch = interpolate(f, [0, 10, 12], [0, 1, 0], {...clamp, easing: ease});
    const air = interpolate(f, [10, 34], [0, 1], clamp);
    const inAir = f >= 10 && f <= 34;
    const land = interpolate(f, [34, 38, 46, 56], [0, 1, -0.25, 0], {...clamp, easing: ease});
    p.lift = inAir ? 75 * 4 * air * (1 - air) : 0;
    const stretch = inAir ? 0.07 * Math.max(0, 1 - air * 3) : 0;
    p.sy = 1 - 0.1 * crouch - 0.09 * land + stretch;
    p.sx = 1 + 0.06 * crouch + 0.05 * land - stretch * 0.5;
    p.arm = inAir ? -70 * Math.sin(air * Math.PI) : 0;
    p.bob = inAir ? -6 * Math.sin(air * Math.PI) : 4 * crouch + 3 * land;
    p.tilt = inAir ? 4 * Math.sin(air * Math.PI) : 0;
    p.breathe = 1;
  }
  return p;
};

// Draws the mascot at `scale` (1 = 384 px box). Usable inside any composition.
export const MascotFigure = ({frame, action = 'idle', scale = 1}) => {
  const f = frame % MASCOT_ACTIONS[action];
  const p = poseFor(action, f);
  const img = {position: 'absolute', left: 0, top: 0, width: SRC, height: SRC};
  const mascot = staticFile('mascot.png');

  return (
    <div style={{position: 'relative', width: SRC * scale, height: SRC * scale}}>
      <div style={{...img, transform: `scale(${scale})`, transformOrigin: '0 0'}}>
        {/* Ground shadow shrinks and fades as the figure leaves the floor. */}
        <div
          style={{
            position: 'absolute',
            left: FEET.x - 78,
            top: 352,
            width: 156,
            height: 18,
            borderRadius: '50%',
            background: 'radial-gradient(ellipse, rgba(0,0,0,0.38), rgba(0,0,0,0) 70%)',
            transform: `scaleX(${(1 - p.lift / 160) * p.sx})`,
            opacity: 1 - p.lift / 130,
          }}
        />
        {/* Whole figure: jump lift and squash/stretch from the feet. */}
        <div style={{...img, transform: `translateY(${-p.lift}px) scale(${p.sx}, ${p.sy})`, transformOrigin: `${FEET.x}px ${FEET.y}px`}}>
          {/* Body and arm breathe together. */}
          <div style={{...img, transform: `scaleY(${p.breathe})`, transformOrigin: `${FEET.x}px ${FEET.y}px`}}>
            {/* Arm under the body, so the sleeve always covers the joint. */}
            <div style={{...img, transform: `rotate(${p.arm}deg)`, transformOrigin: `${SHOULDER.x}px ${SHOULDER.y}px`}}>
              <Img src={staticFile('mascot-arm.png')} style={img} />
            </div>
            <Img src={staticFile('mascot-body.png')} style={{...img, clipPath: BODY_CLIP}} />
          </div>
          {/* Head: tilts about the neck and bobs, riding on the breathing body. */}
          <div
            style={{
              ...img,
              transform: `translateY(${p.bob - (p.breathe - 1) * 150}px) rotate(${p.tilt}deg)`,
              transformOrigin: `${PIVOT.x}px ${PIVOT.y}px`,
            }}
          >
            <Img src={mascot} style={{...img, clipPath: HEAD_CLIP}} />
            {/* Blink: the eye-less face (public/mascot-noeyes.png, skin inpainted
                over the eyes) shows through while each eye squashes to a line. */}
            {p.blink > 0 && (
              <>
                <Img src={staticFile('mascot-noeyes.png')} style={{...img, clipPath: EYE_HOLES}} />
                {EYES.map((e, i) => (
                  <div key={i} style={{...img, transform: `scaleY(${1 - 0.94 * p.blink})`, transformOrigin: `${e.x}px ${e.y + EYE_R * 0.55}px`}}>
                    <Img src={mascot} style={{...img, clipPath: `circle(${EYE_R}px at ${e.x}px ${e.y}px)`}} />
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Transparent 512x640 loop for overlaying in an editor; headroom for the jump.
export const Mascot = ({action = 'idle'}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 6}}>
      <MascotFigure frame={frame} action={action} scale={1.3} />
    </AbsoluteFill>
  );
};
