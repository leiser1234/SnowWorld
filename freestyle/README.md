# Snow World Freestyle

Open **index.html** in Chrome or Edge. All scripts, the Nunito font and Three.js are local. Keep this folder under the site root so Three.js, Nunito and snow-remote.js resolve. The Snow World logo returns to the game selector.

## Summit Park

- **Practice** gives a single skier the whole screen. Your score is compared with your best in that mode and difficulty.
- **Vs CPU** runs a head-to-head heat against a simulated competitor.
- **2 players** runs two human skiers simultaneously on matched courses, with separate cameras. Each player can use a VOYEE or their own keyboard controls. On a portrait screen the views stack.
- **Beginner** always lands. Missing takeoff costs air points and exit speed.
- **Intermediate** requires a second, separate jump press during each flight. This closes trick entry and sets the landing. The cue turns yellow with 0.8 seconds remaining. Press before the last 0.155 seconds. A late or missing press ends that skier's run. Even a ride over a missed takeoff needs a landing press.

Click in the page and press and release a button on each controller to let the browser expose it. Check the indicator at top right before starting. The two devices can be the same model. The first connected browser slot controls red. The second controls blue. If one is disconnected, play pauses and the other keeps its lane. Keyboard controls are always available.

## Controls

| Action | VOYEE | Red keyboard | Blue keyboard |
|---|---|---|---|
| Select event / difficulty | D-pad left or right / up or down | Arrow keys | Arrow keys |
| Start or confirm | A (#1) | Space | Enter |
| Controls at menu | Y (#2) | H | H |
| Quick left / right | ZL (#6) / ZR (#7) | Z / X | Comma / period |
| Steer on snow | Left stick horizontal | A / D | Left / right |
| Jump, then land | A (#1) | Space | Enter |
| Rotate, hold for a 720 | Left stick left or right | A / D | Left / right |
| Front flip / backflip | Left stick up / down | W / S | Up / down |
| Spread eagle / daffy | Right stick up / down | T / G | I / K |
| Twister | Right stick left / right | F / H | J / L |
| Grab, or both for double | L (#4) / R (#5) | Q / E | U / O |
| Cork, or both for crossed skis | ZL / ZR | Z / X | Comma / period |
| Pause / resume | X (#3) | Esc | Esc |
| Retry entire heat | Hold + (#9) 0.6 seconds | Hold Backspace | Hold Backspace |

Tap alternating triggers as the prompts turn yellow. Timing affects edge changes, line control, turn marks and speed. On a ramp, tap jump when the cue appears, release it, then move the sticks or use the shoulders and triggers. For example, left stick down with R gives a backflip with a right grab. On the second jump try a spin with the right stick up. A repeated trick loses a quarter of its air score.

## Design and calibration

The [FIS Freestyle Skiing Judging Handbook, section 6304.4](https://assets.fis-ski.com/f/252177/x/40158d23e4/freestyle-skiing-judging-handbook.pdf) inspired the direct comparison heat. The game approximates judging with input timing and a difficulty formula. It does not simulate a full judging panel or tournament.

- **Turns, 50**. Each of 35 alternating edges is graded for timing and line. The centre of the timing window is 0.48 m before a crest.
- **Air, 25**. Two jumps worth up to 12.5 each. Takeoff timing, combinations, duration and variety affect the score.
- **Speed, 25**. The faster finisher earns 25. The slower gets 24.5 minus 2.5 per second behind, floored at zero. A tie to the hundredth earns both 25. Practice uses a 24.5 s reference.
- **Result**. High score wins among finishers. Crashing is a DNF. Best scores per event and difficulty stay in local storage under `moguls.best.*`.

`moguls.js` owns the 120 Hz simulation. The 250 m course slopes 26 degrees. Distance increases down the fall line. The two lanes share a staggered snow height field with ramps at 44 and 192 m. Gravity and speed determine airtime. `mountain.js` builds the scenery, `athletes.js` animates the skiers, and `freestyle.js` manages the menus, input, results and split-screen viewports. Run `node checks.cjs` for the simulation regression checks. The display and scoring use this module's fixed controls independently of other skiing profiles.
