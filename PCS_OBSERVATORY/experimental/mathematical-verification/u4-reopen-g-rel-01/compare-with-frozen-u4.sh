#!/bin/zsh
# Runs the cross-environment scenarios on U4 as frozen at 2d9e81d5 (node:crypto)
# and on the reopened modules, in Node, and compares the output. The only row
# allowed to differ is the wording of the TypeError for unhashable input.
here="${0:A:h}"; root="${here:h}"; tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
rel=PCS_OBSERVATORY/experimental/mathematical-verification
for side in frozen reopened; do
  mkdir -p "$tmp/$side/$rel" "$tmp/$side/PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer"
  cp "$root"/*.mjs "$tmp/$side/$rel/"; cp -R "$root/test-support" "$tmp/$side/$rel/"
  cp -R "$root/../pcs-4d-layered-viewer/geometric-evolution" "$tmp/$side/PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/"
done
for f in source-contract.mjs execution-record.mjs; do (cd "$root" && git show "2d9e81d5:$rel/$f") > "$tmp/frozen/$rel/$f"; done
for side in frozen reopened; do
  (cd "$tmp/$side/$rel" && grep -c "node:crypto" source-contract.mjs execution-record.mjs | tr '\n' ' ' && node -e "
    import('./test-support/cross-env-scenarios.mjs').then(async (m) => {
      const s = await m.runScenarios(JSON.parse(require('fs').readFileSync('test-support/engine-responses.json', 'utf8')));
      for (const v of Object.values(s.notHashable)) delete v.message;
      const text = JSON.stringify(s, null, 1);
      require('fs').writeFileSync('$tmp/$side.json', text);
      console.log('$side', text.length, 'characters', require('crypto').createHash('sha256').update(text).digest('hex'));
    })")
done
cmp "$tmp/frozen.json" "$tmp/reopened.json" && echo "IDENTICAL: the reopened U4 answers every scenario exactly as the frozen U4 did"
