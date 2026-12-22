# SnowWorld Wingsuit

Open **index.html** in Chrome. All rendering, audio and controls run locally. No server, build step, or internet connection is needed. Keep the shared Three.js, Nunito and snow-remote.js in the parent directory. Click the logo for [all games](../index.html).

## First flight

Choose **Eagle’s Spine** for a 9.8 km wide, open ridgeline with a steep rock face above rolling hills, or **Devil’s Cathedral** for the original canyon. Records are separate for each mountain.

Select **Free flight** and **Summit** to fly the full 6.55 km to Zermatt. Choose **Go to summit** to stand at the edge and look around. Take as long as you want. Press A or Enter again to start the countdown. Restarts also wait at the summit. Midair practice starts use the countdown directly. Try **Approach** to practice opening the parachute over the forest or **Canopy school** to start with an open wing above Zermatt. A neutral summit line takes about 3½ minutes, including the parachute descent. Canopy school takes about 30 seconds.

For split screen, connect both controllers, press a button on each so the browser can see them, and set **Pilots** to **Two together**. Either pilot can start the shared countdown. The first controller slot flies red and the second flies blue. The keyboard remains active, so blue can join without a second pad. Both pilots share the mountain but have their own camera and controls. The flight ends when both have landed or crashed. A disconnected controller pauses the game.

## Controls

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

## Landing in the game

- Tuck to draw your arms inward and accelerate. Spread your arms to increase drag and slow down. Use the D-pad for a full roll without changing your heading. Y still rolls right.
- Bank gently to line up with the village. A dive exchanges height for speed. There is no motor. Smoke matches the suit and fades after deployment.
- On a normal approach, open at the orange prompt. The canopy takes 1.5 seconds to inflate. If you flew low or turned away from the village, an early prompt can help you land elsewhere.
- Steer with the left stick. The two triggers pull individual brakes. Sharp turns increase descent. Push halfway forward for more range, all the way to dive, or pull back to land shorter.
- The white circle projects touchdown from your current glide and crosswind over the terrain. It does not predict future turns or obstacle impacts. Watch the short / long readout while aiming at the striped target.
- Level the canopy and hold the flare when the green cue appears. A flare briefly reduces descent. Pulling too early exhausts that lift. Release to recharge it. Contact speed, descent rate, bank and distance from centre affect the result.

## Modes

- **Free flight** combines proximity, landmarks and landing points.
- **Gate run** times the full course. Each missed ring adds 10 seconds. Land within 200 m of the target.
- **Proximity** rewards sustained close flying. Land to keep your flight score.
- **Precision** measures touchdown distance. A firm landing adds 20 m.

Best results and preferences stay in this browser when local storage is available. Session records reset on reload. Replay covers the latest flight only.

## Implementation

The game is an arcade simulation. The terrain, arch, trees and Zermatt buildings use simplified collision shapes. The village adapts Free Ski's lodge, forest and lift designs to a flat landing field. The two pilots can cross freely in flight. Side-by-side canopies gently separate to prevent overlap.

- flight.js handles the fixed 120 Hz simulation, terrain height, collision queries, scoring and glide projection.
- ridge.js builds the separate ridgeline mesh and forest clusters with a longer view distance.
- world.js and village.js build the procedural valley and register scenery for collision tests.
- pilot.js animates the suit, harness, canopy cells, brake lines, touchdown and smoke.
- game.js handles gamepads, UI, replay, cameras, audio and local records.

Run `node checks.cjs` for deterministic physics checks. These do not exercise physical controllers, WebGL or the browser-generated scenery.
