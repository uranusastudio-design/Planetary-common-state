# Kakeya: the needle and the point

A page where a visitor turns a needle of length 1 by half a turn, in four ways, and sees the
room it takes: about one end (1.571), about the middle (0.785), about its ends in the three
corners of a triangle (0.577), and in a deltoid (0.393). The text cites Hong Wang and Joshua
Zahl for three dimensions, and closes with a direction of thought by Alvin Lin.

- The areas are computed in `kakeya.mjs`. `kakeya.test.mjs` moves the needle in small steps
  and counts both areas again on a grid.
- The three-dimensional theorem, the convex minimum and the "as small as we like" result are
  quoted from the papers listed on the page. Nothing here computes or checks them.
- The page sends nothing. The site's host, Cloudflare, adds its visit counter, as elsewhere.
- It is separate from PCS-MVL V2, which is frozen, and from the Kakeya and rain-field modules.

Tests: `node --test kakeya.test.mjs`.
