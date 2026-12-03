# python3 tools/mounts7.py PFX [ids] -> /tmp/mt_PFX.json : light-mount close-ups for every gun (R side, L side, low underside view)
import json,sys,os
pfx=sys.argv[1]
guns=[('side','pistol',0.14),('side','p8',0.14),('side','magnum',0.15),('side','smg',0.14),('prim','carbine',0.2),('prim','rifle',0.45),('prim','shotgun',0.55),('prim','dbarrel',0.2)]
sel=sys.argv[2].split(',') if len(sys.argv)>2 else None
views=[('R',[0.0,0.03,0.42]),('L',[0.0,0.03,-0.42]),('U',[0.0,-0.2,0.34]),('W',[0.0,0.05,0.9])]
st=[]
for slot,gid,tx in guns:
    if sel and gid not in sel: continue
    for vn,c in views:
        st.append({"eval":"document.getElementById('hud').classList.add('hidden');document.getElementById('cross').classList.add('hidden');__game.P.hp=999;__game.snapCam=true;__game.forceAim=0.0;__game.P.place(1.2,1.1);__loadout.%s='%s';__game.P.setLoadout();__game.gunCam=%s;__game.P.cur='%s';__game.P.showGun();'%s'"%('primary' if slot=='prim' else 'sidearm',gid,json.dumps(c+[24,0.0,-0.035,1]),slot,gid),"wait":2500,"shot":"notes/shots/v7-mt-%s-%s-%s.jpg"%(pfx,gid,vn)})
json.dump(st,open('/tmp/mt_%s.json'%pfx,'w'))
