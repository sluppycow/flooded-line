# Generates CREDITS.md and src/credits_html.js from asset metadata.
import json
S=json.load(open('assets/sfx/sources.json'))
PH_MODELS=[('Service Pistol (the 8-shot steel-frame pistol)','service_pistol','Mateusz Sadek'),('Bolt Action Rifle 7.62 (the 7.62x54R rifle)','bolt_action_rifle_7_62','Mateusz Sadek'),('Mounted Fluorescent Lights','mounted_fluorescent_lights','Ulan Cabanilla'),('Wet Floor Sign 01','WetFloorSign_01','Fran Calvente'),('Metal Trash Can','metal_trash_can',''),('Power Box 01','power_box_01',''),('Korean Fire Extinguisher 01','korean_fire_extinguisher_01',''),('Cardboard Box 01','cardboard_box_01',''),('Security Light','security_light',''),('Caged Hanging Light','caged_hanging_light','Ulan Cabanilla'),('Utility Box 02','utility_box_02',''),('Fire Alarm','fire_alarm',''),('Plastic Crate 03','plastic_crate_03',''),('Water Manhole Cover','water_manhole_cover',''),('Barrel 01','Barrel_01',''),('Ammo Box','ammo_box',''),('Medical Box','medical_box',''),('Metal Toolbox','metal_toolbox',''),
 ('Trash Bag','trashbag',''),('Painted Wooden Bench','painted_wooden_bench',''),('Cement Bag','cement_bag',''),('Old Tyre','old_tyre',''),('Rusted Can','can_rusted',''),('Plastic Gallon Bottle','plastic_bottle_gallon',''),('Vintage Suitcase','vintage_suitcase',''),('Concrete Road Barrier','concrete_road_barrier','Amal Kumar'),('Wooden Crate 01','wooden_crate_01',''),('Rubber Boots','rubber_boots',''),('Plastic Monobloc Chair 01','plastic_monobloc_chair_01',''),('Compost Bags','compost_bags',''),('Old Gas Mask (GP-5 hood base)','old_gas_mask','Michał Wiśniewski')]
