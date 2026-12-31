#!/bin/sh
# All tests at once. Needs: npm install here and in site/
cd "$(dirname "$0")/.." && mkdir -p out && python3 build/standalone.py >/dev/null
for t in apptest.js labeltest.js feetest.js pointtest.js nametest.js pagetest.js breaktest.js aitest.mjs; do (node build/$t >out/$t.log 2>&1; echo "$t exit $?") & done; wait
