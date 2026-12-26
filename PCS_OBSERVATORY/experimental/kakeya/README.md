# Kakeya: the needle and the point

A page where a visitor turns a needle of length 1 by half a turn, in four ways, and sees the
room it takes: about one end (1.571), about the middle (0.785), about its ends in the three
corners of a triangle (0.577), and in a deltoid (0.393). The text cites Hong Wang and Joshua
Zahl for three dimensions, and closes with a direction of thought by Alvin Lin.

- The areas are computed in `kakeya.mjs`. `kakeya.test.mjs` moves the needle in small steps
  and counts both areas again on a grid.
- The three-dimensional theorem, the convex minimum and the "as small as we like" result are
  quoted from the papers listed on the page. Nothing here computes or checks them.
- `ball.mjs` draws Alvin Lin's picture of leads that cross in one middle point until their ends
  fill a ball. The leads stay still and only the end circles spin. How full the ball is was
  counted with random points; the test counts again with other points. It is one arrangement,
  shown as a picture, and proves nothing about the others.
- `star.mjs` draws the ends of the leads beside the whirls near the surface of the Sun, at one
  scale: equal circles and unequal ones. Sizes and density follow a published count of the quiet
  Sun; the places are random. It is a comparison and a direction of thought, by Alvin Lin.
- `glow.mjs` draws the two pictures that a visitor operates. In the first, the leads get half as
  thick again and again until only lines are left: the page counts them ring by ring, and a tap
  on the ball picks a direction and tells how far away the nearest lead is. In the second, the
  point where the leads cross is lit until it is a star. The light in both is a drawing.
- The page sends nothing. The site's host, Cloudflare, adds its visit counter, as elsewhere.
- It is separate from PCS-MVL V2, which is frozen, and from the Kakeya and rain-field modules.

Tests: `node --test kakeya.test.mjs`.
