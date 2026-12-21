# Lake Skating at Pine Run

Open [Lake Skating](skating.html) or choose it in the [SnowWorld launcher](index.html). The top-left logo returns to the launcher. Use the D-pad or left and right arrow keys to choose a mode. Press A or Space to start. X or Tab returns to the mode selector. Minus or Esc opens the controls. Hold + (button 9 by default) or T for 0.6 seconds to restart.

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

## Figure practice

Solo and pairs support Toe Loop, Salchow, Loop, Flip, Lutz and Axel. Tap B to turn around while keeping the same direction of travel. Tap ZR to cycle jumps. The first five start backward and the Axel starts forward. Press A to jump. After landing you return to your selected stance. Entries, rotations and landings are assisted. Each single uses one airborne turn except the forward-entry Axel, which uses one and a half. The skater glides out on the right foot. The landing count tracks completed animations. This first version has no judging or failed landings. 

Hold ZL to spin. Upright starts tall with your hands at your chest and one leg extended. Raise your hands overhead with the left stick up and crouch with the right stick down. Both controls respond to partial deflection. Hold ZR to pull the leg in and speed up. Release ZR to extend it and slow down. Release ZL to glide out. The D-pad also selects Sit (starts low, push the right stick up to stand) or Camel (starts tipped forward with the leg behind).

## Pond hockey

Practice solo or team up to shoot at the right net. In skater versus skater, P1 attacks right and P2 attacks left. Press A near the puck carrier to steal it. The first player to five goals wins.

- Skate with the left stick and point with the right. The aim dots keep their direction when you release the right stick. Click the right stick (R3) with the puck to lock your attacking goal from any heading, even if already locked on a partner or spot. Tap ZL (LZ) to lock the net, your partner or a point on the ice. Tap ZL to unlock any target.
- With the net locked, move the right stick to pick a spot on the goal face. The inset shows where you are aiming. Left and right select the two posts. Up and down set height. Keyboard players can combine the two axis keys shown in the table.
- Press A for a wrist shot. Hold ZR to wind up and release it for a slap shot. Shots leave the blade after a short forward sweep. You can continue skating through the follow-through.
- In partners mode R passes to a teammate, or to a locked point on the ice. A also passes if the teammate is locked. A teammate lock tracks movement, while an ice lock stays in place.
- After a goal, save or miss in the goalie contest, keep skating. Press Y to drop a loose puck near centre ice and skate over it. After the last point, Y starts a new match.

### Skater versus goalie

P1 has five attempts. Each attempt allows 15 seconds, starting on pickup for subsequent attempts. A goal earns one point for P1. Saves, misses and timeouts earn one for P2. P2 moves with the left stick and holds the right stick in a direction to make a save. Stick directions match the shooter's net inset.

| Right stick | Goalie action | P2 keys |
| --- | --- | --- |
| Down-left | Right butterfly pad | 8 + 9 |
| Down-right | Left butterfly pad | 0 + 9 |
| Up-left | Blocker | 8 + 7 |
| Up-right | Glove | 0 + 7 |
| Press (R3) | Crouch | Right Shift |

## Files and calibration

The combined site uses the existing biathlon-core.js and nordic-world.js to recreate the Pine Run lake at the same coordinates. The skating view isolates the pond, lowers the nearby snowbank and clears the foreground. The frozen surface is shared with Biathlon. Keep those dependencies together with Three.js, Nunito and snow-remote.js.

- lake-core.js simulates movement, jump entries, shot speeds, goals and possession at 120 Hz.
- lake-scene.js draws the skaters, equipment, skate marks, nets and camera.
- lake.js handles input, sound, camera updates, menus and scorekeeping.
- Run `node lake-checks.cjs` to check jumps, spins, boundaries, passing, shooting, steals and goalie behavior.
