# HELL PIPE (repo: flooded-line)

A 2.5D side-view survival-horror shooter that runs in the browser (Three.js r170, no build step).
You play an FBI field-recovery agent sent down the flooded Harlow Line at 02:41 to find three survivors
and escort them through the tunnels to the FEMA shelter at **Ferris Ave — the SAFE HAVEN**.

**Play:** https://sluppycow.github.io/flooded-line/

## Features
- Photoreal PBR subway (Poly Haven / ambientCG CC0 textures and props), wet reflective floors, murky water you wade and swim through,
  drifting volumetric haze, flickering fluorescents, distant shadows crossing far tunnels, debris, litter, fallen ceiling panels and overturned benches.
- Flashlight with real-time shadows and a volumetric beam. Zero camera or screen shake.
- Walk, run, crouch, jump, climb ladders, wade, swim and interact. Pistol and pump shotgun with full reloads, slide/pump cycling,
  muzzle rise and recovery, ejected casings and shells, and no weapon clipping (the gun tips to high-ready at walls).
- Four loadout guns: 9mm service pistol, 8-shot steel-frame pistol (Poly Haven model), 12 ga pump shotgun and a scoped 7.62x54R bolt-action rifle (Poly Haven model, bolt cycling, one-round-at-a-time loading).
- **Laser sights** on every gun, clamped into the weapon-light unit: a red dot lands where the aim ray first hits a wall, floor, enemy or water, a faint beam shows in the dark, and bullets fly to the dot. Works with the phone aim stick and the mouse. Toggle in Settings ("Laser sights").
- Monsters: drowned lurkers that burst out of the water, ceiling crawlers, gaunt stalkers that watch from the dark and rush you,
  tunnel spiders that ambush from side passages, and the brute in the pump-station sump.
- Radio-only story (text with recorded squelch, static and beeps — no voice), cutscenes, checkpoints, saves and an ending that counts who you saved.
- Real recorded sound effects only (CC0 / CC-BY: The Free Firearm Sound Library, Mike Koenig, freesound.org CC0, OpenGameArt, Wikimedia Commons) through a tunnel convolution reverb.
- Main menu with **Customize Character** (mask, filter colour, jacket, head, gloves, skin tone), Loadout and Settings (graphics quality defaults to **Low**).
- Auto-detects desktop vs phone: twin-stick touch controls, safe-area insets, landscape rotate prompt.

## Controls
**PC:** A/D move · Shift run · C crouch · Space jump · W/S climb · mouse aim · left click fire · R reload · E interact · Q swap weapon · F flashlight · 1/2 utility · Esc pause · hold Space to skip cutscenes.

**Phone (landscape):** left stick move (up/down at ladders) · right stick aim, push to the edge to fire · JUMP · CROUCH · RELOAD · USE (hold to skip cutscenes) · SWAP · LIGHT · G1/G2 utility · RUN toggle.

## Run locally
Any static server works, e.g. `python3 -m http.server 8140` in this folder, then open http://127.0.0.1:8140/.

## Credits
See [CREDITS.md](CREDITS.md). Code library: three.js (MIT). All assets are CC0 or CC-BY; CC-BY items (the Rosswet Mobile monster mesh and several sounds) are attributed there.

### v6 notes
Loadout primaries: 5.56 carbine (V = auto/semi; tap the gun name on phones), 12 ga pump, 7.62x54R bolt rifle. Carbine model: Tabasco, OpenGameArt (CC-BY 3.0/CC0), modified. Gun shots: Free Firearm Sound Library (CC0). See CREDITS.md.
