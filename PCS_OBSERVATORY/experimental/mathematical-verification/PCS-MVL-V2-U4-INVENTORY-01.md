# PCS-MVL-V2 — U4 source and semantic contract: inventory and draft

> **Record of 2026-12-21.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

Read-only. No implementation was changed, U1–U3 stay frozen, no U4 code was
written, and no mathematical engine was built.

    U3 IMPLEMENTATION BASELINE = 47471533
    U3 FREEZE EVIDENCE         = c46a6468
    U1 / U2 / U3               = IMPLEMENTATION_FROZEN
    U4 INVENTORY               = ACCEPTED (GPT, 2026-12-21)
    U4 ARCHITECTURE            = ACCEPTED_WITH_REQUIRED_CLARIFICATIONS
    U4 IMPLEMENTATION          = NOT_STARTED
    CAP-04                     = NOT_ESTABLISHED

GPT's review added four required contracts; they are recorded in section 9.
GPT's review was made on my report and has NOT independently read these 370
lines or the source.

## 0 · The headline

Almost everything U4's source layer needs **already exists**. The gap is not
import, hashing, licensing or statement extraction. It is that **no component
reads what a statement SAYS**, and the audit of 2026-12-18 already measured
that as a failure on three control cases built for exactly this question.

Two of GPT's nine acceptance-matrix rows therefore have a measured baseline
already, and it is FAIL. They are not new tests to design; they are an
existing failing measurement to carry forward.

---

## 1 · Capability inventory

Every item GPT named, searched for by name. The first search returned nothing
for all of them because zsh expanded `--include=*.mjs` as a glob; a failed
command is not an absent capability, and the re-run found almost everything.

### 1.1 Source import — `import-paper.mjs` (211 lines, no internal deps)

| export | input | output |
|---|---|---|
| `classifyInput(raw)` | any text | `{kind, id?}` over PDF / LATEX / DOI / ARXIV_ID / FORMULA / UNKNOWN |
| `readLatexStructure(tex)` | LaTeX | structure census: counts and labels, **not text** |
| `readPdf()` | — | always `EXTRACTION_HOLD` with reasons |
| `readIdentifier(kind, id)` | DOI / arXiv id | `IDENTIFIER_ONLY`, `resolved: false`, canonical URL |
| `importSource(raw)` | any text | the single entry point, dispatching the above |
| `scanForEmbeddedInstructions(text)` | any text | prompt-injection findings |

Two decisions already made and worth keeping:

* **PDF mathematics is refused, not attempted.** `readPdf` never returns a
  formula. Glyph runs lose structure; a superscript, a subscript and a limit
  can come out identical. It names the LaTeX source as the alternative.
* **Identifiers are parsed, never resolved.** `readIdentifier` does not fetch.
  Fetching would send a request to a third party on the reader's behalf.

Known limit: `classifyInput` treats any text under 4096 characters with no
blank line as a bare `FORMULA`. A one-paragraph theorem in prose classifies
as a formula.

### 1.2 Source identity — `paper-registry.mjs` (159 lines, → `verification-status`)

`registerPaper({...})` already records, and freezes:

    id · title · authors · publicationDate · version · doi · arxivId
    sourceUrl · sourceKind · sourceLicense · retrievalTimestamp
    sha256(content) · byteLength · status · contentIsUntrusted: true

`sha256` is `createHash('sha256')` over the retrieved bytes. `sourceKind` is
one of PDF, LATEX, JSON, ARXIV_URL, DOI, ZENODO_URL, LOCAL_FILE.
`retrievalTimestamp` must be an ISO 8601 UTC instant or registration fails.
`sourceStatus` is `SOURCE_VERIFIED` or `HOLD` — "a source that could not be
confirmed is HOLD, not a lesser kind of verified".

`addExtraction(record, {...})` returns a NEW record; the original stays
frozen, so "parsing results do not overwrite the document" holds by
construction. Its `producedBy` vocabulary is ORIGINAL_LATEX,
HUMAN_TRANSCRIPTION, PDF_TEXT_LAYER, AI_ASSISTED, and two forcings are
already in place:

