#!/bin/zsh
# Replays the 102 recorded historical controls into the directory given as $1.
#
#   export MVL_PYTHON=/path/to/venv/bin/python      # sympy 1.14.0, mpmath 1.3.0
#   ./run-historical-controls.sh raw/hist-after
#
# Three of the eight scripts (V, F, H: 31 of the 102 controls) name their modules
# by an absolute path into a session scratchpad that a reboot has since cleared,
# so run as committed they exit 1 with ERR_MODULE_NOT_FOUND. The scripts are the
# record of an earlier round and are NOT edited. Each is copied to a temporary
# directory with that one path rewritten to this tree, and the copy is run. The
# unrelocated failure is kept in raw/hist-unrelocated/.
here="${0:A:h}"; root="${here:h}"; out="$here/$1"
[[ -n "$1" ]] || { echo "usage: $0 raw/<dir>"; exit 2; }
[[ -n "$MVL_PYTHON" && -x "$MVL_PYTHON" ]] || { echo "MVL_PYTHON must name a python with sympy 1.14.0"; exit 2; }
mkdir -p "$out"; cd "$root" || exit 2
old_tree='/private/tmp/claude-501/s/144978169953/scratchpad/mvl/PCS_OBSERVATORY/experimental/mathematical-verification'
old_py='/private/tmp/claude-501/s/144978169953/scratchpad/mvl-venv/bin/python'
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
typeset -a jobs=(
  "c01-c09|u2-acceptance/run-c01-c09.mjs"
  "s01-s18|u3-external-acceptance/run-s01-s18.mjs"
  "t01-t24|u3-second-acceptance/run-t01-t24.mjs"
  "v01-v12|u3-final-acceptance/run-v01-v12.mjs"
  "f01-f06|u3-closure-acceptance/run-f01-f06.mjs"
  "g01-g12|u4-acceptance/run-g01-g09.mjs"
  "h01-h13|u4-external-acceptance/run-h01-h13-after.mjs"
  "j01-j08|u4-final-acceptance/run-j01-j08-after.mjs"
)
bad=0
for job in $jobs; do
  name="${job%%|*}"; script="${job##*|}"
  if grep -q "$old_tree" "$script"; then
    sed -e "s#$old_tree#$root#g" -e "s#$old_py#$MVL_PYTHON#g" "$script" > "$tmp/${script:t}"
    how=relocated; run="$tmp/${script:t}"
  else
    how=as-committed; run="$script"
  fi
  node "$run" > "$out/$name.out" 2>&1; code=$?
  (( code )) && bad=1
  echo "$name exit=$code lines=$(wc -l < "$out/$name.out" | tr -d ' ') $how"
done
exit $bad
