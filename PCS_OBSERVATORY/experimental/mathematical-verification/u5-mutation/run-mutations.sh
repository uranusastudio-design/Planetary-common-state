#!/bin/zsh
# Four mutation classes. Each mutation must make a test FAIL. A mutation that
# leaves the suite green means nothing was testing that line.
SRC=/private/tmp/claude-501/s/144978169953/scratchpad/mvl/PCS_OBSERVATORY/experimental/mathematical-verification
W=/private/tmp/claude-501/s/144978169953/scratchpad/mut
PY=/private/tmp/claude-501/s/144978169953/scratchpad/mvl-venv/bin/python

run_mutation() {
  local label="$1" file="$2" old="$3" new="$4"
  rm -rf "$W"; mkdir -p "$W"; cp -R "$SRC"/* "$W"/ 2>/dev/null
  python3 - "$W/$file" "$old" "$new" <<'PY'
import io,sys
p,old,new = sys.argv[1], sys.argv[2], sys.argv[3]
s = io.open(p, encoding='utf-8').read()
if s.count(old) != 1:
    print(f"ANCHOR_NOT_UNIQUE:{s.count(old)}"); sys.exit(9)
io.open(p,'w',encoding='utf-8').write(s.replace(old,new))
PY
  if [ $? -ne 0 ]; then echo "SKIP $label — anchor not unique"; return; fi
  if (cd "$W" && MVL_PYTHON=$PY node --test proof-step.test.mjs >/tmp/mut.out 2>&1); then
    echo "SURVIVED  $label — the suite stayed green; nothing tests this"
  else
    local n=$(grep -cE "^✖ " /tmp/mut.out)
    local first=$(grep -E "^✖ " /tmp/mut.out | head -1 | sed 's/^✖ //; s/ ([0-9].*//')
    echo "caught    $label — $n failing: $first"
  fi
}

echo "=== 1. the discharge predicate ==="
run_mutation "discharge passes even with reasons" proof-dependency.mjs \
  "discharge: reasons.length === 0 ? DISCHARGE.DISCHARGED_BY_COMPUTATION : DISCHARGE.OUTSTANDING," \
  "discharge: DISCHARGE.DISCHARGED_BY_COMPUTATION,"
run_mutation "a missing verifier no longer fails closed" proof-dependency.mjs \
  "      reasons.push('NO_EXECUTION_VERIFIER_AVAILABLE');" \
  "      /* mutated: silence */;"
run_mutation "a caller-supplied verdict is accepted" proof-dependency.mjs \
  "    fail('DISCHARGE_VERDICT_NOT_ACCEPTED'," \
  "    if (false) fail('DISCHARGE_VERDICT_NOT_ACCEPTED',"

echo "=== 2. the scope comparison ==="
run_mutation "a finite sample covers a universal" proof-dependency.mjs \
  "  FINITE_SAMPLE: new Set(['FINITE_SAMPLE', 'SINGLE_POINT'])," \
  "  FINITE_SAMPLE: new Set(['FINITE_SAMPLE', 'SINGLE_POINT', 'UNIVERSAL']),"
run_mutation "NOT_ESTABLISHED read as COVERED" proof-dependency.mjs \
  "      coverage: COVERAGE.NOT_ESTABLISHED," \
  "      coverage: COVERAGE.COVERED,"
run_mutation "an unreviewed scope mark is usable" proof-dependency.mjs \
  "  if (!mark.reviewedOn) reasons.push('NO_REVIEW_DATE');" \
  "  /* mutated: no review date needed */;"

echo "=== 3. the non-vacuity guard ==="
run_mutation "an unrecognised rule generates nothing" proof-step.mjs \
  "      out.push(obligation(OBLIGATION.RULE_NOT_RECOGNISED, { note: \`rule as given: \${String(rule)}\` }));" \
  "      break;"
run_mutation "an empty obligation set is allowed" proof-step.mjs \
  "    fail('EMPTY_OBLIGATION_SET'," \
  "    if (false) fail('EMPTY_OBLIGATION_SET',"
run_mutation "a caller may supply obligations" proof-step.mjs \
  "    fail('OBLIGATIONS_NOT_ACCEPTED'," \
  "    if (false) fail('OBLIGATIONS_NOT_ACCEPTED',"
run_mutation "completeness obligation only when hypotheses exist" proof-step.mjs \
  "      out.push(obligation(OBLIGATION.HYPOTHESIS_COMPLETENESS, {" \
  "      if (hypotheses.length > 0) out.push(obligation(OBLIGATION.HYPOTHESIS_COMPLETENESS, {"

echo "=== 4. the connective whitelist ==="
run_mutation "scan only the outermost node" expression-guard.mjs \
  "  const names = scanNames(text);
  for (const n of names) {
    if (KNOWN_CONNECTIVES.includes(n)) reasons.push(\`CONNECTIVE_\${n}\`);
  }" \
  "  const names = scanNames(text);
  if (KNOWN_CONNECTIVES.includes(names[0])) reasons.push(\`CONNECTIVE_\${names[0]}\`);"
run_mutation "boolean operators no longer refused" expression-guard.mjs \
  "    if (pattern.test(text)) reasons.push(\`BOOLEAN_OPERATOR_\${name}\`);" \
  "    if (false) reasons.push(\`BOOLEAN_OPERATOR_\${name}\`);"
run_mutation "unbalanced brackets admitted" expression-guard.mjs \
  "    reasons.push('BRACKETS_UNBALANCED');" \
  "    reasons.push('BRACKETS_UNBALANCED'); return refuse(GUARD.ADMITTED);"
run_mutation "an undeclared name is admitted" expression-guard.mjs \
  "    return refuse(GUARD.REFUSED_UNRECOGNISED, { unrecognisedNames: Object.freeze(unrecognised) });" \
  "    /* mutated: admit it */;"
