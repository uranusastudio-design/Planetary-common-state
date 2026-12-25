> Newest first. Each entry describes its own day; what is true now is in
> `PCS-MVL-CURRENT-STATUS.md`.

## The second round of papers is live, and V2 is frozen again (2026-12-25)

Live as `9ee5e26e`, and passed on the live site in Chrome, Firefox and Safari. Two Macs
of the first run never started, so Safari was measured in a second run, on one Mac.
Amendment 14 of `PCS-MVL-V2-FREEZE-RECORD-01.md`.

## Ten more papers read, by people and by AI, and eleven defects repaired (2026-12-25)

Two steps printed in papers came out false: a determinant that has to be
constant is not, in a paper its author has withdrawn, and a coefficient printed as 1/16
is 1/48, which does no harm there. Claude transcribed both steps. Reading the papers met
nine defects of the reader, and sending Alvin's formula library through PCS met one more,
the worst: a true formula was called false because of rounding noise. A label given twice
also stopped the reading. All are repaired with 17 tests. PCS judged no proof, and no
capability status changes. `PCS-MVL-V2-CLAIMED-PAPERS-02.md`.

## The repaired research axis is live, and V2 is frozen again (2026-12-25)

Live as `25fc5134`, and passed on the live site in Chrome, Firefox and Safari. Safari was
not clean every time: one driver error in the first run, and one of 12 repeats in which
Safari never started. Both are in Amendment 12 of `PCS-MVL-V2-FREEZE-RECORD-01.md`.

## The research axis, repaired after Muse read it (2026-12-24)

Muse read the table of seven problems against its sources and sent seven points. Six led
to a repair: one level was too high (Hodge, temperature), three entries lacked a source,
and two sentences said more than they should. The seventh was checked and the page was
right. No verdict, check or number changed. Two tests hold the repairs.
`PCS-MVL-V2-RESEARCH-AXIS-01.md`.

## The research axis is live, and V2 is frozen again (2026-12-24)

Live as `b6f8931f`, and passed on the live site in Chrome, Firefox and Safari. Before
the release Safari could not read the heat picture back; it is now drawn in plain
memory. After it, one browser test failed on the live site because it waited for an
address the site redirects. The first repair still failed 2 times in 124 on Linux; the
second, 0 in 124. The page did not change.

## The research axis: geometry, time, temperature (2026-12-24)

A new page, `research-axis/`, sets each of the seven Millennium problems against
geometry, time t and temperature T, with a source, a check that can be rerun, and what
would refute the entry. Ten checks, each with a wrong version that must be caught, and
all ten computed a second time in Python. A shared mechanism, heat flow, is found in
five of the seven. A shared origin is `NOT_ESTABLISHED`. `PCS-MVL-V2-RESEARCH-AXIS-01.md`.

## Deployed and frozen again (2026-12-24)

The eight repairs below are live as `a3bf49ba` and passed on the live site, in Chrome,
Firefox and, for the first time, Safari. V2 is frozen again.

## Eight defects met by reading real papers (2026-12-24)

Reading three papers that claim a Millennium problem met eight defects of the
laboratory. The worst: a claim about positive numbers could be called false because
of a negative one. On the page itself, a file the browser could not read was passed
over in silence. All are repaired with tests, 509 in all. PCS judged no proof, and no
capability status changes. `PCS-MVL-V2-CLAIMED-PAPERS-01.md`.

## Deployed and frozen (2026-12-24)

The cross-platform closure is live as `c8b81a8e` and passed on the live site. V2 is
frozen again. Nothing that the page loads changed after the tests. One browser test
read a download before it was complete, and failed on a very busy Mac; it now waits
for the browser to say so.

## Cross-platform closure (2026-12-24)

Reopened for defects only, after Muse ran V2 on Linux and GPT asked for a closure.
All of CROSS-01 to CROSS-08 are now repaired.

- Memory: each run says what limit really holds on its system. A refused
  allocation is reported as exhaustion, never as an answer. Memory that the system
  has compressed or swapped out counts towards the ceiling.
- Reports: 13 of 38 attacks still got through after yesterday's repairs. None does
  now. A record not made by this run is marked.
- Browser: the window, a scrollbar and real overflow are measured apart.
- Lean: a false axiom moved out of the reusable library into a control.
- Records: one page says what is true now, `PCS-MVL-CURRENT-STATUS.md`.

498 tests pass on macOS and on Ubuntu, x64 and arm64, in Chrome and Chromium.
G-U7-01 stays open. No capability verdict changes. The failures on the way are kept:
`PCS-MVL-V2-CROSS-PLATFORM-01.md`.

## V2 refrozen (2026-12-23)

Alvin, after the repairs were accepted on the live site: 「重新凍結」. The frozen
release is `7ff3ee0d`. CROSS-06 to CROSS-08 stay open. No code changed.

## CROSS-01 to CROSS-05 repaired and deployed (2026-12-23)

GPT's cross review of V2 found five defects, reopened and repaired on Alvin's
authorization. A report no longer believes a binding or evidence its caller wrote;
an evaluation is `VALUE_COMPUTED`, not a pass; a report is marked out of date once
something else is run; a file over 4,000,000 characters is held instead of cut.
Deployed as `7ff3ee0d`; 13 of 13 browser tests passed on the live site.
`PCS-MVL-V2-CROSS-REVIEW-01.md`.

## V2 deployed as a limited engineering release (2026-12-23)

Freeze commit `d365cd03`, deployed as `9dba3ad2`. DEPLOYMENT_STATUS = DEPLOYED and
PRODUCTION_ACCEPTANCE = PASS, set after 11 of 11 browser tests passed on the live
site, all 378 files matched git, and an anonymous public clone with newly
installed dependencies passed 464 of 464. The first run failed while the
site still served some old files, which is consistent with the failure but was not
proved to be its cause (CROSS-06); it is kept and explained in
`PCS-MVL-V2-PRODUCTION-ACCEPTANCE-01.md`. `compare-deployment.mjs` is new.

## G-REL-01 closed — the page runs in a browser, and a browser checks it (2026-12-23)

The public page had been dead in every browser since `2d9e81d5`: U4's evidence
check imported `node:crypto`, which only Node can load. 440 of 440 tests passed
throughout, because all of them ran in Node.

- `sha256.mjs`: one synchronous SHA-256 for Node and the browser. No evidence
  check was removed or weakened.
- U4 reopened for `source-contract.mjs` and `execution-record.mjs`, and refrozen.
  Output identical to the frozen U4 on every scenario.
- `browser-e2e.test.mjs` uses the page in a real Chrome and compares it with Node;
  `browser-graph.test.mjs` walks every import. Four negative controls put the
  defect back and must fail. No browser means failure, not a skip.
- The page: two command blocks corrected, one false privacy sentence corrected.
- U8: the Mathlib project rebuilt from an empty directory (`u8-rebuild-01/`).

Capability verdicts do not change. CAP-04's original gate is still FAIL, CAP-02 is
still 0 of 67, G-U7-01 is still OPEN, and U8 step 4 is still NOT_COMPLETE.

## FINAL FREEZE — engineering frozen, capability claim not met (2026-12-23)

ENGINEERING_VERSION = FROZEN. SCIENTIFIC_CAPABILITY = PARTIALLY_DEMONSTRATED.
ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE = FAIL. RELEASE_CANDIDATE = HOLD.
DEPLOYMENT_STATUS = NOT_DEPLOYED. PRODUCTION_ACCEPTANCE = NOT_ASSESSED.

The two statuses are deliberately different claims. FROZEN says the code has
stopped moving and is evidenced: 440/440 with skipped 0, sixteen frozen modules
byte-identical, every mutation round closed, 134 hashed evidence files verifying,
and reproduction from a clean extraction of its own commit. HOLD says four
required acceptance conditions are not met. What Alvin authorized is an
engineering release with stated capability limits, not a lowering of the original
scientific acceptance standard.

Two measurements moved against us in this closure, and both are corrections to
what was previously claimed rather than regressions in the code.

CAP-02's third criterion went from "not measured" to a measured 0 of 67. All 67
formulas carrying a domain (guessed from nearby words, not declared by anyone;
corrected 2026-12-24) were put to the contract exactly as
extraction produced them, with no condition written in that the paper does not
provide: 38 refused VARIABLES_UNDECLARED, 29 refused ROLE_NOT_EVALUABLE, none
reached a verdict. The cause is structural, not a property of this paper -
extractFormulas never sets freeVariables and assertCheckable requires it, so a
domain is only half the contract and no formula this path extracts can satisfy it
unaided.

CAP-04's prose column went from a reported 2 of 3 to 1 of 3. Separating the three
input forms - prose review, structured mathematical verification, formal kernel
verification - shows the earlier count credited class C to U6, but that U6 run had
a hand-declared index set and predicate, so it belonged in the structured column.
Prose review separates nothing: all three classes return NO_FINDING. The
structured and formal columns both separate 3 of 3, and they do so only because a
person had already read the mathematics and re-stated it. That is not the paper
being verified automatically, and the acceptance condition is about the prose
column alone.

The formal column is new: PCS_OBSERVATORY/lean/cap04, core Lean 4.35.0 with no
mathlib, 192 KB, under 5 s. Class A proves. Class B's unprovable conclusion is
declared an axiom and the audit confirms no theorem depends on it, while the
illegal divisor is proved to be 0 under the theorem's own hypothesis - the step
the prose glides over cannot be glided over once it has to be written. Class C's
universal claim is refuted with no axioms at all, the kernel evaluating
f 40 = 41 * 41 by decide.

G-U7-01 stays OPEN and its level is not downgraded. The mitigation sizes the
budget the assertion is written against - margins of 257x and 63x where the
shipped default gave 28x and 7x - with no assertion relaxed and DEFAULT_BUDGET
untouched. But the defect would not reproduce: 18 CPU spinners drove load to
109.55 and the unrepaired control still passed 26/26, more than three times the
load average at which the failure was seen. Load average is therefore not the
operative variable and TIMING-DEPENDENCY-03's attribution to it is incomplete;
that document is left exactly as written and superseded on this one point, not
overwritten. With no run in which the control fails and the repair passes, the
mitigation is unverified.

U8 step 4 is NOT_COMPLETE and was not redefined. It requires a reviewer check
that a Lean theorem IS a submitted paper's theorem - layer 5, a human judgement.
Writing the file and then certifying it myself is the same claim twice, which is
what LEAN_OUTCOME exists to prevent. The five Pauli identities and the three
CAP-04 fixtures are not offered in its place. A second blocker stands on the
other half: the only registered claim carries redistributionByPcs NOT_AUTHORIZED.

Two defects were found and closed here, both of which had been making the suite
look healthier than it was. Mutation m2 - making createSympyRunner ignore its
options entirely - survived the whole suite, and that was precisely the mechanism
the G-U7-01 repair relies on, so the repair would have reverted to 20 s with
every test green; a repair whose mechanism no test exercises is not a repair.
And seven test files carried a bare absolute path to a virtual environment in the
session scratchpad; when a reboot cleared it, every SymPy-dependent test in those
files went to SKIP while the suite still reported green. Six now read MVL_PYTHON.
This bears on CAP-05: the 439/439 clean extraction ran with that exact path
present, so it was a weaker pass than it looked, and reproduction kind 5 would
have caught it.