* `AI_ASSISTED` + `EXTRACTION_VERIFIED` is **forced to HOLD**, whoever asks.
* `PDF_TEXT_LAYER` + `EXTRACTION_VERIFIED` without a quoted `sourceExcerpt`
  is forced to HOLD.

### 1.3 Formula extraction — `formulas.mjs` (185 lines, no internal deps)

`extractFormulas(tex, {limit = 500})`, `classifyRole`, `inferDomain`,
`assertCheckable`, `summarise`.

`FORMULA_ROLE` already separates a supposition from an assertion:

    DEFINITION             evaluable: false   naming, not claiming
    ASSERTED_IDENTITY      evaluable: true
    ASSERTED_INEQUALITY    evaluable: true
    HYPOTHESIS             evaluable: false   "may be exactly what the
                                              author intends to refute"
    SEMANTICS_UNDETERMINED evaluable: false   the honest default

`assertCheckable` refuses a non-evaluable role, an `UNSPECIFIED` domain, and
an undeclared free-variable list. `summarise` reports
`checkableWithoutFurtherInput: 0` and says plainly that zero is the expected
figure for research prose.

### 1.4 The U1–U3 engines, now frozen

| file | role |
|---|---|
| `semantic_fidelity.py` | U3: `Statement`, `witness_legitimacy`, `relation_integrity`, roles, arity |
| `domain_analysis.py` | U1: the four-domain record, `undefined_at_point`, structural parse |
| `counterexample_search.py` | U2: solveset, negation solution set, exact candidates |
| `sympy_check.py` | the backend both decision paths run through |
| `execution_budget.py` | wall clock and RSS, enforced by the parent |
| `proof-check.mjs` | the JS contract: `CHECK_STATUS`, `DOMAIN_STATUS_MEANING` |

`Statement` already carries source text, unsimplified structure, evaluated
structure, relation head, side symbols, roles and declared conditions. **It
is the natural attachment point for U4's semantic contract and should not be
duplicated.**

### 1.5 Reporting and status

`verification-status.mjs` — `VERIFICATION_STATUS`, `STATUS_MEANING`,
`checkResult`, and `paperIsProved()`, which exists to return the one answer
it is allowed to return.
`verification-report.mjs` — `REPORT_SCHEMA`, `buildReport`, `toMarkdown`.
`statement-review.mjs` — `REVIEW_OUTCOME` and `FORBIDDEN_OUTCOMES`, which
forbids the words PROVED, VERIFIED, CORRECT, CONFIRMED, VALID.
`dependency-layers.mjs` — `LAYER`, `MATCH_METHOD`, `createLayeredGraph`.
`verification-engine.mjs` — precision ladder, cross-checks, error
classification.

### 1.6 Licensing and redistribution — already separated

`build-dependency-layers.mjs` records:

    redistributionByPcs: 'NOT_AUTHORIZED'

and states that the paper carries the arXiv perpetual non-exclusive licence
1.0, "which grants arXiv the right to distribute it and grants no third party
the right to redistribute it". `build-paper-manifest.mjs` carries
`textWithheld`. A candidate edge records a character range and the source
hash so a reader can open the same place **in their own legally obtained
copy**. GPT's earlier ruling against evading this by paraphrase is recorded
in the capability-update plan.

So GPT's three-way split — obtainable / analysable locally / redistributable
— is partly built: the third is explicit, the first two are implicit in
`sourceStatus` and `contentIsUntrusted`.

### 1.7 PCS-RH-001 and the existing data

`PCS-RH-001-STATUS.md` records arXiv:2611.38136v2 as `SOURCE_VERIFIED`, read
in a browser on 2026-12-18: title, author, both version timestamps and sizes,
subjects, DOI `10.48550/arXiv.2611.38136`, licence `arXiv
nonexclusive-distrib 1.0`, and the TeX source path.

`papers/` holds 12 JSON artefacts: manifest, formula census, proof audit,
review ledger, layers, production gates, release candidate, local acceptance,
browser evidence, capability audit, cleanroom. The manifest's top-level keys
include `textWithheld`; **it contains no full text**.

### 1.8 Existing control cases — `capability-audit/`

`cases-cap01.mjs` already holds the three cases U4 needs:

    A_complete           the Dirichlet GRH statement, every condition present
    B_missing_condition  the character's PRIMITIVITY removed -> false as written
    C_changed_quantifier "every non-trivial zero" -> "there exists" -> trivial

