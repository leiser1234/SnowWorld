# SnowWorld

[Choose a game](https://leiser1234.github.io/SnowWorld/)

* [SnowWorld](https://leiser1234.github.io/SnowWorld/play.html) is a single-player playground with snowballs, snowmen, sledding, snowflake catching and skiing.
* [SnowWorld Racing](https://leiser1234.github.io/SnowWorld/racing.html) offers seven courses, free skiing, night skiing, solo time trials and local two-player split screen.
* [Ski Jumping](https://leiser1234.github.io/SnowWorld/jumping.html) offers solo K120 practice and a three-round competition for two players sharing a controller.

Use a desktop browser with WebGL and a keyboard or gamepad. Connect two controllers to race together, or share one keyboard. Records stay in your browser. Open Settings in any game to choose another game. In Ski Jumping, use B for the hill menu or A to push off. On Intermediate and Expert, release ZL after takeoff and press it again in flight to land.

## Development

The launcher, all three games and shared assets live together at the repository root. No build step is needed. Run `node checks.cjs` to check all seven racing courses and `node jump-checks.cjs` for Ski Jumping. Three.js and Nunito licenses are included.
