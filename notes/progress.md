# Flooded Line - progress log
Game: 2.5D side-view flooded-subway horror shooter. Three.js r170. Repo target: sluppycow/flooded-line (GitHub Pages).
## Log
- 2026-12-01 22:15 PT: project scaffolded, three.js copied from mount-elgo/lib.
- 22:20 PT: assets fetched (15 Poly Haven texture sets at 512/1k, 18 CC0 props, Quaternius UAL mannequin rig w/ 24 clips -> assets/models/agent_rig.glb, positions unquantized so creature girth edits work).
- 22:35 PT: modules written: save, assets, audio (all synth), ctex (canvas textures), level (layout + 2D collision), agent (Human: agent/survivor/creature dressing), weapons, fx, input, player, render, game, main.
- 22:50 PT: MILESTONE first render: tunnel + flashlight + water + agent. Early previews saved: notes/shots/early-1.jpg (flooded tunnel), early-2.jpg (catwalk), early-3.jpg (Harlow St platform).
  TODO visuals: station too clean/bright, agent legs thin/boxy boots, foreground pipe blocks catwalk view, water needs to read more.
- 23:10 PT: realistic UBC body rebound onto UAL rig, clothing shells (cargo pants, kneepads, boots+laces, jacket, plate carrier, gloves), GP-5 photoreal hood, palm-based hand IK + finger curls, keyframed pistol/shotgun reloads.
- 23:19 PT: creatures rebuilt on the realistic body (girth/limb edits, wet skin), survivors dressed (jeans/hoodies/hair), MyChief textures (wet tile, wet floor, grimy concrete, rust) in station; model-check shots saved notes/shots/model-*.jpg.
- 00:03 PT: gear pass — MyChief Glock-17 + rail light (beam from light), two-hand thumbs-forward grip w/ indexed trigger finger, procedural closed gas mask (faceblank grown from face, glass lenses, voicemitter, cheek canister, harness), FAST high-cut helmet (rails, shroud, chinstrap, pads), hard-cap knee pads w/ straps, collar + cuffs, pant folds; model-*.jpg re-shot.
- 00:13 PT: MyChief gear in: helmet (fitted 0.9x), knee pads, Glock-17 + X300-style light (beam source), 870 shotgun w/ side-saddle + tube light; procedural mask kept (PH mask lenses baked/foggy). Fixed hand-held mag/shell placement (was using pre-IK bones). model-*.jpg re-shot.
- Dec 02 00:20 floating gear sweep: removed belt mag pouches, belt shell pouch, thigh cargo pockets; holster now a drop-leg rig flush on right thigh; radio moved into front pouch row (no dangling antenna); MC kneepads only (no extra strap shell); mask faceseal roll + helmet raised for clean gap; gloves now fine fabric weave. Re-shot model-front/side/back/mask/grip/reload shots.
- Dec 02 00:35 pistol grip rebuilt: grip lengthened 21 mm along its rake (real 17-size 138 mm height); hands now placed by real knuckle joints (handAt/knucklePalm) — firing middle knuckle at front-right corner under the guard, fingers wrap front strap onto left panel, index straight along frame (on trigger when firing); support palm on left panel, fingers over firing fingers, thumb forward. Reload pouch target moved to vest mag pouch. Vest edge tapers to body + boundary smoothing (no seam strip). Re-shot model-pistol-grip/-front/-right/-left/-trigger/-reload, shotgun hold/reload.
- Dec 02 00:44 head-gear refit: removed faceseal tube roll, loose harness tubes and rear pad; mask face-piece now chin to mid-forehead only (edge smoothed, tucks under balaclava edge); flat skull-hugging harness bands (temple + nape) with spider pad; helmet rescaled 0.86 (inner ~19 cm, fits 17.5 cm head + balaclava) and lowered so rim sits ~1 cm above brows over the mask top. Head:body = 1:7.8 (real). Re-shot model-mask/-mask-side/-mask-front/-head-back/-front/-side/-back. Creatures: removed brute's floating tumour spheres; added capped floor blood decals on hits/kills.
- Dec 02 01:00 head fixes: ears flattened out of the hood (bala side of head projected to a smooth skull line, normals fixed); body skin under hood/gloves no longer rendered (no skin poke-through, fixes orange knuckle speck); upper temple strap removed when helmet worn; helmet re-seated (scale 0.83, rim 2.5 cm above eye line, tilted 0.1 rad nose-down so back edge sits on the skull); MC chinstrap hidden (it clipped into the jaw, and flared off the face when widened). Re-shot model-mask/-mask-side/-mask-front/-head-back/-pistol-grip/-pistol-grip-front/-front/-side. Gameplay checks so far: menu/character/loadout/settings(LOW default)/intro, lurker fight + shotgun reload, escort to SAFE HAVEN -> ending cinematic, iPhone 844x390 touch HUD + portrait rotate prompt; no console errors.
- Dec 02 01:55 head + grip pass (not published): gas mask is now MyChief's GP-5 pull-on hood (Poly Haven "Old Gas Mask", CC0) refit to the head: rust/green stripped to dark rubber, real glass eyepieces in metal clamp rings, exhalation/speech valve housing in the mouth port, chin canister swung forward off the chest; hood covers ears (no notch), balaclava now only a neck piece under the hood. Helmet is a new procedural FAST high-cut (src/helmet.js) grown from the ray-sampled hood surface (9 mm pads + 7.5 mm shell, ~1.15x hood width): brow/temple/high ear cut/nape rim profile, rubber edge trim, ARC T-channel rails with screws, 3-hole NVG shroud + mount socket, bungees, conforming loop panels, visible pad edge, 4-point chinstrap over the hood. Pistol grip redone from the wrist: metacarpals near-horizontal (straight wrist), middle MCP at the front-right corner under the guard, web under the beavertail, slide fully above the hand; index finger 0.9x scale, base by the trigger, slight bend, tip at the guard front; support palm on the left panel, fingers wrap the front over the firing fingers, both thumbs forward on the left. Glove finger shell thinned (1.6 mm). Re-shot model-mask/-mask-side/-mask-front/-mask-left/-head-back/-pistol-grip/-pistol-trigger/-pistol-grip-left/-pistol-grip-front/-front/-side.

