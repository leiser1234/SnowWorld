# SnowWorld • Games, controls and physics

[Play SnowWorld](https://leiser1234.github.io/SnowWorld/) · [Test a controller](https://leiser1234.github.io/SnowWorld/remote.html) · [Repository](https://github.com/leiser1234/SnowWorld)

This guide covers **ten launcher games**, including Freestyle Skiing. The public site can lag behind local development. The physics values below are game tuning parameters.

**For players** — Choose a game below. Each chapter explains how to start, what changes the controls during play, and how the game judges a run. [Controller setup](#controller-setup) covers button numbers, remapping and the Torsten layout.

**For development** — Start with [How the games fit together](#how-the-games-fit-together), [Saves and personal bests](#saves-and-personal-bests) and [Verification and release](#verification-and-release). File paths refer to the combined `SnowWorld-Pages` checkout unless identified as standalone. The standalone working folders are listed in the source map.

| Game | Players and format | Entry in the combined checkout |
|---|---|---|
| [Pine Hollow](#pine-hollow) | One player, five activities in a continuous playground | `play.html` |
| [Ski Racing](#ski-racing) | Solo, simultaneous split screen or untimed practice | `racing.html` |
| [Ski Jumping](#ski-jumping) | Solo or two alternating jumpers, three jumps each | `jumping.html` |
| [Freestyle Skiing](#freestyle-skiing) | Practice, race the computer or compete side by side | `freestyle/index.html` |
| [Free Ski](#free-ski) | Solo, two high-speed mountains and practice starts | `free-ski/index.html` |
| [Sliding](#sliding) | Solo, two people on one bobsled, or alternating timed runs | `sliding.html` |
| [Biathlon](#biathlon) | Solo or simultaneous split screen | `biathlon.html` |
| [Free Skating](#free-skating) | Figure skating or hockey, one or two players sharing a camera | `skating.html` |
| [Speed Skating](#speed-skating) | Solo, three computer opponents or simultaneous split screen | `speed-skating/index.html` |
| [Wingsuit](#wingsuit) | Solo or two pilots flying together in split screen | `wingsuit/index.html` |

## How the games fit together

The combined site starts at `index.html`. Choose a card with the arrows, D-pad or left stick, then press Enter or A. The top-left SnowWorld logo in a combined game links back to the launcher. Nested games use `../index.html`. The controller tester is a separate page. Use Pause → Menu in Wingsuit to change mountains without returning to the launcher.

**Opening a card loads a new document.** Each game creates its own simulation, scene, clocks and controller state. A change of activity *inside Pine Hollow* keeps the same snow, tracks and snowmen. Opening Racing instead creates a different Hacksaw Ridge. There is no transfer of the skier, weather, puck, stamina, live match or replay between pages. Two-player modes run locally in the same browser. There is no network matchmaking or central save server.

### What is actually shared

| Connection | What carries over | What to check after an edit |
|---|---|---|
| Four ski games | `ski-profile.js` reads the same Torsten preference on the same origin. Each game maps actions in its own input code. | Check both profiles, prompts, held actions, retries and the second racer. Reload other open pages to pick up changes. |
| Biathlon and Free Skating | Both pages load `biathlon-core.js` and `nordic-world.js`. Skating reuses Pine Run’s lake coordinates and ice, clears the foreground and lowers the shore. | Test both shores, the space behind each goal, the Biathlon lake and both starting views. Keep the combined lake changes when updating Biathlon. |
| Racing and Free Ski | Related steering and launch math. Skyfall uses a stored Knife Edge length as a scale reference. | Changing `race.js` does not retune Free Ski automatically. Check crest launches and landing zones separately. |
| Free Ski and Wingsuit | Wingsuit adapts Zermatt lodge, lift and forest designs to a landing field. | Separate scenery code and height fields. Changing the skiing village does not move the flight target. |
| Names reused across games | Pine Hollow and Racing each have Hacksaw Ridge. Sliding and Biathlon each have Glacier Pass. | Identify the HTML page before changing course data. Each has its own timing and rules. |
| Shared browser storage | A browser origin can share preferences even between different page paths. | Check [storage keys](#saves-and-personal-bests) before changing settings or records. |

### Source map

Standalone folder names are relative to the software projects directory. The site copies and working folders do **not** synchronize automatically. To change what the launcher runs, follow its link and inspect the scripts loaded by that HTML page. Preserve relative paths, query strings and the order of classic scripts, which share globals within a document.

| Standalone folder | Simulation and world in the combined site | Input, rendering and integration notes |
|---|---|---|
| `SnowWorld` | `world.js`, `build.js`, `ski.js`, `impacts.js`, `mountain.js`, `yeti.js` | `play.js`, `style.css`. Standalone `index.html` becomes `play.html`. |
| `SnowWorldRacing` | `race.js`, `alpine.js`, `skier.js` | Root `game.js` and `checks.cjs` belong to Racing. Use `racing.html` and `racing.css`. |
| `SnowWorldSkiing/SkiJumping` | `physics.js` → `jump-physics.js`, `arena.js` → `jump-arena.js` | `game.js` → `jump.js`, `checks.cjs` → `jump-checks.cjs`. Update the test import and use `jump.css`. |
| `SnowWorldSkiing/Freestyle` | In `freestyle/`, use `moguls.js`, `mountain.js` and `athletes.js`. | `freestyle.js` and `freestyle.css` use shared root assets. |
| `SnowWorldSkiing/ExtremeSkiing` | In `free-ski/`, use `glacier.js`, `ice.js`, `crevasse.js`, `village.js` and `rider.js`. | `descent.js`, `glacier.css`. The standalone home handler opens the selector. Keep the combined logo link to the launcher. |
| `SnowWorldBobsled` | `slide-physics.js`, `slide-resort.js`, `slide-track.js`, `slide-sled.js` | `slide.js`, `slide.css`. All three sports share this page. |
| `SnowWorldBiathalon` | `biathlon-core.js`, `nordic-world.js`, `nordic-skier.js` | `biathlon.js`, `biathlon.css`. The working folder retains the spelling “Biathalon”. |
| `SnowWorldFreeskate` | Shared Nordic files, then `lake-core.js`, `lake-scene.js` | `lake.js`, `lake.css`. This folder also contains earlier copies of other games. Import only the intended files. |
| `SnowWorldSpeedSkatingV2` | In `speed-skating/`, use `speed-core.js`, `speed-world.js`, `speed-skater.js`. | Copy the standalone `speed-skating.html` as `speed-skating/index.html`. Keep `speed.js`, `speed.css` and `speed-checks.cjs` there and point shared asset and home URLs up one level. |
| `SnowWorldWingsuit` | In `wingsuit/`, use `flight.js`, `world.js`, `village.js`, `ridge.js`, `pilot.js` | Keep `game.js`, `flight.css` and `checks.cjs` in the subfolder. Use the parent directory for Three.js, Nunito and `snow-remote.js`. |

The combined project bundles Three.js, Nunito, licenses, launcher images and `.nojekyll`. The game pages use a global `THREE`. A standalone build may reference `vendor/` instead. Copying a whole standalone folder over the site root can replace the launcher, Racing scripts, tests or the shared lake. Keep the original source when generating any single-file export.

## Controller setup

Click inside the game and press and release a button on each VOYEE. Verify both pads in `remote.html` if the game sees only one. Check each stick axis and button number. Two identical names are normal. The browser slot index distinguishes the devices, and there may be gaps. If both work in Windows `joy.cpl` but neither appears in the browser tester, retry in a focused Chrome tab and restart the browser before changing in-game mappings.

| Physical label | Browser index | Meaning |
|---|---|---|
| B / A / Y / X | 0 / 1 / 2 / 3 | SnowWorld follows the labels printed on the tested controller. |
| L / R | 4 / 5 | Shoulder buttons |
| ZL / ZR | 6 / 7 | Triggers, also labeled LZ / RZ in Pine Hollow |
| − / + | 8 / 9 | Minus and Plus or Start |
| R3 | 11 | Click the right stick |
| D-pad ↑ / ↓ / ← / → | 12 / 13 / 14 / 15 | Separate from the two analog sticks |
| Left / right stick axes | 0–1 / 2–3 | Usually horizontal then vertical. Pine Hollow supports axis reassignment. |

The controller’s printed **T** may be reserved by the hardware. **Keyboard T** is a separate key. A brief accidental tap of + should not reset a run. The usual controller hold is **0.6 seconds**. Keyboard retry timing varies by game.

### Remapping and the Torsten Button profile

- `remote.html` saves the selected restart button by device signature under `snowworld.remote.1.` plus the ID, mapping and button/axis counts. Identical models can share this setting while remaining separate players. **Sliding, Biathlon, Free Skating and Speed Skating V2** use that preference through `SnowRemote.reader()`. Avoid mapping restart onto another action.
- Pine Hollow uses its own **G** mapping screen. Ski Jumping has a separate button map. Racing, Free Ski and Wingsuit explicitly request #9. Free Ski also has a separate section retry. Loading `snow-remote.js` alone does not imply the tester can change a game's retry.
- The **Torsten Button profile** checkbox uses `snowworld.ski.torsten.1`. The profile affects Pine Hollow skiing, Racing, Free Ski and Ski Jumping, including both Racing players. Keyboard bindings stay fixed. An action may change when a player enters the air or finishes a run.

| Action | Default | Torsten |
|---|---|---|
| Sharp carve while steering | Hold Y | Hold B |
| Jump on skis | Tap B | Tap L |
| Hockey stop | L | Y |
| Push / tuck / pizza | ZL / ZR / R | Same |
| Pause in Pine Hollow skiing, Racing and Ski Jumping | X or − | − |
| Free Ski pause / retry section | X / hold − | − / tap X |
| Free Ski spread eagle in flight | ZL | B |
| Ski Jumping takeoff / landing | B / fresh ZL | ZL / fresh ZL |
| Ski restart when permitted | Hold + | Same |

Ski Jumping also accepts its mapped jump trigger on the inrun. Its X pause shortcut applies only when pause is on #8 and X is free. The default B action opens the hill menu outside a jump and takes off during the inrun. The Torsten option changes the takeoff action. It does not change the landing requirement.

### Sharing controllers

For simultaneous play, use separate pads, two keyboard layouts or a pad and keyboard. In Ski Jumping and Sliding competition the active player gets their own pad when two are present. With one controller, pass it between turns. Sample the idle pad’s button history too, so holding A through a handoff cannot trigger the next start. Sliding co-op has two different roles. Free Skating shares a camera. Racing, Biathlon, Speed Skating and Wingsuit each provide separate views.

## Saves and personal bests

A save belongs to a browser profile and origin. Local files, localhost and GitHub Pages may each have different storage. Moving files or switching browsers does not transfer records. A missing record on a new origin does not establish that an old one was erased. Keep unrelated settings and records when updating a game's storage format.

| Game | Browser storage | Boundary |
|---|---|---|
| Pine Hollow | `pine.settings`, `pine.voyee`, `pine.mountain` | Preferences, mapped controls, chosen skis and course. The code understands an older `pine.pad` layout. Snow, objects, tracks and the Yeti are in-memory state. |
| Racing | `swr.1.prefs`, `swr.1.records` and sessionStorage `swr.1.session` | Personal and tab-session bests are separate. Each record includes the five splits from that completed run. |
| Jumping | `sj1.prefs`, `sj1.pad`, `sj1.telemarkRecords` | Best landed distance and best landed points are independent maxima per difficulty. Both players and all winds share that difficulty's records. Current match and replay are in memory. |
| Free Ski | `snowworld.falcon.distance.1` and `snowworld.skyfall.distance.1` | Longest flight per mountain. |
| Sliding | `sws.1.prefs` and `sws.1.records` | Course, discipline and crew mode. Competition contributes to solo records. Preserve other entries if migrating these keys. |
| Biathlon | `snowworld.biathlon.2` | Course, stop count and penalty rule distinguish best times. Both racers can set the same local record. |
| Free Skating | Live lake state in memory | Possession, marks, attempts and scores belong to the current game. |
| Speed Skating V2 | `snowworld.speedskating.2` | Records and settings for the outdoor oval are separate from Sliding. |
| Freestyle Skiing | `moguls.event`, `moguls.hard`, `moguls.best.*` | Best score by mode and difficulty. The launcher remembers the last game in session storage. |
| Wingsuit | `snowworld.wingsuit.1.settings` and `snowworld.wingsuit.1.records` | Mountain, event and starting point distinguish records. Eagle’s Spine adds the `ridge-` prefix. Session bests and replay live in memory. |

### Simulation conventions

Pine Hollow, Racing, Jumping, Free Ski, Sliding, Biathlon, Free Skating and Wingsuit use **120 simulation steps per second**. Rendering follows `requestAnimationFrame`. Consume a tap once even when a display frame runs several physics steps. A hold continues across steps. Keep launch, retry, fire and reload edges separate from sustained input. A long stall can slow simulated time because frame deltas are capped.

Use metres, seconds, radians and m/s internally. Multiply speed by 3.6 for km/h. Gravity is 9.81 m/s². Y is up and downhill travel generally increases Z. Pine Hollow faces downhill at heading π, Racing at angle zero, and Jumping mirrors simulated lateral X when drawing. Check signs before porting movement or camera code.

## Pine Hollow

This is the shared winter playground. Moving between activities should preserve the world you just changed. The visible tracks and the extra speed on packed snow are part of the play.

**Setup.** Press G to inspect, pin or remap a pad. Automatic selection follows a newly pressed button or moved axis, then falls back to the current or first pad. A pinned pad takes priority while connected. Use the settings panel for stick swap, look inversion, sensitivity, dead zone, tree contact, sled steering and snow recovery. Escape or − opens options. H opens help.

| Activity | VOYEE | Keyboard or mouse |
|---|---|---|
| Move / look | Left / right stick by default | WASD / arrows or drag |
| Change activity | D-pad ↑ / ↓ in all modes | 1 snowballs, 2 building, 3 sledding, 4 catching, 5 skiing |
| Throw / enlarge / preview / charge | A / B / hold L / hold R | Space / B / hold L / hold R |
| Roll, lift or place / scoop or drop | A / B | Space / B |
| Select decoration / cycle style / clear / finish | L or R / A / B / X | Click the category / Space / B / E or Finish |
| Sled start / brake / return to top | A / hold B / X | Space / hold B / T |
| Catch a flake | Hold B beneath a crystal | Hold B |
| Ski equipment / course | A / R3 | K or B / C |
| Ski push / tuck / pizza | ZL / ZR / R | Space or Z / X / R |
| Ski jump / sharp carve / hockey stop | B / hold Y and steer / L | L / hold Shift and steer / Y |
| Step clear of a tree / restart mountain | D-pad ← or → / hold + | A or D / T |
| After the ski finish, switch to sledding | B | Space |

The ski rows use the default profile. See [Torsten](#remapping-and-the-torsten-button-profile) for the alternate actions. Outside skiing, D-pad ← / → and keyboard Q / Tab also switch activities. The workshop's clickable categories work without a controller.

### World layout and snow

- `world.js` constructs the terrain, lights, trees, cabins, targets and snowmen. `play.js` starts the player at (x, z) = (0, 13). Target centers are at (0, −2), (5, −7) and (−4, −12) in plan view. Pine Ridge starts the sled at (−16, −62). Keep a clear, flat building area and an open run-out into the meadow.
- The 96 × 168 m meadow spans X ±48 and Z ±84. A 0.2 m grid has 481 × 841 vertices. `base` holds terrain with slight surface detail, `depth` is signed displacement from fresh snow, and `pack` is compaction in [0, 1]. **Zero depth means fresh snow.** `floorAt` bilinearly samples base plus displacement. Use it for contact and settling. The larger-scale `land` function drives gravity so a rut cannot steer the next tick.
- `stamp` applies a radial falloff, updates the active and changed sets and returns the actual volume changed in m³. The usual lower limit is −0.68 m and the upper limit is +1.7 m. Footsteps, runners and rolling balls use shallower limits. `updateGround` refreshes affected heights, colors and neighboring normals. Static scenery is batched separately from mutable geometry.
- `snowfall` updates active cells roughly every 0.15 simulated seconds. It reads the four-neighbor average from a snapshot before applying changes. With `t = accumulated time / recovery seconds`, mixing weights are capped at 0.46 and use 13t for depressions versus 5t for piles. Displacement relaxes toward zero at 0.68t versus 0.20t. Packing decays by t. This fills holes faster than it flattens piles.
- Defaults are 120 s recovery, adjustable 15–600 s, 48% sled steering, 14% stick dead zone and tree contact off. F toggles 10× snowfall. Accelerate recovery without multiplying skier speed or projectile time.

### Activities

Use 1–5 for the five modes, WASD to move, arrows or mouse to look, G for controller setup and H for help. The default sticks are left for motion and right for view. Players can swap them. D-pad up/down switches activities even while skiing.

**Snowballs.** A throws, B builds up to size 4, R charges and L previews. In `play.js` the preview and throw share `launch`, `fly` and `impact`. Speed is `(16.35 + 9 × power) / (1 + 0.15 × (size − 1))`. Radius is `0.114 × size^0.76`. The larger ball trades range for size. Ground hits leave a mound plus a persistent visible deposit. Targets retain stuck balls. Deposits use batches of 256 instances and ground deposits settle as the surface recovers.

**Building.** In `build.js`, B scoops or deposits a shovel load while idle. A starts rolling. Integrate the volume actually removed by `stamp` and compute radius from `(3V / 4π)^(1/3)`. Do not give free growth for rotating in place. The three radii are 0.780, 0.605 and 0.472 m. At 99.5% fill, place the base on clear, level ground. Lift the next two and carry them within 3.3 m. Decoration requires sticks, hat, scarf, carrot, coal and buttons. L/R selects the category, A cycles three styles, B clears and X finishes. The workshop buttons also work with the mouse.

**Damage.** `impacts.js` keeps projectile and rider impacts separate. Snowballs deform an individual sphere down to 90% of its original local radius and add sway. They never dismantle a snowman. A rider scatters snow and accessories with energy capped at 15, scaled by speed × 0.46 on skis or × 0.115 on a sled. If changing the snowman model, update construction heights, collision centers, decoration groups and part indices together.

**Sledding.** A starts, B brakes, X resets. `slide` samples two runners at ±0.39 m before stamping the next tracks. Full packing lowers the base drag term by 32% and damps random wander. The cap is 24 m/s. Steering loses authority with speed. The slope smoothly eases onto the flat. Some drift is intentional, so repeated runs need not have identical times.

**Catching.** The character faces the camera and looks up. Hold B to open the mouth. Catchable crystals fall at 0.91 m/s with lateral sway and a ground ring. A catch needs horizontal separation under 0.92 m and vertical error under 0.39 m near mouth height 1.91 m. Decorative snow particles do not score.

### Hacksaw Ridge in the playground

`ski.js` starts at Z = −1200. The flag at −1183 locks the course until a summit reset. The S-shaped centerline is `−16 + 95 sin³(2πu)` over the approach to the sled ridge. The upper surface blends into the meadow over 38 m at the Z = −84 seam. The player skis through the ridge at −62, crosses the timing line at −6 and keeps steering to a stop. Avoid a teleport, a forced stop or a sharp seam.

`mountain.js` lets the player choose a ski independently of the gates. Powder blends in over lateral offsets 8.6–12.2 m. Jump launch speed scales with the square root of speed divided by 20 m/s.

| Ski | Relative length | Trail / powder limits, km/h | Turn multipliers | Launch at 20 m/s |
|---|---:|---:|---:|---:|
| Slalom | 1.00 | 108 / 108 | 1.00 / 1.00 | 4.70 m/s |
| Downhill | 1.34 | 130 / 62 | 0.90 / 0.44 | 4.70 m/s |
| Off-trail | 0.80 | 99 / 114 | 1.17 / 1.25 | 5.85 m/s |

- Let the skier choose a line. Local gravity creates downhill slip. `skiTurn` corrects near the outer 12 m of the playable perimeter. The trail center is a reference for scenery, snow type and boundaries.
- Forest density and size increase toward the outside. With tree collisions enabled, a glancing hit retains 79% speed. A central hit stops the skier. D-pad left/right moves clear. Tree collisions are disabled by default.
- Playground gates are two-pole openings. Downhill is 10.8 m wide, roughly every 57 m along Z. Slalom is 4.7 m wide, roughly every 23 m with 11 m combinations. Misses add 2 seconds. The dedicated Racing game's single-pole rules are separate.
- `yeti.js` allows one encounter per summit reset. Trigger on the upper hill at speed ≥3 m/s, within 26 m of the boundary and ≥18 m from center. The Yeti stays on the outside shoulder, at least 10.65 m from center. Slowing or stopping makes it leave toward the trees. Three continuous seconds of tuck make it fall behind and disappear only once behind and out of view. Preserve the distinction between `leaving` and `fallingBack`.

## Ski Racing

Choose a course with D-pad ← / →, the left stick or keyboard arrows. From the menu, B or D-pad ↑ switches player count, Y or D-pad ↓ switches race and free ski, and L toggles night. Keyboard equivalents are P, F and N. Start with A, Enter or Space. Set the missed-gate rule in settings. Pause with −, default X, or Esc. Both players restart together.

| Action | Controller | Racing P1 | Racing P2 |
|---|---|---|---|
| Steer | Left stick | A / D | Left / Right |
| Pole push | ZL | Z | Up |
| Tuck | ZR | X | I |
| Pizza brake | R | R | Down |
| Sharp carve | Y plus steering | Left Shift | Right Shift |
| Jump | B | L | O |
| Hockey stop | L | Y | P |
| Restart together | Hold + (#9) 0.6 s | T | T |

`race.js` owns profiles, terrain, gates, timing and `advance`. `alpine.js` builds the resort. `skier.js` handles poses, traces and camera. `game.js` handles input, split screen, results and saves. Keep physics runnable in Node without WebGL.

### Reproduce the courses

The array index is the persistent course ID. Append new courses or deliberately migrate saved IDs. `makeTrack` samples the centerline and grade every metre before scaling. It integrates slope height and 3D centerline distance, then uses `atDistance` to locate gates and splits. Scaling all axes preserves angles. Icefall and Skyline Pass target 2× and 2.5× Hacksaw Ridge's measured length. Changing the reference hill also changes both downhill courses.

| ID | Course | Event | Along hill | Z span | Drop | Gates | Crest fractions |
|---:|---|---|---:|---:|---:|---:|---|
| 0 | Hacksaw Ridge | Giant slalom | 1,327 m | 1,194 m | 341 m | 39 | .26, .66 |
| 1 | Copper Basin | Giant slalom | 1,468 m | 1,350 m | 442 m | 43 | .37, .78 |
| 2 | Switchback | Slalom | 798 m | 710 m | 207 m | 36 | .56 |
| 3 | Fox Hollow | Slalom | 911 m | 824 m | 216 m | 40 | .24, .70 |
| 4 | Icefall | Downhill | 2,653 m | 2,309 m | 1,065 m | 19 | .29, .68 |
| 5 | Skyline Pass | Downhill | 3,317 m | 2,782 m | 1,362 m | 24 | .35, .76 |
| 6 | Knife Edge | Downhill | 3,098 m | 2,490 m | 1,324 m | 23 | .171, .467, .762 |

Values are rounded independently. Here is a way to regenerate the measurements after changing the profile.

```powershell
node -e "const {tracks}=require('./race.js'); console.table(tracks.map(c=>({id:c.id,name:c.name,along:Math.round(c.distance),z:Math.round(c.length),drop:Math.round(c.drop),gates:c.gates.length,crests:c.roll.join(',')})))"
```

| Type | Cap | Spacing | Opening | Turn | Drag coefficient | Sharp-turn loss coefficient |
|---|---:|---:|---|---:|---:|---:|
| 0 Slalom | 100 km/h | 23.1 m | One pole | 1.27 | .0062 | .24 |
| 1 Giant slalom | 121 km/h | 33 m nominal | 8.4 m | 1.00 | .0051 | .42 |
| 2 Downhill | 170 km/h | 136 m nominal | 10.5 m | .90 | .0024 | .42 |

The old slalom spacing of 16.5 m with 10.8 m hairpins forced constant slowing. The current regular spacing is 40% wider. Each run has **two straight lines of five gold poles**, 15 m apart along the hill. Zero-based starts are 7 and 24 on Switchback, 11 and 31 on Fox Hollow. Interpolate the pole positions on a straight chord in plan view. Alternate the required pass side even when poles line up. `g.x` is an aiming point. The actual test is `(x − poleX) × pass > 0`. Touching the exact pole line fails. There is no outside pole.

Giant slalom and downhill vary spacing by up to 11.3%. Their gate widths compensate for local trail angle. Downhill was deliberately made sparser and narrower. Knife Edge should remain steeper and bend more sharply than both original downhill courses.

### What makes it feel right

- Racing starts at 4.8 m/s after a shared three-second countdown. Free ski waits for a push and skips gates, splits and records. A push adds up to 3.4 m/s with a 0.69 s stroke. Tuck reduces the quadratic drag term by 54% and turn rate by 28% at full engagement.
- Local slope creates acceleration along the skis and damped lateral slip. Sharp carving increases turning authority and costs speed. A hockey stop stays engaged until the skier stops and pushes off. Avoid pulling the skier toward a safe line through every gate. The assist begins at 32 m from center and narrows near the grandstands.
- A manual jump adds `4.7 × sqrt(speed / 20)` m/s to the terrain-relative vertical velocity. Natural air uses a 0.10 s look-ahead above 13 m/s. A ballistic path clearing the future surface by more than 0.018 m can lift off. Carry launch velocity through the air. Test crests without jump input after any terrain, drag or steering edit.
- Course seeds reproduce scenery. `buildResort` replaces owned resources on course changes. Terrain tiles span 108 m. `setScene` updates visibility for each camera. Preserve the finish stands, night lighting and day/night terrain colors. Trees here are scenery. The two views share the simulation, with side-by-side or stacked scissor regions depending on width.

### Race integrity

The five splits occur at 1/6 through 5/6 of along-hill distance. Interpolate crossing positions and times between ticks. Every missed gate adds 2 s to the running result or disqualifies immediately in strict mode. Show comparisons at checkpoints and finish only. In a duel the first through can see that fact before the other time arrives. Solo comparisons use personal and session records.

`keyFor` uses a course-family prefix followed by `courseID/rule/playerIndex`. Slalom uses `v3/`, giant slalom has an empty prefix, and downhill uses `v2/`. Rule is `dq` or `time`. Day and night share times. After a material physics, timing or geometry change, version the affected records so previous times are retained separately. Do not delete the player's storage.

## Ski Jumping

| Action | VOYEE | Keyboard |
|---|---|---|
| Hill settings / change option | B when idle / D-pad | B or M / arrows |
| Return to beam, then push off | A twice with a release between | Enter twice |
| Tuck on the ramp and hold flight posture | Hold ZR | Hold either Shift |
| Takeoff / request Telemark | B / new ZL press | Space / new Space press |
| Left arm / right arm | Left stick / right stick | WASD / arrow keys |
| Pause / retry the same wind in free play | − or default X / hold + | Esc / T |
| Replay at results | L | Click Replay |

From the initial beam you need only one push-off press. After a scored jump the first press restores the beam. Torsten uses separate ZL presses for takeoff and landing. The controller mapping panel can change the physical buttons.

`jump-physics.js` owns the hill, flight and scoring. `jump-arena.js` draws the venue and articulated jumper. `jump.js` controls the beam, settings, competition, records, HUD, vibration and replay. The central challenge is timing takeoff and trimming the flight. Playtesting led to removing the two-stick flare and L/R stance selection.

### Hill geometry and takeoff

- The jumper waits seated at Z = −78. The lip is (Z, Y) = (0, 0). The landing surface begins 3 m below the lip. Integrate the grade into tables at 0.1 m intervals. Grade is a rise/run ratio. The inrun eases from 0.70 to 0.195. The landing grade rises from 0.115 to 0.715, then eases to flat from Z = 104 to 169.
- `hill`, `metres` and `atMetres` tie the visible snow to contact and scoring. **120 m is a distance down the landing surface.** Its red K line is near Z = 101.62, Y = −64.26. The blue hill-size line is at 137 m. The landing marks, mesh and simulation must move together.
- A pushes off at 2.1 m/s. B opens or closes the hill menu. After scoring, A returns to the beam and waits for a separate press. ZR holds tuck and flight position. On keyboard use Enter, B and Shift respectively.
- Tap B or Space to jump. More than 0.38 s before the lip, ignore the press and preserve tuck. Full extension takes 0.18 s. Subtract the final tick's overshoot when calculating timing. Report the distance from full extension to the lip in cm or m, using the launch tangent for late overshoot. A missed jump says “No jump”.
- Quality is `exp(−(timing error / tolerance)²)`. Tolerances are 0.32, 0.23 and 0.165 s from Beginner to Expert. Launch vertical velocity combines the downward tangent with up to 4.4 m/s from extension. A late or absent takeoff can still be landed.

### Flight and weather

Each stick controls its own arm. Convert to local coordinates, outward positive for each X and down positive for Y. Smooth the arms toward input at rate 12 per second. Slight inward pressure reduces drag. Neutral deliberately costs distance. A full tuck and approximately 0.4 inward on each processed axis are useful test inputs. Keyboard D plus Left Arrow produces this trim.

Extend one arm to yaw toward that side. Down and out on the dipping side lifts it. Both hands down raise the nose and up lowers it. Angular rates carry momentum after release. Holding both sticks near full deflection or reversing them repeatedly builds stress. Panic reduces lift to 22%. Beginner disables panic. Intermediate and Expert use stress thresholds of 2.35 and 1.65. Preserve the value of small corrections.

`weather(wind, profile, flightTime)` is deterministic. Calm, Light wind and Gusty use amplitudes 0, 0.44 and 1. Crosswind influences roll and yaw. Headwind affects pitch and relative airspeed. Difficulty changes disturbance response and damping independently. Keep the clock relative to takeoff so waiting on the beam cannot change the gust sequence.

Free play can choose P01–P06 or Random when wind is enabled. Hold + (#9) for 0.6 s or press keyboard T to retry the same profile. Report the profile from the result along with wind, difficulty, takeoff offset and inputs when debugging. Competition draws three distinct profiles and shares one per pair of jumps. Calm overrides the draw. The profile ID stays hidden during flight. No mid-round retries.

### Landing, scoring and crowd reactions

**Beginner lands automatically. Intermediate and Expert require a new ZL or Space press in the air.** A held takeoff press does not qualify. Any fresh airborne press queues the Telemark. A warning appears when predicted contact is less than 1.35 s away. Queuing prepares the skier around 0.56 s before contact, versus 0.39 s for the unassisted Beginner. A missed required press causes a crash. The arms spread automatically for balance. No stick combination, B assist or stance choice is needed.

1. At contact, round distance to the nearest 0.5 m and measure impact speed normal to the local slope. At 0.5 s after contact, freeze the score and display it while the animation continues.
2. Style starts at 20. Deduct for takeoff, accumulated instability, drag-related posture, impact over 6 m/s and panic. Round to half points. A crash scores zero style and cannot set a personal best.
3. `points = max(0, round to tenths of [60 + 1.8 × (distance − 120) + 3 × style])`. A crash can retain distance points. Players take three alternating jumps each. Each uses their own controller if both are connected. With one pad, share it. The incoming player presses A for the beam and presses again to push off. Add scores in integer tenths to avoid floating-point ties.
4. `finishReaction` normally chooses hands on helmet below 85, left-arm acknowledgement from 85, or three right-fist pumps followed by that acknowledgement from 115. Player 1 puts both hands on his helmet after jump five if his total is behind or level with Player 2's two jumps. A tie at that point can at best become a draw. A clean winning sixth jump always earns pumps for Player 2. A crash never earns victory pumps.
5. Preserve the camera space beside the scorecard. The rounded skis pivot at the toe, the heels lift and the arms reach targets using shoulder and elbow joints. `pose` uses anatomical right at `s = −1`. Let the run-out continue through the salute. Replay records samples about 30 times a second, including copies of the arms. Replaying must never add another score.

The default pad dead zone is 12% and vibration strength is 55%. Rumble pulses on the inrun, stops at the lip and returns briefly at touchdown. Test with a physical controller because browser simulation can only verify the commands.

## Freestyle Skiing

Practice alone or race a computer skier or a second local player on Summit Park. Tap ZL and ZR for alternating turns. Tap A on each ramp and use both sticks and shoulder buttons to combine tricks. Beginner lands automatically. Intermediate requires another A press in flight with at least 155 ms to spare. The 120 Hz simulation awards up to 50 points for turns, 25 for air and 25 for speed. See the [Freestyle guide](freestyle/README.md) for the keyboard layout, controls and scoring.

## Free Ski

Choose **Falcon Ridge** or **Skyfall Glacier** with D-pad ↑ / ↓ or keyboard Up / Down. Select Full descent or a rolling practice start with left / right. Practice continues to the finish. The two direct paths are `free-ski/index.html?mountain=falcon` and `free-ski/index.html?mountain=skyfall`.

| Action | VOYEE | Keyboard |
|---|---|---|
| Choose start | D-pad left / right | Left / right |
| Start | A | Enter |
| Steer | Left stick | A / D or left / right |
| Look | Right stick | J / K for horizontal |
| Tuck | Hold ZR | Hold X or up |
| Jump | B | Space or L |
| Pole push | ZL | Z |
| Sharper turn | Y and steer | Shift and steer |
| Brake | R | R or down |
| Hockey stop | L | Y |
| Retry current section | Hold − for 0.6 s | Hold F for 0.6 s |
| Restart mountain from summit | Hold + (#9) for 0.6 s | Hold T for 0.6 s |
| Pause / controls | X | Esc |

**Retry is deliberately split.** Hold + for a full summit restart in either profile. In the default layout hold − to retry the current section. Torsten uses a tap of X for the section and − for pause. F and T always require a hold. Push after stopping to resume.

### Aerial controls on both mountains

Use the six main launches on Skyfall or the three orange launches on Falcon Ridge. Normal hops, bypasses and the smaller teal jumps do not unlock tricks. The HUD shows Trick zone when the skier has cleared the lip.

| Action | VOYEE | Keyboard |
| --- | --- | --- |
| Backflip, hold to repeat | A | Q |
| Spread eagle | ZL | E |
| Daffy | Y | C |
| Adjust flight line gently | Left stick | A / D or arrows |

Combine holds to rotate while posing. Once there is too little flight time for a full flip, no new rotation starts. The simulation checks the trajectory against terrain ahead, locks out trick input near contact and brings the skis back into alignment. The normal sharp turn and hockey stop controls apply on the ground.

Torsten substitutes B for spread eagle. The same button on the ground carves sharply. Y still makes a daffy in the air. The hockey stop becomes a controlled sideways slide inside Snow Roll.

### Falcon Ridge

The default mountain is 10.43 km long with a 6,306 m vertical drop. It starts on a 1.86 grade (about 62 degrees). The three orange launches have long, steep landing zones. Three smaller sections and an ice pass break up the descent.

| Section | What to try |
| --- | --- |
| 01 Bell Tower | Stay straight and tuck to fly above the village and moving gondolas. The left bypass is a groomed diagonal ski trail into Zermatt. At the crossing, turn downhill to ski beneath the stone arch on the straight trail. Two narrower lanes weave between lodges. The gondola spans the village 196 m beyond the lip, 46 m above the middle of the trail. |
| 02 Snow Roll | Traverse from right to left into the ice tunnel and turn back through a widening crevasse. Hold the hockey stop button (L, Torsten Y, keyboard Y) for a controlled sideways slide. Release it for speed. The passage narrows to a 3.3 m opening before Glasswater. |
| 03 Glasswater | Land on the lake for spreading surface cracks. It remains solid. |
| 04 Sawtooth | Aim at the middle saddle of the mountain chain and tuck for the crossing. Two lower ridges extend down both flanks. |
| 05 Wind Shelf | Follow an unmarked narrow gap in the pines and land on the wider river ice. Fractures race ahead for three seconds. The banks flatten out before Overdrive. |
| 06 Overdrive | Launch straight ahead or take the orange right bypass and hold ZR. Stay in the chute to carry 260 km/h through the merge and just beyond the last orange marks. |
| 07 Home Stretch | Follow the turquoise dashes to the tree trails on either side. Carve into and out of the glades or follow the lanes through the village under a gondola and an open chairlift. The trail markings end at the village. Both lanes return to the finish straight. |

### Skyfall Glacier

Sky Hook is the uphill kicker. Hold ZR, keep the skis straight and press B as you cross the last orange chevron. The pop has a short grace period at the lip. At speed the terrain also launches you without pressing B.

The blue posts mark the main route. Take the orange side trail to the left at Timber Gap or to the right at Raven Woods. The forest bypasses start roughly 350 m before the lip. Start turning before the snow falls away. The trees in the two groves slow a low skier instead of ending the run. Blue Mirror is a frozen, skiable lake. Red posts mark the edges of the playable terrain.

### Launch and landing physics

- `village.js` builds the village and both mountains’ impact cracks. The new profile is in `falconRidge()` with grades measured as vertical drop per horizontal metre. `timeToSnow()` probes the predicted surface intersection. Landing grades are gameplay calibration, not a real-world safety model.
- `glacier.js` contains the terrain and 120 Hz simulation. The original Skyfall dimensions use metres. Positive Z is downhill, positive X is skier's left and Y is up. Scale all three axes together to make the marked 3D line three times Knife Edge's measured 3,098.4444 m. The path any skier actually follows can be shorter or longer.
- Snow Roll uses shared cross sections in glacier.js for the skier, chase camera and vault in crevasse.js. The side walls guide the skier through the throat. Glasswater practice begins beyond the exit.
- On both mountains wind resistance rises over the last 2 km/h before 200 km/h. A more efficient tuck on shallow terrain keeps travel time close to the original. Overdrive still has a 260 km/h bypass. Steering follows the Racing model, with assistance in the outer 22% of each half-width. Local pitch and lateral slip come from the height field. A look-ahead checks for natural lift. Manual jump adds 5.5 times the square root of speed in m/s divided by 20 to vertical speed. A natural launch accepts one impulse in its first 0.14 seconds. Flight uses gravity of 9.81 m/s² and carries horizontal velocity. The speedometer retains takeoff ski speed during flight. Landings are automatic.
- Each launch has an approach grade, a lip grade and a steep face. Sky Hook has a negative lip grade, sending the skis uphill. The two bypasses average nearby heights outside the forest. Distances in the flight readout use horizontal displacement and height is clearance over the surface.

Skyfall reference flights at full tuck from the summit, no steering, one starting push. The last two columns use a jump tap 10 m before each lip.

| Feature | Natural flight | Timed jump | Air time |
| --- | ---: | ---: | ---: |
| First Light | 336 m | 397 m | 7.7 s |
| Timber Gap | 401 m | 463 m | 8.7 s |
| Blue Mirror | 229 m | 285 m | 5.3 s |
| Sky Hook | 509 m | 581 m | 11.2 s |
| Raven Woods | 432 m | 500 m | 9.3 s |
| Last Horizon | 500 m | 567 m | 10.6 s |

## Sliding

Whistler opens on a fresh profile. Click Course in the upper left or press keyboard K or Voyee X before the first push. The browser remembers the last selection when local storage is available.

Choose Solo, Co-op or Competition with the on-screen buttons, M, or D-pad left/right. Cycle Bobsled, Luge and Skeleton with S or D-pad up/down. Co-op is for two people aboard one bobsled. Tap A on a newly connected Voyee controller to wake it and release it. Start with the first stride or use Start push. In Co-op, both players must take a stride before the clock starts. The first controller drives. The second controller handles weight and brakes. With one pad, give the brakeman the arrow keys. With no pads, use both keyboard columns.

| Action | Pilot keyboard | Brakeman keyboard | Voyee |
|---|---|---|---|
| Change course before first push | K | | Pilot X (button 3) |
| Alternate strides | A / D | Left / Right | Each player alternates ZL / ZR |
| Load at 40–49 m | Space | Up | Each player taps A |
| Steer | A / D | | Pilot left stick |
| Lean into turn | | Left / Right | Brakeman left stick or solo right stick |
| Brake | | Down | Brakeman R or solo R |
| Camera | C | | Pilot Y |
| Pause and controls | Esc | | Pilot minus |
| Restart | Hold T | | Pilot holds #9 (+) for 0.6 s |

In Solo the brakeman copies your strides and follows you into the sled. The arrow keys also work for leaning and braking in Solo. The controller tester can change the restart binding. Reload after changing it. Choose a button that does not conflict with another action. File URLs may isolate storage per file. Serve both pages from one origin for shared preferences.

Pick up the rhythm as the sled accelerates. Each runner contributes separately. Manual loading becomes available at 24 m. Loading early loses some speed. At 49 m the game loads any remaining runner with a small penalty. The crew tucks automatically. Use small corrections toward the bend and release before it ends. Weight shifts are a gentler steering input. Brake before a difficult entry if necessary. The finish starts automatic braking. Press Space or A to return to the start.

### Competition

Both players race the same event on the selected course. Changing courses is locked from the first push through the last result. Each gets two timed runs. Player 1 starts the first heat. The trailing player starts the second heat. If tied, Player 1 goes first. Add both run times in integer hundredths. Lower wins. The final runner sees the combined difference at five splits. Individual record times are separate for each discipline.

Press a button on each controller to make both visible to the browser. Player 1 uses the first browser slot and Player 2 the second, including when the models are identical. Only the active player's controller drives, pauses or changes the view. The incoming player presses A on the result screen to take their turn, then starts with a separate press or a stride. With a single controller, pass it between players. The shared keyboard also works. Use minus or Escape to end a match. Restart is disabled until the match ends.

Luge starts seated, paddles, then reclines feet first. Skeleton runs behind the tray and dives headfirst. Both use the same alternating push controls, load window and steering inputs as Solo. The new events share the course simulation with sport-specific steering, drag and speed limits. The test caps are 153 km/h for luge and 142.2 km/h for skeleton.

### Why the sled climbs the bank

`slide-physics.js` advances distance down the centerline, lateral arc length along the ice and lateral speed. Positive lateral motion is to the driver's right. The wall rises over the 52 m before a bend. The visible chute and simulation use the same sampled profile. The sled’s position on the wall changes its height and the distance it travels.

- Turning produces signed outward acceleration `−speed² × curvature`. The normal gravity term is `g = 9.81 × cos(pitch)`. Lateral acceleration combines `outward × cos(bank) − g × sin(bank)`, steering and weight input, then subtracts `1.23 × lateral speed`. When a bend opens up, gravity pulls the sled back down.
- A tighter radius or faster approach lifts the sled higher. The constant damping allows it to leave the wall between reversals. The previous extra force multiplier and load-sensitive damping made the late turns feel sticky.
- The 1.16 m flat floor gives a centered 1.10 m sled about 3 cm on each side. Riding the bank is expected. Scraping the final 28 cm adds drag. A rim impact can cost up to 9.6% of speed with a 0.42 s cooldown. The G display combines gravity and cornering load and excludes impacts.
- Bobsled caps are 147.6 km/h on Glacier Pass and 153 km/h on Whistler. Luge and Skeleton use their own push, drag, steering and skid values. Whistler scales aerodynamic drag to 44% of the base coefficient.
- Five intermediate splits and the finish are spaced by sixths of course length. Times are accumulated in integer hundredths. Save keys begin with `glacier.3/` or `whistler.3/`. Keep earlier records separate when changing a course.

### Whistler

The game’s 1,450 m route drops 152 m to the timing line. The turn radii follow the reference plan recorded in the standalone `BOBSLED.md`. Lengths, vertical profile, scenery and transition shapes are game approximations. Cosine transitions ease into and out of the constant-radius portion.

| Turn | Name | Entry–exit (m) | Radius (m) |
|---|---|---:|---:|
| 1 | Slingshot | 78–98 | 10 |
| 2 | Fallaway | 143–192 | 15 |
| 3 | Wedge | 202–281 | 70 |
| 4 | Turn 4 | 308–391 | 20 |
| 5 | Turn 5 | 409–456 | 100 |
| 6 | Turn 6 | 466–559 | 25 |
| 7 | Lueders Loop | 559–671 | 30 |
| 8 | Str8 | 732–748 | 70 |
| 9 | Lynx | 784–840 | 33 |
| 10 | Lynx | 862–924 | 32 |
| 11 | Shiver | 938–1039 | 33 |
| 12 | Gold Rush Trail | 1062–1113 | 37 |
| 13 | Holky’s 50/50 | 1113–1150 | 70 |
| 14 | Gold Rush Trail | 1188–1248 | 33 |
| 15 | Gold Rush Trail | 1248–1285 | 32 |
| 16 | Thunderbird | 1285–1420 | 32 |

| Turns | Driving notes |
|---|---|
| 1–3 | Slingshot goes right before two lefts, Fallaway and Wedge. The steepest grade is 20% between 208 and 253 m. |
| 4–7 | A right and two lefts lead straight into the right-hand Lueders Loop. |
| 8–10 | After 61 m of straight ice, Str8 bends right with a 70 m radius for a short 8° bend. Set up for both Lynx lefts. |
| 11 | Shiver bends right with two dips in pitch. |
| 12–15 | The gold rim marks Gold Rush Trail. After the opening left, Holky’s 50/50 turns right. Release the steering as you exit. The next 38 m (1,150–1,188 m) are straight, giving the sled about 0.95 s to descend the bank at 144 km/h. Enter the left before split five, then turn right. |
| 16 | Thunderbird turns right through 180 degrees from 1,285 to 1,420 m. The last 30 m climb to the finish. |

Five spectator bridges span the track at 118, 267, 432, 813 and 989 m. A covered gallery sits on the straight before Str8. The finish includes 200 m of additional braking space beyond the clock.

### Glacier Pass

The 2,800 m course has 16 turns and about 316 m of vertical drop. From Cathedral onward the gaps between turns are 34–58 m. The 312 m descending carousel starts at 1,302 m and ends at 1,614 m, passing underneath the approach. Its outside lip reaches 5.7 m. The bobsled speed limit is still 147.6 km/h.

### Calibration

In the scripted two-person bobsled test, a clean run takes 87.33 s on Glacier Pass and 55.61 s on Whistler. Coasting after the same launch takes 92.92 s and 65.61 s respectively. The clean test pilot now looks 2 m ahead. The previous 5 m preview is also tested on Whistler and can touch the rim in Thunderbird. These numbers are calibration references for the steering and weight inputs in slide-checks.cjs.

## Biathlon

Choose Solo or 1 v 1 at the starting line. Press X on the first Voyee or 2 on the keyboard to switch. Tap a button on each controller so the browser detects it. In 1 v 1, orange P1 is on the left and teal P2 on the right. Each presses A once to ready up. A three-second countdown starts when both are ready. Clicking Start race readies both together.

The first detected pad goes to P1. Add a second pad for P2 or use the second keyboard layout. Shared keyboard play works without any pads. The game pins each controller by browser index, including identical models. Unplugging a player's pad pauses the race. Reconnect and close the menu to continue. Both players can pause or hold restart.

| Action | Voyee | Solo or P1 keyboard | P2 keyboard |
| --- | --- | --- | --- |
| Ready or sprint | A | Space | Enter |
| Steer or aim | Left stick, either stick to aim | WASD | Arrows |
| Recover or steady | ZL | Left Shift | Right Shift |
| Fire one shot | ZR | Space | Enter |
| Reload once | B | R | 0 or / |
| Camera | Y | V | M |
| Pause | Minus | Esc | Esc |
| Back to start | Hold + for 0.6 s | Hold T | Hold T |

At the start, choose course with D-pad left or right or C, range stops with up or down, and penalties with B or P. You can also use the settings panel. When playing solo, the arrows, either Shift key and mouse work too. In either mode, move the mouse inside a player's scope to aim, left-click to fire and right-click to reload.

### Race format

Set one to five shooting stops. Each stop follows a full loop. You always ski one final loop after the last stop. The default three stops give four laps and 15 shots. Each player has a separate heart rate, stamina reserve, breath meter, reload, targets and clock. In 1 v 1, five timed checkpoints per lap show the gap only once both players have crossed. The yellow map dot marks the other skier.

A miss either adds four seconds to the clock or sends the skier around a 52 m penalty loop after that visit to the range. The loop counts actual skiing time, with no extra four-second charge. The winner is determined by adjusted time after both finish. The results include trail time, range time, hits and penalties for every lap. The final lap has no shooting.

#### Pace the race

The skier follows the loop. Steer inside bends and avoid the soft shoulders. Hold push to sprint. Release it to cruise. Stamina carries over to the next lap. An empty tank slows you down even if you keep holding push. Save some for the finish. Downhill tuck and the range let you recover a little. Hold ZL under the red 40 m arch to lower your heart rate and recover faster.

| Course | Length | Typical paced lap in simulation |
| --- | --- | --- |
| Pine Run | 260 m | 29–32 seconds |
| Summit Lake | 475 m | 53–57 seconds |
| Glacier Pass | 800 m | 91–96 seconds |

The estimates exclude the range. They use the pacing strategy in the checks. Glacier Pass is 68% longer than Summit Lake. Arrow signs are reserved for sharp bends and spaced at least 36 m apart.

#### Why pacing affects both halves of the race

In `biathlon-core.js`, energy ranges from 0 to 1. Fatigue increases as energy drops below 44% and reaches its maximum around 3%. Full sprint input targets an effort of `1 − 0.8 × fatigue`. Ski speed is driven toward `5.7 + 4.3 × effort − 0.85 × fatigue` m/s before hill, shoulder and other corrections. Uphill grade subtracts from acceleration. Pushing on tired legs gives less return. At the range, energy recovers slowly while pulse moves toward 90.

The reticle combines pulse, breathing and fatigue. Strain rises from zero at 95 bpm to one at 180 bpm. The sway multiplier starts at `0.14 + 0.67 × strain + 0.46 × fatigue`. Steadying suppresses up to 82% of that movement when fresh and 58% when fully fatigued. This is why slowing before a range can save time even after a fast lap.

#### Standing range

Watch the skier retrieve the rifle and raise it to the shoulder. Aim the centre dot at a black plate. A white plate has already been hit. A high pulse and low stamina both increase sight movement. Hold ZL briefly to steady the sight. Release between shots to refill. When empty, release until at least one third has returned.

Press B once after each of the first four shots. You can aim during reload. The minimum shot interval is 1.25 seconds and the reload itself takes at least 0.9 seconds from pressing B. The next shot requires both timers to finish. Pressing reload immediately lets the timers overlap. The camera kicks up briefly after each shot and an impact dot shows where it landed.

#### Vibration

Enable Shot rumble in settings and click Test P1 rumble or Test P2 rumble. The test sends a 350 ms pulse. Shots request 145 ms at full strength on the firing player's pad only. Pulse accepted means the browser accepted the command. It cannot confirm that the motor moved. If the browser reports no vibration support, check the controller mode and try another browser. The controller tester shows the raw inputs. Restart defaults to button 9 through snow-remote.js.

## Free Skating

Open `skating.html` or choose Free Skating from the launcher. The top-left logo returns to the launcher. Use the D-pad or left and right arrow keys to choose a mode. Press A or Space to start. X or Tab returns to the mode selector. Minus or Esc opens the controls. Hold + (button 9 by default) or T for 0.6 seconds to restart.

Two people can use two controllers, share the keyboard or use one controller for P1 and the keyboard for P2. Wake each pad by pressing and releasing a button. The shared camera follows the action.

| Action | Voyee | P1 | P2 |
| --- | --- | --- | --- |
| Skate | Left stick | WASD | Arrows |
| Toggle forward / backward skating | B | B | N |
| Brake | L in figure, B in hockey | Left Shift | Right Shift |
| Change jump | ZR or D-pad left or right | Q / E | Comma / period |
| Jump, wrist shot or steal | A | Space | Enter |
| Select spin | D-pad up or down | R | Slash |
| Hold to spin or tap to toggle lock | ZL | F | Semicolon |
| Raise arms during spin | Left stick up | W | Up arrow |
| Lower hips during spin | Right stick down | 2 | 9 |
| Pull leg in during spin | Hold ZR | G | O |
| Lock attacking goal | R3 | C | M |
| Charge and release slap shot | ZR | G | O |
| Pass | R bumper | H | P |
| Aim / locked net corners | Right stick | 1 / 3 and 4 / 2 | 8 / 0 and 7 / 9 |
| Crouching save | R3 | — | Right Shift |
| Drop a puck after play | Y | Y | Y |

### Figure practice

Solo and pairs support Toe Loop, Salchow, Loop, Flip, Lutz and Axel. Tap B to turn around while keeping the same direction of travel. Tap ZR to cycle jumps. The first five start backward and the Axel starts forward. Press A to jump. After landing you return to your selected stance. Entries, rotations and landings are assisted. Each single uses one airborne turn except the forward-entry Axel, which uses one and a half. The skater glides out on the right foot. The landing count tracks completed animations. This first version has no judging or failed landings.

Hold ZL to spin. Upright starts tall with your hands at your chest and one leg extended. Raise your hands overhead with the left stick up and crouch with the right stick down. Both controls respond to partial deflection. Hold ZR to pull the leg in and speed up. Release ZR to extend it and slow down. Release ZL to glide out. The D-pad also selects Sit (starts low, push the right stick up to stand) or Camel (starts tipped forward with the leg behind).

### Pond hockey

Practice solo or team up to shoot at the right net. In skater versus skater, P1 attacks right and P2 attacks left. Press A near the puck carrier to steal it. The first player to five goals wins.

- Skate with the left stick and point with the right. The aim dots keep their direction when you release the right stick. Click the right stick (R3) with the puck to lock your attacking goal from any heading, even if already locked on a partner or spot. Tap ZL (LZ) to lock the net, your partner or a point on the ice. Tap ZL to unlock any target.
- With the net locked, move the right stick to pick a spot on the goal face. The inset shows where you are aiming. Left and right select the two posts. Up and down set height. Keyboard players can combine the two axis keys shown in the table.
- Press A for a wrist shot. Hold ZR to wind up and release it for a slap shot. Shots leave the blade after a short forward sweep. You can continue skating through the follow-through.
- In partners mode R passes to a teammate, or to a locked point on the ice. A also passes if the teammate is locked. A teammate lock tracks movement, while an ice lock stays in place.
- After a goal, save or miss in the goalie contest, keep skating. Press Y to drop a loose puck near centre ice and skate over it. After the last point, Y starts a new match.

#### Skater versus goalie

P1 has five attempts. Each attempt allows 15 seconds, starting on pickup for subsequent attempts. A goal earns one point for P1. Saves, misses and timeouts earn one for P2. P2 moves with the left stick and holds the right stick in a direction to make a save. Stick directions match the shooter's net inset.

| Right stick | Goalie action | P2 keys |
| --- | --- | --- |
| Down-left | Right butterfly pad | 8 + 9 |
| Down-right | Left butterfly pad | 0 + 9 |
| Up-left | Blocker | 8 + 7 |
| Up-right | Glove | 0 + 7 |
| Press (R3) | Crouch | Right Shift |

### Motion and puck physics

- Jump entries use the selected edge and foot. Horizontal momentum carries through the air. The spin integrates angular speed so changing body shape keeps rotation continuous. With leg pull from 0 to 1, the rate target is `6.9 / (1 − 0.55 × pull)` rad/s. Drawing the leg in is quicker than extending it again.
- A pass leaves the blade after 83 ms at 16 m/s. A wrist shot takes 117 ms and leaves at 18 m/s. A slap shot takes 145 ms after release and starts at `21 + 10 × charge` m/s, with charge capped after one second. A pass stays low. A net lock adjusts the arc toward the selected corner.
- Horizontal puck velocity is multiplied by `exp(−drag × dt)`, using 0.045 in flight and 0.52 on ice. The 0.28 s pickup lock prevents immediate recapture. Check skater and puck boundaries together, especially behind the nets and at the far shore. The visual lake and playable shoreline need to agree.

## Speed Skating

Open `speed-skating/index.html` to race on the outdoor 400 m oval. See `speed-skating/README.md` for the V2 reference.

| Action | Voyee | Solo / P1 | P2 |
| --- | --- | --- | --- |
| Ready or push | Hold A | Space | Enter |
| Steer | Left stick | A / D | Left / Right |
| Recover | Hold ZL | Left Shift | Right Shift |
| Camera | Y | V | M |
| Pause and controls | Minus | Esc | Esc |
| Back to start | Hold + for 0.6 s | Hold T | Hold T |

At the start, X or 2 changes the race, D-pad left / right or C changes the computer skaters, up / down changes laps.

### How it plays

- You always follow the oval. Steering picks your line and cannot turn you around.
- Hold push to sprint, release to cruise, hold recover to glide and refill stamina. An empty tank slows you but never stops you.
- The inside line is shortest. Above about 35 km/h a bend carries you outwards, so lean in or ease off. With the stick centred the skater leans for you.
- Skating close behind someone saves stamina and adds a little speed.
- Bumps push both skaters slightly apart and cost a little speed. There are no falls, no walls to bounce off and no disqualifications. The outside edge is soft snow that slows you gently.
- Races are Solo, Computer (three skaters at Easy, Medium or Hard) and 1 v 1 split screen, from 1 to 6 laps. Everyone shares the ice, as in a mass start.

## Wingsuit

Open `wingsuit/index.html` or choose Wingsuit from the launcher. In the combined version, the logo returns to all games. The standalone version uses its own menu.

### First flight

Choose **Eagle’s Spine** for a 9.8 km wide, open ridgeline with a steep rock face above rolling hills, or **Devil’s Cathedral** for the original canyon. Records are separate for each mountain.

Select **Free flight** and **Summit** to fly the full 6.55 km to Zermatt. Choose **Go to summit** to stand at the edge and look around. Take as long as you want. Press A or Enter again to start the countdown. Restarts also wait at the summit. Midair practice starts use the countdown directly. Try **Approach** to practice opening the parachute over the forest or **Canopy school** to start with an open wing above Zermatt. A neutral summit line takes about 3½ minutes, including the parachute descent. Canopy school takes about 30 seconds.

For split screen, connect both controllers, press a button on each so the browser can see them, and set **Pilots** to **Two together**. Either pilot can start the shared countdown. The first controller slot flies red and the second flies blue. The keyboard remains active, so blue can join without a second pad. Both pilots share the mountain but have their own camera and controls. The flight ends when both have landed or crashed. A disconnected controller pauses the game.

### Wingsuit controls

| Action | VOYEE | Red keys | Blue keys |
|---|---|---|---|
| Select menu row / change setting | D-pad up or down / left or right | Arrow keys | Arrow keys |
| Start | A | Enter | Enter |
| Turn | Left stick sideways | A / D | J / L |
| Dive / pull back | Left stick forward / back | W / S | Up / Down |
| Spread / tuck | ZL / ZR | Q / E | U / O |
| Hard bank | L / R | Z / C | K / semicolon |
| Look around | Right stick | F / H | Numpad 1 / 3 |
| Roll left / right | D-pad left / right | Left / Right arrows | N / M |
| Deploy | B | Space | Enter |
| Left / right canopy brake | ZL / ZR | Q / E | U / O |
| Flare | A or both triggers fully | Left Shift | Right Ctrl |
| Pause / controls | X | Esc | Esc |
| Restart both pilots | Hold + (button 9) | Hold T | Hold T |
| Change replay camera / exit replay | Y / B | V / Backspace | V / Backspace |

The controls use SnowWorld's Nintendo-style button labels. Browser indices 0, 1, 2 and 3 are B, A, Y and X. Haptics are optional. Deployment requests one 1.5-second effect on the deploying pilot's controller. Actual vibration depends on what the controller and browser expose. Canopy school skips deployment.

### Landing in the game

- Tuck to draw your arms inward and accelerate. Spread your arms to increase drag and slow down. Use the D-pad for a full roll without changing your heading. Y still rolls right.
- Bank gently to line up with the village. A dive exchanges height for speed. There is no motor. Smoke matches the suit and fades after deployment.
- On a normal approach, open at the orange prompt. The canopy takes 1.5 seconds to inflate. If you flew low or turned away from the village, an early prompt can help you land elsewhere.
- Steer with the left stick. The two triggers pull individual brakes. Sharp turns increase descent. Push halfway forward for more range, all the way to dive, or pull back to land shorter.
- The white circle projects touchdown from your current glide and crosswind over the terrain. It does not predict future turns or obstacle impacts. Watch the short / long readout while aiming at the striped target.
- Level the canopy and hold the flare when the green cue appears. A flare briefly reduces descent. Pulling too early exhausts that lift. Release to recharge it. Contact speed, descent rate, bank and distance from centre affect the result.

### Modes

- **Free flight** combines proximity, landmarks and landing points.
- **Gate run** times the full course. Each missed ring adds 10 seconds. Land within 200 m of the target.
- **Proximity** rewards sustained close flying. Land to keep your flight score.
- **Precision** measures touchdown distance. A firm landing adds 20 m.

Best results and preferences stay in this browser when local storage is available. Session records reset on reload. Replay covers the latest flight only.

### Terrain, flight and touchdown

- The two jumps use the same unpowered pilot simulation. Devil’s Cathedral is the original canyon, 980 m across. Eagle’s Spine extends from X = −4,900 to +4,900 m. Its launch shelf breaks into a steep rock and snow face, followed by a winding crest, hills and Zermatt. The ridge mesh samples the summit and crest more closely than distant slopes. Keep collision heights, visible ground and touchdown prediction aligned.
- `flight.js` uses +Z toward the landing field, +X to the pilot’s left and Y up. The launch is at Y = 2,340 m and the target at Z = 6,550 m. Speed comes from exchanging altitude for motion. Positive sink means descending. The change in kinetic energy per unit mass follows `9.81 × sink − drag × speed`. Drag rises with speed squared. Pulling up trades speed for a lower descent rate, and lift fades at low speed.
- The smoothed arm span changes the suit silhouette and drag. Diving or tucking draws the arms in. Spreading increases resistance. A full roll takes about 1.16 seconds and is distinct from banking to change heading. The red and blue pilots have matching smoke trails. Smoke fades after opening.
- Deployment takes 1.5 seconds and requests a single 1.5-second vibration on the deploying pad. Flight, rolls, impacts and touchdown do not request rumble. The open canopy tends toward 9.7 m/s forward and 4.8 m/s down. Unequal brakes turn it. Hard banking adds sink. A moderate forward input stretches the glide, while full forward dives. A flare spends a reserve of lift that recharges after release.
- The green prompt starts below 3.2 m clearance when enough flare remains. A soft touchdown needs an open canopy, descent at most 3.4 m/s, forward speed under 9 m/s and absolute bank under 0.48 radians. A firm landing allows descent below 7.6 m/s and bank below 0.82 radians. Obstacle contact and steep ground can still end the flight. The striped target has a 21 m radius.
- Both pilots share the launch countdown and terrain. Each has separate input, camera, canopy and result. Side-by-side inflating canopies gently separate. The run waits for both pilots. The current replay uses sampled positions and orientations and must never score twice.

## Verification and release

### Run locally

From the combined checkout, open `index.html` directly or run the following PowerShell command for a consistent browser origin. Open [localhost](http://127.0.0.1:8000/) and stop the server with Ctrl+C. There is no package install, bundler or database required to play.

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

### Calibration checks

Run the checks for the module being changed. Node runs the simulation checks without a browser. The launcher, cameras, visible geometry, remapping, haptics and physical controllers also need browser testing.

| Working directory | Command | Main coverage |
|---|---|---|
| Combined root | `node checks.cjs` | Racing courses, gates, natural air, timing and misses |
| Combined root | `node jump-checks.cjs` | Jump timing, shared weather, landing, points and reactions |
| Combined root | `node slide-checks.cjs` | Both tracks, bank motion, sports and timed runs |
| Combined root | `node biathlon-checks.cjs` | Pacing, shooting, final lap, both penalties and splits |
| Combined root | `node lake-checks.cjs` | Figure moves, puck, shores, goal line, locking and saves |
| Combined root | `node freestyle/checks.cjs` | Mogul turns, combos, landing timing and scoring |
| Combined root | `node free-ski/checks.cjs` | Both mountains, launches, trick lockout, ice and tunnel |
| Combined root | `node speed-skating/speed-checks.cjs` | V2 module checks |
| Combined root | `node wingsuit/checks.cjs` | Both areas, formation, roll directions, deployment and flare |

- `checks.cjs` checks all seven race courses, gate geometry, a clean steering run, five splits, strict and timed misses, speed caps and natural launches. The slalom test must clear every gate in full tuck with average course speed above 54 km/h and peak above 70 km/h. The separate centerline probe checks downhill reaches 170 km/h and has at least two lifts. It is a terrain probe, not a human race time.
- `jump-checks.cjs` covers 324 landing combinations, matched weather, reaction priorities, takeoff timing, drag and scoring. The baseline Intermediate calm test uses profile 1, full tuck, a tap at the 0.18 s threshold and a second tap after 0.1 s airborne. Neutral produces about 92.6 km/h at takeoff, 4.42 s airborne and 124.5 m. With inward trim it reaches 143.5 m. These numbers describe a repeatable game simulation.
- Pine Hollow has no equivalent automated suite. Walk a loop, dig and replace a scoop, make a snowman, dent it with a large ball, then hit it on skis and compare a sled impact. Follow a sled track twice and watch it refill at 10×. Check catching while facing the camera. Ski from the summit into the meadow, check the course lock and both tree settings, then test the Yeti's slow-down and tuck exits on separate runs.

### Before sharing a change

1. Start with `git status --short` and inspect the diff. Preserve unrelated work. Confirm the file you edited is the one the selected page loads. Update the help, tests and this guide when rules or mappings change.
2. Open the affected card from the launcher. Check the logo return path, fonts, images and script loading under the project subpath. For shared code, test each dependent page. A missing `../` can break only the nested games.
3. Test keyboard, one pad, and two identical pads where supported. Try holding A across a page or turn change, briefly tapping +, holding + deliberately, and reconnecting a pad. Verify both players and camera regions. A successful browser vibration request cannot confirm that a physical motor moved.
4. For a physics adjustment, record the event, input sequence, settings, wind or terrain profile and the old and new measurements. Change the affected record version if times cease to be comparable. Preserve older records.
5. When publication is requested, commit only the intended files. A push to `main` and a successful Pages deployment are separate events. Review [deployment runs](https://github.com/leiser1234/SnowWorld/actions), then hard-refresh the [public launcher](https://leiser1234.github.io/SnowWorld/). Keep private paths, backups and development snapshots outside the site.
