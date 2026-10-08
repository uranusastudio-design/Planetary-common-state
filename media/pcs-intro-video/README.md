# PCS intro video

A 28-second, 1920×1080 intro film for Planetary Common State, written as code with
[Remotion](https://www.remotion.dev/) (React). The soundtrack is original and
synthesised by `scripts/make_music.py` (numpy only), so it carries no licensing.

Two compositions:

- `PcsIntro`: 28 s English teaser with a vector grid globe.
- `PcsFeature`: 4-minute Traditional Chinese feature in five chapters with a
  photoreal globe (`src/RealEarth.jsx`) and its own soundtrack
  (`scripts/make_music_feature.py`). Build with `npm run music:feature`,
  `npm run render:feature`, `npm run finalize:feature`.

Earth textures in `public/earth-*.jpg` are NASA Blue Marble (day), NASA Black
Marble (night lights) and a cloud layer, all public domain, taken from the
example assets of the `three-globe` npm package and resized to 2048×1024.

| Time | Scene |
|---|---|
| 0–5 s | Title over the rotating observation globe |
| 5–10 s | Tagline: Earth-system state estimation |
| 10–17 s | PCS Engine: four layers |
| 17–22 s | Live NASA / NOAA data sources |
| 22–25 s | No prediction · No interpolation · No fabrication (on the music hits) |
| 25–28 s | Outro with planetarycommonstate.org |

## Build

```bash
npm install
npm run music      # writes public/music.wav
npm run studio     # live preview / editing in the browser
npm run render     # out/pcs-intro.mp4
npm run finalize   # out/pcs-intro-final.mp4 (yuv420p, faststart: plays everywhere)
```

`render` points at the Playwright headless shell preinstalled in Claude Code cloud
sessions; drop `--browser-executable=…` elsewhere to let Remotion fetch its own.
Scene timing lives in `src/PcsIntro.jsx` and must stay in step with the cue
times in `scripts/make_music.py` (one beat = 15 frames).
