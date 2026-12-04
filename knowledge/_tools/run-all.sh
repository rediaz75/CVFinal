#!/usr/bin/env bash
# Run every runnable example in knowledge/ and print one summary line per example.
# Usage (from the repo root): bash knowledge/_tools/run-all.sh
# Needs: Node, Python 3 with PyYAML, the preinstalled Chromium/Playwright, ffmpeg (fake-camera video).
# Downloads opencv.js 4.12.0 once (checksum-verified) via get-opencv.sh, and installs the QA example's pinned
# devDependencies with `npm ci` if node_modules is missing. Never runs `playwright install`.
set -u
cd "$(dirname "$0")/../.."
K=knowledge
pass=0; fail=0; failed=()
run() { # run <label> <expected-exit> <command...>
  local label=$1 want=$2; shift 2
  local log; log=$(mktemp)
  "$@" >"$log" 2>&1; local code=$?
  if [ "$code" = "$want" ]; then pass=$((pass+1)); printf 'PASS  %s\n' "$label"
  else fail=$((fail+1)); failed+=("$label"); printf 'FAIL  %s (exit %s, wanted %s)\n' "$label" "$code" "$want"; tail -n 20 "$log" | sed 's/^/      /'; fi
  rm -f "$log"
}

bash $K/_tools/get-opencv.sh >/dev/null || { echo 'get-opencv.sh failed'; exit 1; }
[ -f $K/frontend-engineer/examples/02-fake-camera-capture/page.y4m ] || bash $K/frontend-engineer/examples/02-fake-camera-capture/make-y4m.sh >/dev/null 2>&1
[ -f $K/qa-test-engineer/examples/fixtures/page.y4m ] || (cd $K/qa-test-engineer/examples && python3 fixtures/make-fixtures.py >/dev/null)
[ -d $K/qa-test-engineer/examples/node_modules ] || (cd $K/qa-test-engineer/examples && npm ci --silent >/dev/null)

for f in $K/opencv-js-expert/examples/0*/run.js; do run "${f#$K/}" 0 node "$f"; done
run wasm-expert/examples/make-add-wasm.js 0 node $K/wasm-expert/examples/make-add-wasm.js
for f in $K/wasm-expert/examples/0*/run.js $K/indexeddb-expert/examples/0*/run.js \
         $K/ui-designer-apple-liquid-glass/examples/01-glass-toolbar/run.js \
         $K/ux-designer-apple-hig/examples/0*/run.js $K/frontend-engineer/examples/0*/run.js \
         $K/netlify-deploy-engineer/examples/02-*/run.js $K/security-privacy-reviewer/examples/0*/run.js \
         $K/orchestrator/examples/04-check-batch-plan/run.js; do
  run "${f#$K/}" 0 node "$f"
done
run ui-designer-apple-liquid-glass/examples/02-contrast-check 0 node $K/ui-designer-apple-liquid-glass/examples/02-contrast-check/contrast-check.js
run netlify-deploy-engineer/examples/01-validate-config 0 node $K/netlify-deploy-engineer/examples/01-validate-config/validate.js
run 'netlify size-check: small app passes' 0 node $K/netlify-deploy-engineer/examples/03-deploy-size-check/size-check.js $K/qa-test-engineer/examples/app
run 'netlify size-check: opencv.js is flagged (exit 2)' 2 node $K/netlify-deploy-engineer/examples/03-deploy-size-check/size-check.js $K/_tools/.cache/vendor
run security-privacy-reviewer/examples/03-verify-vendor 0 bash $K/security-privacy-reviewer/examples/03-verify-vendor/run.sh
run 'qa-test-engineer playwright specs' 0 bash -c "cd $K/qa-test-engineer/examples && npx playwright test --trace off --reporter=line"
run 'technical-writer docs-lint' 0 node $K/technical-writer/examples/03-docs-lint/docs-lint.js $K
run 'meta-agent validate_team --team' 0 python3 -I $K/meta-agent/examples/03-validate-team/validate_team.py . --team
run 'meta-agent example agent+skill' 0 python3 -I $K/meta-agent/examples/03-validate-team/validate_team.py $K/meta-agent/examples/01-example-agent-and-skill --skills-root=.

echo "----"; echo "$pass passed, $fail failed"
[ "$fail" = 0 ] || { printf '  - %s\n' "${failed[@]}"; exit 1; }
