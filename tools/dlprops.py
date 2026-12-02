import json,urllib.request,os,subprocess,sys
op=urllib.request.build_opener();op.addheaders=[("User-Agent","flooded-line-asset-fetch/1.0")];urllib.request.install_opener(op)
MOD=sys.argv[1:]
for a in MOD:
  out=f'assets/models/{a}.glb'
  if os.path.exists(out): continue
  d=f'/tmp/fl-dl/{a}'; os.makedirs(d,exist_ok=True)
  f=json.load(urllib.request.urlopen("https://api.polyhaven.com/files/"+a))
  g=f['gltf']['1k']['gltf']; urllib.request.urlretrieve(g['url'],f'{d}/{a}.gltf')
  for rel,info in g['include'].items():
    p=os.path.join(d,rel); os.makedirs(os.path.dirname(p),exist_ok=True); urllib.request.urlretrieve(info['url'],p)
  r=subprocess.run(['/tmp/pw/node_modules/.bin/gltf-transform','copy',f'{d}/{a}.gltf',f'/tmp/fl-dl/{a}_raw.glb'],capture_output=True,text=True)
  r2=subprocess.run(['/tmp/pw/node_modules/.bin/gltf-transform','resize',f'/tmp/fl-dl/{a}_raw.glb',out,'--width','512','--height','512'],capture_output=True,text=True)
  if not os.path.exists(out): print('FAIL',a,r.stderr[-300:],r2.stderr[-300:]); continue
  print('model',a,os.path.getsize(out))
