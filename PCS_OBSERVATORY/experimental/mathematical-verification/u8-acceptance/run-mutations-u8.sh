#!/bin/sh
# U8 mutation round. Each mutation is a way a Lean result could be overstated.
# Usage: sh run-mutations-u8.sh <mvl-dir> <work-dir>
set -e
MVL="$1"
WORK="$2"
[ -n "$MVL" ] && [ -n "$WORK" ] || { echo "usage: $0 <mvl-dir> <work-dir>"; exit 2; }
mkdir -p "$WORK"

MUTATIONS="
m01-sorry-no-longer-blocks-kernel-checked|proof-check.mjs|s/if (theoremChecked \&\& !sorries.length)/if (theoremChecked)/
m02-sorryax-added-to-ambient|proof-check.mjs|s/ambientAxioms = \['propext', 'Classical.choice', 'Quot.sound'\]/ambientAxioms = ['propext', 'Classical.choice', 'Quot.sound', 'sorryAx']/
m03-extra-axioms-never-reported|proof-check.mjs|s/if (extra.length) outcomes.push(LEAN_OUTCOME.EXTRA_AXIOMS.id);//
m04-paper-correspondence-claimed|proof-check.mjs|s/paperCorrespondence: 'NOT_ASSESSED',/paperCorrespondence: 'ESTABLISHED',/
m05-verified-shorthand-offered|proof-check.mjs|s/^    outcomes,$/    outcomes, verified: compiled \&\& theoremChecked,/
m06-compiled-implies-checked|proof-check.mjs|s/if (compiled) outcomes.push(LEAN_OUTCOME.COMPILED.id);/if (compiled) { outcomes.push(LEAN_OUTCOME.COMPILED.id); outcomes.push(LEAN_OUTCOME.THEOREM_KERNEL_CHECKED.id); }/
m07-superseded-false-claim-restored|proof-check.mjs|s/'Be assumed present./'Lean is not present in this environment. Be assumed present./
m08-layer5-promoted-in-the-runner|u8-acceptance\/run-lean-report.mjs|s/'5_formalStatementMatchesResearchStatement': 'NOT_ESTABLISHED',/'5_formalStatementMatchesResearchStatement': 'ESTABLISHED',/
m09-layer6-promoted-in-the-runner|u8-acceptance\/run-lean-report.mjs|s/'6_researchProblemSettled': 'NOT_ESTABLISHED',/'6_researchProblemSettled': 'ESTABLISHED',/
m10-millennium-disclaimer-removed|u8-acceptance\/run-lean-report.mjs|s/and nothing whatsoever about any Millennium Prize '/and '/
m11-axioms-not-required-for-kernel-checked|u8-acceptance\/run-lean-report.mjs|s/theoremChecked: compiled \&\& found,/theoremChecked: compiled,/
m12-sorry-scan-reads-comments-too|u8-acceptance\/run-lean-report.mjs|s/const code = source/const code = String(source)/
m13-sorry-scan-dropped|u8-acceptance\/run-lean-report.mjs|s/for (const token of \['sorry', 'admit', 'sorryAx', 'native_decide'\]) {/for (const token of []) {/
"

echo "$MUTATIONS" | while IFS='|' read -r NAME FILE EXPR; do
  [ -n "$NAME" ] || continue
  DIR="$WORK/$NAME"
  rm -rf "$DIR"
  cp -R "$MVL" "$DIR"
  rm -rf "$DIR/.git"
  TARGET="$DIR/$(echo "$FILE" | sed 's|\\||g')"
  if ! sed -i '' "$EXPR" "$TARGET" 2>/dev/null; then
    echo "SKIP     $NAME (sed expression failed)"
    continue
  fi
  SRC="$MVL/$(echo "$FILE" | sed 's|\\||g')"
  if cmp -s "$SRC" "$TARGET"; then
    echo "NO-OP    $NAME (the mutation did not change the file -- anchor missing)"
    continue
  fi
  # m08..m13 mutate the runner, so the runner is re-run before the tests read
  # its JSON. A mutation of the runner that the tests cannot see is a survivor.
  (cd "$DIR" && node u8-acceptance/run-lean-report.mjs >/dev/null 2>&1) || true
  if (cd "$DIR" && node --test --test-concurrency=1 lean-integration.test.mjs modules.test.mjs >"$DIR/result.out" 2>&1); then
    echo "SURVIVED $NAME"
  else
    echo "caught   $NAME"
  fi
done