CAP-05 is assessed by kind rather than as one number: clean extraction PASS;
clean worktree, clean clone and clean dependency installation NOT RUN; anonymous
public clone PENDING_POST_RELEASE_ACCEPTANCE; Lean independent build PARTIAL,
cap04 rebuilt from scratch but the mathlib project not, its rebuild aborted at
5.6 GiB free on a 99%-full volume.

Delivery: PCS-MVL-V2-FINAL-DELIVERY/MASTER-INDEX.md maps all 22 items - 20
COMPLETE, item 11 PARTIAL (4 statements read of 27), item 12 NOT_AVAILABLE (no
Navier-Stokes paper is registered; zero mentions in the committed tree).

Not pushed. Not deployed. U9 not started. V3 not started. Functional development
stops here. Values computed and UNVALIDATED.

## FINAL — whole-system acceptance, and the test that decides it (2026-12-22)

The capability plan names one test as the whole update's acceptance: CAP-04's
three control classes must produce three different verdicts. **They produce
two.** CAP-04 remains PARTIALLY_DEMONSTRATED, where the plan projected
DEMONSTRATED_WITH_STATED_SCOPE once U8 was complete. U8 is complete and CAP-04
did not move, because the class the plan expected Lean to settle is not the
class that is still unsettled.

Two findings there, and the second is worse than the first. The committed
capability-audit/run-cap04.mjs appeared to detect class B's hidden gap. It
decided that by grepping its own output for /gap|divide|zero|invalid/i, and
class B's theorem was labelled \label{thm:gap} — so the probe was matching a
word in the fixture name it had written itself. It also calls analyse() and
nothing else; U5, U6 and U7 did not exist when it was written and it still does
not call them. With a neutral label and the real capabilities called, classes A
and B are indistinguishable: class B's gap is a division by a - b under the
hypothesis a = b, inside proof prose, and nothing in PCS reads proof prose for
domain violations. The grep that appears to separate B matches the verb
"Dividing" and would find nothing in a proof saying "cancelling the common
factor". It separates a verb, not a gap.

Class C is a real advance: the audit had CAP-04 at zero, and U6 now returns
CONFIRMED_COUNTEREXAMPLE at n = 40 with 1681 = 41 x 41 recomputed in integer
arithmetic through PCS's own interface.

The rest of the acceptance:

- CAP-01 DEMONSTRATED_WITH_STATED_SCOPE, and the scope is narrow: three
  different readings, but no statement kind classified and no formula extracted
  from any of the three cases.
- CAP-02 met on zero false positives and on 4 of 4 exact witnesses. Its third
  criterion — the automated extraction-to-check path reaching a verdict other
  than CONTRACT_REFUSED — is NOT VERIFIED here. The path was observed refusing,
  and 2802 of 2869 extracted formulas carry domain UNSPECIFIED. Whether one of
  the 67 with a domain gets through was not measured, and is reported as not
  measured.
- CAP-03 DEMONSTRATED (U7).
- CAP-05 DEMONSTRATED: 439/439 from a clean `git archive HEAD` extraction, in
  170 s at load 18.53, with PCS-RH-001 reproducing from the committed
  materials. A first attempt extracted too narrow a subtree and 20 tests
  failed; every failure was the extraction, not the code, and the invalid run
  is reported as invalid rather than dropped.
- FINAL-C: PCS-RH-001's review ledger reads 4 statements read of 27 in scope.
  There is no Navier-Stokes paper in this repository at all — recorded as
  absent, not attempted.
- FINAL-D: 17 inputs probed along the G-U5-08 route, 0 reaching a decided
  verdict. That is not a proof that no bypass exists.
- FINAL-E: no restricted paper text in the committed tree; the canary appears
  only as PCS's own sentinel, asserted absent from publishable views;
  redistributionByPcs stays NOT_AUTHORIZED.

RELEASE_CANDIDATE: NOT RECOMMENDED for a capability claim. The engineering is
in order — frozen, tested, reproducible, evidenced. The capability claim the
plan set as its own bar is not met, CAP-02's third criterion is unmeasured,
G-U7-01 is open, and U8 step 4 is not done. Shipping it as DEMONSTRATED would be
the exact misreport the directive forbids.

## U8 — the Lean backend, actually installed and actually run (2026-12-22)

The Lean backend is no longer `BACKEND_NOT_AVAILABLE`. Lean 4.35.0 and mathlib
`56a00585` are installed, `lake build` exits 0, and five theorems in
`PcsVerify/PauliB0.lean` are kernel-checked on exactly the three ambient axioms
`propext`, `Classical.choice`, `Quot.sound`, with nothing else.

The committed Lean project could not build, for four separate reasons, not one:
no `lean-toolchain`, no `lakefile.toml`, no library root `PcsVerify.lean` (lake
failed on that exact path before reading any mathematics), and a
`lake-manifest.json` still named `LeanSmoke` from a smoke-test project. The
pins themselves were sound: the toolchain was read off the pinned mathlib
revision rather than guessed, and `lake update -R` left every dependency
revision untouched — the only manifest change is the package name.

Each theorem is reported separately through the frozen `interpretLeanReport`,
which has no `verified` field and refuses to grow one. The six layers the
directive requires be kept apart are written into the artifact itself:
environment available, compiles, kernel-checked, axioms within standard — all
yes; formal statement equals research statement, and research problem settled —
both NOT_ESTABLISHED, stated in `lean-report.json` so a reader of the JSON alone
cannot mistake it.

Two negative controls, both outside the library root so nothing imports them:

- a theorem closed by `sorry` **compiles, warns, and exits zero**, depending on
  `sorryAx`. This is the single most misreportable fact about Lean. Given a
  caller that claims `theoremChecked: true` alongside a sorry,
  `interpretLeanReport` overrules the caller.
- a false statement fails the build. If that ever stops holding, nothing else
  in that directory means anything.

One frozen line was corrected. `BACKEND.LEAN.cannotDo` said Lean "is not present
in this environment", which became false during this work; a module that reports
kernel-checked theorems while saying Lean cannot be installed is incoherent, not
cautious. The claim was split into the two it conflated — installed in
development, not in the deployed Worker, so a result never comes from a live
request; and a reader without the toolchain cannot re-run it. `modules.test.mjs`
now asserts four properties where it asserted one, plus the absence of the old
claim. The assertion was not relaxed. Before-fix copy and diff are preserved.

Verification: 13 new cases (U8-01 … U8-13); MVL suite 439 / 439 in 75.9 s at
load 2.49; mutation 13 / 13; every other frozen module byte-identical to
`187225dd`.

**Not done, and not glossed:** step 4 of the capability plan — a Lean statement
of one small lemma from a *submitted* claim, with a reviewer certifying that the
Lean theorem is the paper's theorem — is NOT DONE. Everything here is layers 1-4
on theorems PCS wrote for itself. The five identities are about 2x2 complex
matrices; they are not hard, and proving them is not evidence that this layer
can formalize anything hard. They say nothing about any submitted paper and
nothing whatsoever about any Millennium Prize problem.

## U7 — assumptions, cited hypotheses, and load-bearing scope (2026-12-22)

Gaps 8, 9 and 10 of the capability audit. All three had the same shape: the
graph recorded the paper accurately and nobody asked the follow-up question.

- **Gap 8.** `ASSUMPTION` was self-standing, so a hard lemma relabelled as one
  vanished from the audit completely — the cheapest route past this module's
  strongest check, and it cost one word. `NODE_TYPES` goes 11 -> 13:
  `ASSUMPTION_GRANTED` (self-standing), `ASSUMPTION_LOAD_BEARING` and
  `ASSUMPTION_UNCLASSIFIED` (neither). A bare `ASSUMPTION` still parses and is
  recorded as UNCLASSIFIED, treated exactly as load-bearing — the burden falls
  on the claim, not on the reader.
- **Gap 9.** `EXTERNAL_REFERENCE` was self-standing by type, so a cited theorem
  was accepted with no check that its hypotheses hold in the citing context.
  It is now self-standing only once every hypothesis is discharged, by a node
  in the same graph whose status is recomputed here, or by a named human
  reviewer with a date and stated reasoning. A caller's `discharged: true` is
  not read. A citation with no hypotheses recorded is not discharged either.
- **Gap 10.** New `scope-reading.mjs`. Every node carries a scope, declared or
  read from its statement; a premise established over a strictly smaller set
  than its conclusion asserts is `SCOPE_WIDENING` and counts against `clean`.
  An unread scope is `scopeNotEstablished`, reported separately and *not*
  counted — refusing to compare is not a finding of over-reach.

Two defects were found in U7's own reader by running it on the real submitted
paper rather than only on fixtures, and both are recorded in the acceptance
document with before-fix copies:

- a regex alternation whose leading `\b` made the `\mathbb{...}` branch
  unreachable, so a statement quantified over all of C read as unreadable;
- a bound anywhere in a statement counted as a bound on its scope, which read
  **the Riemann Hypothesis as `BOUNDED`** off the critical strip. A bound now
  counts only if it bounds the quantified variable.

Verification: 29 new cases (U7-01 … U7-29); MVL suite 422 / 422 in 92.6 s at
load 3.69; nine CAP-03 controls behaving as specified — (c) and (e) now fail
the paper, four bit-identical, three new controls raising no false positive;
`layers.json` rebuilt from source with L1/L2/L3 byte-identical and two additive
keys; 102 historical controls with zero substantive differences; mutation
16 / 16 after three rounds, the three round-1 survivors being real test gaps.

Honest limit: the scope reader read 13 of 80 statements on the submitted paper
and compared 1 of 45 dependencies. The capability is real and, on that paper,
nearly silent.

Also recorded, not repaired: `PCS-MVL-REGRESSION-TEST-TIMING-DEPENDENCY-03.md`
— two further load-dependent regression tests, found when the same suite scored
420 / 422 at load 32.78. Both runs are kept with their load averages. No
assertion was relaxed.

# PCS-MVL CHANGELOG

## U6 — 2026-12-22 · 宣告索引集上的反例搜尋,依原定規格

規格取自 repository 的 `PCS-MVL-V2-CAPABILITY-UPDATE-PLAN.md` §U6,不是從指令重述。
記錄於 `PCS-MVL-V2-U6-ACCEPTANCE-01.md`。

- 原缺陷:`searchZeros` 只掃複數矩形找零點,問不了「這個主張在 ℕ 裡哪裡是假的」。
  能力稽核當初是**繞過 PCS、直接呼叫 SymPy** 才找到 1681 = 41²。
  繞過系統才做得到的事不是系統的能力——這是整個模組存在的理由。
- 驗收條件達成:n²+n+41 在 0 ≤ n ≤ 100 上於 **n = 40** 回報
  `CONFIRMED_COUNTEREXAMPLE`,證據 `1681 = 41 × 41`,**在這裡用整數算術重算過**,
  而且是走 PCS 自己的介面。
