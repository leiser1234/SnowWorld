# SnowWorld Speed Skating

Standalone speed skating module for SnowWorld featuring **Short Track** (indoor 111.12 m arena) and **Long Track** (outdoor 400 m alpine oval) with articulated **clap skates**, rhythm stride timing, crossover cornering, adaptive robot opponents, and 2-player side-by-side split-screen.

## Running locally

```powershell
node checks.cjs
python -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000/` in a WebGL-capable browser (or open `index.html` directly).

## Events

| Event | Venue | Distance | Laps | Skates |
|---|---|---:|---:|---|
| Short Track 333 | Indoor Olympic Arena | 333 m | 3 | Fixed blade |
| Short Track 666 | Indoor Olympic Arena | 666 m | 6 | Fixed blade |
| Long Track 800 | Outdoor Alpine 400 m Oval | 800 m | 2 | Articulated clap skates |
| Long Track 1600 | Outdoor Alpine 400 m Oval | 1600 m | 4 | Articulated clap skates |

## Controls

| Action | VOYEE Controller | Player 1 | Player 2 |
|---|---|---|---|
| Steer / Lean | Left stick | A / D | ← / → |
| Left stride push | ZL (#6) | Z | I |
| Right stride push | ZR (#7) | X | O |
| Crossover turn | B (#0) + steer | Left Shift | Right Shift |
| Aero tuck / draft | L (#4) | Q | P |
| Edge brake | R (#5) | R | ↓ |
| Look / Clap view | Right stick | — | — |
| Restart heat | Hold + (#9) 0.6 s | T | T |
| Pause / Settings | − (#8) | Esc | Esc |

## Rules & Mechanics

- **Rhythm Strides**: Alternate ZL and ZR in time with the cadence sweet spot to maximize acceleration, conserve stamina, and trigger full clap-skate heel extension & metallic snap-shut on Long Track.
- **Crossovers (B + Steer)**: Hold B while steering through turns to execute crossover footwork for tighter cornering radius and corner-drive acceleration.
- **Short Track Contact & DQ**: Light side-to-side rubbing slows skaters and builds the contact stability gauge. Crossing the threshold—or cutting inside the corner apex blocks—causes a wipeout slide and DQ for the faulting skater.
- **Long Track Lane Switching**: Skaters alternate between Inner (white armband) and Outer (red armband) lanes on the backstretch crossing straight each lap.
- **Adaptive Robots**: In 1P vs Robots mode, AI skaters dynamically match your rolling pace and skill so beginners get competitive heats while experienced skaters get a real challenge.
