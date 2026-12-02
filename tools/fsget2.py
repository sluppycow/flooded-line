# second batch of real CC0 recordings (freesound HQ previews) for gaps MyChief couldn't fill
import re,subprocess,json,html,os
L=[('casing2',490309,'Nox_Sound'),('shells',620929,'Metrolynn'),('wade',627004,'rosenberg3'),('pipe',807910,'tomwilkinson'),('creak',172407,'EagleStealthTeam'),('barefoot',596538,'tothrec2'),('screech_big',565024,'Khrinx')]
meta=[]
for key,i,u in L:
    s=subprocess.run(['curl','-sL','-A','Mozilla/5.0',f'https://freesound.org/people/{u}/sounds/{i}/'],capture_output=True,text=True).stdout
    m=re.search(r'https://cdn\.freesound\.org/previews/\d+/(\d+_\d+)-lq\.mp3',s)
    t=re.search(r'data-title="([^"]*)"',s); lic=re.search(r'(Creative Commons 0|Attribution[^<"]{0,20})',s)
    d=re.search(r'id="soundDescriptionSection"[^>]*>(.*?)</div>',s,re.S)
    if not m: print('FAIL',key); continue
    url=f'https://cdn.freesound.org/previews/{i//1000}/{m[1]}-hq.mp3'
    subprocess.run(['curl','-sL','-o',f'notes/dl/sfx_raw2/{key}.mp3',url])
    meta.append(dict(key=key,id=i,user=u,title=html.unescape(t[1]) if t else '',license=lic[1].strip() if lic else '?',url=f'https://freesound.org/people/{u}/sounds/{i}/'))
    print(key,os.path.getsize(f'notes/dl/sfx_raw2/{key}.mp3'),meta[-1]['license'],'|',re.sub(r'\s+',' ',re.sub('<[^>]+>',' ',html.unescape(d.group(1))))[:160] if d else '')
json.dump(meta,open('notes/dl/sfx_raw2/sources2.json','w'),indent=1)
