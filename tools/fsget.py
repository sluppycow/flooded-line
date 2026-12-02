import re,subprocess,json,html,os
L=[('pistol',427592,'michorvath'),('shotgun',427595,'michorvath'),('pump',449614,'dasBUTCHER84'),('reload_pistol',396331,'nioczkus'),('reload_shell',432141,'MaximBomba'),
('casing',182266,'martian'),('shell_drop',773860,'MrGungus'),('dryfire',842748,'qubodup'),('snarl',342204,'Christopherderp'),('roar_attack',466830,'Breviceps'),
('roar',398908,'quadraslayer'),('scream',396797,'scorpion67890'),('bite',518155,'Lukeo135'),('snarl2',42201,'SmallQuadruped'),('stomp',529245,'bolkmar'),
('squish',737232,'qubodup'),('steps_water',861369,'ChristopherJngs'),('steps_concrete',521590,'Fission9'),('drop1',348022,'LilMati'),('drop2',349873,'LilMati'),
('drips',249806,'spookymodem'),('rumble',737428,'Sadiquecat'),('thunder',581124,'Fission9'),('squelch',524205,'JovianSounds'),('static',524204,'JovianSounds'),
('radio_end',47646,'ReadeOnly'),('buzz',474312,'Rvgerxini'),('mech',94121,'BMacZero'),('splash',422872,'IPaddeh'),('slosh',393494,'samuelcable'),('drone',693405,'SilverIllusionist')]
meta=[]
for key,i,u in L:
    s=subprocess.run(['curl','-sL','-A','Mozilla/5.0',f'https://freesound.org/people/{u}/sounds/{i}/'],capture_output=True,text=True).stdout
    m=re.search(r'https://cdn\.freesound\.org/previews/\d+/(\d+_\d+)-lq\.mp3',s)
    t=re.search(r'data-title="([^"]*)"',s); lic=re.search(r'(Creative Commons 0|Attribution[^<"]*|CC0)',s)
    if not m: print('FAIL',key); continue
    url=f'https://cdn.freesound.org/previews/{i//1000}/{m[1]}-hq.mp3'
    subprocess.run(['curl','-sL','-o',f'assets/sfx/raw_{key}.mp3',url])
    meta.append(dict(key=key,id=i,user=u,title=html.unescape(t[1]) if t else '',license=lic[1] if lic else '?',url=f'https://freesound.org/people/{u}/sounds/{i}/'))
    print(key,os.path.getsize(f'assets/sfx/raw_{key}.mp3'),meta[-1]['license'])
json.dump(meta,open('assets/sfx/sources.json','w'),indent=1)
