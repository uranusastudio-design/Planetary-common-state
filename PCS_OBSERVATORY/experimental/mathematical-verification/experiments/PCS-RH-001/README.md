# PCS-RH-001

A finite numerical diagnostic, its negative control, and an independent
re-run of both. Everything needed to reproduce the numbers is in this
directory. Nothing here establishes the Riemann Hypothesis, the Generalized
Riemann Hypothesis, or Proposition 47.1 of the paper it refers to.

## Run it yourself

From `PCS_OBSERVATORY/experimental/mathematical-verification`:

```
node reproduce-rh001.mjs experiments/PCS-RH-001/original
```

It reads `original/`, runs PCS's existing geometric-evolution engine, and
writes a reproduction record to stdout. It never writes into `original/`.
The regression test is `node --test reproduce-rh001.test.mjs`.

To check the files first:

```
shasum -a 256 -c SHA256SUMS
```

## What is in here

| Path | What it is |
|---|---|
| `original/PCS-RH-001-5D.json` | The experiment definition: a weighted prime remainder over 20,000 to 1,000,000. |
| `original/PCS-RH-001-symmetry-control.5d.json` | The negative control: an artificial polynomial whose zeros are deliberately off the centre line. |
| `original/PCS-RH-001-engine-results.json` | The original run, as recorded on 2026-12-18. Never modified. |
| `reproduction/reproduction-results.json` | The re-run. A separate file, by design. |
| `manifest.json` | Engine version, parameters, rounding mode, hashes, warnings, status. |

## What the reproduction found

Every declared figure came back identical: engine status COMPLETE, 99 samples,
0 invalid, 50 digits, range 20,000 to 1,000,000; the four delta-R rows to all
53 digits; zero difference between the two computation routes; the control at
sigma = 0.3 / 0.5 / 0.7 reading 0 / 0.1616 / 0; and the cross-check against a
70-digit run at 3.41032658064261825668e-53, at x = 960000, matching the
originally claimed figure to all 21 digits. The DISCONTINUITY_NOT_RESOLVED
warning is present in both.

## What that is worth, and what it is not

**Reproducible is not correct.** Both passes run the same engine on the same
copy of decimal.js. Their agreement is measured and recorded as
`independence: PARTIAL`: it shows the result is not an artefact of working at
50 digits. It does not show the algorithm is right.

**A finite diagnostic cannot decide an infinite statement.** The range stops
at 1,000,000. Nothing about what happens past it follows.

**The control is a control.** The polynomial in
`PCS-RH-001-symmetry-control.5d.json` has exact zeros at 0.3 +/- i and
0.7 +/- i. It is symmetric under s -> 1 - s and its zeros are off the centre
line, which is exactly why it is useful: a search that cannot find them proves
nothing when it finds nothing elsewhere. It is not the zeta function, not a
Dirichlet L-function, and not a counterexample to either hypothesis.

**One scale factor, read rather than tuned.** The 5D file computes
`Y = 1000 * (R(x) - R(20000))`; the results file records delta-R itself. The
factor of 1000 between them is a convention the 5D file states in its own
limitations. It was read from the file, not chosen to make the rows agree. The
source sentence is quoted in the reproduction record, and a test asserts it is
still there.

## The paper this refers to

`PCS-RH-001-5D.json` records `source.url = https://arxiv.org/abs/2611.38136v2`
and `source.section = 2.1`. That paper is by Baiying Liu, under the arXiv.org
perpetual non-exclusive licence 1.0. **It is not in this repository.** Only its
identifier, version and hashes are kept, in
`../../papers/arxiv-2611.38136v2.manifest.json`. The section-2.1 diagnostic is
one finite computation out of a paper of 80 statements; reproducing it says
nothing about the other 79, and the paper claims GRH, not only RH.

## Licence

CC BY 4.0, authorised by Alvin Lin on 2026-12-18. See `LICENSE` for what it
covers and what it does not.
