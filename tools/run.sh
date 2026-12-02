#!/bin/bash
# tools/run.sh steps.json prefix [query]  — replaces PFX in json with prefix
sed "s#PFX#$2#g" "$1" > /tmp/_run_$2.json
timeout 400 node tools/seq.cjs "${3:-test=1&studio=1&wep=side}" /tmp/_run_$2.json