- 三個刻意的設計:**沒有任何無界集合的形狀**(無法終止的搜尋報不出自己涵蓋的邊界,
  而邊界是負面結果唯一的價值所在;超過上限是拒絕,不是截斷);**精確性是重算的
  不是接受的**(呼叫端不給 `exact: true`,給可檢查的證據,由模組自己驗——
  這是 U4 的紀律搬到搜尋上);同步與非同步兩個入口而不是一個 await。
- 16 項驗收含整合案例 U6-16:U6 選點、凍結的 U1–U3 引擎判點、U6 拒絕提升任何
  引擎沒有建立的東西。回歸 MVL 397/397、主回歸 555/555、4D 45/45、
  102 項歷史控制零行差異、變異 12/12 全抓到。
- `counterexample.mjs` 一行未改,`searchZeros` 未動。
- U6 只能反駁或找不到。模組裡沒有任何路徑會產出「主張為真」的欄位,U6-03 是直接
  斷言那個欄位**不存在**,而不是相信它不存在。

## U3 CONTROLLED REOPEN — 2026-12-22 · G-U5-08 根因修好,兩種形式都擋掉

依 Alvin 2026-12-22 主指令的受控重開流程:記錄原因、保存原凍結基線 `47471533`、
限定範圍、獨立 commit、重跑全部受影響驗收、建立新紀錄。
記錄於 `PCS-MVL-V2-U3-REOPEN-G-U5-08-01.md`。

- 缺陷在乾淨引擎上重現過(`git archive HEAD` 另解到別的目錄跑),不是事後重建。
- 根因:`relation_sides` 對非關係式回 None,`Statement` 就沒有 head 也沒有兩邊,
  `side_symbols` 於是空的——**是沒地方可找,不是沒有自由變數**。見證檢查回報
  `CLAIM_HAS_NO_FREE_VARIABLE`,裁決閘門把它讀成「封閉命題」,就決定了。
  候選掃描其實**已經找到反例**,被同一個空集合判成不合法而丟掉,然後照樣下結論。
- 修這四個的時候找到第二種形式,而且更糟:`Eq(x, And(x, x))` 回報自信的
  **TRUE_ON_STATED_DOMAIN**。SymPy 在建構子裡就把 `And(x,x)` 化簡成 `x`,
  所以它讀起來是一條再正常不過的 Eq。原始 G-U5-08 紀錄沒有這一項。
- 因此檢查放在**原始文字**上,跟這個檔案其他地方刻意檢查「結果」相反:
  `Not(x>1)` 解析成 `x <= 1`、`Eq(x, And(x,x))` 解析成 `True`,連接詞在拿到樹之前
  就被吃掉了。走樹只抓得到剛好活下來的 `Implies`。這和 U5 守門的原則一樣——
  守門擋住 U5 去問,這裡擋住其他所有人去問。
- 過程中自己犯的錯也留著:第一版用 `isinstance(node, Boolean)`,而 SymPy 的
  `Symbol` 繼承自 `Boolean`,於是**所有含變數的命題都被拒絕**。正控制當場抓到。
  正確的類別是 `BooleanFunction`。重新植入這個錯的變異現在是第四輪的一項。
- 153 行新增、**0 行刪改**。回歸 MVL 381/381、主回歸 539/539、4D 45/45、
  102 項歷史控制**零行差異**、變異第四輪 4/4 全抓到。
- 這是拒答不是能力。PCS 仍然不能判斷邏輯連接詞,只是不再假裝可以。

## U5 FREEZE — 2026-12-22 · 正式凍結

Alvin 於 2026-12-22 授權:「完成 U5 回歸驗收及凍結」。凍結基線 `a4da0be7`,
五個模組與 44 項驗收一併凍結。記錄於 `PCS-MVL-V2-U5-FREEZE-01.md`。

- 條件驗收時剩下的兩項回歸失敗已修;是用確定性測試修的,不是放寬斷言。
  主回歸 536/536(原 529/531),新增五項計入總數。
- 凍結保護的是不變量,不只是檔案:沒有 `promote()`;有限樣本永遠涵蓋不了全稱;
  `NOT_ESTABLISHED` 不是 `COVERED` 的差一點;義務由系統生成且不得為空;
  呼叫端給的裁決一律拒絕;守門掃整棵樹;步驟報告組合而非擴充 U4 的報告器。
- 已宣告限制照舊帶進凍結:`proofValidity = NOT_ASSESSED`;存活的那項變異不可達,
  主要證據是九分支控制流分析,348 組輸入只是補充;**G-U5-08 是被擋住不是被修好**,
  U3 根因仍欠,公開發布驗收前要還;測試全綠不等於驗證能力;CAP-04 仍未確立。

## REGRESSION TEST REPAIR — 2026-12-22 · 兩項時序依賴缺陷已修,未動正式引擎

Alvin 於 2026-12-22 授權:「僅限測試及測試基礎設施,不得修改正式引擎或凍結模組。」
基線 `a4da0be7`。記錄於 `PCS-MVL-REGRESSION-TEST-TIMING-DEPENDENCY-02.md`;
01 號文件原樣保留,未編輯。

- 兩項缺陷機制不同,分開修。牆鐘那項是 50 ms 期限對上算得完的 `sin²+cos²=1`;
  取樣那項是 250 ms 取樣間隔對上約 210 ms 的執行——**一次取樣都沒落下**。
- 注入點是既有的:`createSympyRunner(pythonPath, …)` 的第一個參數。一支啟動腳本
  放在那裡,`exec` 換掉自己的映像(不 fork,所以父行程量到的是工人自己的 pid),
  再執行可控制的工人。**沒有改任何正式模組,沒有 monkey-patch。**
- 工人掛的是**真的** `execution_budget.Budget`,換掉的只有工作負載。它完成時回報
  `basis: TEST_WORKER_FIXED_VERDICT`,正式路徑不產生這個值。
- 18 → 23 項。牆鐘一項拆成三項(超時 6 s 對 0.5 s 預算、正控制、硬殺與清理);
  取樣一項拆成三項(殘留行程、確實取樣到 64 MiB、以及**沒取樣不等於用了零記憶體**)。
- 「沒取樣不等於零」那項不斷言記憶體是零,而是斷言結果在那個零旁邊同時帶著
  `memoryHardLimit: false`、`memorySpikeBetweenSamplesGuaranteedCaught: false`
  與「取樣到的最高值,不是達到過的最高值」。GPT 的 B5/B6 就是這樣滿足的。
- 回歸:MVL **378/378**、幾何 139/139、GEF 19/19、4D 45/45、U5 專項 44/44。
  主回歸 **536/536**(原 529/531)。新增的五項計入總數,沒有為了維持舊數字而省略。
- 變異第三輪 6 項全被抓到,其中一項是對**修復本身**下的手:把超時餘裕從 6 s 砍到
  0.4 s,測試必須失敗——那才是十二倍餘裕在承重的證據,而不是把測試改到會過。
- 102 項歷史控制八族全部重跑,實質全同(F01–F06 只差 `"ms"`)。
  SHA-256 清單 12/12;U1–U4 凍結實作對 `47471533` 與 `2d9e81d5` 逐位元未改。
- 修復前的失敗證據未覆寫,仍在 `u5-acceptance/raw/timing-failure-lowload.out`。
- 已宣告限制:確定性測試不等於預算正確性的證明;換掉的負載不是數學;記憶體上限
  仍不是硬上限;`peakRssBytes` 仍是取樣極大值;確定性是結構論證,不是形式證明。
- `proofValidity` 仍為 `NOT_ASSESSED`。U5 仍未凍結。未推送、未部署。

## U5 IMPLEMENTATION — 2026-12-22 · 七階段完成,尚未凍結

Alvin 於 2026-12-22 以「補進去 然後授權實作」授權。設計基線 `74cd016d`
(架構文件修訂三)。

- 五個新模組:依賴契約、證明步驟、運算式守門、義務計算、結構稽核與步驟報告。
- 42 項驗收全過(M 11、N 8、P 6、Q 14);回歸 371 + 139 + 19 + 45 全過。
- G-U5-08 守門已建並測試(含巢狀連接詞);U3 根因修正仍待授權,U3 維持凍結。
- **U4 凍結實作一行未改**:步驟報告是「組合」`verification-report.mjs`,不是擴充。
  修訂二寫成「擴充」,那是錯的,已在文件內更正並留下紀錄。
- 實作途中自行發現三件事:未識別的規則不該拿到守門義務;U4 的 transcription
  綁定單一條運算式,前提與結論不能共用一份(GPT 的五項不含 transcription,
  我多加了,已改為各自綁定);「沒有記錄假設」與「假設完整性未確立」是兩件事。
- 過程中 scratchpad 被清空,未提交的工作遺失並重寫;所有 commit 都還在。
- 變異測試 18 項:17 被測試抓到,1 項存活。存活的那項(空義務集合斷言)目前不可
  達,保留為未來編輯的護欄,並在 `u5-mutation/README.md` 明寫它今天不承重。
- 第一輪變異測試抓出測試本身的漏洞:拿掉 scope 標記的審閱日期要求,整套測試仍
  然全綠——沒有任何測試在檢查「scope 標記憑什麼能用」,而那正是 GPT 的必要條件
  三。補上 Q05b / Q05c 後,五個綁定欄位、具名審閱者與未結條件全部承重。
- 新發現缺陷(不在 U5 範圍,未修):`counterexample-search.test.mjs` 兩項測試
  依賴機器夠慢。它設 50 ms 牆鐘並預期 `sin²+cos²=1` 會超時;機器空閒時算得完,
  測試就失敗。自設計基線起一行未改,也不引用任何 U5 模組。同檔另一項測試用
  條件判斷處理了同樣的時序問題,這一項沒有。**未為了讓回歸全綠而削弱它。**
- `proofValidity` 仍為 `NOT_ASSESSED`。未凍結、未推送、未部署、未安裝 Lean。

## U4 FREEZE — 2026-12-22 · 正式凍結,不改實作

Alvin 於 2026-12-22 授權正式凍結。GPT 最終技術裁定:
`U4 ACCEPTANCE = ACCEPTED_WITH_DECLARED_LIMITATIONS`,
`U4 IMPLEMENTATION BASELINE = 2d9e81d5`,`CAP-04 = NOT_ESTABLISHED`。

本次只新增結案文件 `PCS-MVL-V2-U4-FREEZE-01.md` 並更新 `MODULE-STATUS.md`。
**`2d9e81d5` 的實作與測試契約一行未改。U1–U3 凍結引擎一行未改。**
未推送、未部署、未安裝 Lean、未進入 U5。

八個 commit 全數保留,歷史失敗紀錄未被覆寫:`47471533` / `c46a6468` /
`d1b4f0f0` / `afe65f14` / `9ae12806` / `f97ea762` / `3e901112` / `2d9e81d5`。

