#!/bin/zsh
# Round 4. Four mutations against the G-U5-08 root fix in frozen U3.
# A fix to a frozen module has to prove its tests hold it in place.
SRC=/private/tmp/claude-501/s/144978169953/scratchpad/mvl/PCS_OBSERVATORY/experimental/mathematical-verification
W=/private/tmp/claude-501/s/144978169953/scratchpad/mut4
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
  if (cd "$W" && MVL_PYTHON=$PY node --test --test-concurrency=1 relation-integrity.test.mjs >/tmp/mut4.out 2>&1); then
    echo "SURVIVED $label — the suite stayed green; nothing tests this"
  else
    local n=$(grep -c '^✖' /tmp/mut4.out)
    local first=$(grep -m1 '^✖' /tmp/mut4.out | sed 's/^✖ //; s/ ([0-9.]*ms)$//')
    echo "caught   $label — $n failing: $first"
  fi
}

echo "=== the text scan, which is what catches the nested form ==="
run_mutation "connective names are no longer read from the text" \
  semantic_fidelity.py 'if name in CONNECTIVE_NAMES and _applied(source, match.end()):' \
  'if False and name in CONNECTIVE_NAMES and _applied(source, match.end()):'
run_mutation "the infix spellings are no longer read" \
  semantic_fidelity.py '    for pattern, name in _CONNECTIVE_OPERATORS:
        if pattern.search(source):
            return name' \
  '    for pattern, name in _CONNECTIVE_OPERATORS:
        if False:
            return name'

echo "=== the refusal itself ==="
run_mutation "the connective is detected and then ignored" \
  semantic_fidelity.py '    connective = _logical_connective(text, parsed)
    if connective is not None:' \
  '    connective = _logical_connective(text, parsed)
    if False:'

echo "=== over-refusal: the first attempt's bug, reinstated ==="
# isinstance(node, Boolean) catches Symbol, because Symbol subclasses Boolean
# in SymPy. Every claim containing a variable would be refused. The positive
# controls exist to catch exactly this.
run_mutation "the tree walk tests Boolean instead of BooleanFunction" \
  semantic_fidelity.py 'if isinstance(node, sympy.logic.boolalg.BooleanFunction):' \
  'if isinstance(node, sympy.logic.boolalg.Boolean):'
