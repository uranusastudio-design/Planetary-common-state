#!/bin/zsh
# Round 3. Six mutations against the two REPAIRED resource tests.
#
# A repaired test has to earn its place twice: it must pass, and it must fail
# when the thing it claims to check is broken. A test that passes because its
# assertions cannot fail is worse than the flaky one it replaced, because it
# looks like coverage.
#
# Each mutation below breaks exactly one mechanism the repaired tests name.
# Every one must make the suite fail.
SRC=/private/tmp/claude-501/s/144978169953/scratchpad/mvl/PCS_OBSERVATORY/experimental/mathematical-verification
W=/private/tmp/claude-501/s/144978169953/scratchpad/mut3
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
  # The launcher bakes in an absolute path to budget-worker.py under $SRC, so
  # the copy under $W must point at its own copy or the mutation would be
  # bypassed. test-support is copied whole, and the import is relative.
  if (cd "$W" && node --test --test-concurrency=1 counterexample-search.test.mjs >/tmp/mut3.out 2>&1); then
    echo "SURVIVED $label — the suite stayed green; nothing tests this"
  else
    local n=$(grep -c '^✖' /tmp/mut3.out)
    local first=$(grep -m1 '^✖' /tmp/mut3.out | sed 's/^✖ //; s/ ([0-9.]*ms)$//')
    echo "caught   $label — $n failing: $first"
  fi
}

echo "=== 1. the sampled peak ==="
run_mutation "an unsampled run reads as one byte, not as nothing" \
  sympy-runner.mjs 'let peakRss = 0;' 'let peakRss = 1;'
run_mutation "the sampler never records what it saw" \
  sympy-runner.mjs 'if (rss > peakRss) peakRss = rss;' ';'

echo "=== 2. termination and cleanup ==="
run_mutation "the hard deadline fires but is not attributed" \
  sympy-runner.mjs "killedBy = 'WALL_CLOCK_HARD';" 'killedBy = null;'
run_mutation "every run is reported as a parent kill" \
  sympy-runner.mjs '      let killedBy = null;' "      let killedBy = 'WALL_CLOCK_HARD';"

echo "=== 3. the stage a run died in ==="
run_mutation "the stage is never recorded" \
  execution_budget.py '        self.stage = name' '        pass'

echo "=== 4. the test's own margin ==="
# Not a mutation of the engine: a mutation of the repair itself. If the
# overrun margin is cut to nothing, the test must fail — which is the proof
# that the twelvefold margin is doing the work, and that the test has not
# merely been rewritten to pass.
run_mutation "the overrun margin is cut to nothing" \
  counterexample-search.test.mjs "launcherFor(VENV, 'overrun', 6)" "launcherFor(VENV, 'overrun', 0.4)"