回歸:工程 487/487(MVL 329、幾何 139、GEF 19),4D Viewer 45/45 獨立列帳,
U1–U3 歷史控制 69/69,U4 控制 33/33(G12 + H13 + J8)。
限制宣告見 `PCS-MVL-V2-U4-FREEZE-01.md`,十一項,逐條寫明。

## 0.10.0 — 2026-12-22 · U4 第一階段:來源與語意契約

Alvin 於 2026-12-22 授權。設計基線 `d1b4f0f0`,U3 凍結實作 `47471533`。
**U1–U3 一行未改。**

### U4 要解決的不是判定,是傳遞

2026-12-18 的稽核把三個控制命題 —— 完整、條件被拿掉因而為假、量詞被削弱
因而平凡 —— 送過論文匯入與命題擷取路徑,**輸出完全相同**。引擎從來沒看到
差異,因為差異沒有抵達。

### 四條規則,每一條都是先有裁示才有程式

**1. 閘門站在「結果」與「作者的命題是 X」這句話之間。**
它**不**站在使用者與引擎之間。`mayComputeIndependently` 永遠為 `true`,
而且是一個明寫的欄位而非省略 —— 因為這種閘門第一件會做錯的事,就是不再
當閘門而開始當牆。

| 情況 | 運算 | 歸屬原始論文 |
|---|---|---|
| 手動輸入合法公式 | 允許 | `NOT_APPLICABLE` |
| 轉錄等價性未建立 | 允許 | `HOLD` |
| 轉錄已確認不一致 | 允許 | `FORBIDDEN` |
| 契約成立 | 允許 | `WITHIN_EVIDENCE_SCOPE` |

**2. 授權三元組互相獨立。** 取得、本地分析、公開再散布各自記錄,預設
`NOT_ESTABLISHED`,**彼此不推定**,也不從別的欄位推定:
`contentIsUntrusted` 是「位元組來自外部、可能夾帶指令」的**安全屬性**,
不是著作權授權;`sourceStatus` 是「來源確實是它宣稱的那份」,不是本地分析權。
宣稱已確立卻說不出依據的權限會被拒絕 —— 沒有依據的權限是意見,意見就是
`NOT_ESTABLISHED`。

**3. 呼叫端宣告等價不是等價的證據。** 要求
`ESTABLISHED_WITHIN_SCOPE` 而沒有依據、沒有審查者、沒有範圍、沒有證據的,
一律**降級**為 `NOT_ESTABLISHED`,理由寫在 `statusForced`:

```
AI_ASSISTED    永遠不自我確立 —— registry 從一開始就把 AI_ASSISTED
               的擷取強制為 HOLD，轉錄不是比較弱的一種擷取
FORMAL_PROOF   本 build 不可得：沒有接任何形式化檢查器，Lean 沒裝。
               產不出來的依據不能被宣稱
HUMAN_REVIEW   要具名審查者 + 寫下的範圍 + 記錄的證據。
               範圍未寫下的審查，無法被讀成涵蓋了任何特定的東西
```

**4. 閘門驗收與分析能力是兩個判定。** `analysisCapability` 永遠回報
量詞、作用域、LaTeX 語意等價三項皆 `NOT_ESTABLISHED`,**即使契約完全成立**。

### `classifyInput` 收緊 —— 唯一非增補的改動

原本任何 4096 字元以下、沒有空行的文字都當成單一公式。**一段散文寫的定理
正好符合**,於是走進公式路徑,它的條件與量詞在那裡根本不存在 —— 那正是
U4 要擋的無聲誤讀。新增 `PROSE_STATEMENT`,回 `EXTRACTION_HOLD` 並說明
該怎麼做。

兩個方向都保守:要**同時**有量詞／定理用語,**且**數學分隔符外有 6 個以上
三字母以上的單字。`\forall` 出現在完好的單一表達式裡,所以一個指標不夠。
`x**2 >= x`、`\int_0^1 f`、`Eq((x**2-4)/(x-2), x+2)` 全部照常。

### 回歸

MVL **266 → 290**(+24 項 U4 契約測試),幾何演化 139,PCS-GEF 19 ——
**448 / 448**。歷史控制案例 C/S/T/V/F 共 69 項不變。U4 驗收矩陣 G01–G12
**12 / 12**。

### G05 是這份矩陣裡最誠實的一列

契約完整 —— 審查者記了兩個量詞、有範圍、有證據 —— 而記錄下來的**順序與
原文對調**。閘門放行,因為閘門讀的是記錄,而記錄自身一致。
**PCS 沒有發現順序被對調,也發現不了。**

G04 同理:PCS 沒有偵測到量詞被削弱,它偵測到的是**沒有人記錄量詞**。
如果有人忠實地把被削弱的量詞記下來,契約就會完整、閘門就會放行。

2026-12-18 的量測仍然成立。G03 與 G04 沒有推翻它,只是加了一道閘門,
讓那份相同的輸出**不會被歸屬給作者的命題**。讀不懂的問題原封不動,
那仍然是 `CAP-04 = NOT_ESTABLISHED` 的原因。

`CAP-04` 維持 `NOT_ESTABLISHED`。未推送、未部署、未安裝 Lean、未進入 U5。


## 0.9.1 — 2026-12-21 · U3 契約收口

Alvin 於 2026-12-21 授權。GPT 的有限範圍外部驗收 V01–V12 在 `751a1da9` 上
找到 D-U3-06、D-U3-07,並**不要求**繼續證明抽樣路徑是否不可達 ——
直接禁止抽樣作為全域判定的充分證據。收緊契約,不新增功能。

### P0-A:化簡改變形式,不得消除適用條件

| | |
|---|---|
| 原始命題 | `x/x = 1` |
| 原文 | `x/x` |
| 未化簡結構 | `x/x` —— 分母仍帶 `x ≠ 0` |
| 求值結構 | `1` —— 供符號運算使用 |

`Statement` 現在**同時**保留三者。`side_symbols` 與未定義檢查都讀
**未化簡**那一份:`x/x` 求值後是 `1`,自由符號為空集,上一版正是這樣把
`Eq(x/x, 1)` 在 x=0 報成「沒有任何點能關涉此命題」而不是「未定義」。

未化簡解析器**重用 `domain_analysis` 自 U1 就有的配方**(無假設符號 +
`evaluate=False`),沒有另建解析引擎。`cancelled_symbols` 回報哪些符號是
被代數消去救回來的 —— `Eq(x/x,1)` 是 `{x}`。

**`evaluate=False` 是工具,不是語意保真的證明**:`Eq` 的建構子在旗標開著時
照樣把 `sqrt(x)·sqrt(x) = x` 塌縮掉。所以三種表示一起留著,而不是信任
單一解析旗標 —— 這一句是 GPT 寫的,也是對的。

### 一個陷阱:SymPy 的符號識別包含假設

```
Symbol('x', real=True)  ≠  Symbol('x')
```

未化簡結構用無假設符號建(有假設 SymPy 會邊建邊改寫),代入點用帶假設符號建
—— `subs` 於是**靜默地什麼都沒換**,未定義檢查自然找不到可反對的東西。
`relation_at` 改成**按名字**對應到每一側自己的符號物件。

### P0-B:有限抽樣不得升格為全域證據

```
抽樣建立的   ∀x ∈ S, ¬P(x)      S ⊆ D
此狀態宣稱的 ∀x ∈ D, ¬P(x)
```

只要 S ≠ D 兩者就不同,而 S 是一把整數。插樁實測八個命題,抽樣分支**一次都
沒被走到** —— 但「未觀測到」不是「不可能」,而契約是後來的讀者依賴的東西。
所以抽樣**不再被任何狀態路徑查詢**:有自由變數而無合法見證,就是 `UNDECIDED`。

`FAILS_AT_EVERY_SAMPLED_POINT_OF_A_NON_EMPTY_DOMAIN` 這個 scope 值**整個移除**
—— 它的名字本身就在宣告證據來自抽樣。`_fails_everywhere` 留著給測試用,
因為它劃的那條界線正是讀全域判定的人需要的,但沒有路徑再讀它。

本階段**不新增全域證明引擎**。

### P1-A:用契約拒絕,不用例外拒絕

`Eq(x+1,2)` 指定見證 `{y:1}` 原本回 `NOT_PARSED` + `KeyError: 'y'`。
拒絕是對的,但**字典查找的裸例外洩漏到報告裡**,而且報出的理由把缺陷
算在作者的公式頭上 —— 那個公式解析得好好的。無關符號現在在查找**之前**
就被共用合法性契約辨識。

### P1-B:四個問題分開回答

```
assignmentIsLegal              指派的符號合法
assignmentIsComplete           指派完整
originalOperationDefinedHere   原始運算在該點有定義
establishesANumericalWitness   關係式已取得精確判定
```

`Eq(x+y,2)` 只指定 x=1 原本回報 `legitimate: true` —— 對**指派**而言為真,
被人讀成「這是一個見證」。部分指派現在保留為輸入紀錄,未決自由變數照列。

### 回歸

工程回歸 MVL **266**、幾何演化 139、PCS-GEF 19。案例 C01–C09、S01–S18、
T01–T24、V01–V12 共 **63 項**。依裁示 V01–V12 重新分類為開發回歸案例。

`CAP-04` 維持 `NOT_ESTABLISHED`。未推送、未部署、未安裝 Lean。


## 0.9.0 — 2026-12-21 · U3 共用語意與證據契約

Alvin 於 2026-12-21 授權。GPT 第二輪外部驗收 T01–T24 在 `bf3aa1a3` 上找到
D-U3-03、D-U3-04,並裁定**不再逐案修補**。

### 四個缺陷是同一件事

| 案例 | 原始問題 | 錯誤結果 |
|---|---|---|
| C09 | 函數被解析為乘法 | 假成立 |
| S15 | 未定義積分塌縮為布林 | 假駁倒 |
| T22 | 關係式塌縮後遺失定義域結構 | 假成立 |
| T23 | 見證合法性未強制執行 | 虛假見證 |

每一個都在出現的地方被補掉。成因每次都一樣:`checkWithSympy` 與
`refuteWithWitness` **各自**從 `expr.lhs` / `expr.rhs` 重新推導命題是什麼 ——
而那是被 SymPy 建構子塌縮掉的關係式**沒有的屬性**。

### `Statement` —— 兩條路徑共用的原始命題

從**原文**建立:關係運算種類、未經自動化簡的兩側(各自獨立解析,不經過關係
建構子)、自由符號、符號角色、宣告條件、定義域、轉換紀錄。
**兩條路徑從此只在它上面做判定。**

`side_symbols` 用兩側的 `free_symbols` 回答「哪些符號可以被指派」——
`Eq(2,3)` 一個符號都沒有,`Sum(n,(n,1,10))` 的 `n` 是綁定的。
不需要自建作用域分析器,那是 U4 的事。

### 六種關係運算各問各的問題

```
_DIFFERENCE_TEST:  Eq → (lhs-rhs).is_zero 為真
                   Ne → (lhs-rhs).is_zero 為假
                   Lt → .is_negative       Le → .is_nonpositive
                   Gt → .is_positive       Ge → .is_nonnegative
```

