# third batch: per-monster voice sets (CC0 freesound HQ previews). usage: python3 tools/fsget3.py
import re,subprocess,json,html,os
L=[('zmoan',426628,'mrh4hn'),('zgroan',473525,'Kneeling'),('zgroan2',463721,'EricsSoundschmiede'),('drag',221650,'abbahoot'),
 ('bubbling',423959,'pillwave'),('bubbling2',533147,'mattfinarelli'),
 ('chitter',800277,'SecureSubset'),('clicks',235529,'SlendyManGame'),('alienclick',512472,'michael_grinnell'),
 ('insect',417299,'guitar_paul1'),('insect2',760564,'NoisyRedFox'),('hiss',269111,'VisualPony'),
 ('ratsq1',288941,'toefur'),('ratsq2',536753,'egomassive'),('ratchat',134791,'Sycoraxi'),
 ('dgrowl1',344903,'Aegersum'),('dgrowl2',222523,'uagadugu'),('dgrowl3',368255,'mburgess1')]
meta=[]
for key,i,u in L:
    s=subprocess.run(['curl','-sL','-A','Mozilla/5.0',f'https://freesound.org/people/{u}/sounds/{i}/'],capture_output=True,text=True).stdout
    m=re.search(r'https://cdn\.freesound\.org/previews/\d+/(\d+_\d+)-lq\.mp3',s)
    t=re.search(r'data-title="([^"]*)"',s); lic=re.search(r'(Creative Commons 0|Attribution[^<"]{0,20})',s)
    if not m: print('FAIL',key); continue
    url=f'https://cdn.freesound.org/previews/{i//1000}/{m[1]}-hq.mp3'
    subprocess.run(['curl','-sL','-o',f'notes/dl/sfx_raw3/{key}.mp3',url])
    meta.append(dict(key=key,id=i,user=u,title=html.unescape(t[1]) if t else '',license=lic[1].strip() if lic else '?',url=f'https://freesound.org/people/{u}/sounds/{i}/'))
    print(key,os.path.getsize(f'notes/dl/sfx_raw3/{key}.mp3'),meta[-1]['license'],meta[-1]['title'])
json.dump(meta,open('notes/dl/sfx_raw3/sources3.json','w'),indent=1)