## 02:31–03:30 — MyChief pack integration, sound overhaul, monster/lighting fixes
- **Monsters (MyChief):** lurker = `mychief-monster-drowned-swimmer` (Swim_Idle→Climb_Out→Crawl), stalker = `mychief-monster-lurker-gaunt`; both are Rosswet Mobile "Thin Zombie" CC-BY 3.0 (credited). Added rig hit reactions (Hit/Hit_Back/Hit_Head/Hit_Left/Hit_Right, 0.38 s lock) and death voices.
- **Brute evaluated in-game** (notes/shots/brute-eval-mychief-vs-own.jpg): MyChief's Giant Mutant reads as a lumpy AI-generated blob (head sunk in shoulders, plasticky) → rejected and removed from the build (moved to notes/dl/rejected). Kept own brute (no tube skirt), rougher/darker skin. Old Darsh models were never in the build.
- Fixed monster "chrome/white" look: the source roughness maps made skin glossy and the flashlight (420 cd, decay 1.4) blew close targets out. Now roughness 0.66, clearcoat 0.18, darker albedo; flashlight 34 cd / decay 1.0 + stronger fill so near targets keep texture detail while far reach is similar.
- Spiders moved off flooded track (117 on train floor; spawn snaps to ground); rats float at the water surface.
- **Sounds:** merged set, all real recordings. MyChief: Free Firearm Sound Library pistol/shotgun (3+4 variants; mono-folded since L/R were anti-correlated, soft-saturated for body, tunnel convolution reverb wet 1.25), Mike Koenig + zer0_sol reload/pump/shell cuts (leading silence trimmed, onsets measured; zer0_sol cuts checked by waveform: clean mag-out / mag-in / slide events), pauliuw/Baradari/LRSF/qubodup monster voices (pitched per creature), Yo Frankie wade/wet steps + splashes, Gravity Sound drip loop, Philt3r Underground train loop/rumble/depart, storm static. Own freesound CC0 kept where better or filling MyChief gaps: Fission9 hiking-boot steps (boot steps), shell drop, squelch/radio end (walkie-talkie recordings), fluorescent buzz (real lamp), wind rumble, monster roars. New CC0 finds: Nox_Sound brass casings on concrete, Metrolynn shotgun shells, rosenberg3 wading loop (plays while moving in water), tomwilkinson aircon pipe groan (distant event), tothrec2 bare feet (monster concrete steps, pitched down + low-pass), Khrinx big screech.
- Train loop/arrive/depart checked with speech recognition (faster-whisper base.en): no PA speech in the loop or depart; the arrive clip was ambiguous so it is not used.
- Radio: removed all synthesized tones; open = walkie squelch + a band-passed burst cut from the real storm static; text blips are static grains.
- CREDITS.md + in-game credits regenerated by tools/credits.py from assets/sfx/sources*.json.
- Console: no errors (menu + test modes). Only the expected AudioContext autoplay warning in headless test mode.

## Published
- Repo: https://github.com/sluppycow/flooded-line (public). Pages from main / root, .nojekyll.
- Live: https://sluppycow.github.io/flooded-line/ — verified with headless Chrome, desktop (menu + test gameplay) and iPhone-landscape emulation: game reaches ready, 0 page/console errors (only the headless AudioContext autoplay warning before a user gesture).

## v2 final window (Dec 2)
- Customization audit: all masks/heads/jackets/gloves/skin tones rendered (notes/shots/customize-all-options.jpg); preview == in-game (same Human.dressAgent path). Full visor and M50 twin filters newly implemented (before, all masks looked identical).
- Helmet + chin strap + jacket-hood option removed (hood option was broken with the GP-5 hood). Heads: FBI cap (default, src/cap.js) / No cap. Cap brim + FBI patch made readable at gameplay distance.
- Customize screen restyled to the dark menu look, backdrop = menu ground.
- Tall monster: dark matte grey-brown mottled skin (specular blowout from flashlight was the 'glowing white').
- Platform floor clutter pass 3.
- Crawlers (ceiling + water): src/crawl.js procedural all-fours locomotion (planted hands/feet driven by distance travelled, no sliding). They only rise (animation clip) during an attack, then ease back to crawling. Water crawler half-submerged (water ~0.4-0.55 m deep there). Ceiling crawler crawls upside down on the ceiling.
- Bug fixed: enemies.js damage line was swallowed by a // comment (enemies could not be hurt).
- Known flaws: crawl gait only tuned visually in swiftshader; attack rise/return is a quick pose blend; hit boxes follow bones.

## v3 (Dec 2)
- AUDIO (iPhone silent): Web Audio is muted by the iPhone ring/silent switch unless the page is in a 'playback' audio session. initAudio() now starts a silent looping <audio> element + navigator.audioSession.type='playback', creates/resumes the context inside the gesture and plays a 1-sample silent buffer; every later touch/click retries until the context is 'running' (also after iOS interruptions); a 'SOUND OFF - TAP TO ENABLE' chip appears if it is not running. tools/audiocheck.cjs checks (headless Chrome): context state after a click, decoded buffers, bad HTTP responses.
- Guard: SFX pool lookup no longer throws when a voice sample is not decoded yet (that crashed the frame loop once).
- RATS removed: spawns, model (mc_rat.glb), sounds (mx_rat*), voice entry, credits.
- FLOORING: water now only in 5 short zones (66-92, 130-148, 166-198, 224-244 + the haven pit); everything else is dry: concrete slabs beside the track, ballast, cracked-concrete decals, wet stains, puddles, litter, rubble, props. Surge water starts dry and still rises on the event. Lurkers moved into the water zones.
- Menu: the T-posed monster was an enemy that was never hidden (code hid e.root, enemies use e.h.root). Fixed; menu camera moved to the dry stretch (MENU_X 214).
- Note: v2 menu screenshots were taken in test mode by mistake (run.sh default query); replaced by v3 shots.