問「差是不是負的」,**不建構 `Lt(a,b)` 物件** —— 建構就是給建構子機會塌縮。
同樣兩側 `x²` 對 `0`,六種關係六個答案:`Ge` 為真,`Gt` 恰在相等那一點失敗。
上一版把 `witness_on_sides` 限制在 `Eq`,理由是「只有等式由兩側不等決定」——
那句話是對的,結論是錯的:該做的是**讓每個關係頭回答自己的問題**,不是讓
另外五個完全沒有答案。

### 見證:合法 ≠ 已驗證

`find_witness` 是對**解析後**的表達式代入,所以面對塌縮的布林,它回傳的是
第一個候選值而且**從未檢驗過**。`Lt(x²,0)` 在 x=−8 碰巧是對的 ——
碰巧對不是證據。現在每個見證都要再對「原文的關係式」驗一次,並回報兩側精確值。

### 強制執行,不只紀錄

```
witnessLegitimacy.legitimate = false
  →  不得輸出 FALSE_AT_WITNESS 或 HOLDS_AT_WITNESS
```

T23 原本把 `legitimate: false` 和 `FALSE_AT_WITNESS` 並排放,`establishes`
那一行還說「命題在這一點失敗」。**一個與自己證據欄位矛盾的判定,比沒有判定更糟。**

### `FALSE_ON_STATED_DOMAIN` 收緊

| | |
|---|---|
| 新定義 | 在**非空**宣告定義域內**處處**不成立,或封閉命題經精確判定為假 |
| `scope` 欄位 | 說明是哪一種 |
| 不得來這裡 | 全稱命題只是「在某處不成立」—— 那是 `FALSE_WITH_WITNESS` |
| 不得來這裡 | 見證只是「沒找到」—— 那停在 `UNDECIDED` |

`Eq(x²,1)` 是前者而不是後者:它在 x=±1 **成立**。
**找不到反例不等於處處不成立。**

### 我在交出去前自己抓到的退化

`relation_sides` 原本**只認函式呼叫寫法** `Eq(a,b)`,**不認中綴** `a >= b` ——
而 MVL 既有的公式語料大量使用中綴。於是共用結構對它們**完全沒生效**:
`x² ≥ x` 本來在 x=1/2 有完好的反例,變成「在定義域內處處不成立」。
**兩半都是錯的。** 回歸測試在它離開這台機器之前抓到。

### D-U3-05 文件更正

我對 S15 的成因講錯**兩次**:先說是物件識別,再說是 `is_eq` 吞掉數值例外。
把 `_n2` 插樁追蹤後:**`_n2` 從未被呼叫,沒有任何例外被丟出或吞掉。**

```
Integral(1/x,(x,-1,1)).is_zero  →  False      ← 假設系統直接斷言,未求值
→ is_eq 在第一個分支 `if z is False and _dif.is_commutative` 就回傳
```

而且鄰近案例全部回 `None`(收斂積分、兩個無窮級數、有限級數)—— 偏偏在最
沒資格回答的那一格給了答案。更正留在檔案裡,**舊的錯誤敘述沒有被悄悄刪掉**。

### 回歸

MVL **245 → 256**,幾何演化 139,PCS-GEF 19。C01–C09、S01–S18、T01–T24 重跑。
依裁示 T01–T24 重新分類為開發回歸案例。

`CAP-04` 維持 `NOT_ESTABLISHED`。未推送、未部署、未安裝 Lean。


## 0.8.1 — 2026-12-21 · U3 收口修正(外部驗收 S01–S18 退回後)

Alvin 於 2026-12-21 授權 U3 收口修正。GPT 的外部控制案例 S01–S18 在候選
`11e08349` 上退回驗收:389 項工程回歸全過、C01–C09 全中,而 **S15 找到了
一個更深的缺陷**。

### 第一版擋住了假肯定,放過了假駁倒

```
Eq(Integral(1/x, (x, -1, 1)), 0)   ->   FALSE_WITH_WITNESS,  witness x = -8
```

同時有三件事是錯的:

| | 事實 |
|---|---|
| 普通反常積分 | **不存在**(SymPy 自己的 `.doit()` 是 `nan`) |
| 柯西主值 | **存在且為 0** —— 作者寫的可能是真的 |
| 引擎的判定 | 兩種讀法**都沒有**採用,直接駁倒 |
| `x` | 是積分的**綁定變數**,不是可指派見證的自由變數 |
| `-8` | 落在積分區間 `[-1, 1]` **之外** |

成因是量出來的,不是推測的。我先前向 GPT 說它「來自物件識別」,**那句話超出
證據,已撤回**。實測 SymPy 1.14.0:

```
Integral(1/x, (x, -1, 1)).is_comparable
  -> TypeError: cannot unpack non-iterable ComplexInfinity object
is_eq(Integral(1/x, (x, -1, 1)), 0)
  -> False
```

`Eq` 嘗試的是**數值求值**,積分法在 x=0 的極點上炸掉,而 SymPy 的 `is_eq`
**吞掉那個例外**並回傳 `False`。那個「駁倒」是一次失敗的數值嘗試的殘骸。
和 U2 在 `execution_budget.py` 修掉的「吞例外變成判定」同一類,只是這次發生
在 SymPy 內部。

而且 **`evaluate=False` 救不了**:實測解析器的 `evaluate=False` 仍回
`BooleanFalse`,因為塌縮發生在 `Eq.__new__` 裡,解析器旗標根本到不了。
所以檢查必須做在**結果**上,不是做在求值方式上。

### P0-A 原始關係式保真

新問題種類 `RELATION_COLLAPSED`。原文寫了關係式而解析結果是布林(或解析直接
丟例外 —— 同一件事,只是例外沒被吞),就把**兩側文字各自獨立解析**,
再問每一側「能不能要到一個值」。

**布林不因為是布林而被拒絕。** `Eq(1, 1)`、`Eq(x, x)`、S08 的 `2(x+1)=2x+2`
全部塌縮成布林,三個都合法,三個都通過 —— 它們的兩側問得到值。被拒絕的是
「兩側根本問不到值,卻站著一個布林」。

### P0-B 可解析與語意確立分離

`parseable` 與 `semantics` 現在是**兩個欄位**。那道積分**解析成功了**,
而解析這件事沒有建立任何積分存在性。把兩個事實壓成一個狀態,正是「能建構」
被讀成「已理解」的途徑。

`Sum` / `Product` / `Integral` / `Derivative` / `Limit` 即使建構成功,也採
保守判定(`OPERATION_NOT_ESTABLISHED`)。**代價明說**:收斂的
`Integral(x,(x,0,1)) = 1/2` 其實是真的,現在不予肯定。這是依裁示採保守,
不是宣稱那句話有問題。

### P0-C 見證合法性

捏造見證**不是 S15 的個案**。實測候選版本:

```
Eq(1, 2)   ->   FALSE_WITH_WITNESS,  witness x = -8      (根本沒有自由變數)
```

任何塌縮成布林的命題都會拿到一個捏造的點:把任何值代入 `BooleanFalse`
還是 `False`,搜尋就把它讀成「這個點駁倒了它」。

新增 `FALSE_ON_STATED_DOMAIN` —— 既有 `TRUE_ON_STATED_DOMAIN` **缺少的
對稱成員**,不是第二套詞彙。`1 = 2` 的駁倒**沒有被撤回**,被撤回的是它從來
沒有的那個見證點。U2 的合法見證(`sqrt(x²)=x` 在 x=-8)原封不動保留。

### P1-A 見證路徑紀錄

`check_witness` 的七個出口原本各自 `json.dump`,**只有語意閘門拒絕時**才寫
紀錄。現在全部走單一 `emit`,成功、失敗、未決三條路都帶轉換紀錄。
讀者無法稽核的判定不是證據,而**通過的那些才是最該稽核的**。

### P1-B 參數條件

`parameters` 升到主要判定回報。S13 的代數恆等式**沒有被撤回** —— 它對每個
a 都成立;被撤回的是「在命題從未說 a 的範圍時,把它呈現成無條件」。

### 回歸

MVL **231 → 243**(新增 12 項),幾何演化 139,PCS-GEF 19。
C01–C09 與 S01–S18 重跑。依裁示,S01–S18 已參與修正,**重新分類為開發回歸
案例**,不再具外部驗收效力。

`CAP-04` 維持 `NOT_ESTABLISHED`。未推送、未部署、未安裝 Lean。


## 0.8.0 — 2026-12-20 · U3 數學語意保真

Alvin 於 2026-12-20 授權 U3 本地實作。U1 保住定義域,U2 學會駁倒與(在三個
條件下)肯定。U3 處理比兩者都更早的一件事:**被判定的那道命題,是不是寫
下來的那一道。**

### 缺陷不在下游

C09 回報 `TRUE_ON_STATED_DOMAIN`、`domainValid: ESTABLISHED`、`unknown: []`。
實測原因只有一行解析器設定,但損害比「偷換」更深:

```
parse_expr("Eq(f(x), f*x)", local_dict={'x': x}, transformations=T)
  ->  True
```

**不是** `Eq(f*x, f*x)` 之後才被化簡成真 —— `Eq` 的建構子在解析當下就把兩個
已變得相同的側摺成布林 `True`。後面每一個階段(U1 定義域分析、U2 反例搜尋、
執行預算)拿到的是一個布林值,而且都對它做了正確的事。

所以修正不能放在下游,必須放在**文字變成數學物件的那一點**,而且必須通用:
針對 C09 形狀寫的補丁會放過 `g(x,y)`、`f(g(x))` 與其他每一種應用。

### `semantic_fidelity.py`

在解析之前讀原始文字。識別子後面接 `(` 就是函數應用 —— 這一點語法說得準;
**是哪個函數、有什麼性質,語法說不準,本模組一個字都不猜。**

| 角色 | 繫結為 |
|---|---|
| `KNOWN_FUNCTION` | SymPy 自己的函數,帶 SymPy 的語意 |
| `DECLARED_FUNCTION` | 抽象 `Function`,**不假設任何性質** |
| `UNKNOWN_FUNCTION` | 結構保留,但停止肯定判定 |
| `VARIABLE` / `CONSTANT` / `PARAMETER` | 符號、常數、未宣告的自由符號 |

已知函數的認定**不是本檔維護的表**,而是 SymPy 命名空間中**會建構表達式**
的東西:函數類別、`Expr` 的子類別,加上 `sqrt`/`cbrt`/`root` 三個 SymPy
寫成普通函式的建構子別名。`simplify`、`solve`、`expand` 在同一個命名空間、
同樣可呼叫,但**刻意不納入** —— 它們是施加於數學之上的運算,不是論文陳述
的數學。這條界線是結構性的,不需要隨 SymPy 成長而維護。

### 新狀態

```
SEMANTICS_NOT_ESTABLISHED
```

**凌駕其他所有狀態,包含駁倒。**說不出「宣稱的是什麼」,先於判斷「它成不
成立」。這個狀態下**不回報定義域分析** —— 對一個錯誤表達式做的定義域分析
不是比較安全的答案,而是比較有說服力的錯答案。

