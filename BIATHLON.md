# SnowWorld Biathlon 0.2

Open [biathlon.html](biathlon.html) in Chrome or Edge with WebGL enabled. All assets are local. No build step, account or network connection is needed. The project folder keeps the original spelling SnowWorldBiathalon.

## Local racing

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

## Race format

Set one to five shooting stops. Each stop follows a full loop. You always ski one final loop after the last stop. The default three stops give four laps and 15 shots. Each player has a separate heart rate, stamina reserve, breath meter, reload, targets and clock. In 1 v 1, five timed checkpoints per lap show the gap only once both players have crossed. The yellow map dot marks the other skier.

A miss either adds four seconds to the clock or sends the skier around a 52 m penalty loop after that visit to the range. The loop counts actual skiing time, with no extra four-second charge. The winner is determined by adjusted time after both finish. The results include trail time, range time, hits and penalties for every lap. The final lap has no shooting.

### Pace the race

The skier follows the loop. Steer inside bends and avoid the soft shoulders. Hold push to sprint. Release it to cruise. Stamina carries over to the next lap. An empty tank slows you down even if you keep holding push. Save some for the finish. Downhill tuck and the range let you recover a little. Hold ZL under the red 40 m arch to lower your heart rate and recover faster.

| Course | Length | Typical paced lap in simulation |
| --- | --- | --- |
| Pine Run | 260 m | 29–32 seconds |
| Summit Lake | 475 m | 53–57 seconds |
| Glacier Pass | 800 m | 91–96 seconds |

The estimates exclude the range. They use the pacing strategy in the checks. Glacier Pass is 68% longer than Summit Lake. Arrow signs are reserved for sharp bends and spaced at least 36 m apart.

### Standing range

Watch the skier retrieve the rifle and raise it to the shoulder. Aim the centre dot at a black plate. A white plate has already been hit. A high pulse and low stamina both increase sight movement. Hold ZL briefly to steady the sight. Release between shots to refill. When empty, release until at least one third has returned.

Press B once after each of the first four shots. You can aim during reload. The minimum shot interval is 1.25 seconds and the reload itself takes at least 0.9 seconds from pressing B. The minimum interval models a fast five-shot series over four gaps, based on [Biathlonworld's clip of Jan Gunka](https://www.youtube.com/watch?v=bkIsmUq69Bc). It is a game pacing choice. The camera kicks up briefly after each shot and an impact dot shows where it landed.

### Vibration

Enable Shot rumble in settings and click Test P1 rumble or Test P2 rumble. The test sends a 350 ms pulse. Shots request 145 ms at full strength on the firing player's pad only. Pulse accepted means the browser accepted the command. It cannot confirm that the motor moved. If the browser reports no vibration support, check the controller mode and try another browser. [Controller test](remote.html) shows the raw inputs. Restart defaults to button 9 through snow-remote.js.

## Maintenance

- biathlon-core.js holds courses, the 120 Hz simulation, stamina, pulse, reload, penalty rules and race timing. Each racer owns independent state.
- nordic-world.js builds the scenery, stadium, penalty circuit and target board. nordic-skier.js creates the articulated racers and renders separate scissored viewports. Visual separation during close passes has no effect on timing.
- biathlon.js handles both controllers, keyboard, HUD, sound, vibration and results. Settings and fastest local times use snowworld.biathlon.2. Course, stop count and penalty choice distinguish records. Both players compete for the same local record. Older records are untouched because the finish rule changed.
- Run `node biathlon-checks.cjs` to verify every course, stop count and penalty choice, final laps, stamina, aiming, reloading, split timing and score arithmetic.
- For static hosting, keep all files together and link to biathlon.html or this directory's index.html. Three.js and Nunito ship with their license files.
