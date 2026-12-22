# SnowWorld Speed Skating (V2)

Open [Speed Skating](index.html) to race on the outdoor 400 m oval. The SnowWorld logo returns to [all games](../index.html).

| Action | Voyee | Solo / P1 | P2 |
| --- | --- | --- | --- |
| Ready or push | Hold A | Space | Enter |
| Steer | Left stick | A / D | Left / Right |
| Recover | Hold ZL | Left Shift | Right Shift |
| Camera | Y | V | M |
| Pause and controls | Minus | Esc | Esc |
| Back to start | Hold + for 0.6 s | Hold T | Hold T |

At the start, X or 2 changes the race, D-pad left / right or C changes the computer skaters, up / down changes laps.

## How it plays

- You always follow the oval. Steering picks your line and cannot turn you around.
- Hold push to sprint, release to cruise, hold recover to glide and refill stamina. An empty tank slows you but never stops you.
- The inside line is shortest. Above about 35 km/h a bend carries you outwards, so lean in or ease off. With the stick centred the skater leans for you.
- Skating close behind someone saves stamina and adds a little speed.
- Bumps push both skaters slightly apart and cost a little speed. There are no falls, no walls to bounce off and no disqualifications. The outside edge is soft snow that slows you gently.
- Races are Solo, Computer (three skaters at Easy, Medium or Hard) and 1 v 1 split screen, from 1 to 6 laps. Everyone shares the ice, as in a mass start.

## What to change after a play test

Everything that affects feel is in `tune` at the top of `speed-core.js`.

| To change | Edit |
| --- | --- |
| Top speed / cruising speed | `power` / `base`, `cruise` |
| How quickly you pick up or lose speed | `drive` / `glide` |
| How long a sprint lasts, how fast you recover | `drain` / `restGain` |
| Steering reach and slipperiness | `steer` / `grip` |
| How hard bends push you wide, and the help you get | `drift`, `safe` / `help` |
| Slowdown in the soft snow | `snow` |
| Size and cost of bumps | `long`, `wide` / `bumpCost` |
| Computer skaters | `pace`, `swing`, `kick` in `levels` |

Run `node speed-checks.cjs` afterwards. It skates every distance with good, bad and deliberately awful input, rams skaters into each other and prints lap totals to compare.

## Files

- `speed-core.js` simulation at 120 steps per second. Runs in Node without a browser.
- `speed-world.js` the oval. Sky, skyline, trees and chalets are Biathlon's code.
- `speed-skater.js` the skater, blade marks and cameras.
- `speed.js` input, menus, split screen, sound and saves. `speed.css` is Biathlon's stylesheet plus a few lines.
- `snow-remote.js`, `remote.html`, `three.min.js` and Nunito are shared with the other games in the parent directory.

Records and settings use `snowworld.speedskating.2`. The first speed skating game saved under `sws.1.prefs`, which Sliding also uses, so the two overwrote each other's settings.