停止判定的三種情形:未宣告函數被應用、同一名字同時當函數與當因子
(`NAME_ROLE_COLLISION`,C09 本身)、引數個數與宣告或 SymPy 的限制矛盾。

未宣告的裸符號記為 `PARAMETER` 並註明「量詞未陳述」,**不**阻擋判定 ——
符號本來就是定義良好的數學物件,量詞範圍屬於 U4 的三契約。

### 順帶補掉 U1 的最後一個洞

`f(x) − f(x) = 0` 先前回 `ESTABLISHED` / 真。它對**每一個 f 有定義的 x**
都成立,而命題從未說那是哪些 x。函數在解析後存活下來之後,U1 既有的機制
自己就答對了:`DOMAIN_NOT_ESTABLISHED`。

### 一個我自己造成的退化,以及它留下的測試

第一版把 `sqrt(x**2)` 判成未知函數,**弄壞了七項原本通過的測試**。原因:
`isinstance(sympy.sqrt, FunctionClass)` 是 `False`,SymPy 把 `sqrt` 寫成
回傳 `Pow` 的普通函式。修法不是把 `sqrt` 加進白名單,而是把規則改成
「建構表達式的東西」。`sqrt` 這個案例現在被一條測試釘住。

### 回歸

MVL **218 → 231**(新增 13 項),幾何演化 139,PCS-GEF 19。
C01–C09 重跑:**C01–C08 與凍結前逐字相同**,C09 由
`TRUE_ON_STATED_DOMAIN` 變為 `SEMANTICS_NOT_ESTABLISHED`。

`CAP-04` 維持 `NOT_ESTABLISHED`。未推送、未部署、未安裝 Lean。


## U2 正式驗收 — 2026-12-20 · `IMPLEMENTATION_FROZEN`

```
PCS-MVL-V2 U2
IMPLEMENTATION_FROZEN
ACCEPTED_WITH_DECLARED_LIMITATIONS
實作基準:9630b751
```

Alvin 於 2026-12-20 宣告 U2 正式本地凍結。存證:
[`PCS-MVL-V2-U2-ACCEPTANCE-01.md`](PCS-MVL-V2-U2-ACCEPTANCE-01.md)。

- 完整工程回歸 **376 / 376 · 0 失敗**(MVL 218、幾何演化 139、GEF 19)。
- GPT 外部指定控制案例 **C01–C08 八項全部命中**,相符達集合層級。
- **C09 確認為假陽性**:`f(x)` 被解析為 `f·x`,PCS 對一個被偷換過的命題
  給出肯定判定,且自認定義域 `ESTABLISHED`、`unknown` 為空。移交
  **U3 P0**,完整證據保留。
- 失敗證據未覆蓋:先前兩次回歸的 5 項與 9 項失敗全部保留於
  [`PCS-MVL-V2-U2-CANDIDATE-LOCK-01.md`](PCS-MVL-V2-U2-CANDIDATE-LOCK-01.md)。
  全部為硬性死線逾時,無數學斷言失敗。
- 環境:Darwin 25.6.0、Node v24.18.0、Python 3.14.7、**SymPy 1.14.0**、
  mpmath 1.3.0。暫存目錄於 20:36 被系統清空,worktree 與 venv 已重建;
  七個 commit 皆存於主 repo,版控未受影響。
- 十項已宣告限制載於存證第四節。`376/376` **不得**引用為完整證明驗證
  能力。`CAP-04` 維持 `NOT_ESTABLISHED`。

未推送、未部署、未安裝 Lean、未新增付費服務。下一階段 **U3 數學語意保真,
尚未授權**。


## 0.7.1 — 2026-12-20 · U2 收口:排除集合完整性與資源限制的如實陳述

Alvin 於 2026-12-20 授權 U2 最小收口修正。沒有新增能力,三項都是**讓回報
不能說謊**。

### 一個缺陷,出在報告而不在引擎

GPT 核對 `1/x + 1/(1−x) = 1/(x(1−x))` 的排除集合,指出數學上應為
`{0, 1}`,而驗收報告只寫了 `{0}`。重跑之後結論與他的假設相反:**引擎從頭
就有完整的兩筆**(左式 `{0}` 與 `{1}` 分開記錄,右式合併為 `{0,1}`)。
壓縮失真發生在報告 —— 我把 `excluded` 陣列的第一筆當成全部來排版。

修法不是改措辭,是加一個**壓縮不掉的欄位**:

| 欄位 | 語意 |
|---|---|
| `excluded[]` | **單一約束**的缺陷證據。永遠不是排除集合 |
| `excludedUnion` | 各筆的聯集 |
| `exclusionCompleteness` | `COMPLETE_FOR_RECORDED_CONSTRAINTS` / `PARTIAL_EVIDENCE_ONLY` / `NO_EXCLUSION_ESTABLISHED` / `NOTHING_EXCLUDED` |
| `exclusionNote` | 為什麼是這一級 |

只有在**沒有未決約束、聯集成功形成、每一筆都帶著集合**時才給
`COMPLETE_FOR_RECORDED_CONSTRAINTS`,而且那句話明寫「對本模組**已登錄的
約束**而言完整」—— 沒有登錄定義域規則的運算會落在 `unknown`,那正是第一個
條件擋掉的情形。缺一就是 `PARTIAL_EVIDENCE_ONLY`,並附上「缺陷已成立、
完整集合未成立,不得把 `excludedUnion` 當成定義域的補集」。

### 記憶體上限:接受現狀,但把缺口寫進欄位

RSS 每 250 ms 取樣屬於**監控後終止**,不是作業系統硬性上限,也不能保證
攔截兩次取樣之間的尖峰。這點本來只寫在註解裡;現在每一次執行的
`resources` 都帶著:

```
memoryEnforcement: "PARENT_RSS_SAMPLING_THEN_KILL"
memoryHardLimit: false
memorySpikeBetweenSamplesGuaranteedCaught: false
memorySampleIntervalMs: <實際生效的間隔,不是預設值>
wallClockScope: "TOTAL_PROCESS_INCLUDING_INTERPRETER_START_AND_IMPORT"
```

`peakRssBytes` 的說明改為「**取樣到的**最大值,不是達到過的最大值」。
取樣間隔由實際預算產生而非寫死 —— 呼叫端若改成兩秒一次,報告不得宣稱
一秒四次。

### 因果敘述更正

`execution_budget.py` 的 docstring 先前以「0.4 秒預算在 2.47 秒後回報了
正常判定」作為訊號被吞掉的證據。**撤回。**那 2.47 秒裡約一秒是直譯器啟動
與 `import sympy`,在計時器武裝之前,所以該數字與「預算正常、import 很慢」
相容,不足以支持因果。證據改為對照實驗:同一份模組只改基底類別,
`BaseException` 穿過 `except Exception`,`Exception` 被吞掉。

### 控制案例分類更正

先前回報的十三項控制案例中,`√x·√x = x` 兩列參與了程式修正(它們暴露了
`Eq` 建構子的塌縮)。依 GPT 裁示,**十三項全部改列開發回歸案例**,不再
稱為最終獨立驗收案例。凍結後的驗收改用 GPT 提供的 C01–C09 外部案例。

`CAP-04` 維持 `NOT_ESTABLISHED`。未推送、未部署、未安裝 Lean。
`f(x)` 被解析為 `f·x` 列為 **U3 P0**,本輪不碰。


## 0.7.0 — 2026-12-20 · U2 反例搜尋、受限符號求解與執行預算

Alvin 於 2026-12-20 授權 U2 本地實作。U1 讓後端對定義域誠實,但把每一個
`simplify` 決定不了的命題都留在 `UNDECIDED`,包括**一個精確點就能駁倒的**。
U2 是 `simplify` 放棄之後接手的那條鏈,以及阻止它永遠跑下去的界線。

### 判定鏈

1. **精確候選掃描** —— 重用既有 `find_witness`,**沒有第二套掃描器**。
   只擴充候選集:整數 −8..8,加上實數定義域的小有理數。整數獨掃對
   `x² ≥ x` 是瞎的 —— 每個整數都成立,反例在 `1/2`。全部精確,無浮點數。
   找到就**駁倒**;找不到**什麼都不成立**。這個不對稱是整個模組的骨架。
2. **受限符號求解** —— 只在掃描沉默、且問題在界線內時:單一自由變數、
   關係式、可轉成集合的宣告定義域。界線外回 `UNDECIDED` 並指名卡在哪一關。
3. **解集解讀** —— 否定命題解集為空要建立原命題,三個條件缺一不可:
   求解器適用、U1 已**建立**定義域、解集**完整**(任何位置出現
   `ConditionSet` 就是 solveset 把問題原樣丟回來,不是解)。
4. **驗證** —— 非空解集只是線索。從中取出精確點,代回**原始命題**,必須
   真的為假、必須在宣告定義域內、必須在該點有定義。**求解器提議,精確代入
   裁決。**走過求解器不會讓 U1 的定義域契約失效。

### 執行預算 —— 實測,不是照抄文件

darwin 2026-12-20 實際量測:

| 機制 | 結果 |
|---|---|
| `RLIMIT_AS` | **完全設不起來**(current limit exceeds maximum limit);256 MiB 上限下仍成功配置 512 MiB |
| `RLIMIT_DATA` | 同樣被拒 |
| `RLIMIT_CPU` | 設定不報錯,**然後永遠不觸發**:1 秒上限下跑滿 5 秒 CPU,沒有 SIGXCPU |
| `setitimer` | 要 0.5 s,0.50 s 觸發。可靠 |

所以**只有牆鐘在行程內可強制執行**,記憶體上限必須由父行程量測 RSS 並終止。
`sympy-runner.mjs` 承擔這一半,並回報是哪個機制動的手。被拒絕的限制回報為
**被拒絕**,絕不回報為生效中 —— 否則下一個讀者會相信一道不存在的牆。

> **更正 · 2026-12-24。** 上表是把一次量測說成了整個平台的行為。重新量測：
> macOS 26.6.1（arm64）在約 415 GiB 以下拒絕 `RLIMIT_AS`、`RLIMIT_DATA`，512 GiB 起接受並執行；
> Linux 在 1 GiB 就接受並執行；`RLIMIT_CPU` 設 1 秒，兩個平台都在約 1.0 秒觸發。
> 當時「永遠不觸發」的原始量測沒有保存，現在無法重現，原因不明。PCS 的程式從未使用 `RLIMIT_CPU`。
> 證據在 `cross-platform-01/raw/`，現況見 `PCS-MVL-V2-CROSS-PLATFORM-01.md`。

硬性後援比子行程自己的時鐘更晚落下,所以乾淨路徑優先;真的卡在 Python
層以下時才 SIGKILL。每條離開路徑都清掉計時器與取樣器,結果附上
`residualProcess`,那是**檢查過 pid** 的結果,不是宣稱。

### 一個會讓預算形同虛設的 bug

`BudgetExhausted` 原本繼承 `Exception`。分析程式到處是 `except Exception`
(一個約束求解失敗不該拖垮整個檢查),**第一個就把截止訊號吃掉了**,執行
繼續跑過自己的死線。

