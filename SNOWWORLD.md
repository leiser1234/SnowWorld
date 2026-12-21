# SnowWorld • Project and physics guide

Use this guide to resume development without the original conversations. It covers Pine Hollow, Ski Racing and Ski Jumping in [leiser1234/SnowWorld](https://github.com/leiser1234/SnowWorld). The [shared launcher](https://leiser1234.github.io/SnowWorld/) and all eight games are static browser pages. See [README.md](README.md) for the full game list.

**If you have five minutes**, open [index.html](index.html), try each game, then run the two checks below. Decide which game owns the change before editing. Pine Hollow and Racing both have a course called Hacksaw Ridge, but they have different physics, gates and controls.

[Files and recovery](#files-and-recovery) · [Controls and saves](#controls-and-saves) · [Pine Hollow](#pine-hollow) · [Racing](#racing) · [Ski Jumping](#ski-jumping) · [Verification and release](#verification-and-release)

## Files and recovery

The combined repository contains everything required to play. If the working folders disappear, clone the repository or extract a complete source snapshot. From its root, run these commands in PowerShell.

```powershell
node checks.cjs
node jump-checks.cjs
python -m http.server 8000 --bind 127.0.0.1
```

Open [the local site](http://127.0.0.1:8000/) in a desktop WebGL browser. Stop the server with Ctrl+C. The HTML files also open directly. Serving them together gives you a consistent browser origin for saves. The server and Node tests are optional for play. There is no npm install, bundler, database or account service.

### Which file owns what?

Each page loads the bundled [Three.js r160](three.min.js) first. The following scripts share globals **within one page** and run in the order listed. Follow the actual HTML script tags when debugging startup. The three games run in separate documents.

| Page | Scripts in dependency order | Styles and launcher image |
|---|---|---|
| [Pine Hollow](play.html) | [world.js](world.js) → [build.js](build.js) → [ski.js](ski.js) → [impacts.js](impacts.js) → [mountain.js](mountain.js) → [yeti.js](yeti.js) → [play.js](play.js) | [style.css](style.css), [meadow.jpg](meadow.jpg) |
| [Racing](racing.html) | [race.js](race.js) → [alpine.js](alpine.js) → [skier.js](skier.js) → [game.js](game.js) | [racing.css](racing.css), [race.jpg](race.jpg) |
| [Ski Jumping](jumping.html) | [jump-physics.js](jump-physics.js) → [jump-arena.js](jump-arena.js) → [jump.js](jump.js) | [jump.css](jump.css), [jump.jpg](jump.jpg) |

All three pages load [snow-remote.js](snow-remote.js) before the final game script. Preserve this dependency when copying a standalone game. Start/+ (#9) restarts on a 0.6 s hold in both ski modes and Ski Jumping free play. The minus button (#8) opens settings or pauses. Ski Jumping competition disables retries.

The launcher owns its own inline CSS, snow animation and input polling. It uses ordinary relative links so the site works under the GitHub Pages project path. Preserve `.nojekyll`, `Nunito.ttf`, [Nunito's license](Nunito-OFL.txt) and [Three.js's license](three-LICENSE.txt). Treat a Three.js upgrade as a separate migration because the current pages expect a global `THREE`.

### Standalone projects and the combined site

The original working folders below are relative to the local software projects directory. The combined checkout is called `SnowWorld-Pages`. At this baseline its game logic matches the standalone projects apart from the integration changes below. These copies do not synchronize automatically.

| Standalone folder | Combined site destinations |
|---|---|
| `SnowWorld` | Its `index.html` becomes `play.html`. Keep its JS filenames. |
| `SnowWorldRacing` | Its `index.html` becomes `racing.html`. Keep `game.js`, `race.js`, `checks.cjs` and the other racing filenames. |
| `SnowWorldSkiing/SkiJumping` | Its `index.html` becomes `jumping.html`. Rename `physics.js` → `jump-physics.js`, `arena.js` → `jump-arena.js`, `game.js` → `jump.js` and `checks.cjs` → `jump-checks.cjs`. Keep `jump.css`. |

**Never copy a standalone folder wholesale over the shared site.** That can replace the launcher, Racing controller logic, tests or README. Keep these integration edits when bringing across changes.

- All three site pages use the shared root copies of Three.js and Nunito. Standalone pages and styles use `vendor/`. Preserve each page's “Choose another game” links and the launcher's images.
- Racing uses version queries on selected script URLs. Revise the appropriate URLs when refreshing cached scripts. This is independent of the record versions described below.
- The Jumping test imports `./jump-physics.js`. Both versions track button history per browser gamepad index, including the inactive pad. A held A press from the launcher or the previous round must be released before it can launch a jump.
- A single-file HTML export embeds code, styles and assets. Regenerate it from source after edits. Editing an export does not update the game in the repository.

## Controls and saves

The **Torsten Button profile** checkbox in the settings of the four skiing games restores the earlier controller layout. The table below shows the default. With Torsten enabled, hold B to carve, tap L to jump and Y to stop. Pause with minus. In Free Ski, B also spreads the skis in flight and tapping X retries a section. In Ski Jumping, ZL handles both takeoff and landing with separate presses. Keep [ski-profile.js](ski-profile.js) with all four games. The preference uses the browser key `snowworld.ski.torsten.1` and applies to both racers.

The design target is a family playing locally with Voyee controllers or a shared keyboard. The face-button labels were corrected by playtesting. The default browser button indices are **A 1, B 0, X 3, Y 2**, L 4, R 5, ZL 6, ZR 7, − 8, Start/+ 9, R3 11 and D-pad up/down/left/right 12–15. Pine Hollow calls the triggers LZ/RZ. Other devices can expose different mappings.

The launcher cycles with arrows, D-pad or the horizontal left stick. Enter or A opens the selected game. A held direction should advance once per deflection. Check the gamepad tester before assuming a particular controller button exists. The physical T button may be reserved by the pad. Keyboard T is a separate input.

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

Pine Hollow skiing mostly follows Racing P1. A changes skis, R3 changes course, and holding + (#9) for 0.6 s returns to the summit. Keyboard K or B changes skis, C changes course and Space also pushes. In Ski Jumping, each stick controls an arm. B takes off and ZL prepares the landing. X also pauses in all three games.

### What survives a reload

| Game | Browser storage | Boundary |
|---|---|---|
| Pine Hollow | `pine.settings`, `pine.voyee`, `pine.mountain` | Preferences, mapped controls, chosen skis and course. The code understands an older `pine.pad` layout. Snow, objects, tracks and the Yeti are in-memory state. |
| Racing | `swr.1.prefs`, `swr.1.records` and sessionStorage `swr.1.session` | Personal and tab-session bests are separate. Each record includes the five splits from that completed run. |
| Jumping | `sj1.prefs`, `sj1.pad`, `sj1.telemarkRecords` | Best landed distance and best landed points are independent maxima per difficulty. Both players and all winds share that difficulty's records. Current match and replay are in memory. |

Saves belong to the browser profile and origin. Copying the game files does not transfer them. A blank record table on localhost, another computer or a different browser does not establish that the old records were erased.

### Simulation conventions

All three games integrate at **120 ticks per second**. Rendering follows `requestAnimationFrame`. Frame-time caps are 0.12 s in Pine Hollow, 0.20 s in Racing and 0.14 s in Jumping. A long stall can slow simulated time. Keep one-shot input events separate from held controls and consume a tap only once across multiple physics steps.

Use metres, seconds, radians and m/s internally. Multiply speed by 3.6 for km/h. Gravity is 9.81 m/s². Y is up and downhill travel generally increases Z. Pine Hollow faces downhill at heading π, Racing at angle zero, and Jumping mirrors simulated lateral X when drawing. Check signs before porting movement or camera code.

## Pine Hollow

This is the shared winter playground. Moving between activities should preserve the world you just changed. The visible tracks and the extra speed on packed snow are part of the play.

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

## Racing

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

## Verification and release

### Calibration checks

- [checks.cjs](checks.cjs) checks all seven race courses, gate geometry, a clean steering run, five splits, strict and timed misses, speed caps and natural launches. The slalom test must clear every gate in full tuck with average course speed above 54 km/h and peak above 70 km/h. The separate centerline probe checks downhill reaches 170 km/h and has at least two lifts. It is a terrain probe, not a human race time.
- [jump-checks.cjs](jump-checks.cjs) covers 324 landing combinations, matched weather, reaction priorities, takeoff timing, drag and scoring. The baseline Intermediate calm test uses profile 1, full tuck, a tap at the 0.18 s threshold and a second tap after 0.1 s airborne. Neutral produces about 92.6 km/h at takeoff, 4.42 s airborne and 124.5 m. With inward trim it reaches 143.5 m. These numbers describe a repeatable game simulation.
- Pine Hollow has no equivalent automated suite. Walk a loop, dig and replace a scoop, make a snowman, dent it with a large ball, then hit it on skis and compare a sled impact. Follow a sled track twice and watch it refill at 10×. Check catching while facing the camera. Ski from the summit into the meadow, check the course lock and both tree settings, then test the Yeti's slow-down and tuck exits on separate runs.

### Before sharing a change

1. Review `git status --short` and the diff. Run the Node checks from the combined root. Check that the standalone copy you are editing and the file the launcher actually loads agree.
2. Run all six jumps with two identical controllers. Check that the waiting pad cannot launch, tuck or steer. Verify a shared pad works and that a short press of #9 does nothing. Open each card by mouse, arrows and controller. Confirm A opens Jumping without launching off the beam. Use each game's return link. Test a narrow layout, split-screen night racing, controller reconnection, a held jump trigger, a missed landing and a full six-jump match. Check for missing assets and browser console errors.
3. When publishing is requested, commit only the intended files and push to `main`. A successful push and a successful Pages deployment are separate events. Check the [deployment runs](https://github.com/leiser1234/SnowWorld/actions), then hard-refresh the [public launcher](https://leiser1234.github.io/SnowWorld/). Keep development snapshots, unrelated local files and private machine details out of the public site.
4. When a rule changes, update its section, help text and corresponding test together. Preserve the rationale for changes to gates, snow, controls, weather fairness and scoring. If physics changes intentionally alter a baseline, record both the old and new measurements and the exact input sequence.
