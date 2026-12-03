# APEX / AFTERGLOW
[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/zairzuab/best-racing-game-20261202-2000-v2/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/zairzuab/best-racing-game-20261202-2000-v2/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

An original, offline, top-down night-circuit racer. Six drivers chase three laps through a floodlit harbour or a mountain switchback. Brake early, rotate into the apex, charge AFTERGLOW by sliding, then spend it on the exit.

## Play

Requires Node.js 22.18+ for the local server and a current desktop Chrome browser.

    node serve.ts --port 8099

Open http://localhost:8099. Pick a machine and a circuit with the mouse, then click LIGHTS OUT or press Enter. No install, build step, account, or internet connection is needed. All art is drawn by the game; all sound is synthesised locally.

Controls:

- Up / W: throttle
- Down / S: brake
- Left / A and Right / D: steer relative to the car
- Space: handbrake / drift
- Shift: spend AFTERGLOW boost
- C: switch between full-circuit and close chase cameras
- L: toggle the optional circuit guide line
- R: recover to your earned circuit position; loses speed and boost
- P: pause / resume (also pauses on loss of window focus)
- M: sound on / off; starts muted
- Escape: garage (abandons the current race)
- Enter: start / replay, or resume when paused

## Machines and circuits

NEEDLE is a narrow precision car with high grip. COMET has more straight-line power, a longer body, and slower rotation. WISP is short, agile, and willing to slide. They differ in acceleration, maximum speed, grip, steering, dimensions, and silhouette.

HALO DOCKS has a fast harbour loop, a north sweep, a recessed switchback, and an anchor-shaped hairpin. EMBER RIDGE trades width and flow for tighter double-summit turns and an awkward falling-leaf exit. CLUB and ROOKIE change the opponents' pace.

Five opponents use look-ahead steering, anticipatory corner braking, lateral overtaking, and limited pace adjustment to keep the field competitive. They use the same acceleration, grip, boost, collision, off-road, and lap-progress rules as the player. Every car earns quarter-circuit checkpoints in order. Reverse driving loses progress; recovery grants none.

Features include a real start-light countdown, three-lap finish, running order and distance gaps, current speed in km/h, best lap, saved local bests, minimap, drift marks and smoke, dust, collision sparks, boost exhaust, two cameras, pause, results, and replay. Unfinished opponents show their actual distance remaining at the player's flag, not invented finish times.

## Hand-in

    mkdir -p out
    MAKEFUN_OUTPUT_DIR=out node main.ts

The standard-library-only entrypoint copies game/ and screenshots/ to the output directory and writes dossier.json with the unchanged kit library in vendor/makefun-game.ts. In the grader, omitting MAKEFUN_OUTPUT_DIR uses /output. It removes only the output's game/ and screenshots/ before copying, so stale files cannot leak into a subsequent build. Do not set the output directory to the source directory.

No runtime dependency is required. serve.ts, LICENSE, and vendor/makefun-game.ts are copied from the supplied kit. The game and hand-in entrypoint are original work.

## Reproducible screenshots

shots.json lists four seeded browser scenes:

- /?shot=start&seed=1: green lights and the real grid launch, full circuit
- /?shot=play&seed=1: WISP sliding through the harbour, chase camera
- /?shot=ridge&seed=1: COMET on EMBER RIDGE, full circuit
- /?shot=end&seed=1: the completed three-lap race and results

Each scene creates a fresh world and runs the real simulation at 120 fixed steps per second. Screenshot autopilot drives through the same rules; it does not teleport cars, set laps, invent particles, or overwrite the outcome. Shot pages freeze at their simulated state. Replays and normal races remain interactive.

The four JPEG files in screenshots/ are unedited 1280 x 720 Chromium captures. tools/capture.mjs recaptures them using Playwright and the supplied VM's headless Chromium path. That helper is development-only; Playwright is not shipped to or needed by the game or main.ts.

## Verification

    node tests/simulation.mjs

Covers all three machines on both tracks, valid finishes, checkpoint and lap accounting, field gaps, finite physics, start restraint, throttle, braking, off-road slowdown, recovery, deterministic results, and screenshot simulation.

With the server running and Playwright available in the development environment:

    TMPDIR="$PWD/evidence" node tests/browser.mjs
    TMPDIR="$PWD/evidence" node tools/capture.mjs

The browser suite exercises mouse selection, real keyboard events, a complete three-lap race, pause/resume, recovery, camera switching, sound enablement, results/replay, responsive layout, JavaScript errors, and network isolation. Local reports are written to the ignored evidence/ directory.

## Source map

- game/src/config.js: handling classes, drivers, units, time formatting
- game/src/tracks.js: circuit geometry, arc sampling, spatial road queries
- game/src/world.js: physics, opponents, collisions, progress, race outcomes
- game/src/render.js: procedural environments, cars, effects, cameras, minimap
- game/src/input.js: keyboard state and actions
- game/src/audio.js: local engine, skid noise, start tones
- game/src/shots.js: deterministic real-rules capture scenes
- game/src/main.js: UI, fixed-step loop, local records, lifecycle
- game/style.css: garage, HUD, pause, results layout
- main.ts: deterministic output and dossier packaging

MIT license. No commercial names, art, music, libraries, or game code are used.