證據是**對照實驗**,不是計時。同一份模組、同一個 0.3 秒預算、同一個
`except Exception` 底下的確定性忙迴圈,只改這個類別的基底:

| 基底 | 結果 |
|---|---|
| `BaseException` | 穿過 `except Exception` → `BUDGET_EXHAUSTED`,附階段名 |
| `Exception` | **被 `except Exception` 吞掉** → 死線什麼都沒做 |

本檔先前版本曾以「0.4 秒預算在 2.47 秒後回報了一個正常判定」當作證據,
**那是錯的**:2.47 秒裡約一秒是直譯器啟動與 `import sympy`,發生在計時器
武裝**之前**,所以那個數字和「預算正常、只是 import 很慢」完全相容。它是
值得記錄的症狀,不是成因的證明。GPT 2026-12-20 裁示要求區分兩者,正確。

改為繼承 `BaseException` —— 和 `KeyboardInterrupt`、`SystemExit` 並列,
是「立刻停」這種訊號該在的位置,也是死線能撐過防禦性錯誤處理的唯一辦法。
有一條測試專門盯著它穿過 `except Exception`。

### 順帶補掉 U1 的一個已知限制

`Eq` 的建構子會把兩側相同的關係式摺成真值,`evaluate=False` 擋不住,U1
因此對 `1/(x−1) = 1/(x−1)` 在自然數上回 `DOMAIN_NOT_ESTABLISHED` ——
誠實,但對一個定義域再清楚不過的命題毫無用處。現在從**原始文字**切開兩側
分開解析(depth-0 逗號掃描,不確定就回 None,絕不猜)。

切開之後冒出同一類的第二個洞:**單側自己塌掉**。`f(x) − f(x)` 解析成 `0`,
結構連同其中的定義域要求一起消失,命題會被判為真。所以一個「文字裡提到了
自由變數、解析後卻沒有自由變數」的側,一律視為**遺失**而非乾淨。

### 回歸

MVL 213 項、幾何演化 139 項、PCS-GEF 19 項,**合計 371 項全過,0 失敗**。

`modules.test.mjs` 兩條測試的期望值更新了,**方向是變強不是放寬**:
`√(x²) = x` 在實數上原本斷言 `UNDECIDED`,現在斷言 `FALSE_WITH_WITNESS`
並要求附上反例點。兩條測試原本要保護的事(同一字串兩個定義域兩個答案、
較寬的那個不得被判為真;UNDECIDED 不等於不可判定)都原樣保留。

`CAP-04` 維持 `NOT_ESTABLISHED`。未推送、未部署、未安裝 Lean。

## 0.6.0 — 2026-12-20 · U1 原始定義域保存

Alvin 於 2026-12-20 授權 U1 本地實作。修掉一個假陽性,並且修的是產生它的
那個缺口,不是那一個案例。

**缺陷**:`main()` 直接拿 `sympy.simplify(expr)` 的結果下判定。`simplify`
回答的是它已經改寫過的那個式子。`(x**2-1)/(x-1)` 約分成 `x+1`,左式在
x = 1 未定義這件事跟著約掉,PCS 於是在實數上蓋章 `TRUE_ON_STATED_DOMAIN`。
從 `simplify` 到判定之間,沒有任何一步問過兩側在宣告定義域上是否有定義。

**新增** `domain_analysis.py`,在**化簡前的原始樹**上執行:

- D_valid = D_declared ∩ D_lhs ∩ D_rhs,四層分開記錄。
- 走訪原始 AST 收集每個運算的要求:除零、根號與分數次方、對數、反三角
  (asin/acos/atanh/acosh)、三角奇點(tan/sec/cot/csc/tanh/coth)。未登錄
  定義域規則的函數一律記為 unknown,不猜。
- 結構解析刻意使用**無假設符號**,宣告定義域只作為待交集的集合進入分析。
  帶上 `positive=True` 時 `sqrt(x**2)` 在建構階段就已經變成 `x`,偶次根的
  要求在任何人記錄它之前就消失了。`evaluate=False` 出於同一個理由。
- **`None` 不等於 `EmptySet`。**`is_empty` 回 None 一律落到
  `DOMAIN_NOT_ESTABLISHED`,絕不當成「沒有排除點」。
- 無限排除集有裁定,不是聳肩:`tan` 的奇點是 ImageSet 的 Union,它與實數
  交集的 `is_empty` 是 None;改問子集關係就能定案。

**三個新狀態**(GPT 2026-12-20 裁定):

| 狀態 | 語意 |
|---|---|
| `UNDEFINED_IN_STATED_DOMAIN` | 已**證實**宣告定義域內存在未定義點 |
| `DOMAIN_NOT_ESTABLISHED` | 尚無法確定定義域完整性 —— 不是缺陷,也不是清白 |
| `BUDGET_EXHAUSTED` | 僅宣告名稱;實際資源控制屬於 U2,本輪不碰 |

判定順序:`FALSE_WITH_WITNESS` > 已證實缺陷 > `TRUE_ON_STATED_DOMAIN` /
`DOMAIN_NOT_ESTABLISHED` > `UNDECIDED`。已證實的缺陷不等 `simplify` 完成
才成立,所以它蓋過 `UNDECIDED`;但不蓋過 `FALSE`,被駁倒是更強的結論。

**Witness 路徑**:宣告定義域內的未定義點回傳 `UNDEFINED_IN_STATED_DOMAIN`,
以結構方式判斷(substituted tree 裡的 `nan` / `zoo`),不形成浮點數、不用
`nan` 的普通數值比較代替。精確 witness 檢查未更動。

子模組以絕對路徑載入(`spec_from_file_location`),不碰 `sys.path` ——
`-I` 把腳本目錄擋在外面,正是為了讓論文旁邊放的假 `sympy.py` 進不來。

測試 196 項全過(既有 184 + 新增 12)。未推送、未部署、未安裝 Lean。
`CAP-04` 維持 `NOT_ESTABLISHED`:U1 修的是一個缺口,不是一項能力。

## 0.5.0 — 2026-12-18 · PCS-RH-001 材料發布（CC BY 4.0）

Alvin 於 2026-12-18 授權 CC BY 4.0。三個 PCS 自有的原始 JSON 連同重現結果
進入 repo，收在 `experiments/PCS-RH-001/`：

```
experiments/PCS-RH-001/
  original/      三個原始 JSON，原始位元組，未重新格式化
  reproduction/  reproduction-results.json（由 reproductions/ 移入）
  manifest.json  引擎版本、參數、捨入模式、雜湊、警告、狀態
  SHA256SUMS     所有檔案的校驗和
  LICENSE        CC BY 4.0，並寫明它**不**涵蓋什麼
  README.md      怎麼重跑、重跑出什麼、那不代表什麼
```

### 授權的邊界

`LICENSE` 把排除項寫在正文而不是附註：

1. **arXiv:2611.38136v2（Baiying Liu）不在授權範圍內，也不在這個目錄裡。**
   `PCS-RH-001-5D.json` 只記了 `source.url` 與 `source.section = 2.1`，
   以及那個構造選出的有限整數清單。整數是算術事實，不是表達；
   它們所實例化的構造是作者的。
2. **授權不是保證**。RH、GRH、Proposition 47.1 三項均記為
   `NOT_ESTABLISHED`。允許複製這些檔案，不等於宣稱它們建立了任何事。

### 新增測試（+7，共 88）

`experiment-materials.test.mjs` 守住發布物本身：

- 三個原始檔的 SHA-256 必須等於 GPT 轉交前宣告的值（硬編碼在測試裡）
- `SHA256SUMS` 與 `manifest.json` 的雜湊必須跟實際檔案一致，且不得漏列
- manifest 必須留著 RH / GRH / Proposition 47.1 = `NOT_ESTABLISHED`
  與 `precisionCrossCheckIndependence: PARTIAL`
- LICENSE 必須點名排除那篇論文
- 原始檔裡不得出現 LaTeX（`\begin{`、`\cite{`…）—— 漏出論文文本的暗號
- README 必須寫著怎麼重跑與怎麼校驗雜湊

`reproduce-rh001.test.mjs` 的「材料在就跑」跳過條件拿掉了：材料已在 repo，
現在每次都真的重跑並比對紀錄。

### 狀態

MVL 88/88、geometric-evolution 139/139、pcs-gef 19/19。未推送。
正式推送與公開發布仍待 Alvin 獨立授權。

## 0.4.0 — 2026-12-18 · PCS-RH-001 原始材料重現

### 材料完整性

三份原始 JSON 由 Alvin 從 GPT 的對話下載,解壓到獨立空目錄後逐檔算雜湊,
**三個全部與 GPT 宣告的 SHA-256 逐位元相符**,大小也相符(3,295 / 1,627 / 1,543 bytes)。
`SOURCE_HOLD` 解除。原始檔不覆寫、不修改。

### 重現結果(`reproduce-rh001.mjs`,用既有引擎,沒有寫第二套)

| 項目 | 原始 | 重現 |
|---|---|---|
| engineStatus | COMPLETE | COMPLETE |
| samples | 99 | 99 |
| invalidSamples | 0 | 0 |
| precision | 50 位 | 50 位 |
| 診斷範圍 | 20,000–1,000,000 | 同 |
| 四列 ΔR | —— | **逐位元完全相同(53 位全中)** |
| 兩條路線差 | 0 | 0 |
| 控制實驗三點 | 0 / 0.1616 / 0 | **完全相同** |
| DISCONTINUITY_NOT_RESOLVED | 有 | 有 |
| 對 70 位最大差 | 3.41032658064261825668e-53 | **3.41032658064261825668e-53**(21 位全中,在 x=960000) |

### 一個要講清楚的刻度

5D 檔的 Y 座標內建 `1000*(...)`,而 results 檔記的是 ΔR 本身 ——
5D 檔自己的 limitations 寫「Y=1000*(R(x)-R(20000))」。
所以除以 1000 是**讀它宣告的約定,不是為了對上結果調參數**。
記錄裡寫了 `declaredYScale`、出處原句與這段說明,測試會檢查這三樣都在。

### 這次重現不建立什麼

- 不建立 Proposition 47.1、RH 或 GRH 成立。這裡一個字都沒碰到它們。
- 不建立原始計算正確。同一個引擎跑兩次一致是**可重現,不是正確**。
- 70 位交叉核對標 `independence: PARTIAL` —— 兩次用同一個引擎、同一個
  decimal.js,只差精度。那量的是精度敏感度,不是演算法獨立性。
- 控制多項式的偏心零點不反駁 RH/GRH,也不反駁那篇論文。

測試 81 項全過。

---

## 0.3.0 — 2026-12-18 · GPT 的兩條數學更正

### 一、secant 步長只是診斷,不是誤差界

GPT:「下一步 secant 步長很小,不代表真實零點一定落在該誤差範圍內。」對。
兩次精度通道用的是同一份程式碼與同一個無界診斷,所以「兩次都一樣」是跟自己一致。

