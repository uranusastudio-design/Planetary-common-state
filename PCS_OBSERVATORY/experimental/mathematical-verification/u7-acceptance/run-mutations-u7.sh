#!/bin/sh
# U7 mutation round. Each mutation reinstates a specific way the audit could be
# fooled, or a specific over-reach, and the suite must catch it. A mutation the
# suite does not catch is reported as a survivor, not quietly dropped.
#
# Usage: sh run-mutations-u7.sh <mvl-dir> <work-dir>
# The work dir gets one copy of the tree per mutation; nothing is mutated in
# place, so a crashed run cannot leave a mutated engine behind.
set -e
MVL="$1"
WORK="$2"
[ -n "$MVL" ] && [ -n "$WORK" ] || { echo "usage: $0 <mvl-dir> <work-dir>"; exit 2; }
mkdir -p "$WORK"

# name | file | sed expression
# Each is a single substitution so the diff is one line and legible.
MUTATIONS="
m01-granted-self-standing-removed|dependency-graph.mjs|s/'DEFINITION', 'AXIOM', 'ASSUMPTION_GRANTED'/'DEFINITION', 'AXIOM'/
m02-unclassified-made-self-standing|dependency-graph.mjs|s/'DEFINITION', 'AXIOM', 'ASSUMPTION_GRANTED'/'DEFINITION', 'AXIOM', 'ASSUMPTION_GRANTED', 'ASSUMPTION_UNCLASSIFIED'/
m03-load-bearing-made-self-standing|dependency-graph.mjs|s/'DEFINITION', 'AXIOM', 'ASSUMPTION_GRANTED'/'DEFINITION', 'AXIOM', 'ASSUMPTION_GRANTED', 'ASSUMPTION_LOAD_BEARING'/
m04-deprecated-maps-to-granted|dependency-graph.mjs|s/ASSUMPTION: 'ASSUMPTION_UNCLASSIFIED'/ASSUMPTION: 'ASSUMPTION_GRANTED'/
m05-citation-self-standing-again|dependency-graph.mjs|s/? externalReferenceIsDischarged(node)/? true/
m06-empty-hypotheses-count-as-discharged|dependency-graph.mjs|s/if (!node.hypotheses.length) return false;/if (!node.hypotheses.length) return true;/
m07-caller-discharged-flag-trusted|dependency-graph.mjs|s/const kind = discharge.kind ?? HYPOTHESIS_DISCHARGE.OUTSTANDING;/const kind = discharge.kind ?? (hypothesis?.discharged ? HYPOTHESIS_DISCHARGE.DISCHARGED_BY_REVIEWER : HYPOTHESIS_DISCHARGE.OUTSTANDING);/
m08-tool-accepted-as-reviewer|dependency-graph.mjs|s/|| NOT_A_REVIEWER.test(reviewer.trim())//
m09-review-date-not-required|dependency-graph.mjs|s/if (!reviewedOn) {/if (false) {/
m10-discharging-node-status-ignored|dependency-graph.mjs|s/if (!ESTABLISHED_STATUSES.includes(by.verificationStatus) \&\& !SELF_STANDING.includes(by.type)) {/if (false) {/
m11-widening-excluded-from-clean|dependency-graph.mjs|s/\&\& report.hypothesesUnchecked.length === 0 \&\& report.scopeWidening.length === 0;/;/
m12-unread-scope-treated-as-universal|scope-reading.mjs|s/kind: SCOPE_KIND.NOT_ESTABLISHED.id, bound: null, quantifier: 'UNIVERSAL_PHRASE',/kind: SCOPE_KIND.UNIVERSAL.id, bound: null, quantifier: 'UNIVERSAL_PHRASE',/
m13-bound-need-not-bind-the-variable|scope-reading.mjs|/=== variable)/s/.*/    .filter(() => true)/
m14-mathbb-branch-unreachable-again|scope-reading.mjs|/NRZQC/s|.*|  /\\bmathbb\\s*\\{\\s*[NRZQC]\\s*\\}/,|
m15-single-point-covers-universal|scope-reading.mjs|s/if (p === SCOPE_KIND.SINGLE_POINT.id \&\& c !== SCOPE_KIND.SINGLE_POINT.id) {/if (false) {/
m16-not-established-reported-as-covered|scope-reading.mjs|s/support: SCOPE_SUPPORT.SCOPE_NOT_ESTABLISHED,\$/support: SCOPE_SUPPORT.COVERED,/
"

CAUGHT=0
SURVIVED=0
SURVIVORS=""

echo "$MUTATIONS" | while IFS='|' read -r NAME FILE EXPR; do
  [ -n "$NAME" ] || continue
  DIR="$WORK/$NAME"
  rm -rf "$DIR"
  cp -R "$MVL" "$DIR"
  rm -rf "$DIR/.git"
  if ! sed -i '' "$EXPR" "$DIR/$FILE" 2>/dev/null; then
    echo "SKIP     $NAME (sed expression failed)"
    continue
  fi
  if cmp -s "$MVL/$FILE" "$DIR/$FILE"; then
    echo "NO-OP    $NAME (the mutation did not change the file -- anchor missing)"
    continue
  fi
  if (cd "$DIR" && node --test --test-concurrency=1 load-bearing.test.mjs registry-and-graph.test.mjs >"$DIR/result.out" 2>&1); then
    echo "SURVIVED $NAME"
  else
    echo "caught   $NAME"
  fi
done