and the RH / GRH distinction in prose: *"GRH restricted to the principal
character mod 1 is RH. GRH is strictly stronger and is NOT the Millennium
Prize statement."*

Runners exist for CAP-01 through CAP-04 with stored results.

---

## 2 · What is genuinely missing

### 2.1 The measured failure, already on record

| | A complete | B false | C trivial |
|---|---|---|---|
| statements found | 1 | 1 | 1 |
| type | THEOREM | THEOREM | THEOREM |
| formulas | 0 | 0 | 0 |
| **PCS output** | **identical** | **identical** | **identical** |

**The paper-import and statement-extraction path** saw no difference between
a true statement, a false one and a trivial one. The audit states why:
`importSource` records only type, label, line and length, so **nothing
downstream of the import can read what a statement says** — and it names this
"a design decision, not a tuning gap".

SCOPE CORRECTION, 2026-12-21, after GPT's review. An earlier wording of this
section said "PCS cannot tell a true statement from a false or a trivial one",
full stop. That overstates it and is wrong as a claim about PCS. U1–U3 decide
mathematics they are GIVEN: they refute `x**2 >= x` at x = 1/2, separate six
relation heads, and refuse a claim whose semantics are not established. What
is unmeasured is not the deciding — it is the DELIVERY. The paper's claim does
not reach the engines in a form they can decide, so the three controls arrive
indistinguishable. That is U4's entire subject, and saying it the loose way
denies capability that four rounds of external acceptance established.

The audit also warns that `detectedPrimitivity` and `detectedQuantifier` in
the raw run are **regexes in the audit harness, not PCS capability**, recorded
so nobody mistakes them for one. I am repeating that warning because it is the
single easiest thing to misread in the existing evidence.

### 2.2 Quantifiers: no handling anywhere

