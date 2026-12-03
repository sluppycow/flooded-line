# python3 tools/guns6.py PFX [sides] -> writes /tmp/gx_PFX.json step file for per-gun close-ups (both sides)
import json,sys
pfx=sys.argv[1]; sides=[1,-1]
guns=[('side','p8',[0.1,0.015,0.62]),('side','pistol',[0.08,0.015,0.62]),('prim','shotgun',[0.2,0.0,1.15]),('prim','rifle',[0.3,0.0,1.15]),('prim','carbine',[0.1,0.0,1.1])]
sel=sys.argv[2].split(',') if len(sys.argv)>2 else None
st=[]
for slot,gid,cam in guns:
    if sel and gid not in sel: continue
    for sd in sides:
        c=list(cam); c[2]*=sd
        st.append({"eval":"document.getElementById('hud').classList.add('hidden');document.getElementById('cross').classList.add('hidden');__game.P.hp=999;__game.snapCam=true;__game.forceAim=0.0;__game.P.place(1.2,1.1);__loadout.%s='%s';__game.P.setLoadout();__game.gunCam=%s;__game.P.cur='%s';__game.P.showGun();'%s'"%('primary' if slot=='prim' else 'sidearm',gid,json.dumps(c+[30,0]),slot,gid),"wait":3000,"shot":"notes/shots/v6-"+__import__("os").environ.get("DM","d")+"-%s-%s-%s.jpg"%(pfx,gid,'R' if sd>0 else 'L')})
json.dump(st,open('/tmp/gx_%s.json'%pfx,'w'))