## v4 (Dec 2)
- Boots and small clutter: removed every rubber_boots spawn (the model read as rows of black/green tubes). Heaps, litter and shards were cut hard (platform heap 64→8, litter 420+330→64+70, similar cuts in the tunnels). Remaining small props are grounded, with less tipping and slightly varied scale. Bags may still tip; crates and cans stay upright.
- Floor: platform uses worn_tile_floor (Poly Haven, PBR with normal/roughness) at a tighter tile scale so grout can read. Yellow safety edge is a tactile bump strip (canvas normal map). Added wall-base grime, floor drains (grate + rim), oil stains, muddy footprints, water trails, chipped-tile decals on the nosing, rust along rail feet, tighter ballast tiling, and wet patches on dry track beds.
- Shots: notes/shots/v4-before-*.jpg (gameplay camera, in-game lighting) and v4-after / v4-platform-floor, v4-track-bed, v4-clutter-after.

## v5 — realistic loadout guns + laser sights on every gun
- The two "newer" loadout guns were `p45` (.45 COMPACT: just the MyChief Glock-style pistol rescaled and tinted) and `carbine` (5.56 CARBINE: boxes and cylinders). No licensable realistic AR-15 exists (Poly Haven has none; the CC0 AR models found are AI-generated/untextured or PSX low-poly), so both were replaced by real hand-modelled CC0 Poly Haven models by Mateusz Sadek:
  - `p8` "8-SHOT STEEL-FRAME PISTOL" = Poly Haven *Service Pistol* (4k PBR, wood grips, separate slide + magazine + hammer). 8 rds, 38 dmg, 0.30 s, 1.9 s reload.
  - `rifle` "7.62x54R BOLT-ACTION RIFLE" = Poly Haven *Bolt Action Rifle 7.62* (Mosin-type with PU scope). 5 rds, 90 dmg, 120 m, bolt cycle 0.95 s (bolt handle lifts, slides back, ejects brass), loads one round at a time through the open action, always chambers when the reload ends.
  - Old ids are migrated on load (`p45`->`p8`, `carbine`->`rifle`).
- Real recordings added: OpenGameArt "Gunshot Sounds" (Vincent Sevedge, CC-BY 3.0): 4 Mosin-Nagant shots -> rifle, 3 CZ-52 shots -> steel pistol. Bolt cycle reuses the MyChief slide/pump recordings (pitched/layered). No synthesized sound.
- Weapon light on both new guns is the MyChief compact light (clip-on under the barrel/handguard). `src/laser.js`: per-frame ray from the muzzle along the aim direction -> first of level (rayLevel), water surface, enemy (rayHit); dot sprite (screen-size compensated so it is ~22 px desktop / ~30 px phone), emitter glow at the light, thin additive beam (fades out if nothing is hit). `Player.fire()` now aims bullets at the dot. Setting "Laser sights" (default on). No camera shake anywhere.
- Test hooks: `?sid=p8&pri=rifle` choose guns in test mode; tools/lab/side.cjs / bbox.cjs for model measurements.

## v6 — carbine back, hands, mounts, laser occlusion, loadout preview
- **5.56 CARBINE returns** (`carbine`, loadout primary, alongside the bolt rifle): Tabasco's low-poly M4 (OpenGameArt "Various Small Arms", CC-BY 3.0 / CC0) converted from Blender 2.49 -> GLB (`assets/models/ar_carbine_base.glb`, scaled to 0.84 m, UV'd, smoothed), re-skinned with PBR (acg_rubber metal/polymer), own STANAG 30-rd magazine (extruded curved profile, ribs, floor plate), handguard ribs + delta ring, weapon light + laser on a modelled clamp. Auto/semi: V key, or tap the gun name on a phone. Sounds: Free Firearm Sound Library AR-15.
- **Sounds**: Free Firearm Sound Library (CC0): Mosin (rifle), Bersa .380 (steel pistol), AR-15 (carbine). Removed the OpenGameArt Sevedge set.
- **Mounts**: ringBand() extruded clamp + lug + thumbscrew for p8 (barrel clamp), rifle (forend band) and carbine (handguard clamp).
- **Laser occlusion**: dot + beam now depth-tested, pulled 0.5 m toward the camera along the view ray (perspective-compensated) so lane clutter doesn't swallow it but foreground pillars/pipes hide it. Beam is a camera-facing 3D quad.
- **Hands**: long-gun support hand sits tight under the forend with wrapped fingers; carbine support point moved; rifle is canted/pushed out while loading so the open action + round show.
- **Bug found + fixed**: the Poly Haven service pistol GLB has a second 'slide-back' copy (*_b) and an empty magazine 0.15 m above the gun; they rendered as a floating pistol since v5. Now hidden.
- **Loadout preview**: shows the selected gun (primary on open, switches on pick), slow sway camera close on the upper body, key+rim lights, character shifted right of the panel on phone.
- Test tools: tools/guns6.py, hands6.py, pair.py, lo6.cjs, occ6.cjs, v6check.cjs.

## v7 — milestone 1 (items 1–4)
- Director (game.js director/reappear/waterZoneAt): one monster active near the player. In a flood zone only that zone's water crawler; dry monsters back off out of sight (Enemy.offUpdate: walk away / crawler sinks) and go dormant. Leaving water: crawler sinks away, one dry monster may return after ~6 s. Titan only spawns on dry ground when nothing else is active. Fewer spawns; train spider + train-ceiling crawler + lurkers removed.
- Survivor safety: hp 60→160, damage ×0.4 (×0.22 while cowering), 2 s invulnerability after a hit, shuffle-back flee + huddle with whimpers/frightened breathing; monsters prefer the player (survivor target penalty 1.5→9); telegraphs: stalker 0.55 s wind-up + growl, crawler crouch before leap and 0.45 s swipe wind-up, water crawler 0.42 s.
- Floats: swept landing (+0.14 m), foot-width check for floats, coyote 0.14 s, jump buffer 0.16 s. Hoppables = wet pallets/wooden crates only, yellow tape stripe + top-edge highlight fading in within 3.2 m. Junk (cardboard/plastic) is half-sunk, tilted and pushed off the lane.
- Doors: d1 x40 open, d2 x97 jammed (crowbar timing: 3 hits in green), d3 x153 stuck (barge: fill meter), d4 x211 jammed, d5 x256 stuck. Noise alerts monsters (hear), no spawns. Overlay #mg (big PRY/BARGE button, BACK; Space/E/Enter/click). State saved in flags.doors.
- Tests: tools/v7check.cjs (desktop + mobile) 0 errors; shots notes/shots/v7_d*/v7_me_*.

