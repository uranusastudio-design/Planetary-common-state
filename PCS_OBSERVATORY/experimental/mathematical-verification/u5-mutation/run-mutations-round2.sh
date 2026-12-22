#!/bin/zsh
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
  [ $? -ne 0 ] && { echo "SKIP $label"; return; }
  if (cd "$W" && MVL_PYTHON=$PY node --test proof-step.test.mjs >/tmp/mut.out 2>&1); then
    echo "SURVIVED  $label"
  else
    echo "caught    $label — $(grep -cE '^✖ ' /tmp/mut.out) failing: $(grep -E '^✖ ' /tmp/mut.out | head -1 | sed 's/^✖ //; s/ ([0-9].*//')"
  fi
}
echo "=== re-running the two that survived, plus every scope-source field ==="
run_mutation "an unreviewed scope mark is usable (no review date)" proof-dependency.mjs \
  "  if (!mark.reviewedOn) reasons.push('NO_REVIEW_DATE');" "  /* mutated */;"
run_mutation "a scope mark needs no semantic snapshot" proof-dependency.mjs \
  "  if (!mark.semanticsHash) reasons.push('NO_SEMANTIC_SNAPSHOT');" "  /* mutated */;"
run_mutation "a scope mark needs no source version" proof-dependency.mjs \
  "  if (!mark.sourceVersion) reasons.push('NO_SOURCE_VERSION');" "  /* mutated */;"
run_mutation "a tool may review a scope mark" proof-dependency.mjs \
  "    reasons.push('NO_NAMED_REVIEWER');" "    /* mutated */;"
run_mutation "open conditions no longer block a scope mark" proof-dependency.mjs \
  "    reasons.push(\`CONDITIONS_MISSING_\${mark.missingConditions.length}\`);" "    /* mutated */;"
run_mutation "an empty obligation set is allowed" proof-step.mjs \
  "    fail('EMPTY_OBLIGATION_SET'," "    if (false) fail('EMPTY_OBLIGATION_SET',"