- `UNCERTAINTY_KINDS` —— `NUMERICAL_UNCERTAINTY_ESTIMATE`(收斂診斷)與
  `CERTIFIED_ROOT_ENCLOSURE`(有數學依據的包圍區域)分開,各自寫明
  `establishes` / `doesNotEstablish`。搜尋產出的每一個零點都帶前者的標籤。
- `CONFIRMED_COUNTEREXAMPLE` 現在需要 `certification`。沒有認證,
  **不論數字多乾淨,天花板就是 `CANDIDATE_COUNTEREXAMPLE`**。
  認證必須帶 `kind`、一個不依賴數值門檻的 `certifies(zero)`,
  以及一段寫出數學依據的 `justification` —— 三者缺一即 `INVALID_CERTIFICATION`。
- 控制實驗用 `EXACT_ALGEBRAIC`:手寫線性因式的根是字面值,實部不必量。
  zeta 與 Dirichlet L 沒有這種根 —— 這正是真實反例無法用這條路認證的原因。
  測試同時斷言:拿掉認證,同一組數字只到 CANDIDATE。

### 二、ζ(3) 與 ζ(1/2) 不是閉式驗證

GPT:「ζ(3) 與 ζ(1/2) 的高精度參考值核對不宜稱為閉式驗證。」對 ——
這兩個數沒有已知閉式,我比的是別人發表的十進位展開。

- `reference-values.mjs` —— `CLOSED_FORM` / `DECIMAL_EXPANSION` / `ZERO_LOCATION`
  三類分開。`CLOSED_FORM` 沒寫 `identity` 就拒絕(沒有閉式的東西填不進來),
  `DECIMAL_EXPANSION` 沒寫 `provenance` 也拒絕,兩者同時出現算衝突。
- `tally()` 的 `combinedTotal` 永遠是 `null`:三種證據加總會蓋掉它們的差別。

### 三、PCS-RH-001 材料檔

GPT 已從檔案庫取回三份原始 JSON 並給出 SHA-256,由 Alvin 轉交。
在原始位元組到手並核對雜湊之前,材料維持 `SOURCE_HOLD`。
**取得材料不等於數值已重現** —— 重現要用既有引擎重跑,另存
`reproduction-results`,不覆寫原始 `engine-results`。

測試 75 項全過。既有引擎 139/139 不動。

---

## 0.2.0 — 2026-12-18 · 論文來源與結構層

### 新增

- `build-paper-manifest.mjs` —— LaTeX 結構解析器。找出命題環境與其緊接的證明,
  建依賴圖,輸出 manifest。**不記錄論文本文**:每個命題物件的 `latex` 欄位寫的是
  `[withheld: N characters at line L]`,測試會檢查這件事。
- `papers/arxiv-2611.38136v2.manifest.json` —— arXiv:2611.38136v2 的結構清冊。
  雜湊、結構普查、依賴圖審計、八條 `parserLimitations`、25 條無緊接證明的命題清單。
- `build-paper-manifest.test.mjs` —— 7 項測試(合計 70)。

### 關於 manifest 裡的數字

`unrootedChains = 120`、`derivationBreaks = 65`、`unverifiedLemmas = 80`
**不是對這篇論文的指控**,是解析器與未執行狀態的產物。
這篇論文沒有任何 `definition` / `axiom` / `assumption` 環境,定義寫在散文裡,
所以圖裡沒有自立根節點。`parserLimitations` 把八條都寫在 manifest 本體裡,
任何引用這些數字的人都會先讀到它們。

### 論文本文的處置

TeX 原始檔下載到 scratchpad 的獨立空目錄,**不進 repo**。
`PCS_OBSERVATORY/` 是公開 serve 的,arXiv 的 nonexclusive-distrib 1.0
是給 arXiv 散布的權利,沒有給 PCS 轉發權。

---

## 0.1.0 — 2026-12-18 · PHASE 01 audit, PHASE 02/03 core

分支 `feature/pcs-mvl-01`,自 `origin/main` `cf885509` 開出。

### Added
- `PHASE-01-ARCHITECTURE-AUDIT.md` — 既有能力實測盤點、八項缺口、三個設計裁決。
- `complex.mjs` — 複數算術,建在既有 `createContext()` 的 Decimal 之上;
  20 位保護位數;分支選擇明文宣告。
- `special-functions.mjs` — 精確 Bernoulli 數(BigInt 有理數)、Spouge Γ、
  Euler–Maclaurin ψ 與 Hurwitz ζ、Borwein η、Riemann ζ(兩條獨立路線 + 函數方程)。
- `dirichlet.mjs` — (Z/qZ)* 分解與離散對數表、全部 φ(q) 個特徵(精確單位根指數)、
  導手與宇稱、Hurwitz 分解法的 Dirichlet L 函數、s=1 的 digamma 閉式。
- `verification-status.mjs` — 4 個執行狀態、12 個驗證狀態、每個狀態的
  「不代表什麼」、禁止綜合分數。
- `paper-registry.mjs` — 論文來源紀錄、SHA-256、原件不可覆寫、
  AI 擷取強制 `EXTRACTION_HOLD`、內嵌指令掃描(只回報)。
- `dependency-graph.mjs` — 11 節點型別、7 關係型別、循環 / 未定義變數 /
  缺失前提 / 未驗證引理 / 推導斷點 / 無根鏈 六種檢查、署名保護。
- `verification-engine.mjs` — 批次、參數掃描、同意位數、精度收斂、
  獨立交叉核對、六種誤差來源分類。
- `counterexample.mjs` — 區域零點搜尋(非單線)、不確定度估計、四種結論。
- `README.md`、`PCS-RH-001-STATUS.md`、`CHANGELOG.md`。
- 63 項新測試,全部通過。

### Changed
- 無。既有檔案一個都沒有修改。

### Not done
- PDF / LaTeX 解析器、SymPy、Lean、頁面 UI、報告產生器、PCS-RH-001 端對端驗收。
  理由與阻斷點見 `README.md` 與 `PCS-RH-001-STATUS.md`。

### Regression
```
geometric-evolution   139 pass / 0 fail   (未改動,與開分支前相同)
pcs-gef                19 pass / 0 fail   (未改動)
mathematical-verification  63 pass / 0 fail   (新增)
```

### Deployment
未部署。不在任何閉包、不在 `frozen-assets.json`、不在 `deploy-cache-tokens.json`、
沒有任何既有頁面連入。回滾 = 刪除該目錄或 revert 本分支。

## 2026-12-22 · U4 contract integrity (D-U4-01 … D-U4-05)

H01-H13, GPT's external acceptance of the phase-1 contract, returned 8 of 13.
The five defects were all in `source-contract.mjs`, and they had a shape: the
rules were written in the producer and nothing was required of the consumer.

- **D-U4-01** `buildReport` and `attributeResult` accepted a finished
  attribution verdict, so the way past every rule in the module was to not
  call the module - including overwriting `analysisCapability` to claim PCS
  reads quantifiers. Both now take the primary records and compute the verdict
  themselves; a finished verdict is refused with `VERDICT_NOT_ACCEPTED`.
  `TRUST_BOUNDARY` says in the module what this does and does not buy.
- **D-U4-02** the source hash was presence-checked, never compared. It is now
  recomputed from the content in hand, and when no content is supplied the
  result is `NOT_PERFORMED` rather than a pass.
- **D-U4-03** nothing bound a layer to the one below it. `addExtraction` now
  stamps the source id, version and hash from the record, the gate checks
  them, requires a locator, and checks that the transcription is of the
  extraction in hand.
- **D-U4-04** review evidence bound to an id and a reviewer's name, not to the
  text reviewed. A transcription now hashes both representations, the review
  must name both hashes, and a swap loses the establishment. `HASH_RULE`
  states the rule: SHA-256 over the exact bytes, no normalisation, because any
  normalisation able to equate two spellings of a formula is a judgement about
  mathematical meaning that PCS cannot make.
- **D-U4-05** `reviewScope` was a sentence nothing read. Reviewers now also
  mark six aspects, a partial review is never promoted to the whole statement,
  and the sentence is kept for human readers only.
- **P1-A** reports name the evidence: its kind, who recorded it, the method,
  the coverage, and what PCS did not do. A human review is never described as
  PCS having independently confirmed anything.
- **P1-B** `publishableRecord()` is a whitelist view: the document, excerpts,
  formula bodies and transcription text are withheld unless redistribution is
  ESTABLISHED, and hashes go in their place.

H01-H13 now 13/13. 69 historical control cases byte-identical. U1-U3 frozen
engines untouched. CAP-04 still NOT_ESTABLISHED: nothing here reads a
quantifier.

## 2026-12-22 · U4 execution and semantic binding (D-U4-06, D-U4-07)

J01–J08 returned 5 of 8 against `f97ea762`. J02 is the case worth keeping:
`x**2 >= x` is TRUE over the integers and FALSE over the reals, both engine
verdicts were correct, and the integer-domain result was attributed to a claim
whose reviewed domain is REAL. The mathematics was right and the attribution
was wrong.

- **D-U4-07 — the semantic snapshot.** `semanticRecord` now gains
  `snapshotHash`, and a review must name it (`reviewedSemanticsHash`) or it
  establishes nothing. `eligibility` recomputes the snapshot and compares.
  The serialisation sorts object keys and **preserves array order**, because
  `forall x, exists y` and `exists y, forall x` are different statements and a
  sorted quantifier list would hash them alike. Absent, null, empty-list and
  NOT_ESTABLISHED are four distinct tokens. Two fields were added to cover the
  ruling: `initialConditions` and `applicabilityLimits`.
- **D-U4-06 — the execution record.** New `execution-record.mjs`. The frozen
  engine does not carry the expression it ran on, and is not modified: the
  wrapper that hands the input over records it, before the call, and hashes
  the input and the raw result after. A record carries the transcription and
  semantic-snapshot hashes it was run under. `wasExecutedHere` is an
  in-process identity check and is documented as neither attestation nor
  sandbox.
- **D-U4-06 — derived report status.** `FALSE_WITH_WITNESS` →
  `CONFIRMED_COUNTEREXAMPLE` was the caller's translation. `reportStatusFor`
  does it from the engine result and the engine's own witness certification;
  an uncertified witness is a CANDIDATE. A caller-supplied status that
  disagrees is refused with `ITEM_STATUS_NOT_DERIVED` rather than corrected.
- **D-U4-06 — attribution of results.** `buildReport` checks every item's
  execution against the contract and names what was executed in both the JSON
  and the Markdown table. `attributeResult` requires that the result being
  annotated IS the executed one. An item with no execution record cannot be
  attributed at all.
- A contract with no execution offered is NOT a failed contract — it is a
  claim that has not been computed yet. The execution layer is counted only
  when an execution is offered, and the requirement falls where results
  appear. Exploratory computation stays free.
- `source-contract.mjs` cannot import the engine without a cycle, so
  `execution-record.mjs` registers its verifier on load. With no verifier
  registered an offered execution is UNVERIFIABLE — it fails closed.

J01–J08 now 8/8. CAP-04 still NOT_ESTABLISHED: nothing here reads a
quantifier.
