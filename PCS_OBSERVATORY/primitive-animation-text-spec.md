# Entry 24 — Time / Parameter Animation · text specification

From GPT, 2026-10-07, asked for text only and answered with text only. Entries
17–23 are inherited as frozen and are not reinvented here.

This is the last entry of the stage, and that has a consequence the earlier
entries did not carry: **there is no entry 25**, so a refusal may never again
be answered with "that belongs to a later entry". The roadmap boundary is
gone as an available answer.

The skeleton is not "animation":

    DISPLAY EVOLUTION = FRAME STATE + ORDER + PLAYBACK MAPPING

With a source or display parameter λ, a frame state V(λ) given by entry 23 or
any other entry, and a playback time τ, what is actually shown is

    A(τ) = V(λ(τ))

and λ(τ) is this entry's whole subject.

    23 answers:  what is drawn when λ = a
    24 answers:  as τ advances, how does λ change

V need not come from a slice.

## A · Order is itself a claim — accepted and sharpened

A source may give only a set `{X₁, X₂, X₃}`. An animation needs
`X_π(1) → X_π(2) → X_π(3)`.

    FRAME SET ≠ ORDERED FRAME SEQUENCE
    ORDER ≠ TIME ORDER                         (inherited from 19)

PCS ordering an unordered set for playback is legal, with
`ORDER PROVENANCE = PCS_REPRESENTATION`. Presenting that order as the
source's is a representation-integrity failure.

The sharper trap, which I had not named: **file order**. `frame_1`,
`frame_2`, `frame_3`, or the row order of a table, does not establish that
X₁ ≺ X₂ ≺ X₃.

    STORAGE ORDER ≠ SOURCE ORDER ≠ TIME ORDER

unless the source's semantics establish it. This is entry 19's reading-order
scar, inherited.

## B · Playback spacing — my position corrected

My claim that **playback speed is always PCS's** was too strong. If the
source specifies the playback mapping or timing, or the artifact is itself a
timestamped recording with timing semantics, the mapping is source-established.

    PLAYBACK RATE HAS ITS OWN PROVENANCE

drawn from the existing vocabulary — `SOURCE_EVIDENCE`, `USER_SELECTED`,
`PCS_REPRESENTATION`, `PCS_DERIVED` — with no new epistemic class.

The substance of the position stands. For samples at t = (0, 1, 2, 10) the
source intervals are Δt = (1, 1, 8). Playing each transition for one second
gives Δτ = (1, 1, 1), so τ ∝̸ t. That is not a data error; it is a mapping
choice, and three mappings are all legal when their provenance is clear:

- **uniform-frame playback** — each frame waits the same playback duration
- **parameter-proportional playback** — Δτᵢ ∝ |λᵢ₊₁ − λᵢ|
- **custom mapping** — τ = g(λ), or λ = h(τ)

And the cut that holds even when λ *is* physical time:

    PLAYBACK SECOND = PHYSICAL SECOND   only when the mapping is 1:1
    SOURCE TIME ≠ PLAYBACK TIME

## C · Interpolation — accepted, and split in two

Given only X(t₀) and X(t₁), going straight from one to the other is a
**discrete transition**. Producing X(t₀+ε) … is reconstruction.

    FRAME TRANSITION ≠ INTERMEDIATE STATE EXISTENCE
    SMOOTH PLAYBACK ⇏ SMOOTH SOURCE EVOLUTION
    ANIMATION ADMISSION ≠ INTERPOLATION ADMISSION
    NO RECONSTRUCTION ADMISSION → NO RECONSTRUCTED INTERMEDIATE FRAMES

Where entry 20 has already admitted a reconstruction X̂(λ), entry 24 may play
X̂(λ(τ)). It may not create X̂.

**And the one a renderer does without being asked:** a crossfade from frame A
to frame B puts (1−α)A + αB on the screen. Calling it a transition effect does
not stop a reader reading it as an intermediate state.

    DISPLAY TRANSITION EFFECT ≠ SOURCE INTERMEDIATE STATE

The safest source-silent default is a discrete frame change, not an automatic
morph.

## D · The parameter need not be time — accepted

λ may be physical time, temperature, pressure, slice position, an
experimental control, an index, a phase, a scale, a model parameter, or
unknown.

    ANIMATION PARAMETER ≠ TIME
    PLAYBACK UI ⇏ TIME SEMANTICS