Searched for `\forall`, `\exists`, `quantifier`, `ForAll(`, `Exists(` across
every non-test `.mjs` and `.py`. Eight hits, and **every one is a comment, a
docstring or the audit harness's own regex**:

    formulas.mjs:14          a comment pointing at proof-check.mjs
    semantic_fidelity.py:345 "quantifier ... belongs to U4, not here"
    semantic_fidelity.py:951 "quantifier": "NOT_STATED"
    semantic_fidelity.py:958 "the quantifier contract is U4's"
    capability-audit/*       the harness regex and the case description

`parameter_conditions` emits `"quantifier": "NOT_STATED"` and
`verdictIsConditional: true` — U3 knows it does not know. That is the hook U4
attaches to, and it is the honest starting point rather than a gap in U3.

### 2.3 The rest

| missing | note |
|---|---|
| transcription equivalence | nothing compares an original statement to its machine-readable form; `addExtraction` records both but asserts no relation |
| `sourceVersion` as a name | `version` exists on the source record; **do not add a second field** |
| bound-variable scope | U3 answers "which symbols may a point assign" via side `free_symbols`; it has no scope analyser |
| obtainability / local-analysis flags | implicit in `sourceStatus` and `contentIsUntrusted`, not named |
| statement text for comparison | withheld BY DESIGN; any U4 that needs it must say where the text may live and under which licence |
| assumption extraction | `readLatexStructure` counts `assumption` environments; it does not attach them to a statement |

---

## 3 · Draft contract, mapped onto what exists

Fields are given as REUSE, EXTEND or NEW. Nothing duplicates an existing one.

### A · Source identity

| GPT field | disposition |
|---|---|
| `sourceId` | REUSE `source.id` |
| `sourceVersion` | REUSE `source.version` |
| `sourceHash` | REUSE `source.sha256` |
| `sourceLocator` | REUSE `source.sourceUrl` + the layers' character range |
| `sourceLicense` | REUSE `source.sourceLicense` |

### B · The original claim

REUSE `addExtraction`: `latex`, `page`, `equationNumber`, `sourceExcerpt`,
`kind`, `producedBy`. EXTEND with an assumption list and a context pointer,
both as locators rather than text. The dependency graph already holds
citation edges; reuse it for 引用依賴.

### C · Transcription record

| field | disposition |
|---|---|
| original representation | REUSE `extraction.latex` |
| machine-readable representation | NEW: the SymPy text actually handed to U1–U3 |
| conversion method | NEW |
| tool and version | NEW: SymPy 1.14.0, Python 3.14.7 are already read at runtime |
| semantic equivalence established | **NEW, and the whole point** — default `NOT_ESTABLISHED` |

### D · Mathematical semantics

REUSE `Statement` (source text, unsimplified and evaluated structures, head,
side symbols), `semantic_fidelity.analyse` (roles, arity, collisions),
`parameter_conditions` (parameters, `quantifier: NOT_STATED`),
`domain_analysis` (the four-domain record, boundary exclusions).

NEW: quantifier kind, quantifier scope, bound-variable binding sites,
assumptions as structured conditions. These are U4's actual engineering.

### E · Verification eligibility

REUSE `assertCheckable` as the gate and `CHECK_STATUS` /
`SEMANTICS_NOT_ESTABLISHED` as the vocabulary. NEW: an eligibility record
naming which of the five layers is unmet, so "not eligible" is never silent.

### The five layers, and who answers each today

    Source         ANSWERED      paper-registry + import-paper
    Extraction     PARTIAL       structure yes, statement text withheld
    Transcription  NOT ANSWERED  nothing asserts equivalence
    Semantics      PARTIAL       U1/U3 yes; quantifiers and scope no
    Verification   ANSWERED      assertCheckable + the frozen engines

---

## 4 · Licence contract, three separate questions

| question | field | today |
|---|---|---|
| may it be obtained | `obtainable` | implicit in `sourceStatus` |
| may it be analysed locally | `localAnalysis` | implicit in `contentIsUntrusted` |
| may it be redistributed | `redistributionByPcs` | EXISTS, `NOT_AUTHORIZED` for RH-001 |

Public readability is not redistribution authority. The repository is public
and `PCS_OBSERVATORY/docs/` is served, so anything written there is
published. No full text and no amount of content that would let the original
be reconstructed may be written into it. Locator, version, hash and analysis
records stay.

---

## 5 · Semantic fidelity gate — status of each check GPT named

| check | today |
|---|---|
| LaTeX transcription losing a denominator restriction | **U1 catches it once transcribed**; nothing checks the transcription itself |
| a quantifier or applicability condition lost | **NOT CHECKED**; measured as FAIL on cases B and C |
| free and bound variables confused | U3 answers which symbols a point may assign; no scope analyser |
| a function read as multiplication | **CHECKED** — C09, `NAME_ROLE_COLLISION` |
| an assumption read as a proved conclusion | **CHECKED** — `HYPOTHESIS.evaluable = false` |
| an existential read as a universal | **NOT CHECKED**; this is case C |
| RH and GRH conflated | recorded in prose in `cases-cap01.mjs` and in the NOT_ESTABLISHED list; **no code enforces the distinction** |

Three of seven are enforced in code. Three are not. One is documented but
unenforced.

---

## 6 · Proposed acceptance matrix

Nine rows as instructed, each with the control it would run against and
whether a baseline already exists. No answers are hard-coded; every row names
the evidence that would decide it.

| row | control | baseline |
|---|---|---|
| G01 correct transcription | `A_complete` | exists, output identical to B and C |
| G02 domain lost | a quotient claim transcribed without its denominator condition | U1 behaviour known; transcription path untested |
| G03 assumption lost | `B_missing_condition` | **exists, FAIL** |
| G04 quantifier changed | `C_changed_quantifier` | **exists, FAIL** |
| G05 scope changed | NEW: swap the order of two nested quantifiers | none |
| G06 source version mismatch | register v1 and v2 of RH-001; hashes differ | `sha256` exists; no comparison step |
| G07 source unobtainable | a DOI that resolves to nothing | `IDENTIFIER_ONLY` already refuses to fetch |
| G08 redistribution not established | a source whose licence grants no redistribution | `NOT_AUTHORIZED` exists for RH-001 |
| G09 transcription equivalence unconfirmed | any extraction with `producedBy: AI_ASSISTED` | forced HOLD already |

G03 and G04 are not new tests. They are an existing failing measurement from
2026-12-18 to be carried forward, and any U4 that reports them as passing
without a change in capability should be disbelieved.

---

## 7 · Files a U4 implementation would touch

| file | change | compatibility |
|---|---|---|
| `paper-registry.mjs` | add licence triple and a transcription record | additive; `registerPaper` callers unaffected |
| `formulas.mjs` | attach assumptions and quantifier fields to an extracted formula | additive |
| `import-paper.mjs` | tighten the under-4096-character FORMULA heuristic | **behavioural**; `importSource` output changes for prose inputs |
| a new `source_contract` module | the five-layer eligibility record | new file |
| `semantic_fidelity.py` | **FROZEN** — read `parameter_conditions`, do not modify | — |
| `domain_analysis.py` | **FROZEN** — reuse `undefined_at_point` | — |
| `proof-check.mjs` | **FROZEN contract** — any new status needs its own authorization | — |

The only non-additive item is the `classifyInput` heuristic. Everything else
extends a record or adds a module.

---

## 8 · Limited scope proposed for U4 stage 1

Build: the source contract record, the licence triple, the transcription
record with `semanticEquivalence` defaulting to `NOT_ESTABLISHED`, and the
five-layer eligibility gate.

Do NOT build: a quantifier parser, a scope analyser, LaTeX semantic
equivalence, or any new mathematical engine. G04 and G05 would then still
FAIL, and the deliverable is that they fail VISIBLY and are reported as
unmet layers rather than passing silently into U1–U3.

That ordering is deliberate. The contract that records "equivalence not
established" is worth more than a parser that claims equivalence it cannot
establish, and it is what stops a transcription from reaching the frozen
engines dressed as the author's claim.

---

## 9 · Four contracts GPT requires before implementation

Added 2026-12-21 after GPT's review of this inventory. These are REQUIREMENTS
on a future U4, recorded here so the inventory and the conditions on it travel
together. None is implemented.

### 9.1 Computation eligibility and paper-attribution eligibility are
### different things

U4 must not cost U1–U3 their independent operation. A user may always hand a
well-formed formula to the engines and get an answer about THAT FORMULA.

| case | computation | attribution to the paper |
|---|---|---|
| a formula typed by hand | allowed | does not arise |
| transcription equivalence not established | exploratory, allowed | HOLD |
| transcription confirmed inconsistent | independent research, allowed | FORBIDDEN |
| source and semantic contract established | allowed | within the evidence's scope |

So the gate stands between a result and the sentence "the author's claim is
X", not between a user and the engine. A U4 that blocks computation has
misread its own job.

### 9.2 The licence triple is three independent records

Obtainable, analysable locally, redistributable publicly. None may be
inferred from another, and none from a field that is about something else:

* `contentIsUntrusted` is a SECURITY property - the bytes came from outside
  and may carry embedded instructions. It says nothing about copyright.
* `sourceStatus` records whether the source was confirmed to be what it
  claims. It is not a grant of local-analysis rights.

A permission that has not been established is recorded as not established.
It is never derived.

### 9.3 `semanticEquivalence` needs evidence, not a parameter

If a caller can pass `ESTABLISHED` and have it believed, U4 has added a field
and built no gate. The record must carry the method, the evidence, who
decided, and the scope it covers - and must keep three kinds of basis apart:

    AI_ASSISTED        a model read it. Never self-establishing; the registry
                       already forces AI_ASSISTED extractions to HOLD.
    HUMAN_REVIEW       a person compared the two and signed the comparison.
    FORMAL_PROOF       machine-checked. Not available: Lean is not installed.

Default `NOT_ESTABLISHED`.

### 9.4 Capability status and gate acceptance are separate verdicts

Both of these are true at once, and conflating them is how a refusal gets
reported as an ability:

    quantifier and scope ANALYSIS          NOT_ESTABLISHED
    correctly HOLDING a claim whose
      semantics are not established        may PASS acceptance

G04 and G05 can therefore pass the CONTRACT acceptance while the capability
stays NOT_ESTABLISHED. Passing them must never be written up as PCS having
gained quantifier analysis. A system that refuses well is not a system that
reads well.

---

Recorded 2026-12-21 (Asia/Taipei). Read-only inventory; nothing implemented.
Values computed and UNVALIDATED. CAP-04 = NOT_ESTABLISHED.
