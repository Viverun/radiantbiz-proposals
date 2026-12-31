#!/bin/sh
# [EFFORT=low|medium|high] live.sh <out folder> <name...> : the live AI on t/any/<name>.txt, all at once. Each counts toward the 20 an hour
O=$1; shift; mkdir -p "$O"; U=https://radiantbiz-proposals.vercel.app
for n in "$@"; do (python3 -c "import json,sys;print(json.dumps({'text':open('t/any/$n.txt').read(),'effort':'$EFFORT'}))" | curl -s -m 290 -H "Origin: $U" -H 'Content-Type: application/json' --data-binary @- -w "$n %{http_code} %{time_total}s\n" -o "$O/$n.raw" $U/api/structure; python3 -c "import json;d=json.load(open('$O/$n.raw'));json.dump(d.get('result') or d,open('$O/$n.json','w'))") & done; wait
