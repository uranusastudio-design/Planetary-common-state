# U4 phase 1 external acceptance — H01–H13

GPT's twelve external control cases, run read-only against candidate
`afe65f14`. H13 is mine, added because the ruling's item 4 asked whether a
caller can bypass the contract by supplying an eligibility state directly.
It can.

| file | what it is |
|---|---|
| `run-h01-h13.mjs` | the runner; relocatable, reads `MVL_PYTHON` |
| `h01-h13-before-fix-raw-output.txt` | the run on `afe65f14`: **8 of 13** |

Only self-authored test strings are used. No text from any paper whose
redistribution is unestablished appears in this directory, including the
canary string H09 probes with, which is `PCS-RESTRICTED-CANARY-7f3a21`.

## The five defects, all in the contract I wrote

| id | what it is | case |
|---|---|---|
| D-U4-01 | a caller can forge eligibility AND capability | H13 |
| D-U4-02 | a hash is presence-checked, never compared | H02 |
| D-U4-03 | source, version and extraction are not bound to each other | H01 |
| D-U4-04 | review evidence binds to an ID, not to the content reviewed | H12 |
| D-U4-05 | a partial review is promoted to a whole-statement review | H07 |

### D-U4-01 is the serious one

    forged = { attribution: 'WITHIN_EVIDENCE_SCOPE',
               analysisCapability: { quantifier: 'ESTABLISHED' } }
    buildReport({ ..., eligibility: forged })
      -> a formal WITHIN_EVIDENCE_SCOPE attribution
      -> a report stating PCS has quantifier analysis

Neither `buildReport` nor `attributeResult` checks that the object came from
`eligibility()`. Every downgrade rule in the module - AI cannot
self-establish, a scope must be written, evidence must be recorded - is
bypassed by not calling the module. The rules were written in the producer
and nothing was required of the consumer.

### D-U4-04 is the reuse GPT predicted

    reviewed:  Eq(x + y, 0)
    swapped:   Eq(x * y, 1)   same id, reviewer, scope and evidence
    result:    still ESTABLISHED_WITHIN_SCOPE

No hash of either representation is stored, so one review establishes
equivalence for a transcription it never saw.

### D-U4-05, in the reviewer's own words

The review scope read "the equation x + y = 0 only; the quantifiers were NOT
reviewed", and the gate produced the same verdict as a review of the whole
statement. `reviewScope` is recorded on the transcription and `eligibility`
never reads it.

## H06 passed, with a gap

PCS is NOT described as having independently confirmed equivalence
(`reportClaimsPcsIndependentlyConfirmed: false`) and `analysisCapability`
stays NOT_ESTABLISHED on all three axes. But `reportMentionsBasis` is
**false**: the report says attribution is within the evidence scope without
saying the evidence is one person's reading. The basis and `basisMeans` sit on
the transcription and never reach the report.

## H09's note

The canary IS in the registry record, because `content` is kept verbatim by
design. It is absent from `source`, from `eligibility`, and from both report
surfaces - the things that get written out. Serialising a whole record to a
public path would publish it; no code does that, and no code stops a caller
who does.

## What these cases do NOT show

Nothing here is about mathematical analysis. All five defects are missing
bindings and missing verification in the contract layer, and none needs a new
mathematical engine to fix. The excluded capabilities - quantifier parsing,
scope analysis, general LaTeX equivalence, PDF mathematics - are excluded for
this phase and were not tested here.

---

## After the fix: 13 of 13

`run-h01-h13-after.mjs` is the same thirteen cases with the four that found a
defect asserting the opposite, and `h01-h13-after-fix-raw-output.txt` is its
output. The before-fix runner no longer runs at all, by design: it calls
`buildReport({ eligibility })`, and that parameter is gone.

| id | before | after |
|---|---|---|
| H01 | FAIL | PASS - the extraction carries its source id, version and hash |
| H02 | FAIL | PASS - the hash is compared against the bytes, or reported NOT_PERFORMED |
| H07 | SEE_FINDING | PASS - a partial review stays PARTIAL and holds the statement |
| H12 | FAIL | PASS - the review names the bytes it covered |
| H13 | FAIL | PASS - a hand-written verdict is refused by all three entry points |
| H06 | PASS with a gap | PASS - the report names the basis and the reviewer |

### H06 failed once more on the way, and the wording was at fault

The first re-run had H06 failing where it had passed. The new report prints a
line saying PCS did not independently confirm the equivalence, and GPT's probe
looks for a claim-shaped phrase - which "PCS independently confirmed the
equivalence: **no**" contains, verbatim, before the reader reaches the "no".
The probe was right and the sentence was wrong. It now reads "Independent
confirmation by PCS: **none**", and a test asserts the denial is not written
in a form that reads as the claim.

## What is still not established

The trust boundary is written into the module and repeated here. The gate now
recomputes every layer from primary records, so a conclusion can no longer be
asserted in place of evidence. It does NOT make the records truthful: a person
who writes a false locator, or signs a review they did not perform, defeats
this contract, and no code in the same process can detect it. No object here
is unforgeable; the identity check is an in-process convenience that does not
survive serialisation, and it is not claimed as a security boundary.

CAP-04 remains NOT_ESTABLISHED. Nothing in this fix reads a quantifier,
analyses a scope, or judges LaTeX equivalence.
