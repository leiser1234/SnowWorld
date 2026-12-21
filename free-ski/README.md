# SnowWorld Free Ski

Open [index.html](index.html) in a desktop WebGL 2 browser. The standalone game includes both high-speed mountains. Use D-pad up or down to change mountains and left or right to choose Full descent or a rolling practice start. Each mountain keeps its own longest jump in local storage. Keep the shared scripts and font in the parent directory.

## Falcon Ridge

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

## Torsten Button profile

In Controls, check **Torsten Button profile** for the earlier controller layout. Hold B and steer for a sharp turn, tap L to jump and Y for a hockey stop. In flight B is spread eagle. Tap X to retry the jump and use − to pause. Hold + to restart with either profile. Keyboard bindings stay the same. The preference is saved in the current browser when local storage is available.

## Aerial controls on both mountains

Use the six main launches on Skyfall or the three orange launches on Falcon Ridge. Normal hops, bypasses and the smaller teal jumps do not unlock tricks. The HUD shows Trick zone when the skier has cleared the lip.

| Action | VOYEE | Keyboard |
| --- | --- | --- |
| Backflip, hold to repeat | A | Q |
| Spread eagle | ZL | E |
| Daffy | Y | C |
| Adjust flight line gently | Left stick | A / D or arrows |

Combine holds to rotate while posing. Once there is too little flight time for a full flip, no new rotation starts. The simulation checks the trajectory against terrain ahead, locks out trick input near contact and brings the skis back into alignment. The normal sharp turn and hockey stop controls apply on the ground.

## Skyfall Glacier

The [original course](index.html?mountain=skyfall) retains its original terrain and six jumps.
## Try a big jump

Choose Full descent or use the D-pad, keyboard arrows, or dots on the profile to start near any of six jumps. A practice start gives you a rolling approach and continues all the way to the finish. Sky Hook is the uphill kicker. Hold ZR, keep the skis straight and press B as you cross the last orange chevron. The pop has a short grace period at the lip. At speed the terrain also launches you without pressing B.

The blue posts mark the main route. Take the orange side trail to the left at Timber Gap or to the right at Raven Woods. The forest bypasses start roughly 350 m before the lip. Start turning before the snow falls away. The trees in the two groves slow a low skier instead of ending the run. Blue Mirror is a frozen, skiable lake. Red posts mark the edges of the playable terrain.

| Action | VOYEE | Keyboard |
| --- | --- | --- |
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

Push off again after a hockey stop. Click the SnowWorld logo to return to the start selector. The longest flight persists in local storage for this page and browser profile if storage is available.

## Calibration

Run `node checks.cjs` to verify both mountains. The suite checks 246 straight Falcon Ridge approaches (160 through 200 km/h, with and without a jump at each major lip), trick lockout, the diagonal village trail, 260 km/h bypass and ice impact. It also simulates the full course, jump timing, practice starts, forest and lake clearances, both bypasses, boundary steering and stopping. No package installation is needed.

- `village.js` builds the village and both mountains’ impact cracks. The new profile is in `falconRidge()` with grades measured as vertical drop per horizontal metre. `timeToSnow()` probes the predicted surface intersection. Landing grades are gameplay calibration, not a real-world safety model.
- `glacier.js` contains the terrain and 120 Hz simulation. The original Skyfall dimensions use metres. Positive Z is downhill, positive X is skier's left and Y is up. Scale all three axes together to make the marked 3D line three times Knife Edge's measured 3,098.4444 m. The path any skier actually follows can be shorter or longer.
- Snow Roll uses shared cross sections in glacier.js for the skier, chase camera and vault in crevasse.js. The side walls guide the skier through the throat. Glasswater practice begins beyond the exit.
- On both mountains wind resistance rises over the last 2 km/h before 200 km/h. A more efficient tuck on shallow terrain keeps travel time close to the original. Overdrive still has a 260 km/h bypass. Steering follows the Racing model, with assistance in the outer 22% of each half-width. Local pitch and lateral slip come from the height field. A look-ahead checks for natural lift. Manual jump adds 5.5 times the square root of speed in m/s divided by 20 to vertical speed. A natural launch accepts one impulse in its first 0.14 seconds. Flight uses gravity of 9.81 m/s² and carries horizontal velocity. The speedometer retains takeoff ski speed during flight. Landings are automatic.
- Each launch has an approach grade, a lip grade and a steep face. Sky Hook has a negative lip grade, sending the skis uphill. The two bypasses average nearby heights outside the forest. Distances in the flight readout use horizontal displacement and height is clearance over the surface.
- `ice.js` draws the terrain, trees, towers, lifts, markings and lake. `rider.js` animates the skier and chase camera. `descent.js` handles input, audio, the run summary and the personal record. The structure follows SnowWorld Racing but has no gates, race timer limits, or multiplayer dependency.

Skyfall reference flights at full tuck from the summit, no steering, one starting push. The last two columns use a jump tap 10 m before each lip.

| Feature | Natural flight | Timed jump | Air time |
| --- | ---: | ---: | ---: |
| First Light | 336 m | 397 m | 7.7 s |
| Timber Gap | 401 m | 463 m | 8.7 s |
| Blue Mirror | 229 m | 285 m | 5.3 s |
| Sky Hook | 509 m | 581 m | 11.2 s |
| Raven Woods | 432 m | 500 m | 9.3 s |
| Last Horizon | 500 m | 567 m | 10.6 s |