PH_TEX=['long_white_tiles','dirty_concrete','concrete_wall_006','worn_tile_floor','gravel_floor_02','rusty_metal_02','rusty_painted_metal','metal_grate_rusty','green_metal_rust','dark_brick_wall','rubber_tiles','concrete_layers','painted_metal_shutter','blue_metal_plate','rough_concrete','rust_coarse_01']
md=["# Credits — Flooded Line","","Made for Aidyn Shippey (@sluppycow). Game code, level design, story, radio script, procedural meshes (FBI ball cap, vests, train interior, tunnels, debris) and canvas-generated textures (signage, graffiti, litter, grime, skin) are original to this project and released with it.","",
"## Code library","- [three.js](https://threejs.org) r170 — MIT License, © three.js authors.","",
"## Characters and animation","- Player and survivor body/skeleton and all humanoid animation clips: **Universal Animation Library** and **Universal Base Characters** by [Quaternius](https://quaternius.com) — CC0 1.0.","",
"## MyChief asset pack (assembled for this game)","- Gear: polymer-17 pistol (base mesh by locarem, OpenGameArt, CC0; reworked by MyChief), compact weapon light, 12 ga pump shotgun, hard-cap knee pads, GP gas mask (from Poly Haven *Old Gas Mask*, CC0) — CC0 1.0.",
"- Monsters: **Drowned swimmer** (water lurker) and **Gaunt** (stalker) — “[Thin Zombie](https://opengameart.org/content/thin-zombie-awake-zombie-asset)” by **Rosswet Mobile**, **CC-BY 3.0**; re-textured, with extra CC0 Quaternius UAL animations, by MyChief.",
"- Main monster (**Tall Gaunt**): based on “[Thin Zombie](https://opengameart.org/content/thin-zombie-awake-zombie-asset)” by **Rosswet Mobile**, **CC-BY 3.0**; modified, re-textured and re-animated (incl. CC0 Quaternius UAL animations) by MyChief. Its sounds are processed from: “[Monster or beast sounds](https://opengameart.org/content/monster-or-beast-sounds)” by pauliuw (CC0); “[Horror Sound Effects Library](https://opengameart.org/content/horror-sound-effects-library)” by Little Robot Sound Factory (www.littlerobotsoundfactory.com), **CC-BY 3.0**; “[Goblin Breathing](https://opengameart.org/content/goblin-breathing)” by spookymodem, **CC-BY 3.0**; “[Ghost Breath](https://opengameart.org/content/ghost-breath)” by qubodup (CC0); “[Scary Monster](https://opengameart.org/content/scary-monster)” by copyc4t, **CC-BY 3.0**; “[Fantozzi's footsteps](https://opengameart.org/content/fantozzis-footsteps-grasssand-stone)” by Fantozzi (CC0); water step sounds from Yo Frankie! (Blender Foundation), uploaded by Lamoot, **CC-BY 3.0**.",
"- The brute, ceiling crawler and survivors are built in-game on Quaternius UBC/UAL bodies (CC0). (MyChief's CC0 *Giant Mutant* brute was evaluated in-game and not used.)",
"- Animated **giant spider** — Quaternius via [poly.pizza](https://poly.pizza), CC0 1.0.",
"- Textures *mychief-subway-tile-wet, concrete-grimy, rust-steel, rusty-plate, floor-wet* (Poly Haven bases, CC0), *catwalk-grate* (ambientCG MetalWalkway008 by Lennart Demes, CC0), *water-murky* (procedural, CC0).","",
"## Poly Haven models (CC0 1.0) — https://polyhaven.com"]
for n,slug,a in PH_MODELS: md.append(f"- [{n}](https://polyhaven.com/a/{slug})"+(f" — {a}" if a else ""))
md+=["","## Textures (CC0 1.0)","- Poly Haven: "+", ".join(f"[{t}](https://polyhaven.com/a/{t})" for t in PH_TEX)+".","- [ambientCG](https://ambientcg.com): fabric, cordura, denim, leather, rubber and carbon PBR sets used on clothing and gear (CC0 1.0).","",
"## Sound effects (all real recordings)","Every sound is a real recording — no synthesized gunshots, monsters or radio tones. Gun recordings were made outdoors and get a tunnel convolution reverb in-engine. Files were trimmed, peak-normalised and re-encoded to MP3; some are pitch-shifted, filtered or lightly saturated. The radio story is text only, with recorded walkie-talkie squelch and static (no voice acting or TTS).","",
"### MyChief sound pack (sourced for this game; CC0 / CC-BY)"]
MC=json.load(open('assets/sfx/sources_mychief.json')); G={}
for r in MC: G.setdefault((r['title'],r['url'],r['author'],r['license']),[]).append(r['key'])
for (t,u,a,l),ks in G.items(): md.append(f"- “[{t}]({u})” by **{a}** — {l} — used for {', '.join('`'+k+'`' for k in ks)}")
md+=["","### Gun recordings (v6)","- “[The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library)” by **the Free Firearm Sound Library team (Ben Jaszczak, Brian Nelson, Kevin Heras, Matthew Nanney; uploaded by bart)** — CC0 1.0 — real, close- and mid-distance range recordings: Mosin Nagant 7.62x54R shots (`ffsl_mosin1`–`4`) for the bolt-action rifle, Bersa .380 pistol shots (`ffsl_bersa1`–`3`) for the 8-shot steel-frame pistol, AR-15 5.56 shots (`ffsl_ar1`–`4`) for the carbine. Each shot was cut from the longer take, high-passed at 35 Hz, loudness-normalised and faded; the engine adds the tunnel reverb. The earlier OpenGameArt “Gunshot Sounds” set was dropped in v6 (noisier)."]
md+=["","### 3D models added in v6","- “[Various Small Arms (Assault Rifles, Sniper, Pistol)](https://opengameart.org/content/various-small-arms-assault-rifles-sniper-pistol)” by **Tabasco** — CC-BY 3.0 (also released to the public domain / CC0 on 2023-12-15). Only the **M4 / AR-15** mesh is used: scaled to real size, smoothed, re-UV'd and re-skinned here with PBR metal and polymer; its magazine, weapon light mount and clamp are modelled for this game (carbine = `ar_carbine_base.glb`). Modified from the original."]
md+=["","### freesound.org recordings (CC0 1.0)","No attribution required; credited with thanks. Downloaded as freesound HQ previews.",""]
for s_ in S: md.append(f"- `{s_['key']}` — “{s_['title']}” by **{s_['user']}** — [freesound #{s_['id']}]({s_['url']}) — {s_['license'].replace('Creative Commons 0','CC0 1.0')}")
md+=["","### Monster voice sets (freesound.org, CC0 1.0)","Each monster has its own real-recording idle / approach / attack set, played positionally (stereo pan + distance + air absorption) so you can tell what is coming and from which side:","",
"| Monster | Idle | Approach cue | Attack |","|---|---|---|---|",
"| Drowned swimmer (lurker) | bubbling + low gurgle | bubbling surfacing + wading splashes | MyChief attack roars (pitched down) |",
"| Gaunt (stalker) | zombie moans / groans | dragging shuffle + low groan | MyChief attack snarls |",
"| Ceiling crawler | tongue-clicks | fast clicks + chitter | high screech |",
"| Giant spider | insect chittering | rapid chitter | hiss + chitter burst |",
"| Brute | deep growls | slow growl + heavy stomp | roars + deep growl |",""]
for s_ in json.load(open('assets/sfx/sources_monsters.json')): md.append(f"- `{s_['key']}` — “{s_['title']}” by **{s_['user']}** — [freesound #{s_['id']}]({s_['url']}) — {s_['license'].replace('Creative Commons 0','CC0 1.0')}")
md+=["","### Doors, footsteps and survivor foley (v7, freesound.org, CC0 1.0)","Door creaks, crowbar prying, shoulder barges and wood breaking for the service doors; metal and gravel footsteps per surface; survivor whimpers and frightened breathing (non-verbal, no dialogue).",""]
for s_ in json.load(open('assets/sfx/sources_v7.json')): md.append(f"- `{s_['key']}` — “{s_['title']}” by **{s_['user']}** — [freesound #{s_['id']}]({s_['url']}) — {s_['license']}")
open('CREDITS.md','w').write("\n".join(md)+"\n")
# HTML for the in-game credits panel
import html,re
def mdlink(t): return re.sub(r'\[([^\]]+)\]\(<?([^)>]+(?:\([^)]*\)[^)>]*)?)>?\)', r'<a href="\2" target="_blank">\1</a>', html.escape(t, quote=False).replace('**','')).replace('`','')
out=[]; 
for line in md[2:]:
  if line.startswith('## '): out.append('<h3>'+html.escape(line[3:])+'</h3>')
  elif line.startswith('|---'): continue
  elif line.startswith('|'): out.append('<p>'+html.escape(' · '.join(c.strip() for c in line.strip('|').split('|')),quote=False)+'</p>')
  elif line.startswith('- '): out.append('<p>'+mdlink(line[2:])+'</p>')
  elif line.strip(): out.append('<p>'+mdlink(line)+'</p>')
open('src/credits_html.js','w').write('// generated by tools/credits.py\nexport const CREDITS_HTML = '+json.dumps('\n'.join(out))+';\n')
print(len(md),'lines')
