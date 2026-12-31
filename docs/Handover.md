# Powder v163 · Developer handover

27 December 2026 · [Game](http://127.0.0.1:8000/) · [Ridge Lab](http://127.0.0.1:8000/?ridge) · [Deep powder with tracks](http://127.0.0.1:8000/?powder&tracks)

Powder is a browser snowmobile game with deformable snow, wind-driven particles and procedural courses. The recent work focuses on making snow contact match the physical sled and making wind effects easy to tune on a phone. The next verification target is a Pixel 8 Pro running Android.

Start with [the realism and performance tracker](Realism-and-Performance.md) for measurements, reproduction steps and multiplayer plans. v42 to v163 continue from the v41 snapshot.

## Run locally

Open a terminal in the repository folder. Use Python 3 to serve the game over HTTP. No package installation or build is required.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

On Windows use `py -3` in place of `python` if needed. Stop with Ctrl+C. Opening the HTML directly can block JavaScript modules. The loopback server runs on the same device as the browser. For phone testing, host `dist/` over HTTPS.

| Local URL | What to check |
| --- | --- |
| [Game](http://127.0.0.1:8000/) | Ride or open Settings |
| [Ridge Lab](http://127.0.0.1:8000/?ridge) | Isolated ridge, camera, sunlight and wind controls |
| [Track Debug](http://127.0.0.1:8000/?tracks) | Belt, moving lugs and snow relief |
| [Deep powder](http://127.0.0.1:8000/?powder&tracks) | Start in deep snow with relief visible in single-player mode |

**Controls** — W/S for throttle and brake, A/D to steer, Space to crouch, C to change camera, R to restart, the D-pad of a controller to set the camera and Esc for settings. On touchscreens use the on-screen controls. Drag the Ridge Lab scene to orbit.

## Where to make changes

The repository contains the game, two Markdown documents and optional Node.js test scripts. Most game code, styles and shaders live in **dist/index.html**. Search for the symbols below as line numbers will shift.

| Area | Entry points | Role |
| --- | --- | --- |
| Terrain and weather | `carve`, `stepWind`, `pickRidges` | Course shape, gusts, exposed ridge selection during a ride |
| Snow contact | `bakeSole`, `simMaterial` | Chassis clearance, skis, belt contact, berms and settling |
| Snow appearance | `snowMat`, `snowColor`, `setSnowDetail` | Surface displacement, shading, wind strands and debug colours |
| Airborne grains | `rInit`, `rStep`, `ridgeMesh` | GPU particle state, wind integration, ground collisions and drawing |
| Ridge Lab | `ridgeDefault`, `makeRidge`, `ridgeSwitch`, `ridgeFrame` | Test terrain, emitters, camera and restoration of the ride |
| Driving and contacts | `drive`, `pose`, `packC`, `feed` | Suspension, belt motion and contact history |
| Frame and UI | `step1`, `draw`, `MENU`, `loop` | Physics, GPU passes, settings and frame pacing |

Each contact record uses **40 floats in ten four-component vectors**. If the layout changes, update the packing, replay, offsets and shader reads together. The fine deformation window covers 24 m and the coarse window 128 m. Test both fresh contact and a return to a previous track.

Three.js r187 and its node-based shader system are bundled locally. Keep the three JavaScript library files together. The page requests a Google font externally. Artwork and sound credits and license information are in `dist/CREDITS.txt` and `dist/THREE-LICENSE.txt`. The HTML snapshots in `dist/versions/` span v9–v63 with gaps at v15 and v21. The active v63 is the main index. For a new release, preserve v41 first and use the archived page's return-to-latest logic to avoid recursively loading an older version.

## What changed and how to verify it

### Two snow layers and race weather, v42 to v163

Read **Snow layers** in the tracker first. It is the rule all of this follows: a hard packed base with the coloured track, and loose powder on top.

| Area | Entry points | Role |
| --- | --- | --- |
| Powder over base | `cDep`, `dLo`, `D`, `snowRaw` | Powder depth. The base is the floor. |
| Weather | `accOf`, `sweepRows`, `finish41` | Snowfall rate, wind transport, uneven landing in wind |
| Tracks | `pressRut`, `rutAt`, `firmAt`, `addFill` | Depth, age and cover of every pressed track, 0.5 m cells |
| Handling | `drive`, `sinkage`, `S.firm`, `S.hold` | Grip, braking, thrust and drag on packed snow, fresh track and powder |
| Drift tongues | `fingers41` | Where wind gathers snow and where it sweeps |
| Map and display | `tintMap`, `surfName` | Powder on the course map, name of the snow under the sled |
| Small slabs | `releaseSlab`, `moveSlab`, `moveSnow` | Loaded banks that break. `moveSnow` is the way to move snow by anything other than weather |
| Benchmark | `GT`, `timeSteps`, `benchmark`, `pickMix`, `climb`, `SPY`, `benchText` | GPU timers per pass, causes of slow frames, comparison of quality levels |
| Loading | `warm` | Draws everything once so that no shader is built while riding. New materials are covered if they are in `scene` when it runs |
| Smooth edges | `makeTarget`, `quadV`, `quadF` | Off and MSAA use `quadV`, FXAA uses `quadF` for the final pass |
| Headlight hills | `hillShade`, `headShadow` | Hills in the way of the lamp, per mesh corner for snow and trees, per pixel elsewhere |
| Sled physics | `drive1` (Old), `drive2` (New), `snowUnder`, `solidsHit` | `cfg.phys` picks one, `cfg.grav` is for New only. Both read and write the same `S` |
| Which ride | `setRide`, `onBike`, `cfg.ride`, `cfg.ride2` | Shows one ride and hides the other, resets the rider, loads that ride's best time and sound. `sledOnly` lists the sled's parts |
| E-bike model | `EBIKE`, `riseAt`, `EBIKET`, `BK2`, `poseBike` | Modern trail e-bike, size L, low setting: reach 480, stack 633, head 64°, chainstay 440, wheelbase 1259, 160/150 mm. Frame, fork crown and lowers are distance fields (`tubeF`, `skin`) melted into one skin. Pivot points are fitted to the published leverage, anti-squat and anti-rise curves, they are not published themselves |
| E-bike physics | `driveBike`, `BW`, `BKS` | Two bodies, bike and rider, on two wheels that spin and lock. Bars turn by torque, the rider balances with bars, body and feet. `BKS.bf` and `BKS.br` are the brakes. See "The rider moves the bike, v63" in the realism notes. `cfg.power` (500 to 1500 W, torque grows with it) and `cfg.lim` (km/h where the help ends, 0 for none) set the motor. `L.ht` times the bunny hop: front wheel up, jump, bike drawn up |
| E-bike rider and his weight | `poseBiker`, `BRI`, `BKS.r`, `BKS.w`, `BKS.wx`, `inp.wt`, `inp.wx`, `gp.wt`, `gp.wx` | `BKS.w` runs from -1 (back) to 1 (forward), `BKS.wx` from -1 (right) to 1 (left). `cfg.self` says if he also shifts his weight by himself. They move his mass in `driveBike` (`BKS.r`), and `poseBiker` sets the hips so that the body's centre of mass is there. The round stick is `#steer.full` |
| Tyre tracks | `tyre` in `simMaterial`, `rutOf` | A contact record with e[39] below 0 comes from the bike |
| E-bike sound | `bike()` in `powder-sound-3.js`, `samples/bike-2` to `4` | Chain, hub and motor from recordings, loaded the first time the bike is used |
| Cameras | `CAMS`, `POV`, `SHOTS`, `CUTS`, `setShots`, `aimShots`, `drawShots` | Names and order, places on the rider, places on the vehicle, how the screen is cut |
| Side view of features | `sidePlan`, `sideCam`, `sideLines`, `sideState`, `sideView` | Where the camera stands, how it moves, the drawn shape and flight, when it is on, switch for tutorials |
| Helmet camera | `helmetCam` | Aims at the course ahead. If the nose of the sled would leave the picture, the head moves, then turns |
| Falling off | `RAG`, `throwRider`, `stepRag`, `poseRag` | Rider as a ragdoll, back on the sled after 1 s |
| Test strip | `TESTS`, `testTrack`, `testH` | Track code T-1, or Settings, Physics |
| Sounds | `dist/powder-sound-3.js` (`powder-sound.js` and `-2` are for older versions), `AUD`, `hear`, `heard`, `grunt`, `cue` | `hear` runs once per frame. `S.hit` says how hard, `S.bang` what it was. `cfg.snd` and `cfg.engine` are the settings. Browsers allow sound only after a touch or key. Names of sounds: `HITS`, `VOICES`, `CUES` |
| Particle light | `atCorners`, `turned` | Light and rotation of small cards, worked out per corner |
| Snow rollers | `stepRollers`, `dropRoller` | Lumps rolling down damp slopes |
| Snow on the rider | `plast` | Direction and amount of driven snow on the clothes |
| Snow kinds | `KINDS_S`, `KD` | Dry, settled, wet |
| Crust | `oldCrust`, `crustAt`, `w.crk` | Where it starts, when it breaks |
| Smoke | `sprayStep` | Powder in the wake |

The rut fill on the processor (`dR`, factor 2) and on the graphics maps (`u.refill`, factor 2) must stay equal, or tracks look different from how they ride.

**Quick check.** Set World to no snowfall and no wind, ride through deep powder, turn back and ride your own track: you are faster and the sled holds better. Set Snowfall to the maximum and wait half a minute: the advantage is gone. Then set Wind to 50 km/h or more and watch drifts grow beside bare stretches over the laps.

**Archived versions.** v34 and v35 had been archived with the version loader still active, so they reloaded themselves for ever. They now return to the latest like the others. v9 to v34 loaded three.js from a public server. They now use the bundled copy, which is the identical r187 build.

### Physical wind and snow in v41

- **v39 to v40.** Current ride previews the paused location. The elevated mesh and gap bridging were retired. Surface mist extends to 200 m by default. Gusts travel through fixed zones around exposed and sheltered sections of each course.
- **v41.** The 256 × 256 periodic grid uses 2 m cells. `static41` derives samples from the same wind maps used by the visuals. `sweepRows` computes outgoing snow and matching deposits. `finish41` commits depth, precipitation and packing. `sendGrid`, `takeGrid` and `landGrid` handle worker transfers. `stepRows` is the sliced fallback. Keep worker dependencies self-contained because the worker is built from function source.
- **Lab isolation.** `create41`, `run41`, `reset41` and `leave41` manage a temporary 64 × 64 grid. The crop has closed boundaries, so inspect its centre. **Apply to ride** carries the wind and snow physics settings into gameplay. It leaves accumulated preview snow, acceleration and lab snowfall behind.
- **Multiplayer.** Two local riders share one host grid. Both can stamp tracks. Two riders over the internet: `NET`, `makeGhost`, `packet`, `N.tick` in section 13 of the page, the connection in `dist/net.js` (source `dist/net-src.js`, bundled with esbuild and Trystero 0.27.0). See the last section of the tracker. More than two riders would need a list of riders in place of the single `PEER`. Keep `net.js` able to serve archived versions from v82 on.

For a quick check, open [Rounded ridge](http://127.0.0.1:8000/?ridge=rounded), reset, select 10× and keep preview snowfall at zero. Pause after one simulated minute. Erosion shows net loss in orange, Transport shows outgoing flux in yellow and Deposition shows net gain in blue. Set the direction to 270°, clear drift and repeat. The sheltered side should change. Use [Wind zones](http://127.0.0.1:8000/?ridge=zones) to isolate fixed zones. For [Current ride](http://127.0.0.1:8000/?ridge=ride), open the lab from Settings during a ride to retain the exact position.

### Ridge particles

The v37 emitter spread grains along 16 m of ridge and up to 5 m upwind. A small screen showed very few grains. Version 38 seeds visible grains immediately, narrows the source around the crest, adds lift and recycles particles sooner in the lab.

1. Open Ridge Lab, press **Reset**, turn **Mist** off and keep **Particles** on. The starting wind is 52 km/h towards 90°. Watch the crest immediately and again after ten seconds.
2. Pause and toggle **Particles** off and on. Moving grains should disappear independently of the snow surface. The displayed maximum is the particle budget, not a measured live count.
3. Resume, lower wind to zero, then restore it. Emission requires instantaneous wind above 5.2 m/s, about 19 km/h. Gusts affect the threshold.
4. Save and reload a preset. Use **Copy** to share the JSON. **Apply to ride** persists wind and effect settings. The camera, test lighting and time scale stay in the lab.

The lab and ride share wind integration and particle rendering. The fixed crest, initial seeding, launch boost and shorter lifetime are lab-specific. Check a natural ridge before treating lab density as representative of gameplay.

### Rear compression

At high sink and pitch, the old clearance lookup could continue pressing behind the chassis. Version 38 bounds the chassis footprint, limits belt contact around the rear idler and reduces slumping against packed walls.

1. Open deep powder with tracks in a fresh single-player session. Stay still on untouched snow. In **Debug → Tracks**, cyan shows cuts, orange shows raised snow and contour lines are 5 cm apart. The blue belt and yellow lugs are an overlay.
2. Inspect the rear from above. A stationary sled should leave a bounded impression. Drive forward and turn. Previously compressed snow should remain behind the sled.
3. For a controlled developer test, the earlier comparison forced 0.60 m contact depths, 0.64 m chassis burial and longitudinal/lateral slope terms of −0.21 and +0.17 before drawing. The v37 blue extension was visible and disappeared in v38. These were synthetic inputs. The visual comparison did not establish exact depth accuracy.
4. **Debug → Course** shows the route centreline and ±5 m edges separately from physical tracks.

## Bike park, v64

Course code `B-1`. `bikePark()` holds all features as data (`feats`, `snow`, `wood`), `PK` is the running state, `PARK` the lookup for the ground, null on other courses. The bike reads the ground only through `bikeH`, `bikeSnow` and `bikeSlope`, so new wood needs no change in `drive.js`. See "Bike park, v64" in the tracker.

## Verification and next steps

The following CPU checks passed against v86 using Node.js 22.24.0. Run them from the extracted root. They read the bundled HTML, including the archived v40 benchmark baseline. They use internal source markers, so update the extraction code when refactoring.

```sh
node tests/startup.mjs
node tests/controls.mjs
node tests/wind.mjs
node tests/benchmark.mjs
node tests/layers.mjs
node tests/tracks.mjs
node tests/rollers.mjs
node tests/slabs.mjs
node tests/sound.mjs
```

The checks cover the CPU grid fallback, lab settings and presets, wind and track resistance, and worker comparisons. They do not render frames. See the tracker for CPU results and outstanding phone tests.

The v38 checks used Chromium with software WebGL2 and an emulated touch viewport. Grain visibility was compared with strands off and particles toggled, including a later frame after the first burst. Native Android WebGPU, long-session performance and split-screen behaviour still need device tests. Record the browser, renderer, quality preset, wind, copied lab settings and a short recording when reporting problems.

For controlled browser tests set `window.__manual = true` before page scripts run, wait for `window.__ready`, then use `window.__snow.step(dt)` and `window.__snow.draw()`. The exposed API is internal. Keep manual mode off for normal play.

Local storage holds preferences and presets per origin. Relevant keys include `powder-cfg`, `powder-track`, `powder-ver`, `powder-lab`, `powder-lab-mine`, `ridgeMine` and `ridgeRide`. If an archived page keeps opening, remove only `powder-ver` and reload. Personal presets, Git history and temporary development scripts are outside this source snapshot.

## Snapshot identity

- Game release **v86**, made from the v41 snapshot. The identifiers below belong to v41, saved site version **9**.
- Source commit `5590f6f30a63fbded078eeaaef2d5af5833d64b8`