## v7 — milestone 2 (guns, light mounts, HELL PIPE UI, survivors, gear)
- Guns: `magnum` .44 MAGNUM REVOLVER (6 rds, 125 dmg = one-shot on lurker/crawler/stalker; brute/titan/armored wcrawler excepted; 0.85 s, 3.6 s swing-out reload: crane opens, all six eject, reload, close; recoil kick, no camera shake), `smg` .32 MACHINE PISTOL (Kutejnikov CC-BY 4.0 via MyChief), `dbarrel` 12GA DOUBLE-BARREL (rareboy CC0 mesh, Poly Haven walnut + blued steel PBR, break-open reload).
- Light mounts (weapons.js mountLight): rays measure the real gun underside, the light's top is placed on it; `rail` = Picatinny section with cross slots (smg, carbine); `ring` = barrel ring + clamp block + rail adapter (magnum, p8, rifle); dbarrel = steel strap round both barrels + forend rail. Pistol (rail in model) and shotgun (integrated MyChief light) unchanged. Close-ups: notes/shots/v7-mt-e-<gun>-{R,L,U,W}.jpg.
- HELL PIPE UI (Game Boy final): src/game-boy-ui.css/js, boot block replaced, main.js GBUI.setProgress/ready/hide, icons + og:image meta, theme-color #0b1214. Shots v7-gbui-title-d/m, v7-gbui-menu-d/m.
- Survivors (Game Boy CC0 MakeHuman): src/survbody.js lazy-loads woman/commuter/worker after boot (LOW/phone: 1024/512 webp + quantized, ~2 MB each), swaps the procedural body when loaded; per-clip foot lift; Cower_Loop near monsters, Idle_Scared_Loop when a monster is within 9 m, Limp_Loop + slower when hp < 100. Woman's shirt logo painted out (/tmp/surv/suit_fix.webp).
- Gear (item 6): MyChief cosmetics baked onto the body skeleton (body.js gearGeo): plate carrier (decimated 37k→15k, re-tinted), cargo pants (tucked into boots), tactical boots (UBC feet hidden), optional GP-5 hood mask, short gloves option; navy / ranger long-sleeve combat shirt under the carrier. mc_mask kept as default. Patrol cap dropped (clipped through the mask hood).
- Bug: `new Human` 'scene' crash → model-load retry in assets.js.