A temperature sweep says `PARAMETER: TEMPERATURE`. It does not acquire a clock
icon by being played. This is entry 17's `q₄ ≠ t` inherited onto the playback
axis.

## E · Playback manufactures continuity — accepted as a first-class invariant

Entry 19's continuous-path problem is stronger here, because the human visual
system joins successive frames by itself.

    PERCEPTUAL CONTINUITY ≠ SOURCE CONTINUITY

and the rule that follows, which is this entry's sharpest sentence:

    DISPLAY SMOOTHNESS MUST NOT OUTRUN EPISTEMIC CONTINUITY

As at entry 23, a readout cannot carry this alone. Where the source has no
continuity, the playback behaviour itself must keep the discreteness, with
`SAMPLED / DISCRETE` as a persistent state. This does not mean an animation
has to be ugly or stutter; it means the transition may not visually
impersonate an admitted continuous evolution.

**Scrubbing has the same problem.** A user dragging the slider between two
samples may not be shown a synthetic state without interpolation authority.
The options are to snap to an admitted sample, to show the gap as
unavailable, or to enter an admitted reconstruction mode explicitly.

    SCRUB POSITION ≠ AVAILABLE SOURCE STATE

## F · Looping is a claim — accepted and split

A UI loop from X₃ back to X₁ adds an adjacency nobody stated.

    LOOP = ADDITIONAL DISPLAY TRANSITION
    LAST FRAME ⇏ FIRST FRAME FOLLOWS

Two kinds, never merged. A **source periodicity** X(λ+T) = X(λ) is structure
the source supplied. A **UI replay** is PCS starting over.

    REPLAY LOOP ≠ SOURCE PERIODICITY

A replay may exist, but it must restart visibly rather than appear seamless.

## G · 24 is broader than animated slices — accepted

Entry 23 is one upstream producer among several. V(λ) may be a 17 state, an
18 vector, a 19 trajectory position, a 20 field, a 21 coordinate record, a 22
projection family, a 23 slice, or any other admitted display state.

    ENTRY 24 = PARAMETERIZED DISPLAY EVOLUTION

and the closing cut:

    ENTRY 24 DOES NOT REQUIRE ENTRY 23;
    IT REQUIRES ADMITTED FRAME STATES.

## 1 · Animation identity

A legal animation keeps

    (Λ, V, O, M)

the parameter domain, the admitted frame state, the order, and the playback
mapping M : τ ↦ λ. For a discrete animation, at least ({λᵢ}, ≺, M).

    FRAME CONTENT ADMISSION ≠ ANIMATION ADMISSION

A pile of legal frames does not make a legal animation. This is where 24 is
closest to 19.

## 2 · Three clocks

    λ   the source or display parameter
    t   source physical time — exists only where a TIME role is established
    τ   playback time

    λ ≠ t ≠ τ

Not that the numbers must differ: their **identities** may not be merged.

## 3 · The animation coverage record

Its own, not borrowed from 22 or 23. At least:

    parameter range represented
    source sample count
    displayed source-frame count
    reconstructed-frame count
    skipped source samples
    playback mapping
    interpolation / reconstruction status
    loop / replay status

    PLAYED RANGE ≠ SOURCE PARAMETER RANGE

## 4 · Dropped frames

A renderer that draws 100 of 1000 states for performance has subsampled the
display. It must be recorded, and 100 displayed frames must never become 100
observations.

    DISPLAY SUBSAMPLING ≠ SOURCE SAMPLING

## 5 · Duplicate frames

Xᵢ = Xᵢ₊₁ may not be deduplicated: two different parameter values can have
the same state representation.

    SAME VISIBLE FRAME ⇏ SAME PARAMETER STATE

## 6 · Reverse playback

Reverse playback is a legal UI operation and does not reverse anything else.

    REVERSE PLAYBACK ≠ REVERSE SOURCE EVOLUTION

A film run backwards is not time reversed.

## 7 · Pause

Pause is dτ_playback/dτ_wall = 0, not dX/dt = 0.

    PAUSED DISPLAY ≠ STATIONARY SOURCE

Likewise 2× speed does not make the source evolve faster.

## 8 · Direction arrows and progress bars

    PLAYBACK DIRECTION ≠ PHYSICAL TIME ARROW

A player has a ▶ by construction; that does not promote it to a source
orientation. Only a TIME role plus an established orientation does.

