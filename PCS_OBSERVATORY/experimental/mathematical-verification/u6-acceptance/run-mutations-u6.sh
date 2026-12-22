#!/bin/zsh
# U6 mutations. Each breaks one rule the module exists to enforce.
SRC=/private/tmp/claude-501/s/144978169953/scratchpad/mvl/PCS_OBSERVATORY/experimental/mathematical-verification
W=/private/tmp/claude-501/s/144978169953/scratchpad/mut6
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
  if [ $? -ne 0 ]; then echo "SKIP     $label — anchor not unique"; return; fi
  if (cd "$W" && MVL_PYTHON=$PY node --test --test-concurrency=1 search-index-set.test.mjs >/tmp/mut6.out 2>&1); then
    echo "SURVIVED $label — the suite stayed green; nothing tests this"
  else
    local n=$(grep -c '^✖' /tmp/mut6.out)
    local first=$(grep -m1 '^✖' /tmp/mut6.out | sed 's/^✖ //; s/ ([0-9.]*ms)$//')
    echo "caught   $label — $n failing: $first"
  fi
}

echo "=== 1. the promotion rule ==="
run_mutation "a caller's own 'EXACT' promotes without checked evidence" \
  search-index-set.mjs "(f) => (f.evaluation === 'EXACT' && f.witness.verified) || f.certified," \
  "(f) => f.evaluation === 'EXACT' || f.certified,"
run_mutation "a numerical failure promotes" \
  search-index-set.mjs "(f) => (f.evaluation === 'EXACT' && f.witness.verified) || f.certified," \
  "() => true,"

echo "=== 2. the evidence check ==="
run_mutation "the factors are not multiplied out" \
  search-index-set.mjs "if (product !== value) {" "if (false) {"
run_mutation "a factor of 1 is accepted" \
  search-index-set.mjs "if (factors.some((f) => f <= 1n)) {" "if (false) {"
run_mutation "unknown evidence kinds are accepted" \
  search-index-set.mjs "if (!EXACT_WITNESS_KINDS[kind]) {" "if (false) {"
run_mutation "rational sides are compared by division, not cross-multiplication" \
  search-index-set.mjs "if (ln * rd === rn * ld) {" "if (Number(ln)/Number(ld) === Number(rn)/Number(rd)) {"

echo "=== 3. the bounds that must travel with a negative result ==="
run_mutation "a finite search with no failure claims the claim is true" \
  search-index-set.mjs "      outcome: OUTCOMES.NO_COUNTEREXAMPLE_FOUND," \
  "      outcome: OUTCOMES.NO_COUNTEREXAMPLE_FOUND, establishes: 'that the claim holds',"
run_mutation "the bounds are dropped from the negative result" \
  search-index-set.mjs "      reason: \`No point of the declared set failed the claim. \${bounds.covers}\`," \
  "      reason: 'No point of the declared set failed the claim.',"

echo "=== 4. undecided points ==="
run_mutation "a point the predicate could not decide counts as a pass" \
  search-index-set.mjs "  if (undecided.length && !failures.length) {" "  if (false) {"
run_mutation "a predicate that throws counts as a pass" \
  search-index-set.mjs "      collected.undecided.push(thrownBy(asked, error));
      continue;
    }
    if (recordAnswer(collected, asked, answer, certification) && stopAtFirst) break;
  }
  return classifyIndexSearch({ claim, bounds, certification, ...collected });
}

/**
 * The same search with an asynchronous predicate" \
  "      continue;
    }
    if (recordAnswer(collected, asked, answer, certification) && stopAtFirst) break;
  }
  return classifyIndexSearch({ claim, bounds, certification, ...collected });
}

/**
 * The same search with an asynchronous predicate"

echo "=== 5. the set itself ==="
run_mutation "an oversized set is silently truncated" \
  search-index-set.mjs "    if (points.length >= limit) {" "    if (false) {"
run_mutation "an empty range reports finding nothing instead of being refused" \
  search-index-set.mjs "    if (step > 0n && to < from) fail('EMPTY_SET'" "    if (false) fail('EMPTY_SET'"
