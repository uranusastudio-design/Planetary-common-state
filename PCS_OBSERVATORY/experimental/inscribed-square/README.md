# Is there a square on every loop?

A page about the inscribed square question (Toeplitz, 1911), in nine scenes that a visitor
operates: the fourth point, one circle that becomes any loop, mountains, the Moon, Mars, the Earth,
the Sun, a distant dot and the visitor's own photo. The steps and the ideas are Alvin Lin's, 2026.

- The question is open for loops that are crinkled without end. The page says so. Results by
  others are quoted from the sources listed on the page; nothing here checks those proofs.
- `start.mjs` starts from a point picked at random, never from a known square.
- "The largest square is never smaller than the square in the largest inner circle" was tried on
  157 runs that looked for a loop that breaks it. None did. That is not a proof.
- The mountain rules were written before the terrain was read. Fuji, Yushan and Everest missed
  the pass mark; one of eight volcanoes met it. The misses stay on the page.
- `moon.mjs` and `moon-three-lights.mjs` are the files that were locked before the test, apart
  from the file names. The light is computed from NASA's heights; it is not a photo.
- `mars.mjs` is the Moon method on MOLA heights, locked before the test as well; only the radius differs.
- `earth.mjs` is the same again on the Earth without its water, 0.9991 and 99.99% within 1 km at 100,000
  squares (pass marks 0.95 and 90%, locked first). 77 empty cells are filled from around them. In all three
  the averages are lined up before comparing, because light does not tell where sea level is.
- `photo.html` is on trial and says so. `photo.mjs` was locked before it met real photos of the Moon
  (LROC WAC, six places, light from the left, LOLA heights). Pass mark: 0.60 on four of six. Result:
  0.17, 0.31, 0.33, 0.36, 0.01, 0.48, so it did not pass. The photo never leaves the visitor's device.
- `sun.html` draws one still moment. The field lines are computed from sunspot groups with an
  assumed polarity; they are not measured.
- `distant.mjs` lays the four crossings of Kepler-452b in Kepler's own starlight on top of each
  other. Period and times are the discoverers'; the rule was written before the starlight was read.
- The Moon, Mars, the Earth, the Sun, the mountains and the starlight are read from NASA, CDS, NOAA, AWS and STScI by the visitor's browser
  when that scene is opened. If a source does not answer, the scene says so.

Tests: `node --test inscribed-square.test.mjs`.