## v8 (HELL PIPE playtest fixes)
- Run pose: running (speed>2.7, grounded, not aiming/firing/reloading) blends the arms into low-ready (pistols) / patrol carry (long guns) with run-cycle bob and sway, laser fades out, snaps back to aim on fire/aim. Fixed a cooldown-gate bug for fast guns.
- Loading screen: only the page-boot shows it. iOS Safari reloads the page under memory pressure, so mid-game reloads now resume silently (sessionStorage hp.live + save -> continueGame, tiny RESUMING chip, no #boot). webglcontextlost -> silent reload. Survivor models now load on proximity (<60 m), one at a time, instead of all at boot (less memory).
- Water: recessed track troughs (ramps + retaining wall under the bench, water 0.2 m under the track edge), pits at -0.5, water confined to the track bed, station visual waters removed. Wcrawlers spawn at trough depth.
- Floating debris: removed all props/litter/flotsam over water; only the walkable pallet/door hops stay, 1.5x longer, yellow tape + highlight edge kept.
- Tests: tools/v7check.cjs desktop+mobile 0 errors; tools/resume8.cjs desktop+mobile (boot never visible, state play).
- Shots: v8-run-{magnum,carbine}-{a,b}, v8-water2-{t1,t3,pit1,pit2,ps}, v8m-water-t1.

## v9 — ending foot-slide fix + player run (mocap)
- Ending (Ferris Ave outro): the outro set P.vx AND moved P.x, and P.update integrated vx again, so the agent moved ~2x the intended speed (~2.8 m/s) against a walk clip of ~1.06 m/s -> feet slid. Fix: outro sets vx = 0 and moves 1.3 m/s once; the cineAnim branch stride-matches (timeScale = actual ground speed / 1.06) only in the outro (h.outroWalk flag, so the intro kneel/stand is untouched) and blends to Idle when the agent stops at x=276. A first version of the idle switch fired on the very first outro frame (_cx undefined -> speed 0) and left the agent idle the whole outro; fixed by treating the first sample as moving and re-entering Walk when moving.
- Survivors in the outro/gameplay: follow target now interpolated along the breadcrumb trail by arc length (was a discrete crumb -> stop-go + clip flicker); anim speed from actual displacement; walk/jog/limp divisors matched to measured clip ground speeds (GB survivors walk 0.92 / jog 4.8, fallback rig walk 1.06 / jog 5.6), jog hysteresis 2.6/2.2.
- Player run: new Run_Loop from CMU mocap 09_05 (free for all uses; credited in CREDITS.md + in-game credits), retargeted to the Quaternius rig, in-place, looped (tools/lab/v9/retarget.py, splice.py). Hips lowered 0.046 m so the stance foot meets the floor (lab gmin 0.012 vs Walk 0.014). Run selected above 2.7 m/s (2.3 to stay), timeScale = speed / 3.0 (clip ground speed ~3.0); walk divisor 1.7 -> 1.06 (stride-matched); 0.32 s crossfade into/out of run. v8 low-ready/carry kept (runK=1 while running with carbine).
- Logs: outro agent Walk ts 1.23 (=1.3/1.06), survivors Walk ts 1.41 (=1.3/0.92), all idle after stopping at 276. Run: vx 4, Run_Loop ts 1.33 (=4/3.0). Walk: vx 2, Walk ts 1.89.
- Tests: tools/v7check.cjs desktop (v9d) + iPhone 844x390 (v9m): ERRORS 0. Mobile ending log matches desktop.
- Shots: notes/shots/v9-ending-std-a.jpg (outro, all four walking), v9-run-final-pistol-a/b/c.jpg, v9-run-final-carbine-c/d/e.jpg.

## v9 — chapters (WIP, not pushed)
- Chapter registry: src/chapters.js (5 chapters: Harlow Line, Calder Yard, Deep Pump Station, Old Mercer St, Outfall; unlock + saved-chapter keys). level.js: buildLevel(scene, quality, chapter); chapter builders register in CHAPTER_BUILDERS (src/levels2.js) to avoid circular imports; water meshes + merge moved into finishLevel() so chapters share them; service doors and float ranges parameterised (L.bdoorDefs, L.floatRanges).
- Flow: main.js picks chapter from ?ch=N or the saved chapter of the saved progress. Ending screen gets NEXT CHAPTER (unlocks N+1); main menu gets CHAPTERS (locked until unlocked). Chapter switches reload the page with the silent-resume path (no loading screen).
- Chapter 2 Calder Yard blockout: yard office (brick), depot hall with inspection pit 30..52 (flooded), open storage yard with flooded trough 92..118, wheel shop with survivor Luis Ortega (worker model), pry door at 70, barge door at 140, radio lines y_*, objective text.
- Known issues in ch2: hall/pit too dark and flat (no readable rails/rolling stock), bench collision at 0.6 vs visual, survivor crouch pose odd, Harlow radio/objective strings reused in places.

## v9 — chapter 2 Calder Yard polish (ac6f409 + log)
- Hall: back wall replaced by a brick colonnade opening onto a rear storage bay (second track at walkway level, 3 stored work cars: boxcars CY 214 / CY 330, flat wagon CY 087). Foreground track in front of the raised side walkway has ties + rails, readable at the bottom of the frame.
- Side walkway now extends to z 0.3 under the play lane, with steps from the office floor (walk test: office y 0 -> hall y 0.6 at x 6.7). Player no longer looks like it floats.
- Pit: low caged lamps in the pit (assigned on LOW), yellow/black hazard band on the pit edge face. Pit hop-pallets removed (walkway is continuous over the pit).
- Yard: siding along the back wall with boxcars CY 118 (blue) and CY 205 (green), extra bulbs.
- Luis: Sitting_Idle_Loop on a plastic crate.
- Strings: survivor HUD count, ending stats, outro dispatch line, ending title (CHAPTER 2 COMPLETE), boot/menu kickers and tag come from the loaded chapter.
- Flow: fixed crash on fresh chapter switch (save had no player state). Chapter select: ch2 loads via silent reload into play, boot hidden. Silent reload mid-ch2 restores x 64 / checkpoint. Unbuilt ch3-5 show COMING SOON and NEXT CHAPTER is hidden until a builder exists.
- Checks: tools/chcheck.cjs ch2 desktop + iPhone 844x390: ERRORS 0.

## v9 — chapter 3 Deep Pump Station (+ cheap ch2 fixes)
- Chapter 3 builder (src/levels2.js `pump`): access gallery (start) -> interceptor tunnel (side bench 0.5 over a low-water channel) -> pump hall (brick, 3 vertical pump sets with suction pipes, discharge header, flooded sump 100..122 in front of the bench) -> screen chamber (two face-on bar screens, rake carriage, screenings skip, survivor Renee Cole sitting on a crate) -> sluice gate exit. Radio lines p_*, objective, checkpoints, 1 monster per area (stalker 44, wcrawler in the sump, stalker 186).
- Fixes: access-gallery sign moved between wall ribs and its texture widened (subtitle was clipped); screen chamber floor now reaches the foreground (bottom of the frame was a black void); interceptor channel water -0.18 -> -0.02 and sump water -1.3 -> -0.05 so the water is inside the frame (both still >= 0.5 m under the bench edge); sump crawler moved to the new water level; fluorescents/bulbs added in the screen chamber.
- Cheap ch2 fixes: pit water -0.45 -> -0.1 plus floating planks/crate/drum (pit water + rails now visible at the bottom of the frame); work cars get lighter liveries, bogie side frames, end ladders, roof vents; siding ties shortened so they no longer cover the camera-side bogies; rear-bay and yard lights moved in front of the stored cars' camera side (they were behind the cars / inside them).
- Flow: chapter select shows 3. DEEP PUMP STATION selectable once unlocked, 4-5 COMING SOON. Ch2 end screen: NEXT CHAPTER: DEEP PUMP STATION -> loads ch3 in play, boot hidden. Silent reload mid-ch3 stays in ch3. Ch3 end: CHAPTER 3 COMPLETE, NEXT CHAPTER hidden (ch4 not built).
- Walk test: gallery y 0 -> bench y 0.5 through the steps at x 12..13.6.
- Checks: ch3 desktop (dch3f) + iPhone 844x390 (mch3e): ERRORS 0. ch2 iPhone (mch2m): ERRORS 0. Harlow regression v7check (ch3reg): ERRORS 0.

## v10 — Renee white face fix
- Cause: the woman model's skin texture is very pale (mean ~0.85 R); under the flashlight (spot intensity 360) the lit face clips to a blank white blob at gameplay distance. Texture itself is intact (close-ups show eyes/brows/lips). Luis (worker, darker skin) is readable, unchanged.
- Fix (src/survbody.js fixPaleFace, woman model only): per-vertex head-bone weight stored as attribute `aHead`; shader scales `outgoingLight` on the head only by 0.08 where the lit result is bright (smoothstep 0.25..1.2), so arms/hands and dim lighting are unchanged.
- Shots: notes/shots/v10-face-fix-renee-before-after-a.jpg, v10-face-fix-renee-game-a.jpg, v10-face-fix-renee-close-a.jpg.

## v10 — chapter 4 Old Mercer St
- Chapter 4 builder (src/levels2.js `mercer`, registered as CHAPTER_BUILDERS[4]): closed street entrance passage (brick, bricked-up street stair with plywood + CLOSED sign, old ticket booth, bar turnstile line, OLD MERCER ST / CLOSED 1978 sign) -> old tiled platform 8..196 (warm cream glazed tile, mosaic bands, cast-iron columns with caged bulbs, old benches, boarded news kiosk NEWS · CANDY, boarded wall openings, floor litter + abandoned belongings) -> squatter camp 165..175 (cardboard bedding, crates, suitcase, survivor Owen Briggs sitting on a crate) -> sealed exit (steel gate + EXIT SEALED notice). Doors: pry steel door 72, barge timber door 136. One monster per area (stalker 40, ceiling crawler 108, stalker 184). Checkpoints -3, 66, 130.
- Track bed in front of the platform: the bottom strip of the frame is the vertical front face of the platform body (camera at y 2.7 / z 7 looks nearly level), so the rails/water on the track top are never in frame. Camera-side lights added earlier lit that face into a bright gravel band; removed, so the strip is dark like Harlow's platform.
- Radio lines m_entry, m_plat, m_cp1, m_mid, m_cp2, m_camp, owen.
- Owen (commuter model) had the same blown-out white face as Renee; pale-face fix now also applied to the commuter model.
- Flow: ch3 end screen shows NEXT CHAPTER: OLD MERCER ST (ch 4).
- Checks: ch4 desktop (dch4c) + iPhone 844x390 (mch4b): ERRORS 0.
- Shots: notes/shots/v10-ch4-entry-a.jpg, v10-ch4-turnstiles-a.jpg, v10-ch4-kiosk-a.jpg, v10-ch4-camp-owen-a.jpg, v10-ch4-exit-a.jpg, v10-ch4-iphone-camp-a.jpg, v10-ch4-iphone-turnstiles-a.jpg, v10-ch3-end-next-ch4-a.jpg, v10-ch4-owen-face-a.jpg.

## v10 — cheap ch4 fixes
- CLOSED sign: reads CLOSED / STATION CLOSED 1978 (subtitle shortened so it fits), moved left/up so the agent no longer covers it.
- Exit notice: EXIT SEALED / NO WAY UP · MERCER ST CLOSED 1978 now on the back wall facing the camera (was on the side-on gate, unreadable).
- Ticket booth: open frame with a lit walnut interior, shelf, toolbox, can, grille bars (was a black box).
- Turnstiles: waist-high tripod turnstiles (iron cabinets, rotor hub, three light metal arms) replace the bar line.
- End screen: NEXT CHAPTER label no longer wraps (nowrap); ch4 end shows NEXT CHAPTER: OUTFALL.
- Ending radio: FEMA "come inside" only in ch1; ch2-4 Dispatch "You're out of <place>, agent. Keep moving." + survivor line.
- Note: local test server 8140 served stale ES modules; tests now use a fresh server (port 8155).

## v10 — chapter 5 Outfall (final chapter)
- Builder `outfall` (src/levels2.js, CHAPTER_BUILDERS[5]): service junction (concrete culvert, OUTFALL sign, pipe mouth, bench, barrel, crates) -> outfall tunnel (raised walkway with yellow edge over a running channel, big rusty pipe on brackets, OUTFALL TUNNEL sign) -> pry steel door -> gate chamber (sluice gate 2 with frame, spindle, gearbox + handwheel; Nadia Serrano, outfall maintenance worker, sitting on a crate with her kit) -> barge steel door -> rising tunnel (walkway ramps 0.45 -> 2.25 with a handrail; channel and water climb with it) -> outfall mouth: big daylight opening in the back wall onto the riverbank (sky, far tree line, river, near bank) behind a steel trash rack.
- Radio lines o_entry, o_tunnel, o_cp1, o_chamber (Nadia on radio), o_cp2, o_rise, nadia.
- Ending: end trigger x 186.5, outro camera centred on the daylight portal; agent and Nadia walk into daylight; Dispatch: "Daylight, agent. You brought her out. It's over..." End screen: ALL CHAPTERS COMPLETE (one line), no NEXT button, "Daylight. Everyone made it to the surface."
- Checks: ch5 desktop (dch5v10a) + iPhone 844x390 (mch5v10a): ERRORS 0. ch4 regression desktop (dch4v10f) + iPhone (mch4v10f): ERRORS 0.
- Shots: v10-ch5-junction-a, -tunnel-a, -gate-a, -nadia-a, -nadia-face-a, -ramp-a, -mouth-a, -ending-daylight-a, -end-all-complete-a, -iphone-nadia-a, -iphone-mouth-a, -grid-a; v10-ch4-end-next-outfall-a, v10-ch4-fix-closed-booth-a, -turnstiles-a, -exit-sealed-a.

## v11 — boot/loading screen art (operator silhouette)
- New boot art `assets/ui/boot-art.svg` (hand-drawn vector, 1024x569): slate blue-grey gradient with soft diagonal light streaks; left edge pure-black operator silhouette in profile facing right (FBI ball cap with brim, headset ear cup + boom mic, collar/shoulder) with red-orange rim light and a glowing red eye + horizontal lens-flare; glowing ECG line from the chest rising right with one sharp spike; stencil HELL PIPE title (Allerta Stencil, outlined, converted to paths) above the line, right of the operator.
- Loading indicator: bright pulse travels along the ECG line (CSS animation inside the SVG background; disabled for reduced motion). Small "LOADING ASSETS… NN%" bottom-right. No shake.
- Fixed a dark band/dark spike interior over the ECG line: the two pulse paths had no `fill`, so SVG filled them black.
- iPhone landscape: art anchored top (`center top` + `xMidYMin slice`) so the cap/headset are not cropped; TAP TO BEGIN + hint moved bottom-right, clear of the ECG line.
- Old plain logo hidden on boot (markup kept, `.gb-logo` display:none).
- Silent resume: with `hp.live`=1 + save, boot hidden from the first paint and gameplay resumes directly.
- Checks: tools/v7check.cjs desktop + iPhone (local 8155): ERRORS 0 / 0. iPhone safe-area simulated (L/R 47, bottom 21): status, TAP TO BEGIN and hint inside safe area.
- Shots: notes/shots/v11-loading-desktop-loading.jpg, -desktop-title.jpg, -iphone-loading.jpg, -iphone-title.jpg, -iphone-safearea-loading.jpg, -iphone-safearea-title.jpg, -resume-skip.jpg.

## v11b — boot art polish (gas mask operator)
- Reworked the operator silhouette in `assets/ui/boot-art.svg`: FBI ball cap with a shorter curved brim and thickness, front-panel seam and crown button (no more duck-bill). Headset is a thicker ear cup with an inner ring, a yoke from the band over the cap, and a slim boom to a comms socket on the mask.
- Bare face replaced with a tactical respirator in profile: circular eye lens with the red glowing eye showing through it, a front filter canister with a collar and barrel ridges, and harness straps routed around the ear cup (not through it).
- Internal red-orange rim lines pick out cap seams, mask edges and straps, collar, vest/plate-carrier edge, shoulder strap, and the arm line. Black silhouette + thin glowing lines only. Collar hook removed from the outline.
- Diagonal light streaks a bit stronger (gradient mid opacity .22→.40, slightly tighter blur). Travelling pulse longer/brighter (dash 130, 2.6s loop) so it reads as the loading indicator.
- Same palette, title, composition and layout. Silent resume path unchanged.
- Checks: tools/v7check.cjs desktop + iPhone (local 8155): ERRORS 0 / 0.
- Shots: notes/shots/v11b-loading-desktop-title.jpg, -iphone-title.jpg, -desktop-loading.jpg, -iphone-loading.jpg.

## v11c — boot screen: 3D rim-lit gas-mask operator replaces the hand-drawn vector (Dec 3, late)
- Aidyn rejected the v11b vector gas-mask operator ("looks weird… the lines don't even make sense"). Removed the vector operator group from `assets/ui/boot-art.svg` (background, streaks, ECG, pulse, stencil title unchanged).
- New operator layer `assets/ui/boot-operator.webp` (2048x1138, lossless WebP, ~194 KB): offline headless-Three.js render (`tools/lab/bootop.html`) of the game operator (Quaternius UBC body) in the GP-5 rubber hood gas mask + rain shell, Idle_Loop t=0, profile facing right (ry=90). No front/fill light: red-orange (#ff4a2a) rim directional (ra=30, re=10, ri=8) + fresnel rim (pow 8, k 2.5). A separate white matte pass gives an opaque silhouette alpha so the body stays pure black over the slate background. Interior shoulder glow softened by distance-from-edge (floor 0.35). One glowing red eye point in the mask lens with a short horizontal flare to the right (drawn as a light overlay so it extends past the silhouette).
- Placement: scale 1.2x of the 2x render, shifted so the back/arm is cut by the left edge; head-and-shoulders top to bottom.
- CSS: `#boot.gbui` now stacks operator webp over boot-art.svg, both `center top / cover`. Note: Chrome drops a multi-layer `background:` shorthand that has the colour in the first layer, so longhands are used.
- Checks: v7check desktop and iPhone 0 errors; silent resume still skips boot.
- Shots: notes/shots/v11c-loading-desktop-title.jpg, notes/shots/v11c-loading-iphone-title.jpg.

## v11d — travelling ECG pulse is an inline SVG so it animates on iOS (early Dec 4)
- Aidyn liked the v11c 3D operator and asked for the lighter glow to run along the heartbeat line again and again, on desktop and iPhone, during loading and after TAP TO BEGIN.
- CSS `stroke-dashoffset` animations inside a `background-image` SVG do not run on iOS Safari. Removed the pulse paths from `assets/ui/boot-art.svg` and put an inline `#bootEcg` SVG in `index.html` (same 1024×569 viewBox and `xMidYMin slice` as the art, so it stays aligned with the static ECG under `cover` / center-top). CSS animation in `src/game-boy-ui.css` is on by default and only stops if `prefers-reduced-motion: reduce` is actually reported (pulse also hidden then). Nothing else moves; no shake.
- Pulse: near-white core (`#fff8f2`) with a mid orange stroke and a wide `#ff4a2a` bloom. Dash is 110 with a 1090 gap so it starts at the chest, travels through the spike, leaves the right edge, then loops (2.4s), with no wrap-around double pulse. Keeps running in both `data-state=loading` and `title`.
- Checks: v7check desktop + iPhone (local 8155) ERRORS 0 / 0.
- Shots (0.5s apart, chest / spike / mid-right): notes/shots/v11d-pulse-desktop-1.jpg … -3.jpg, v11d-pulse-iphone-1.jpg … -3.jpg; also loading-state set `v11d-pulse-*-loading-*.jpg`. Movie: notes/shots/v11d-pulse-iphone.mp4 and .gif.

## v12 — economy, missions, armory, Obsidian MK-IV + NVG (Dec 11 2026)
- src/v12.js (init from main.js): coins persisted in localStorage `hp.econ.v1` (survives silent resume). Coins per player hit (batched per frame, floating "+N" at hit point) + bounty on kill ("+40 COINS · STALKER"), static hit marker (white, red on kill), zero shake.
- Bestiary/INTEL tab: 10 monster entries with tier, bounty, per-hit coins, kill count; unknown until encountered. Elites from chapter 3 (Pale Crawler / Elder Stalker: ~1.8–2x HP, larger, darker).
- 16 missions over 5 chapters (checkpoint / kill / elite kill / rescue / finish), compact HUD objective line, paid once.
- ARMORY (menu: ARMORY / SHOP + MISSIONS & INTEL; pause: ARMORY, MISSIONS; chapters panel: ARMORY): GUNS (prices 0–2200, stats), GEAR, MISSIONS, INTEL tabs; buy/equip; loadout screen locks unowned guns.
- New 7.62 SUPPRESSED DMR (carbine receiver + can + 4x optic, 58 dmg, 20 rds).
- src/armor.js: Obsidian MK-IV procedural angular glossy black plates (clearcoat), quad-tube NVG helmet, body, gloves, boots; under-suit turns black; Matte Stealth variant. Other cosmetics: Urban Operator Rig, Hazmat Recon, Night-Ops Visor (preset looks).
- NVG: render.js scene→HalfFloat RT→intensifier shader (gain, P43 green, grain, raster, tube vignette) + IR hemi boost. N key on PC, NVG touch button (only with helmet). Weapon switch: 3 = sidearm, 4 = primary, mouse wheel; SWAP button on phone.
- Shaders: MED/HIGH lens grade pass (vignette, slight edge CA, grain); wet puddle shader on floor materials (all qualities).
- v7check desktop + mobile: ERRORS 0. Shots notes/shots/v12-*.jpg.
- v12b (Aidyn feedback): Obsidian helmet replaced by black knit balaclava (head+neck) + sleek high-cut gloss-black ballistic helmet (rails, ear cups, shroud, counterweight) with quad-tube panoramic NVG on the front mount. Gas mask fully suppressed with the helmet (head/neck gear + skinned hood/mask hidden); Customize GAS MASK shows "Can't wear a gas mask with this cosmetic" and locks the chips; Armory helmet/full-set cards show the same notice. Boots: real skinned boot mesh on BOTH feet turned glossy clearcoat black + ankle guards (old floating slabs removed). Armory/Customize preview: cool rim + spec key + low foot fill light, camera pulled back/up. Lab close-ups notes/shots/v12-obsidian-lab-full.png / -helmet.png. v7check desktop + mobile ERRORS 0.

## v12c — real 3D armor models (local only, NOT pushed — waiting for Aidyn's OK on pictures)
- Removed all procedural RoundedBox armor/helmet. Obsidian body = the real plate carrier/clothes already on the operator, re-tinted matte black (no clearcoat). Boots matte (rough 0.64, no clearcoat) on both feet.
- Real GLB helmet (Mint "Military Combat Helmet", CC0) + procedural lathe quad-tube NVG (N / NVG button still works). Balaclava kept under the helmet; fixed black nose holes (zero normals in the shell → rebuilt radially; small boundary loops filled).
- Extra Armory GEAR items: PC-7 plate carrier (Mint vest), tactical assault pack (Mint backpack), Spectre sci-fi helmet (Khronos SciFiHelmet, CC0, NVG), ranger-green ballistic helmet. All lazy-loaded via loadGear(), WebP textures, simplified (~0.5–1 MB each).
- Gas mask still hidden with any helmet; notices in Customize + Armory.
- Shots: notes/shots/v12c-obsidian-full.png, v12c-obsidian-helmet.png, v12c-extra-armor.png, v12c-armory-gear.jpg, v12c-customize-notice.jpg.
- Known flaws: real vest has yellow "FBI" chest print; Mint models are AI-generated (CC0); carrier/pack are rigid (can clip in some animations); sci-fi helmet is bulky.

## v12d — Aidyn's preview fixes (local only, NOT pushed)
- PC-7 carrier lowered/rescaled (w .54, y -0.03, depth x1.22, height x0.95): plates over chest/ribs, straps rest on shoulders (front, side, back checked).
- Sleeves taper to the wrist (no flared cuff); cuff hem slimmed. Gloves: fuller shell (palm 5.8 mm, fingers 3.2 mm), gauntlet cuff over the sleeve end, raised knuckle ridge, coarse cordura normal (ns 1.5), roughness .84 (Obsidian gloves .84 too).
- Knee pads slimmed on all outfits (scale 1.42/1.0/1.45 → 1.0/0.88/0.92).
- Balaclava: Taubin-smoothed face so the knit bridges over lips, nostrils and eye sockets; cylindrical UVs + procedural rib-knit diffuse/normal, roughness .92.
- FBI patches hidden when Obsidian body or PC-7 carrier is worn.
- Shots: notes/shots/v12d-obsidian-full.png, v12d-obsidian-helmet.png, v12d-extra-armor.png.

## v12e — slimmer arms + featureless knit balaclava (local only, NOT pushed)
- body.js slimArms(): upper arm x0.72, forearm x0.80, shoulder cap x0.72 radial pull toward bone axis (tapers back to 1.0 at the wrist so gloves meet cleanly). Shirt materials roughness 0.82.
- Balaclava: face zone is replaced by a max-then-Gaussian radial blur (bridges nose/lips/sockets), radial shading normals, dark recessed eye slit via vertex colour, no shadow acne; rib-knit texture rough .92.
- Real NVG search: no ungated, permissively licensed human-made GPNVG/PVS model found (see report). NVG is still procedural.
- Shots: notes/shots/v12e-obsidian-full.png, v12e-obsidian-helmet.png, v12e-extra-armor.png.

## v12f — hand-built GPNVG-18 + L4 G24 mount (local only, NOT pushed)
- New src/nvg.js: 4 stepped lathe tubes (rear housing, main body, knurled focus ring, chamfered objective bezel with recessed domed coated lens, rubber eyecup), outer tubes splayed 13 deg, chamfered bridge/wings, IPD knobs, hex bolts, dovetail shoe, power port; 2-stage articulating mount with hinge pins, height wheel, breakaway lever and baseplate raycast-snapped to the helmet front shroud; rear ribbed battery pack + TubeGeometry cable snapped to the helmet's outer surface. Merged per material (6 draw calls). Falls back to the old NVG on error.
- Removed the inner liner sphere (it showed through the cheek as a grey patch).
- Shots: notes/shots/v12f-nvg-closeup.png, v12f-obsidian-full.png.
