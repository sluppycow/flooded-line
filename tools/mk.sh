#!/bin/bash
sed "s#EXTRA#$2#" /tmp/mk.json > /tmp/_mk_$1.json
MAXC=2000 ./tools/run.sh /tmp/_mk_$1.json $1 "test=1&studio=1&wep=side&x=20" | grep -v "^shot"
python3 tools/sheet.py /tmp/$1_sheet.jpg /tmp/$1_q.jpg /tmp/$1_s.jpg /tmp/$1_f.jpg /tmp/$1_l.jpg
