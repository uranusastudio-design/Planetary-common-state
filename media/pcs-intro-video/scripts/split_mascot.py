"""Split public/mascot.png into the layers src/Mascot.jsx animates.

Writes:
  public/mascot-body.png   cut-out minus the right arm
  public/mascot-arm.png    right arm, plus an upper-arm stub that hides in the sleeve
  public/mascot-noeyes.png face with the eyes inpainted (for blinks)

The arm is the connected region of light pixels below the sleeve, grown from a
seed on the hand; a transparent gap separates it from the torso and shorts, so
it lifts out without taking any shirt pixels. Coordinates are for the 384x384
source; re-check them if the photo changes.

Usage: python3 scripts/split_mascot.py
"""
from collections import deque

import numpy as np
from PIL import Image

SRC = 'public/mascot.png'
HAND_SEED = (290, 250)  # (y, x) on the right hand
STUB_ROW = 252  # first arm row fully below the cuff shadow
EYES = [(141, 152), (243, 152)]

im = np.asarray(Image.open(SRC).convert('RGBA')).copy()
H, W = im.shape[:2]
alpha = im[..., 3].astype(int)
lum = im[..., :3].astype(float) @ [0.299, 0.587, 0.114]

# --- arm: flood fill over light pixels below the sleeve, right of the torso
ok = (alpha > 20) & (lum > 95)
ok[:236, :] = False
ok[:, :231] = False
arm = np.zeros((H, W), bool)
q = deque([HAND_SEED])
arm[HAND_SEED] = True
while q:
    y, x = q.popleft()
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            ny, nx = y + dy, x + dx
            if 0 <= ny < H and 0 <= nx < W and ok[ny, nx] and not arm[ny, nx]:
                arm[ny, nx] = True
                q.append((ny, nx))
# Grow 1 px to take the anti-aliased edge with it.
grown = arm.copy()
for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
    grown |= np.roll(np.roll(arm, dy, 0), dx, 1)
arm = grown & (alpha > 0) & (lum > 60)
arm[:, :231] = False

body = im.copy()
body[arm] = 0
Image.fromarray(body).save('public/mascot-body.png')

# --- arm layer with a stub: repeat a clean row upwards, slightly shaded,
# overwriting the dark cuff edge so a raised arm shows no line.
arm_img = np.zeros_like(im)
arm_img[arm] = im[arm]
src = arm_img[STUB_ROW].copy()
m = src[:, 3] > 200
for y in range(STUB_ROW - 1, STUB_ROW - 24, -1):
    row = np.zeros_like(src)
    row[m] = src[m]
    row[m, :3] = (src[m, :3] * (1 - 0.008 * (STUB_ROW - y))).astype(np.uint8)
    arm_img[y] = row
Image.fromarray(arm_img).save('public/mascot-arm.png')

# --- eyes inpainted with a harmonic fill, so the skin shading flows over them
yy, xx = np.mgrid[0:H, 0:W]
hole = np.zeros((H, W), bool)
for cx, cy in EYES:
    hole |= (xx - cx) ** 2 + (yy - cy) ** 2 <= 20.5**2
rgb = im[..., :3].astype(np.float64)
rgb[hole] = rgb[~hole & (np.abs(yy - EYES[0][1]) < 30)].mean(0)
for _ in range(1500):
    avg = (np.roll(rgb, 1, 0) + np.roll(rgb, -1, 0) + np.roll(rgb, 1, 1) + np.roll(rgb, -1, 1)) / 4
    rgb[hole] = avg[hole]
noeyes = im.copy()
noeyes[..., :3] = rgb.clip(0, 255).astype(np.uint8)
Image.fromarray(noeyes).save('public/mascot-noeyes.png')
print('arm px', int(arm.sum()))