## 9 · Animation does not create dynamics

Having X(λ) and being able to play it says nothing about dX/dt = F(X).

    ANIMATED CHANGE ≠ DYNAMICAL LAW
    SEQUENCE ≠ DYNAMICS ≠ CAUSATION

## 10 · The upstream chain survives

    X --slice--> S_λ(X) --project--> P(S_λ(X)) --animate--> A(τ)

may not be collapsed to "animated projection", because entry 23 established
P ∘ S ≠ S ∘ P.

    ANIMATION DOES NOT ERASE FRAME PROVENANCE

Every frame must still be able to say how it came to be.

## 11 · Missing parameter values

For t = 0, 1, 2, 10 there are no observed states at 3 … 9, and a slider being
a continuous line may not imply otherwise.

    CONTINUOUS UI CONTROL ≠ CONTINUOUS DATA SUPPORT

This is probably the lie a browser control most readily tells on its own.

## 12 · Provenance is composite

Six separate records, because they may have different owners: frame content,
order, parameter role, playback mapping, interpolation, loop/replay. Frames
may be the source's, the order the source's, the interpolation PCS's, the
speed the user's and the loop a UI replay.

    ANIMATION PROVENANCE IS COMPOSITE

`ANIMATION = PCS` is not an answer.

## 13 · Representation integrity

Entry 22's second axis is inherited whole. Typical failures:

    ORDER_NOT_DISCLOSED
    PLAYBACK_MAPPING_NOT_DISCLOSED
    PARAMETER_ROLE_MISREPRESENTED
    SOURCE_TIME_CONFLATED_WITH_PLAYBACK_TIME
    UNADMITTED_INTERPOLATION
    SYNTHETIC_FRAME_PRESENTED_AS_SOURCE
    DISPLAY_SUBSAMPLING_NOT_DISCLOSED
    REPLAY_PRESENTED_AS_PERIODICITY
    REVERSE_PLAYBACK_PRESENTED_AS_SOURCE_REVERSAL
    CONTINUITY_OVERCLAIM
    DYNAMICS_OVERCLAIM
    FRAME_PROVENANCE_LOST

None of these is a sixth source attribution.

    SOURCE ATTRIBUTION ⊥ PCS REPRESENTATION INTEGRITY

## 14 · Source attribution

The five classes do not move.

| Situation | Source attribution |
|---|---|
| the source gives unordered states | `SOURCE_SILENT` on order |
| PCS orders them and labels it | integrity PASS |
| PCS orders them and calls it the source's sequence | integrity **FAIL** |
| the source gives timestamps | parameter and order evidence · not a playback mapping |
| the source establishes periodicity | source-supported loop |
| the source says nothing about periodicity | `SOURCE_SILENT`; a UI replay may exist and may not impersonate it |
| the source gives samples and no interpolation | `SOURCE_SILENT` on reconstruction · not a defect |
| PCS inserts intermediate frames | integrity **FAIL** |
| the parser missed explicit timestamps | `UNATTRIBUTED` |
| the source gives contradictory ordering claims | `SOURCE_CONTRADICTION`, where source causality is established |
| a legal animation PCS cannot yet support | `DICTIONARY_LIMIT` |

**There is no entry 25**, so a roadmap boundary is no longer an available
answer.

## 15 · Degeneracies

- **One frame** — a legal static state whose evolution degenerates. Movement
  is not invented.
- **Two frames** — a legal discrete animation; no continuous transition
  follows.
- **Identical visible frames** — different parameter values may look the same;
  no deduplication.
- **Non-monotonic parameter sequence** — 0, 1, 0.5, 2 is kept as the source
  gave it. PCS may not sort it into 0, 0.5, 1, 2 without establishing that as
  another representation.
- **Repeated parameter value** — t = 1 may carry two different records, so the
  parameter may not be a card's unique key. Entry 19's scar, exactly.
- **Missing interval** — 0, 1, 2, 10 does not gain 3 … 9.
- **Zero playback speed** — pause, not a stationary source.
- **Invalid playback rate** — a UI or rendering problem, not source dynamics.
- **The whole animation projects to one point** — the source may be changing
  while a downstream projection collapses it:
  `DISPLAY STATIONARY ⇏ SOURCE STATIONARY`.
- **Parameter changes and the frame does not** — legal.
- **The frame changes and the parameter label does not** — possibly duplicate
  parameter records; not automatically a contradiction.
