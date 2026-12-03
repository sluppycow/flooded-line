# python3 tools/hands6.py PFX gun:target:side[:dist] ...   targets: support grip port light (gun-space anchor); side +1 = camera on shooter's right
import json,sys
pfx=sys.argv[1]; st=[]
slots={'p8':'side','pistol':'side','shotgun':'prim','rifle':'prim','carbine':'prim'}
for spec in sys.argv[2:]:
    p=spec.split(':'); gid,tg,sd=p[0],p[1],int(p[2]); dist=float(p[3]) if len(p)>3 else 0.5
    slot=slots[gid]; key='primary' if slot=='prim' else 'sidearm'
    pt={'support':'(m.supportPt||m.support)','grip':'m.grip','port':'m.port','light':'m.light','slideTop':'m.slideTop','magwell':'m.magwell'}[tg]
    ev=("document.getElementById('hud').classList.add('hidden');document.getElementById('cross').classList.add('hidden');__game.P.hp=999;__game.snapCam=true;__game.forceAim=0.0;__game.P.place(1.2,1.1);"
        "__loadout.%s='%s';__game.P.setLoadout();__game.gunCam=null;__game.photoCam=null;__game.P.cur='%s';__game.P.showGun();'ok'")%(key,gid,slot)
    ev2=("const P=__game.P,m=P.gun.model;const w=m.group.localToWorld(%s.clone());__game.photoCam=[w.x-P.x,w.y-P.y+0.03,%s,w.x-P.x,w.y-P.y,36,w.z];'ok'")%(pt,dist*sd)
    st.append({"eval":ev,"wait":1800}); 
    st.append({"eval":ev2,"wait":2500,"shot":"notes/shots/v6-d-%s-%s-%s-%s.jpg"%(pfx,gid,tg,'R' if sd>0 else 'L')})
json.dump(st,open('/tmp/hx_%s.json'%pfx,'w'))
