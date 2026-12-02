import json,urllib.request,os,sys
op=urllib.request.build_opener();op.addheaders=[("User-Agent","flooded-line-asset-fetch/1.0")];urllib.request.install_opener(op)
def files(a): return json.load(urllib.request.urlopen("https://api.polyhaven.com/files/"+a))
TEX={'long_white_tiles':'1k','dirty_concrete':'1k','concrete_wall_006':'1k','worn_tile_floor':'1k','gravel_floor_02':'1k',
'rusty_metal_02':'1k','rusty_painted_metal':'1k','metal_grate_rusty':'1k','green_metal_rust':'1k','dark_brick_wall':'1k',
'rubber_tiles':'1k','concrete_layers':'1k','painted_metal_shutter':'1k','blue_metal_plate':'1k','rough_concrete':'1k'}
os.makedirs('assets/tex',exist_ok=True)
for a,res in TEX.items():
  try: f=files(a)
  except Exception as e: print('MISSING',a,e); continue
  for m,suf in [('Diffuse','diff'),('nor_gl','nor'),('Rough','rough'),('arm','arm')]:
    if m not in f: continue
    if m=='Rough' and 'arm' in f: continue
    u=f[m][res]['jpg']['url']; out=f"assets/tex/{a}_{suf}.jpg"
    if not os.path.exists(out): urllib.request.urlretrieve(u,out)
    print(out,os.path.getsize(out))
  if 'Alpha' in f or 'alpha' in f: print('  has alpha', a, [k for k in f if 'lpha' in k])
MOD=['mounted_fluorescent_lights','WetFloorSign_01','metal_trash_can','power_box_01','korean_fire_extinguisher_01','cardboard_box_01','old_gas_mask','security_light','caged_hanging_light','utility_box_02','modular_electric_cables','fire_alarm','plastic_crate_03','water_manhole_cover']
for a in MOD:
  d=f'/tmp/fl-dl/{a}'; os.makedirs(d,exist_ok=True)
  try: f=files(a)
  except Exception as e: print('MISSING',a,e); continue
  g=f['gltf']['1k']['gltf']; urllib.request.urlretrieve(g['url'],f'{d}/{a}.gltf')
  for rel,info in g['include'].items():
    p=os.path.join(d,rel); os.makedirs(os.path.dirname(p),exist_ok=True); urllib.request.urlretrieve(info['url'],p)
  print('model',a)
