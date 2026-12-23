# SnowWorld

[Choose a game](https://leiser1234.github.io/SnowWorld/) or [test a controller](https://leiser1234.github.io/SnowWorld/remote.html).

| Game | Players | What to try |
| --- | --- | --- |
| [Freestyle Skiing](https://leiser1234.github.io/SnowWorld/freestyle/index.html) | 1–2 | Practice dual moguls, race the CPU or compete in split screen. |
| [Pine Hollow](https://leiser1234.github.io/SnowWorld/play.html) | 1 | Build a snowman, catch snowflakes, throw snowballs, sled or ski at Pine Hollow. |
| [Ski Racing](https://leiser1234.github.io/SnowWorld/racing.html) | 1–2 | Race seven courses in daylight or at night, solo or split screen. |
| [Ski Jumping](https://leiser1234.github.io/SnowWorld/jumping.html) | 1–2 | Practice on the K120 hill or take turns across three rounds. |
| [Free Ski](https://leiser1234.github.io/SnowWorld/free-ski/index.html) | 1 | Explore Falcon Ridge and Skyfall Glacier, practice jumps and combine tricks. |
| [Sliding](https://leiser1234.github.io/SnowWorld/sliding.html) | 1–2 | Race bobsled, luge or skeleton. |
| [Biathlon](https://leiser1234.github.io/SnowWorld/biathlon.html) | 1–2 | Ski and shoot on three courses, solo or head to head. |
| [Free Skating](https://leiser1234.github.io/SnowWorld/skating.html) | 1–2 | Practice figure skating or play hockey on Pine Run lake. |
| [Speed Skating](https://leiser1234.github.io/SnowWorld/speed-skating/index.html) | 1–2 | Race one to six laps on the outdoor 400 m oval, solo, against computer skaters or in split screen. |
| [Wingsuit](https://leiser1234.github.io/SnowWorld/wingsuit/index.html) | 1–2 | Fly Eagle’s Spine or Devil’s Cathedral and land in Zermatt. |

Use a desktop WebGL browser with a keyboard or gamepad. Choose a game with the arrow keys, D-pad or left stick and press Enter or A to play. Click the SnowWorld logo to return to the launcher. Press a button on each controller before competing. Records stay in your browser.

## Development

Open the root `index.html` directly or serve the repository root as a static site. No build step is required. Keep all four game subfolders with the shared Three.js, Nunito and snow-remote.js files in the root. Three.js and Nunito licenses are included.

The [project and physics guide](SNOWWORLD.md) covers the ten games, their controls and shared files. See also [Freestyle Skiing](freestyle/README.md), [Biathlon](BIATHLON.md), [Free Skating](LAKE-SKATING.md), [Free Ski](free-ski/README.md) [Speed Skating](speed-skating/README.md) and [Wingsuit](wingsuit/README.md). Run the individual `*checks.cjs` files with Node from their respective directories.