- **A full-range slice sweep** — entry 24 when played; each frame's slice
  identity is still entry 23's.
- **A loop with a discontinuous restart** — a legal replay, not a
  source-continuous loop.

## 16 · What entry 24 does not imply

Time, physical time, equal physical intervals, continuity, interpolation,
smoothness, differentiability, velocity, acceleration, dynamics, an equation
of motion, causality, periodicity, reversibility, source orientation,
completeness, uniform sampling, the existence of missing states,
source-supported intermediate states, physical speed from playback speed,
global source coverage, a unique state per parameter, or a unique parameter
per visible frame.

And above all:

    VISIBLE MOTION ≠ PHYSICAL MOTION

## 17 · The five gates

No gate is added. Entry 24 asks through them:

- **identity** — is this a parameterized display evolution?
- **data presence** — are there admitted frame states or source records?
- **completeness** — does the parameter and order information the playback
  claims to need actually exist?
- **representation** — are the order, mapping, frame timing and controls
  legally represented?
- **derived operation** — interpolation, smoothing, aggregation,
  reconstruction, estimated rate.

A derived-operation refusal **does not erase the admitted source frames**.

## 18 · Rule 8 — the minimum paired witnesses

Unordered set against ordered animation. Unequal parameter spacing under
uniform-frame and parameter-proportional playback. Source time against
playback time. Discrete transition against admitted interpolation. The smooth
appearance trap. A TIME role against a TEMPERATURE role on identical numbers.
Replay against source periodicity. Reverse playback. Pause against a
stationary source. A missing interval under a continuous slider. Duplicate
visible frames. Projection collapse. Static slices against an animated sweep.
A trajectory animation with no slice at all, proving 24 does not depend on 23.
And frame provenance surviving the animation.

## 19 · Entry 24 core invariants

    DISPLAY EVOLUTION = FRAME STATE + ORDER + PLAYBACK MAPPING
    A(τ) = V(λ(τ))
    FRAME SET ≠ ORDERED FRAME SEQUENCE
    STORAGE ORDER ≠ SOURCE ORDER ≠ TIME ORDER
    SOURCE PARAMETER ≠ SOURCE TIME ≠ PLAYBACK TIME
    PLAYBACK RATE HAS ITS OWN PROVENANCE
    ANIMATION ADMISSION ≠ INTERPOLATION ADMISSION
    FRAME TRANSITION ≠ INTERMEDIATE STATE EXISTENCE
    PERCEPTUAL CONTINUITY ≠ SOURCE CONTINUITY
    DISPLAY SMOOTHNESS MUST NOT OUTRUN EPISTEMIC CONTINUITY
    SCRUB POSITION ≠ AVAILABLE SOURCE STATE
    REPLAY LOOP ≠ SOURCE PERIODICITY
    REVERSE PLAYBACK ≠ REVERSE SOURCE EVOLUTION
    PAUSED DISPLAY ≠ STATIONARY SOURCE
    CONTINUOUS UI CONTROL ≠ CONTINUOUS DATA SUPPORT
    DISPLAY SUBSAMPLING ≠ SOURCE SAMPLING
    SAME VISIBLE FRAME ⇏ SAME PARAMETER STATE
    DISPLAY STATIONARY ⇏ SOURCE STATIONARY
    ANIMATED CHANGE ≠ DYNAMICAL LAW
    SEQUENCE ≠ DYNAMICS ≠ CAUSATION
    ANIMATION PROVENANCE IS COMPOSITE

    ENTRY 23 DEFINES WHAT A FRAME CONTAINS;
    ENTRY 24 DEFINES HOW FRAME STATES CHANGE.
    ENTRY 24 DOES NOT REQUIRE ENTRY 23;
    IT REQUIRES ADMITTED FRAME STATES.

## Where the chain closes

    State → Vector → Trajectory → Field → Coordinates/Basis
          → Projection → Slice → Parameterized Display Evolution

GPT's closing line, kept because it is the one thing being last could make
people forget:

> This is only the entry 24 text candidate. It is still 23/24 frozen; 24 does
> not complete itself by being last, and it does not freeze itself.

## Status

Text specification candidate, sealed before any drawing. The module is built
from this text alone; the schematic is asked for separately; the two are then
compared and the disagreements shown rather than smoothed.
