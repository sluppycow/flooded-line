#!/bin/bash
# Build the merged sound set: MyChief's recordings (transcoded to mp3 for universal decode) + extra CC0 freesound recordings.
set -e
M=/workspace/mychief/flooded-line/sounds; O=assets/sfx; R=notes/dl/sfx_raw2
enc(){ ffmpeg -v error -y -i "$1" ${3:+-af "$3"} -ac ${4:-1} -codec:a libmp3lame -q:a 2 "$O/$2.mp3"; }
for i in 01 02 03; do enc $M/mychief-pistol-9mm-shot-$i.ogg mc_pistol$i "" 2; done
for i in 01 02 03 04; do enc $M/mychief-shotgun-12ga-shot-$i.ogg mc_shotgun$i "" 2; done
enc $M/mychief-pistol-slide-rack-01.ogg mc_slide1; enc $M/mychief-pistol-slide-rack-02.ogg mc_slide2
enc $M/mychief-pistol-mag-drop-01.ogg mc_magout1; enc $M/mychief-pistol-mag-drop-02.ogg mc_magout2
enc $M/mychief-pistol-mag-insert-01.ogg mc_magin1; enc $M/mychief-pistol-mag-insert-02.ogg mc_magin2
enc $M/mychief-pistol-dry-fire.ogg mc_dry
enc $M/mychief-shotgun-pump-rack-01.ogg mc_pump1; enc $M/mychief-shotgun-pump-rack-02.ogg mc_pump2
for i in 01 02 03; do enc $M/mychief-shotgun-shell-insert-$i.ogg mc_shellin$i; done
for i in 01 02 03 04; do enc $M/mychief-monster-growl-$i.ogg mc_growl$i; enc $M/mychief-monster-attack-$i.ogg mc_attack$i; done
for i in 01 02 03; do enc $M/mychief-monster-hit-$i.ogg mc_hit$i; done
for i in 01 02 03 04 05; do enc $M/mychief-monster-death-$i.ogg mc_death$i; done
enc $M/mychief-monster-screech-01.ogg mc_screech1; enc $M/mychief-monster-screech-02.ogg mc_screech2
enc $M/mychief-monster-step-wet-01.ogg mc_mstepwet1; enc $M/mychief-monster-step-wet-02.ogg mc_mstepwet2
for i in 01 02 03 04 05 06; do enc $M/mychief-player-step-concrete-$i.ogg mc_stepc$i; done
enc $M/mychief-player-wade-01.ogg mc_wade1; enc $M/mychief-player-wade-02.ogg mc_wade2
for i in 01 02 03 04; do enc $M/mychief-water-splash-$i.ogg mc_splash$i; done
for i in 01 02 03; do enc $M/mychief-water-splash-small-$i.ogg mc_splashs$i; done
enc $M/mychief-amb-drip-loop.ogg mc_driploop "" 2
enc $M/mychief-amb-tunnel-train-loop.ogg mc_trainloop "" 2
enc $M/mychief-amb-distant-rumble-loop.ogg mc_rumbleloop "" 2
enc $M/mychief-train-depart.ogg mc_traindepart "" 2
enc $M/mychief-radio-static-loop.ogg mc_static
# squelch tail processed from the real storm static: short band-passed burst with a fast decay
ffmpeg -v error -y -ss 3 -t 0.32 -i $M/mychief-radio-static-loop.ogg -af "highpass=f=600,lowpass=f=3800,afade=t=in:d=0.004,afade=t=out:st=0.08:d=0.24,loudnorm=I=-16:TP=-1.5" -ac 1 -codec:a libmp3lame -q:a 2 $O/mc_squelch.mp3
# extra CC0 recordings
cut(){ ffmpeg -v error -y -ss $3 -t $4 -i $R/$1.mp3 -af "afade=t=in:d=0.003,afade=t=out:st=$(python3 -c "print(max(0,$4-0.06))"):d=0.06${5:+,$5},loudnorm=I=-18:TP=-1.5" -ac 1 -ar 48000 -codec:a libmp3lame -q:a 2 $O/$2.mp3; }
cut casing2 fs_brass1 0.0 1.2; cut casing2 fs_brass2 1.75 0.9; cut casing2 fs_brass3 4.40 1.1
cut shells fs_shells 0.05 0.95
cut screech_big fs_screech 2.40 2.4
cut pipe fs_pipe 0 8.2 "lowpass=f=2500"
cut barefoot fs_barefoot 0 6.7
cut wade fs_wadeloop 0 8.05
ls $O | wc -l
