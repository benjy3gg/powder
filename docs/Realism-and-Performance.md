# Powder • Snow realism, performance and multiplayer

**Working tracker · 27 December 2026 · Current v57 · performance baseline v40**
[Ride](http://127.0.0.1:8000/) · [Ridge Lab](http://127.0.0.1:8000/?ridge) · [Trench test](http://127.0.0.1:8000/?ridge=trenches) · [Deep powder with tracks](http://127.0.0.1:8000/?powder&tracks)

**Next decision** — Run the native Pixel 8 Pro tests below. Check drift height after two minutes at 52 km/h, compare the worker cost with the course benchmark, and adjust shelter capture before increasing resolution.

**v42 to v54** were written from the v41 ZIP, outside the original repository, and have no commit. The links in this file expect the game on a local server. v41 is commit `5590f6f30a63fbded078eeaaef2d5af5833d64b8`. The v40 comparison is `a67f6be1db51cdca207a15e9d7ad8588d17fb5b2`. This file covers the snowmobile game. Keep Snowplow measurements separate. Future version labels are provisional.

## How to maintain this file

Keep each feature ID stable. Update its status and append the build, test conditions, evidence and any regression to the logs below. Mark **partial** when a related effect already exists, **planned** when the proposed behaviour is absent, **implemented** when it ships, and **verified** only for the specific device and test that passed. A visual pass and a performance pass are separate findings.

- [Implementation baseline](#implementation-baseline)
- [Snow layers](#snow-layers)
- [Feature tracker](#feature-tracker)
- [v41 Ridge Lab](#v41-ridge-lab)
- [Archived v39 Ridge Lab](#archived-v39-ridge-lab)
- [Performance log](#performance-log)
- [Four-player design](#four-player-design)
- [Research references](#research-references)

## Implementation baseline

| Build | Shipped behaviour | Evidence and remaining limit |
|---|---|---|
| v35 | Material and lighting work on sled, rails, fabric and bark | Archived release. No comparable timing recorded here. |
| v36 | Separate ski keels, chassis clearance and driven lugs | Contact records use ten vectors per stamp. Repeated passes still need a gameplay compaction model. |
| v37 | Ridge Lab, particle and strand toggles, presets, track relief, belt overlay and course view | Phone-sized testing exposed sparse grains. The surface shader still follows small holes. |
| v38 | Concentrated crest emission, immediate first grains, stronger lab lift, bounded rear contact and less slumping against packed walls | Software WebGL2 visual checks passed. Native phone performance remains open. |
| v39 | W01 and W02. Correlated turbulence, an elevated mesh, nine lab scenes, bridge and speed overlays and a v38 comparison switch | Shader and numerical checks passed. Browser appearance, native GPU cost and split-screen runtime remain open. |
| v39.1–39.2 | Current ride preview and experiments with elevated mist | Elevated layer retired in v40 |
| v40 | Surface mist, travelling gusts and fixed course wind zones | Visual wind baseline |
| v41 | Physical snow transfers, compaction, diagnostic maps and accelerated isolated previews | CPU and shader results below. Native graphics tests pending. |
| v42 | Packed base that cannot be cut, powder on top, coloured lines on the base, weather-driven build-up and erosion, second pass on a rut sinks less | `tests/layers.mjs` and lap runs |
| v43 | Dry, settled and wet snow, ruts that harden, sheltered side of a rut fills first | Screenshots of all three kinds |
| v44 | Wind crust that carries the sled until it breaks into plates, rut walls that slide in pieces | Screenshots. Crust starts only beside the course. |
| v45 | Fresh tracks ride as packed snow until covered, heavier snowfall, uneven landing in wind | `tests/tracks.mjs` and the tables under Snow layers |
| v47 | Drift tongues and swept lanes, smooth calm snow, faster track filling by wind. Fixed a wrong start value of `testGrid41` that made the snow shader use the test slope settings on the course from v41 to v46, so ripples ignored the weather and wind crust had no sheen. | Lap runs and the sheet v41 to v48 |
| v48 | Course map tinted by powder depth, name of the snow under the sled, one strand layer instead of two on touch devices | Phone-sized frame test below |
| v49 | Snow rollers break off damp slopes beside the sled, grow and leave a trail. Driven snow sticks to the windward side of the rider and shakes off on landing. | `tests/rollers.mjs`, drop test from 1.5 and 3 m |
| v50 | Small slabs. A steep bank with at least 20 cm of new snow can break beside the sled. The snow slides onto the course and buries tracks there. | `tests/slabs.mjs` and the table below |
| v51 | New benchmark with GPU timestamps, a cause for every slow frame and quality levels compared in turn with the player's own settings. The game is unchanged. | Runs in WebGPU and WebGL 2 with software rendering. Not yet run on a phone. |
| v52 | All shaders built while loading, cheaper spray, snow clouds and mist, Medium snow detail in the Smartphone profile, better causes and best mix in the benchmark | Software WebGPU and WebGL 2. Phone gain not measured yet. |
| v53 | Smooth edges as Off, FXAA or MSAA, cheaper headlight and snow surface, trace of long pauses, fixed scenes and a fixed ladder for the best mix in the benchmark | Software WebGPU and WebGL 2. Phone gain not measured yet. |
| v54 | Rigid body sled physics with ragdoll (old physics kept as a setting), test strip T-1, recorded and modelled sounds with a choice of engine | Software WebGPU and WebGL 2. Not ridden on a phone, sounds not judged by ear. |
| v54.1 | Sound on by default from the first touch or key, four-stroke engine by default, both remembered | Software WebGL 2. Not heard by ear. |
| v55 | Helmet camera looks at the course 1 to 3.2 s ahead and keeps the nose of the sled in the picture | Software WebGL 2, 448 x 847 and 847 x 412. Not ridden on a phone. |
| v56 | Second ride: full-suspension mountain e-bike with its own physics, tyre tracks, sound and cameras. Snowmobile unchanged | Software WebGL 2 and WebGPU. Not ridden on a phone. |
| v57 | E-bike: motor help ends at 25 km/h, crouch and release is a bunny hop, wheels stay on the bike in the air, legs take part in jumps and landings | Software WebGL 2. Not ridden on a phone. |
| v46 | Snow smoke with a wake and braking cloud, one sound per surface. Archived v34 and v35 repaired. | `tests/sound.mjs` and screenshots. Nobody has listened to the sounds yet. |

**Code map** — The active game lives in `dist/index.html`. Use symbol names since lines move.

| System | Search for | What exists now |
|---|---|---|
| Snow transport | `sweepRows`, `finish41`, `landGrid` | Matched transfers on the host’s 256 × 256 periodic grid. A worker normally advances 0.5 s at a time. Snowfall, snow guns and blasts are separate inputs. |
| Wind strands | `localWind`, `courseWindZones`, `snowColor` | Surface only. Travelling gusts and static exposure zones also drive erosion. The default 200 m reach fades with distance and fog. |
| Airborne grains | `rInit`, `rStep`, `ridgeMesh` | Local wind, bounce, settling motion and eddies. Lab and ride share the particle update, with different emission and lifetime settings. |
| Lab | `ridgeSwitch`, `create41`, `run41` | Eleven environments including Current ride. A separate closed grid previews changes without committing them to the race. |
| Surface and contact | `bakeSole`, `simMaterial`, `pose`, `packC`, `feed` | Local 24 m and 128 m deformation maps store height change, compaction and loose snow. A bounded path log replays contact history. |
| Handling | `drive`, `sinkage`, `terrainH`, `snowDepth` | Suspension responds to terrain and depth. Fine GPU track history does not fully feed back into handling. |
| Local multiplayer | `split`, `step2`, `draw2`, `showRival`, `bump` | Two local views or two browsers, a single peer and pairwise collision handling. |

## Snow layers

This is the design rule for every snow feature. New work must keep it.

1. **Base.** The course is hard packed snow. It carries the corduroy, the coloured lines and the ice. Nothing in play cuts, melts or erodes it. In code it sits at `H - cDep`, and `dLo` is the floor for the powder grid.
2. **Powder.** Everything that falls, blows in, is thrown by a sled or comes from a snow gun is loose powder on top of the base. Powder hides the coloured lines. Where wind sweeps it away, base and lines show again.
3. **Fresh tracks count as packed snow.** A sled presses powder into a firm track. While it is fresh it gives the grip and speed of the base. It loses this as new snow covers it: unchanged up to about 1 cm of cover, about 40 per cent left at 7 cm, gone at 10 cm. A track older than two minutes has frozen and stays firm under a little more. `pressRut` records the track and `firmAt` reads it.
4. **The weather settings decide how much the course changes.** There is no scripted change per round.

| World setting | What happens to the course |
|---|---|
| No snowfall, calm | The course and the tracks stay. Only the snow guns add powder near them. |
| Heavy snowfall, calm | Powder piles up evenly and slows everyone. Tracks vanish in about half a minute. |
| Heavy snowfall and wind | Snow gathers in long tongues with swept, hard lanes between them. Shelter fills deeply. Choosing the lane is the race. |
| Wind, no snowfall | Existing powder moves. Exposed stretches are swept to the base, drift tongues grow, tracks fill from the sheltered side. |

Measured with the automatic rider on the default course, normal build-up, settled snow, v48. Powder depth is the mean over the 10 m wide course. Spread is the standard deviation of the change since the start.

| Weather | Mean powder at start, after 1 lap, after 2 laps | Spread after 2 laps | Base showing after 2 laps | Automatic lap 1, lap 2 |
|---|---|---:|---:|---|
| No snowfall, calm | 12.8, 13.6, 14.3 cm | 5.3 cm | 52% | 98.5 s, 92.3 s |
| Blizzard, calm | 12.8, 27.6, 43.5 cm | 6.0 cm | 0% | 101.0 s, 107.7 s |
| Blizzard, 45 km/h | 12.8, 29.7, 46.9 cm | 27.5 cm | 9% | 101.1 s, 109.9 s |
| No snowfall, 45 km/h | 12.8, 15.3, 16.7 cm | 13.4 cm | 38% | 97.9 s, 94.8 s |
| Steady snowfall, 18 km/h (default) | 12.8, 16.4, 19.7 cm | 6.5 cm | 6% | 98.2 s, 93.1 s |
| Light snowfall, 10 km/h | 12.8, 14.2, 15.4 cm | 5.3 cm | 49% | 98.4 s, 92.3 s |

One 60 m stretch of deep powder, ridden from a standstill, wind crust off:

| Weather | First pass | Straight after | After 20 s | After 60 s more |
|---|---|---|---|---|
| No snowfall, calm | 6.55 s, 45 km/h, firm 0% | 5.27 s, 58 km/h, firm 99% | 5.28 s, 58 km/h, firm 99% | 5.28 s, 58 km/h, firm 99% |
| Blizzard, calm | 6.58 s, 44 km/h, firm 0% | 5.25 s, 58 km/h, firm 100% | 5.92 s, 51 km/h, firm 35% | 7.00 s, 40 km/h, firm 0% |
| No snowfall, 55 km/h | 6.55 s, 45 km/h, firm 0% | 5.27 s, 58 km/h, firm 98% | 6.08 s, 53 km/h, firm 40% | 6.63 s, 47 km/h, firm 18% |

Lap 1 begins from a standstill behind the line, so it is always a few seconds slower. These are results of the simulation in a desktop browser with software rendering, not of real snow. The rates are tuned for races of a few laps and are far faster than nature.

## Feature tracker

Visual scores are subjective estimates of the improvement over v38. Cost is a relative engineering estimate for mobile. **Local** means an effect can differ per screen. **Shared** means the outcome affects play. **Mixed** means clients can render details from a common cause.

| ID | Target | Phenomenon and acceptance example | Status | Visual /10 | Cost | Network |
|---|---|---|---|---:|---|---|
| W01 | v39 | Turbulent streamers. Nearby strands bend together, then stretch and separate without flicker. [1–2] | Implemented | 10 | Low | Local |
| W02 | v39 | Elevated strands and visible gap bridging [3] | Retired in v40 | 10 | Medium | Local |
| W03 | v40 | Travelling gusts. A visible patch reaches trees, flags, powder and the rider in sequence. [1–2] | Partial | 10 | Low | Mixed |
| W04 | v40 | Ridge separation. Snow lifts at the lip, curls in the lee and settles in shelter. [4] | Partial | 9 | Medium | Mixed |
| W05 | v40 | Impact splash. A fast grain ejects a few finer grains while a slow grain sticks. [3] | Partial | 9 | Low | Local |
| V01 | v46 | Aerodynamic wake. Crosswind bends around the chassis and swirls behind a turning sled. v46 drags and rolls the air behind the sled for snow smoke only. | Partial | 10 | Medium | Local |
| V02 | v46 | Snow smoke. Brake hard and let fine powder overtake the rider while chunks land sooner. [5] | Implemented | 9 | Medium | Local |
| V03 | v49 | Rider accumulation. Snow collects on windward fabric and shakes free after a landing. Not shown on the second rider yet. | Partial | 8 | Low | Local |
| M01 | v43, v44 | Material response. Dry powder lifts readily, wet snow clumps, wind slab resists and fractures. [6–7] Dry, settled and wet snow under World, Loose snow. | Implemented | 9 | Medium | Mixed |
| M02 | v45 | Persistent compaction. A second pass sinks less and repeated passes guide the skis. [8] A fresh track rides as packed snow. | Implemented | 9 | Medium | Shared |
| M03 | v43 | Sintering and ageing. Old tracks gradually harden while fresh cover restores loose surface grains. | Implemented | 7 | Low | Shared if grip changes |
| W07 | v41 | Local gusts and fixed zones drive erosion, directional transport and sheltered deposition | Implemented | 9.5 | Worker measured below | Shared |
| W08 | v41 | Time acceleration and separate loss, flow and gain overlays | Implemented | Tool | Scales with speed | Local preview |
| D01 | v44 | Crust fracture. The ski meets resistance, then irregular plates break and expose powder. [7] Also World, Wind crust. | Implemented | 9.5 | Medium | Mixed |
| D02 | v44 | Cascading powder. A wall holds briefly, sheds clumps and partially collapses after passage. | Implemented | 9.5 | Medium | Mixed |
| D03 | v43 | Directional track filling. Lee pockets fill first and reverse when the wind turns. [4] | Implemented | 8 | Low | Mixed |
| D04 | v47 | Migrating bedforms. Ripples advance and exposed snow develops sculpted ridges. [9] Ripples now follow the local wind history of the course. | Partial | 8.5 | Medium | Mixed |
| D05 | v44 | Cornices. Wind builds a projecting lip beyond the crest. True overhangs require extra geometry. | Planned | 8.5 | High | Mixed |
| D06 | v49 | Snow rollers. Cohesive clumps roll downhill, grow and leave a narrow trace. Wet snow makes many, dry powder none. Visual only, no collision. | Implemented | 7.5 | Medium | Local unless collidable |
| D07 | v50 | Small slab releases. A connected section breaks along a line at its top, moves downslope and leaves debris. The snow really moves on the drift grid and no snow is lost. Blocks are visual, the debris depth is felt. | Implemented | 9.5 | High | Shared |
| W06 | Later | Volumetric blowing snow. A backlit plume retains depth as the camera passes through it. | Planned | 10 | Very high | Local |

## v41 Ridge Lab

[Open rounded ridge](http://127.0.0.1:8000/?ridge=rounded) · [Wind zones](http://127.0.0.1:8000/?ridge=zones) · [Current ride](http://127.0.0.1:8000/?ridge=ride)

1. Start on **Rounded ridge** at 52 km/h and 90°. Set preview snowfall to zero, fine speed to 1× and acceleration to 10×. Watch the simulated clock for 60 s and pause. The clock reports completed 0.5 s steps.
2. **Erosion** shows net loss in orange. **Deposition** shows net gain in blue. Both saturate at 4 cm and exclude direct snowfall. Redistribution includes small surface relaxation. **Transport** shows outgoing wind flux in yellow, saturating at 4 mm/s of cell depth. Peak drift values are extrema across the preview.
3. Reverse to 270°, clear drift and repeat. Check that the accumulation moves to the other side. For a controlled test, set gust strength to zero. On **Wind zones**, compare zone strength at 0% and 100% with the same wind.
4. Ride to a crest and select **Current ride** from the active game. The direct link starts at the initial position. Compare **Match ride** with stronger wind. **Apply to ride** stores the wind and snow physics controls. Returning without applying discards the experiment. Preview snowfall, depth, time, diagnostics and the changed snow surface stay in the lab.

| Setting | Default | Effect |
|---|---:|---|
| Lift threshold | 4.6 m/s | Wind needed to lift loose grains. Hardening raises the threshold. |
| Erosion | 1× | Scales outgoing wind transport |
| Shelter capture | 0.85× | Reduces onward transport as local speed drops |
| Cohesion | 82% | Controls resistance from ageing, packing and the hard base |
| Track resistance | 90% | Adds resistance to wind erosion where the loaded belt contacted the coarse grid. About 3.5 cm of snowfall buries the contact stamp. |
| Loose snow | 36 cm | Starting cover for synthetic scenes. Current ride samples actual terrain. |
| Preview snowfall | 0 cm/min | Synthetic scenes start dry. Match ride derives the rate from World snowfall and build-up. |
| Acceleration | 1× | 1×, 10×, 30× and 100×. Fine speed multiplies the selected rate. |

**Model limits.** The solver moves equivalent snow depth with constant density. Source and destination changes balance before adding precipitation. The periodic course uses 2 m cells. A separate 64 × 64 lab grid spans 24 m on synthetic scenes or a 128 m crop around the sled. Closed boundaries can collect snow during long runs. Inspect the middle and repeat on the real course. Exposed snow gets harder as loose depth runs out. Track resistance is a coarse contact approximation. Fine GPU impressions and complete snow microstructure remain separate. The model cannot create overhangs.

## Archived v39 Ridge Lab

The following settings and acceptance notes describe the historical version accessible through Versions. v40 removed its elevated mesh and bridge controls.

### Reproduce a strand comparison

1. Open [Trenches](http://127.0.0.1:8000/?ridge=trenches). For a clean start, press Reset, then select Trenches again. Set a 90° wind and 52 km/h. Disable Particles to isolate the strands.
2. Pause on a gust. Switch between **v38** and the current view without moving the camera. The switch compares the old surface shader on the current terrain. For the entire older release, use Versions.
3. In **Snow**, leave Elevated enabled and toggle Surface off. At a low angle, inspect the gap above a rut. Set Bridge span to zero to isolate the effect of clearance. Adjust clearance and vertical motion separately.
4. **Bridge** overlays the gap above the chosen clearance. Cyan indicates near-surface flow and orange marks additional separation. **Speed** visualizes the relative speed factor from the turbulence field, not an absolute wind measurement. Return to Snow for judging the final effect.
5. The left, centre and right trench widths in world X are twice the setting (capped at 3.8 m), the setting itself and half the setting. The crater uses width as diameter. The tracks scene has fixed ski and belt widths with adjustable depth.
6. **Save** records the lab setup locally. **Load** recalls it. **Copy** exports JSON. **Apply to ride** transfers wind and effect parameters, leaving the test terrain, camera, time scale and diagnostic views in the lab. To compare quality on devices, share the JSON and the browser/rendering backend.

| Scene | Direct query | Use |
|---|---|---|
| Rounded ridge | `?ridge=rounded` | Smooth crest and airborne particles |
| Sharp ridge | `?ridge=sharp` | Abrupt downhill transition |
| Flat snow | `?ridge=flat` | Direction, breakup and travel speed |
| Sled tracks | `?ridge=tracks` | Two ski cuts and a lugged belt. Use `?tracks` for actual riding. |
| Trenches | `?ridge=trenches` | Compare three widths at one depth |
| Crater | `?ridge=crater` | Circular depression and raised lip |
| Steep slope | `?ridge=slope` | Compare the two wind modes |
| Rock | `?ridge=rock` | Exposed obstacle and local strand deflection |
| Tree | `?ridge=tree` | Trunk clearance and local strand deflection |

### Implementation and defaults

The surface component fades to 20% near the elevated layer. A 20 m square depth-tested transparent mesh covers each view locally. Its opacity fades between 7.5 and 9.85 m from the mesh centre. The grid has 176 subdivisions per side on touch devices and 240 elsewhere. The terrain in the lab uses a 512 × 512 texture over 24 m. Real rides sample both existing deformation maps. No separate 15 Hz wind-height map was allocated.

At each vertex the shader samples the centre and six points along the wind. Four pairs of samples estimate the lower of the two banks. The highest supported crossing lifts the veil above the floor, with a speed-dependent span and a cap on lift. A one-sided rise cannot lift the whole plane. This is a geometric approximation. It does not simulate full airflow separation, transported mass or secondary splash.

World-space noise moves with the wind. Two overlapping time windows bound the speed and direction offsets so they cannot accumulate indefinitely. The local gust and obstacle effects are visual. The rock and tree deflection examples are specific to the lab. W03 and W04 remain partial.

| Control group | v39 defaults |
|---|---|
| Wind | 52 km/h towards 90°, time scale 1× on a fresh setup |
| Geometry | Centre width 0.6 m, depth 0.32 m |
| Lift and bridging | Span 1.15 m, clearance 8.5 cm, vertical motion 9 cm |
| Turbulence | Speed variation 25%, direction swing 8°, strength 100%, scale 2 m, lifetime 1.1 s |
| Gust modulation | Strength 32%, size 9 m, travel 100% |
| Elevated strand shaping | Width variation 35%, stretch 50%, breakup 48% |

**Multiplayer boundary** — Each view derives strand positions from its own camera area, the wind, time and existing snow maps. No new fields enter the contact log, drift worker, traction calculation or network payload. Applied effect settings are copied to the second local view. The existing World wind settings can still change gameplay weather. A future room server must own those inputs. Four-player networking remains unimplemented.

**Acceptance checklist**

- [x] Add nine environments and adjustable cuts. Generated all nine height fields and checked finite values.
- [x] Numeric centreline tests only. Hold trench width fixed and test 3, 15 and 40 cm depths. Then hold depth fixed and test 0.15, 0.5, 1 and 3 m widths. Compare head-on and oblique wind at 25, 45 and 65 km/h.
- [ ] From a low angle, upper strands cross narrow grooves without dipping. Larger hollows permit gradual descent. No floating sheet spans an entire crater.
- [ ] From overhead, the pattern stays fixed in world coordinates during camera moves. Look for tile seams, sudden phase resets and density popping.
- [x] Add bridge and relative-speed overlays. Exercise save, reset, load, serialized settings and apply with a Node control harness.
- [ ] Verify device clipboard and touch layout. Turbulence-vector and deposition views remain future work.
- [ ] Compare Ridge Lab to a natural ridge and a fresh track during a ride. Check collisions with rocks, trees and tunnel ceilings.
- [ ] Profile with only the surface layer, only elevated strands, only particles and all effects combined.

## Performance log

### E-bike suspension, v57 · 27 December 2026

Measured on the drawn model with tools/v57/susp.mjs and drop.mjs. 70 s of riding with a bunny hop every 7 s.

- At rest: fork 39 mm (24%), rear wheel 45 mm (30%), shock 14.4 mm.
- Fork used 0 to 153 of 160 mm and stayed within 0.5 mm of its axis. Rear wheel 0 to 142 of 150 mm. The chainstay keeps its length. Hanging free, both wheels are fully extended.
- Tyres stay within 9 mm below and 18 mm above the snow floor while they carry weight.
- Dropped level: 0.3 m uses 87 mm front and 79 rear, 0.6 m 118 and 95, 1 m 148 and 107. Back to rest without a second bounce.
- Motor: never on above 25.6 km/h. At full gas about 15 km/h on 10% and 9 km/h on 20% slopes of the original course.

### E-bike, v56 · 27 December 2026

- Snowmobile against v55: end position, attitude and speed after 60 s of autopilot are identical to six decimals on four tracks, old and new physics. Two fixed 480 x 300 frames: one identical, one with 7 of 144,000 pixels differing by at most 7 of 255 (rounding in the snow shader).
- One picture at the same place: 865,949 triangles and 70 draw calls with the sled, 794,981 and 74 with the bike. One physics and pose step in software: 0.46 ms for both.
- Bike on autopilot, 240 s each, motor on Race: no falls on the original course, T-1 and R-1A2B3, 3 falls on the steep D-4K7Q2. Motor on 25 km/h with snowfall 0.6: 0, 0, 0 and 2 falls.
- The bike can bog down in deep snow. That is intended.

### Helmet camera, v55 · 27 December 2026

Same 42 s of autopilot, picture 448 x 847, v54.1 against v55. "Nose" is the share of frames with the nose of the sled in the picture. "Aim" is how far the course 2.5 s ahead lies from the middle of the picture, in half widths, exceeded in 10% of frames.

| Course | Nose v54.1 | Nose v55 | Aim v54.1 | Aim v55 |
| --- | --- | --- | --- | --- |
| Original | 82% | 100% | 0.33 | 0.15 |
| D-4K7Q2 | 63% | 99.8% (rest is a fall) | 0.35 | 0.28 |
| R-1A2B3 | 63% | 100% | 0.50 | 0.26 |

### New sled physics and sounds, v54 · 27 December 2026

- The physics step takes 17 to 20 µs instead of 7 to 10 µs (cloud computer). At 120 steps per second that is about 0.02 ms more per 60 Hz frame.
- Same seed, 60 s of autopilot on two courses: Old gives the same ride as v53, New the same as test copy 52.2, to 0.001 m.
- Autopilot, 4 minutes each: original course 100.8 s a lap (Old 95.9), R-1A2B3 87.7 s (81.9), D-4K7Q2 143.9 s (126.2), D-00ABC 150.3 s (137.8). It brakes earlier with New, so this does not compare top speed. Two falls, both at the same spot of D-4K7Q2.
- Sound: `hear` 0.03 ms per frame. The sounds are prepared in a background thread, 1.5 s, or 2.5 s in slices on the main thread where threads are not allowed. About 26 MB of buffers with one engine.
- A fall builds no new shaders. The drawing itself is that of v53. Reports of the benchmark now name the physics and whether sound was on. Compare phone runs with the same setting.

### FXAA, cheaper night, pause trace, v53 · 27 December 2026

GPU ms at 716 × 1355 on software WebGPU, same moment, phone settings. **Only the ratios say anything, and a phone weighs things differently.**

| | v52 | v53, MSAA | v53, FXAA |
|---|---:|---:|---:|
| Night, main picture | 2609 | 2035 | not measured |
| Night, snow surface | 1629 | 1385 | not measured |
| Night, trees | 526 | 244 | not measured |
| Deep powder, main picture | 2152 | 1882 | 1067 |
| Deep powder, snow surface | 1382 | 1232 | 729 |
| Deep powder, final image | 75 | 85 | 106 |

- Pictures of the same moment differ from v52 by 0.08 of 255 at night and 0.27 by day on average.
- `hillShade` walks the terrain between a point and the headlight at the corners of the mesh. Snow and every tree pixel did these twelve texture reads anew. The headlight is also on in the Storm light.
- Haze and its colour on the snow are worked out at the mesh corners as well. Doubled map reads are gone, the tree shadow map of the whole course is only read where the moving one ends, and touch devices take five instead of seven steps for shadows inside tracks and three instead of five for headlight shadows.
- `cfg.aa`: 0 Off, 1 MSAA, 2 FXAA. 1 keeps the meaning it had in saved settings. FXAA runs in the final pass (`quadF`), before motion blur. Pixels on an edge are blended, all others are sharpened as before.
- About a fifth of the snow surface's cost is the mesh, the rest pixels (deep powder, measured with a quarter of the pixels). Wind marks, sparkle, track relief, sled shadow and mist are 1 to 6% each; most of it is the base every snow pixel needs.
- `SPY` traces long pauses with a clock in a background thread, the browser's own long task list, memory in use and the time the GPU reports a picture done.
- `pickMix` was unstable by design: with errors of ±0.6 ms per level it gave about 20 different mixes in 200 tries, and so did a first new version. Now the mix is a step on the fixed `LADDER`, found by measuring whole mixes (`climb`). The same 200 tries end on one or two steps.
- Benchmark 2.2 times all steps in deep powder and in the night forest, and compares the levels at night, on every run. Reports of 2.1 and 2.2 can be compared in the deep powder steps.

### Second phone run of v52, Snow detail Medium · 27 December 2026

Steps were measured in deep powder, as in the v51 run, so they can be compared. This corrects "no measurable gain" in the section below: the steps did get cheaper.

| Deep powder, GPU ms | v51, snow High | v52, snow Medium |
|---|---:|---:|
| Whole frame | 15.9 | 13.7 |
| Main picture | 12.16 | 10.03 |
| Spray and snow clouds | 2.89 | 2.06 |
| Surface mist | 1.38 | 0.83 |
| Snow surface | 5.91 | 5.91 |

- 23 of 1463 frames late, 16 of them at night (14 GPU). The first v52 run had 45, with 22 at night (16 GPU).
- Snow High costs 0.6 ±0.6 ms more than Medium.
- Smooth edges off saved 2.4, 2.3 and 3.4 ms in the three runs.
- Two unexplained pauses of 58 and 75 ms in the rides.
- `pickMix` is not stable: density 1.6 with snow High in one run, density 2 with snow Low in the next. That mix rode worse than the player's settings, with three late frames from shaders built after the change of settings, which `warm` does not cover.

### Phone run of v52 · 27 December 2026

Same phone and settings as the v51 run. **No measurable gain while riding.**

| | v51 | v52 |
|---|---:|---:|
| Late frames of 1463 | 38 | 45 |
| Mean of the seven rides' GPU times | 14.0 ms | 14.0 ms |
| Late frames put down to new shaders | 4 | 0 |
| Pauses of 50 ms or more in the rides | 4 | 5 |
| Usual and slowest GPU speed | 84%, 54% | 78%, 36% |

- Shaders were not the main cause of the long pauses. Script and GPU times in those frames are mostly normal. Cause unknown.
- The spray step cannot be compared: the benchmark picked deep powder in v51 and the start line in v52. It should always use the same scene.
- Night had 22 late frames, 16 because of the GPU.
- The best mix (Smooth edges off, Snowflakes and spray Low, Shadows and Trees High, rest unchanged) rode at 60.0 fps with no late frame and 11.2 ms GPU, against 13.5 ms with the player's settings. One ride of 209 frames at the start line.
- Largest single cost: snow surface, 5.7 of 13.4 ms.

### Smoother on phones, v52 · 27 December 2026

- `warm` draws everything once behind the loading screen, including the lamp and far shadow maps. A tour through start, forest, deep powder, storm, night and blast built seven shaders mid-ride in v51 and none in v52. Loading waits for the graphics chip, six seconds at most. A second player still builds some when the split screen opens.
- `atCorners` works out the light of small transparent cards at their corners and blends it across. Before, every pixel of every puff did it anew. At 716 × 1355 on software WebGPU all particles together went from 101 to 75 ms, the sled spray from 76 to 51 ms. Only the ratio says anything. Pictures by day and night differ by 1.4 and 1.0 of 255 on average.
- Mist uses one size of its noise for two lookups instead of blending two sizes, on touch devices only. No gain could be shown in software.
- The Smartphone profile uses Medium snow detail. Saved Smartphone settings move with it, custom settings stay.
- Benchmark 2.1 calls a frame a pause outside the game when neither script nor GPU time can explain its length. `pickMix` keeps pixel density at 1.6 unless nothing else is enough, and never picks Ultra on touch devices.

### Phone run with GPU timers, v51 · 27 December 2026

Same phone type (Arm Valhall), inside the Claude app, 716 × 1355 pixels, Trees Low, otherwise Smartphone. **These numbers replace the cost shares and the order of candidates in the v50 section below.** In particular, tracks are about 9% of the GPU time, not 29%.

| Finding | Evidence |
|---|---|
| 56 to 60 fps. 38 of 1463 frames were late, none in the night ride. | Rides |
| GPU 13.0 to 14.8 ms, slowest 5% up to 18.7 of 16.8 ms. Script 7 to 8 ms. | Rides |
| The main picture is 12.2 of 15.9 ms: snow surface 5.9, spray and snow clouds 2.9, all else under 0.6 each. Surface mist costs 1.4, MSAA 2.4. | Steps and levels |
| Near track map 1.15 ms, wide 0.26 ms. | Steps |
| Half the pixels saves 4.2 ms, so about half of the GPU time grows with pixels. | Resolution |
| Snow Medium saves 1.0 ±0.4 ms, Low 2.9 ±0.6 ms. Trees and shadows matter little. | Levels |
| GPU speed usually 84%, at the slowest 54% of its fastest. | Reference drawing |

Shaders built while riding, found on software WebGPU: one in the forest after 4 s, three on entering the storm (shadow versions for flags, gates and cannons), three at the first blast. The phone counted new shaders in the forest and blast rides too.

**Weak points of Benchmark 2.** A 50 to 92 ms frame is labelled GPU as soon as the GPU needed 15.1 ms, though that cannot explain the length. Such frames are unexplained. The best mix gave up pixel density (1) to pay for Ultra trees, shadows and flakes: do not apply it.

**Candidates, in order.** Prepare all shaders while loading. Make spray and snow clouds cheaper. Make mist cheaper. Snow Medium in the Smartphone profile. Spread the whole-course tree shadow (7.3 ms at once). The near track map can save at most about 0.7 ms.

### First phone numbers, v50 · 27 December 2026

Android phone, Arm Valhall GPU, Chrome 159, WebGPU, 716 × 1595 pixels, Smartphone profile, 119 Hz display, taken with the old benchmark.

| Finding | Evidence |
|---|---|
| Rides run at 51.5 to 59.4 fps. Night, storm and blast miss a refresh in 21 to 23% of frames. | Scenes table. A missed refresh shows as 25 ms on this display. |
| GPU time is at the limit: 13.7 to 22.3 ms for a budget of 16.7 ms. Script takes another 10 to 11 ms on the processor. | Scenes table |
| About four fifths of the GPU time grows with the number of pixels. | Half the pixels took 41% off the frame |
| Tracks cost about 29% of the GPU step total, 22% of it the near map alone. | 8.18 and 2.37 of 36.5 ms |
| The old quality table and best mix are not usable. | The same best mix measured 30.4 ms standing and 14.3 to 14.5 ms riding |
| The 910, 196 and 131 ms processor spikes are the first picture behind the loading screen, not stutters. | Reproduced: they are already recorded before the first ridden frame. The profile added them to its averages, so its parts sum to 21.6 ms against a script total of 12.6 ms. |

Found in the code and in a software WebGPU run at 42 km/h:

- The near track map redraws 21.5% of its tiles per frame. The 5.4 m square around the sled needs about 8%. The rest is the newly scrolled edge, the rotating band and everything repeated for the second buffer.
- The first blast creates four new pipelines while riding.
- One frame makes 17 submits and about 500 uniform uploads. Putting the shared values `u` in the render group cut the uploads from 513 to 246 with the same picture (largest difference 1 of 255). It showed no script gain on a desktop processor, so a phone has to decide.
- The drift grid lands on the main thread twice a second.

**Candidates, in order.** Prepare all shaders while loading and spread one-off shadow redraws. Redraw only the touched tiles of the near track map. Share uniforms. Use Medium snow detail in the Smartphone profile. Lower pixel density in heavy scenes. Merge the bloom passes.

### Benchmark 2, v51

`GT` writes GPU timestamps around every render and compute pass and counts only the time a pass adds after the one before it. A small fixed drawing beside the game shows when the GPU changes speed. `ride` puts every slow frame down to script, GPU, new shaders or something outside the game. Levels are measured between two runs of the player's own settings, in two rounds with opposite order. The speed correction is used only when it makes the repeated runs agree better. Without `timestamp-query` it falls back to waiting time and says so.

On software WebGPU the timer and the waiting time agreed (601 and 605 ms for one frame). Repeating the same settings varied by several per cent there, because the processor does the drawing.

### Phone-sized view, v41, v47 and v48 · 27 December 2026

915 × 412 touch view with the Smartphone profile at 1464 × 659 pixels, 40 km/h wind, steady snowfall, `tools` script `phone.mjs`. Software WebGL2 on a server processor, so only the ratios say anything, and a phone may differ.

| Build | Median ms per drawn frame, two runs | Track and snow maps |
|---|---:|---:|
| v41 | 800 (one run) | 49 |
| v47 | 788, 773 | 58 |
| v48 | 742, 739 | 58 |
| v49 (one run) | 754 | 59 |
| v50 (one run) | 768 | 61 |

### Slab releases, v50 · 27 December 2026

Automatic rider, default course, heavy build-up from the first lap, 300 simulated seconds.

| Weather | Slabs | First after | Size |
|---|---:|---:|---|
| Blizzard, calm | 6 | 162 s | 4 to 16 m³ |
| Blizzard, 45 km/h | 5 | 147 s | 4 to 34 m³ |
| Steady snowfall, 18 km/h | 0 | none | none |

Lap times and mean powder depth stayed the same as v48 in the four weathers compared.

In v47 the snow surface took roughly half the frame. Skipping finest ripples and hidden strand pictures with branches made it about 7 per cent slower here and was dropped.

### v41 comparison · 27 December 2026

**Measured CPU time per 0.5 s course update.** Node.js 24.24.0 on a shared Linux AMD EPYC 9V74 host. The benchmark ran the actual serialized worker bodies in Node worker threads on the default course terrain with a repeatable sparse obstacle mask, no precipitation, no riders and no snow guns. Each row used 100 updates with the first 20 excluded from timings. Base wind was fixed at 60° in Sweeping mode. v41 sampled the moving gust map and course zones. Stage medians are independent.

| Wind | Build | Median ms | p95 ms | Transport ms | Finish ms | Round trip median ms |
|---|---|---:|---:|---:|---:|---:|
| 18 km/h | v40 | 13.87 | 28.13 | — | — | 14.72 |
| 18 km/h | v41 | 24.76 | 31.99 | 17.85 | 6.90 | 25.22 |
| 52 km/h | v40 | 14.67 | 20.59 | — | — | 15.30 |
| 52 km/h | v41 | 25.01 | 33.76 | 19.07 | 5.86 | 25.47 |

The additional median was **10.34–10.89 ms per update**, roughly 21–22 ms of extra worker time per second at 2 Hz. This exceeds the earlier 1.05–4.2 ms mobile estimate in this host test. The runs do not establish phone timing, GPU cost, battery use or a frame-rate percentage. Round trip includes message transfer, excluding game-side staging, rendering and map uploads. Transport includes wind sampling, exposure and flux. Finish applies transfers and precipitation, updates packing and prepares height and wind maps.

**Accelerated preview.** Rounded ridge, 52 km/h, 240 calls per setting with a 1/60 s input. Includes preview stepping and CPU texture packing. Excludes GPU upload, DOM layout and rendering. Values include startup effects.

| Requested | Completed simulated seconds | Mean ms per call | p95 ms |
|---|---:|---:|---:|
| 1× | 4 | 0.24 | 0.05 |
| 10× | 40 | 0.74 | 3.75 |
| 30× | 120 | 1.18 | 1.70 |
| 100× | 400 | 3.55 | 4.79 |

At 1× most calls do no grid work, which explains the low p95. The lab limits work per frame. A slow device can advance less than requested. Use the simulated clock for comparisons.

**Checks passed**

- With no sources or sinks, net drift volume after 100 course ticks was within 0.00001 m³ of zero at both wind speeds. Worker and sliced fallback depth arrays matched for the same strong-wind step.
- In the controlled ridge reversal test with gust strength and cohesion at zero, average crest change was negative and average lee change positive in both directions. The first prototype had deposited too close to the crest. The revised solver accounts for crest curvature and moves lifted snow approximately 2 m per transfer along the grid axes.
- Fixed zones and gusts independently changed redistribution. A zero erosion multiplier on flat snow produced no transport. Packed track cells released less snow. Calm snowfall at 6 cm/min added 1 mm in one second. Pausing preserved depth and Current ride left the source grid unchanged.
- JavaScript syntax, preset round trips, old preset loading and simulated controls passed. Three.js generated GLSL and WGSL. Mesa OpenGL ES compiled and linked the mobile and desktop snow and lab shaders and compiled the particle update. Native WebGPU execution and visual motion still need device tests.

**Next measurements**

- [ ] Pixel 8 Pro, same quality and camera for v40 and v41. Compare 60-second rides at 18 and 52 km/h. Capture frame p50, p95, worst frame, worker time and thermal state.
- [ ] Compare simulation clock progress and frame cost at 1× and 100×, including the paused Current ride view.
- [ ] Test simultaneous rider contacts, a worker restart and late joining before enabling online play.

### v41 export verification · 27 December 2026

All four scripts listed in [the handover](Powder-v41-Handover.md) passed against the archived source. A repeat of the same Node worker benchmark gave the following timings. Keep both runs to show host variability.

| Wind | v40 median | v41 median | v41 p95 | Absolute v41 volume residual after 100 ticks |
|---|---:|---:|---:|---:|
| 18 km/h | 13.42 ms | 24.20 ms | 32.15 ms | 0.00000065 m³ |
| 52 km/h | 12.75 ms | 24.25 ms | 43.71 ms | 0.00000517 m³ |

These are CPU times per worker update. The 100× preview completed 400 simulated seconds in 240 calls at a nominal 60 Hz. Its mean CPU time was 3.49 ms per call. Device FPS, sustained mobile thermals and GPU cost remain open.

### Observed results

| Build and setup | Observation | Interpretation |
|---|---|---|
| v37 → v38, Chromium SwiftShader WebGL2, 390 × 740 touch viewport | With strands off, a paused particles-on/off image comparison after 15 × 33 ms steps changed 359 pixels in v37 and 7,677 in v38. The crop was 390 × 380 and the threshold was a channel change above 10. | Visibility improved in this scene. This is neither a particle count nor a timing measurement. |
| v38, same software renderer | Grains remained visible after 90 × 33 ms simulation steps. The paused off state removed the grain layer. | Continuous emission passed visually. Native Android still needs testing. |
| v37 → v38, stationary deep-snow stress case | Synthetic 60 cm contact and 64 cm burial with slope terms −0.21 and +0.17 reproduced the rear extension in v37. It disappeared visually in v38. | The attempted depth readback returned zeros in both builds. Exact depth accuracy remains unverified. |
| v38, Pixel 8 Pro | No validated native GPU timings or sustained FPS recorded here. | Collect the baseline before accepting any cost estimate. |

### v39 engineering checks · 27 December 2026

| Check | Result | Scope |
|---|---|---|
| Syntax and material generation | JavaScript syntax passed. Three.js generated GLSL and WGSL for the elevated layer and surface variants. Mesa OpenGL ES 3.2 compiled and linked the GLSL shader pairs. | Standalone shader harness. WGSL generation does not establish native WebGPU compatibility. |
| Bridge centreline | 108 numerical combinations using sampled lab heights and a CPU counterpart of the envelope. Widths 0.15, 0.5, 1 and 3 m, depths 0.03, 0.15 and 0.4 m, angles 0°, 45° and 90°, winds 25, 45 and 65 km/h. | At 90° the two narrow cuts cleared their full depths. A 1 m wide, 40 cm deep trench gained about 14 cm at 25 km/h and 40 cm at 45 and 65. The 3 m centre stayed unbridged. Along the trenches, added bridge lift was zero. Excludes baseline clearance and turbulence. |
| Terrain generation | One Node run measured 0.3 ms for the optimized trench bake and 0.2 ms for flat terrain. Other scenes took about 24–68 ms on first selection. | CPU only, one run, no texture upload. The previous trench run took about 30 ms before reusing one row. Recheck crater slider responsiveness on mobile. |
| Controls and persistence | Node harness passed save, reset, load, JSON equality and transfer to ride without test scene state. | Simulated controls and storage. No end-to-end browser session available. |
| Runtime | Pending | No device FPS, p95 frame time, native WebGPU, browser visuals or split-screen verification. |

### Forecasts carried forward

The ranges below are provisional planning estimates from the original discussion. They have no device benchmark behind them. Shared work, resolution and transparency make the costs interdependent. Do not sum these ranges to predict FPS.

| Candidate | Provisional extra GPU ms/frame | Measured delta |
|---|---:|---|
| Strand variation | 0.1–0.5 | Pending |
| Local gusts | 0.1–0.4 | Pending |
| Wind-height update | 0.2–0.8 | Pending |
| Elevated strand draw | 0.4–1.5 | Pending |
| Vehicle wake | 0.2–0.6 | Pending |
| Secondary splash | 0.1–0.4 | Pending |
| Material variation | 0.2–0.8 | Pending |
| Cascading powder | 0.3–1.2 | Pending |

**Working budgets.** A frame lasts 16.67 ms at 60 FPS or 33.33 ms at 30 FPS. The existing background redistribution grid runs at roughly 2 Hz. Original proposal, deferred in v39 — a local 128 × 128 velocity field at 20 Hz and a 256 × 256 wind-height map over 32 m at 15 Hz. One R16F height texture costs 128 KiB before padding, history or mipmaps. Its 12.5 cm cells cannot resolve every ski groove. Compare against the fine track map at contact edges.

The touch build allocates 1,100 ridge slots and 3,072 spray slots. Quality and density limit visible counts. The ridge compute pass still covers the allocated pool when dispatched. Lowering the visible count alone may leave simulation cost unchanged. For fracture tests, start with 100–300 pooled chunks and reduce distant detail first.

### Repeatable test protocol

1. Record build, device, browser, actual renderer, viewport, pixel ratio, resolution scale, quality, wind, preset JSON and player count. Fix resolution and disable automatic quality changes during comparisons.
2. Use the same camera and seed. Warm up shaders for 30 seconds. Alternate baseline and candidate for three 60-second runs each. Repeat after ten minutes to catch thermal throttling.
3. Use **Debug → Measure every step** for pass attribution and the built-in benchmark for broader comparisons. The benchmark restarts the course. Time the dedicated lab path separately because it bypasses normal ride work. Fence completion includes queue wait and is not an isolated GPU timestamp.
4. Record median, p95 and p99 frame time, CPU simulation time, GPU pass cost where available, memory and visible regressions. For a 15 Hz update, compare update frames against intervening frames.
5. Repeat with four riders together in powder, then spread apart. Include slow links, reconnect and a backgrounded phone. Keep software and native results in separate rows.

| Date / build | Device / backend | Scene / riders | Change | Median / p95 / p99 ms | CPU / GPU ms | Evidence / decision |
|---|---|---|---|---|---|---|
| Pending v38 | Pixel 8 Pro / record backend | Ridge / 1 | Baseline | — | — | Save settings and report |
| Pending v39 device test | Same | Trenches / 1 | W01 and W02 separately, then combined | — | — | Check camera angles |
| Pending network prototype | Same | Deep snow / 4 | Grouped vs separated | — | — | Include network log |

## Four-player design

**Feasible with a separate real-time room service.** Target one local view and up to three remote sleds on each device. The existing static deployment serves the client. It has no authoritative room process. The hardest part is keeping snow that affects handling consistent when players separate, cross old tracks or rejoin.

### v41 authority boundary

One host updates the coarse snow grid for both local riders. Each view retains local graphics. Both riders can stamp compaction. The worker receives a weather snapshot, settings, tick and shared maps. The lab never publishes preview ticks. Online play remains future work. Replicate authoritative tile revisions and weather phase, include depth, packed state, contact stamps and exposure in recovery snapshots, and reconcile clients against host results. Frame-integrated weather and floating-point sampling make independent lockstep unsafe without further tests.

### State ownership

| Authority | Data | Update strategy |
|---|---|---|
| Room server | Course seed and generator version, start tick, weather timeline, rider positions, velocity, collisions, checkpoints and results | Clients submit numbered inputs. Server validates and simulates them, then sends tick-stamped snapshots and acknowledged input numbers. |
| Room server where handling changes | Coarse snow depth, compaction, traction, persistent obstacles, blasts and major collapses | Store sparse world-space tiles with revisions. Send ordered contact segments, periodic corrections and checkpoints for late joiners. |
| Local client | Fine tread impressions, sparkling grains, strand noise, sprays, fabric snow, wake detail and shadows | Derive from nearby confirmed motion and common weather. Scale by device. Keep local visual quality out of the handling calculation. |

If a gust pushes the sled or redistributes snow that changes grip, share its timing, position, strength and direction. Decorative turbulence can differ. If a whiteout affects competitive visibility, agree on its extent and opacity limits too.

### Changes worth making before online play

- [ ] **N01 · Separate simulation from rendering.** Extract rider state and inputs from `game(HOST)`. Replace the singular `PEER` and rival with a rider collection keyed by ID. Keep split-screen as a separate presentation mode. Resolve six unique rider pairs for four players.
- [ ] **N02 · Use a fixed clock.** Prototype a 60 Hz simulation with two 1/120 s physics substeps per tick to approximate the existing maximum 8.4 ms step. Test stability and server headroom. Avoid tying authoritative motion to display FPS.
- [ ] **N03 · Define snow events now.** Store event ID, rider ID, tick, world tile, start/end pose, belt phase, steering, penetration and material revision. Split seam crossings consistently. Deduplicate replayed events and reject discontinuities after respawn.
- [ ] **N04 · Keep a CPU representation of gameplay snow.** Use the same depth and compaction sampling rules for server physics and local prediction. Let GPUs draw high-resolution detail. The 2 m drift cells are too coarse for ski grooves. Prototype finer sparse tiles around travelled paths.
- [ ] **N05 · Test a room with four clients.** Begin with secure WebSockets, 20 snapshots/s and 30 input messages/s. Predict the local sled, reconcile acknowledged inputs and interpolate remote riders. Start with a 100 ms interpolation buffer and tune to jitter. Bound queues and coalesce obsolete snapshots before sending. Preserve ordered terrain events. [10–12]
- [ ] **N06 · Handle recovery.** On join or reconnect, send course and weather state, relevant tile checkpoints and subsequent events. Verify revision agreement. Cap remote spray, shadows and history replay work per frame.
- [ ] **N07 · Verify fairness.** Test two and four riders at 30, 80 and 150 ms round-trip delay, with jitter and brief stalls. Cross the same rut, collide, separate, return, reconnect and compare final lap order and terrain revisions. Log correction distances, tick duration, bytes/s and frame-time tails.

**Existing limits.** The contact shader currently accepts eight records per batch, including replay. Four live riders would leave four replay slots if all stamp together. The bounded 1,800-entry path log cannot serve as permanent room history. Avoid copying all local texture maps between devices.

### Illustrative traffic budget

| Assumption | Application payload |
|---|---:|
| Four riders × 64 bytes × 20 snapshots/s | 5.12 kB/s per receiving client |
| 16 bytes × 30 input messages/s | 0.48 kB/s per sending client |
| Four riders × 32 bytes × 10 compressed terrain segments/s | 1.28 kB/s per receiving client |
| Four recipients × (5.12 + 1.28) kB/s | 25.6 kB/s room outbound |

Decimal units. These hypothetical packed sizes exclude headers, acknowledgements, retransmission, voice, tile checkpoints and join bursts. A v38 raw contact record is 40 floats or 160 bytes. The 32-byte segment assumes a new compressed representation. At 80 km/h a rider travels about 2.22 m between 10 Hz samples, so sweep between endpoints and increase sampling on sharp turns. Measure before committing to this format.

**Suggested sequence.** Build a two-client ghost ride first, then four clients, collisions and race authority, followed by shared compaction and reconnect recovery. Start N01–N04 design before M02. W01 and W02 shipped as local visual work.

## Research references

The papers inform the behaviours. Visual scores, parameter ranges, budgets and milestones are design judgements.

1. [Formation of snow streamers in a turbulent boundary layer](https://www.sciencedirect.com/science/article/abs/pii/S1875963716300520) — simulated vortices and grain-bed interactions.
2. [Near-surface particle dynamics in alpine blowing snow](https://tc.copernicus.org/articles/10/3043/2016/) — field observations of rapid turbulent response.
3. [Understanding snow saltation](https://tc.copernicus.org/articles/18/1287/2024/) — entrainment, impact, splash and rebound. The proposed bridge surface is a graphics approximation.
4. [Snow transport over a mountain ridge](https://www.cambridge.org/core/journals/annals-of-glaciology/article/measurements-and-onedimensional-model-calculations-of-snow-transport-over-a-mountain-ridge/9B0DA4F56FE16DD5640990CF3CEFB764) — windward acceleration and lee separation.
5. [Road snow, adhesion and snow smoke](https://research.chalmers.se/en/publication/507178) — vehicle analogy for particle sorting. Snowmobile wake strength needs separate tuning.
6. [Li and Pomeroy on threshold wind speeds](https://research-groups.usask.ca/hydrology/documents/pubs/papers/li_pomeroy_1997.pdf) — wet and dry snow differ. Weather-station wind speeds cannot be copied directly into near-ground shader thresholds.
7. [A Material Point Method for Snow Simulation](https://www.disneyanimation.com/publications/a-material-point-method-for-snow-simulation/) — cohesive deformation reference for a lower-cost visual approximation.
8. [Snowmobile impacts on snowpack properties](https://tc.copernicus.org/articles/12/1121/2018/) — density and hardness changes after traffic.
9. [Evolution of snow bedforms](https://tc.copernicus.org/articles/13/1267/2019/) — observations of wind-sculpted surfaces.
10. [Client prediction and server reconciliation](https://gabrielgambetta.com/client-side-prediction-server-reconciliation.html) — numbered inputs and replay.
11. [Snapshot interpolation](https://gafferongames.com/post/snapshot_interpolation/) — remote-state buffering and jitter.
12. [MDN WebSocket](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket) — browser API and queue limitations.

## Change log

| Date | Build / IDs | Change | Evidence | Next decision |
|---|---|---|---|---|
| 2026-12-27 | v38 baseline | Recorded existing features, research, proposed costs and four-player constraints | Source review and prior software-renderer checks | Capture native baseline and prototype W01/W02 |
| 2026-12-27 | v39 · W01, W02 | Implemented turbulent elevated strands, bridging, nine scenes and comparison controls | Numerical, control and shader harnesses above | Verify phone appearance and GPU costs before v40 |
| 2026-12-27 | v39.1–v40 | Added Current ride and surface gusts. Retired elevated strands. | W02 archived | Keep the surface-only path |
| 2026-12-27 | v54 | New sled physics and sounds in the main game | Nine Node tests, same-seed comparison with v53 and 52.2, four courses with both physics, falls, trees, blast, best lap, two players, engine switch, sound on and off, sound without background thread, short benchmark on software WebGPU, switching to v53, v52 and v41 and back | Ride on the phone, judge the sounds by ear |
| 2026-12-27 | v53 | Off, FXAA or MSAA, cheaper night and snow surface, pause trace, Benchmark 2.2 | Nine Node tests, short benchmark on software WebGPU, phone test on WebGL 2, all three smooth edges settings through the buttons, two players, saved settings, switching to v52, v51 and v41 and back, picture comparison | Run the benchmark on the phone |
| 2026-12-27 | v52 | Shaders prepared while loading, cheaper particles and mist, Medium snow on phones, Benchmark 2.1 | Nine Node tests, short benchmark on software WebGPU, phone test on WebGL 2, two players, saved settings, switching to v51 and v41 and back, picture comparison | Run the benchmark on the phone |
| 2026-12-27 | v51 | Benchmark 2 and corrected script averages | Nine Node tests, full short run on software WebGPU and WebGL 2, phone test through its button, switching to v50 and v41 and back | Run it on the phone |
| 2026-12-27 | v50 · D07 | Small slabs that break off loaded banks | Node test for balance and trigger, 300 s rides in three weathers, two riders sharing one slab, pictures in software WebGL2 | Real phone; judge size, sound and how often they come |
| 2026-12-27 | v49 · D06, V03 | Snow rollers, windward snow on the rider | Node test, pictures in software WebGL2, drop test: 61% of the snow left after 1.5 m, 10% after 3 m | Real phone; judge how often rollers appear |
| 2026-12-27 | v47, v48 · W07, D04 | Drift tongues, swept lanes, weather-true snow surface, map and display of the snow | Node tests, lap runs, pictures in software WebGL2 | Real phone: frame rate, readability of the map, race balance in wind |
| 2026-12-27 | v42–v46 · M01, M02, M03, D01, D02, D03, V01, V02 | Two snow layers, snow kinds, crust, firm tracks, weather with race impact, snow smoke, surface sounds | Node tests, software WebGL2 pictures, all 79 shaders compiled as WGSL. No phone and no native WebGPU run. | Ride on a Pixel 8 Pro, judge sounds and frame rate, tune fill speed |
| 2026-12-27 | v41 · W07, W08 | Shared physical wind, conservative transfers, packing, lab maps and acceleration | Worker and lab benchmarks above | Native timing and multiplayer replay |

## Fork, frame and motor settings, v58

The fork crown of v57 was a tube running sideways. Its cross-section was laid out against the same sideways axis, so in the middle it shrank to nothing. The arch and the bridges of the rear end had the same fault.

- Frame, crown and lowers are now distance fields melted into one skin. Crown, sockets, seals, adjusters, arch, brake mount and calliper follow the photos of the real bike.
- Motor power 500 to 1500 W (default 600, as on the real motor). Torque grows with it. Support limit 25, 32, 45 km/h or none (default 25).
- Median speed on slopes steeper than 16% on the main course: 9 km/h at 500 W, 11 at 600, 18 at 1000, 21 at 1500, all with the 25 km/h limit.
- The motor recording plays at about an eighth of its old level, the whole bike mix is 3 to 4 dB lower.
- Triangles of the bike: 54,000 on a phone, 95,000 on a computer (sled 75,000 and 151,000).
- Checked: snowmobile physics identical on four courses and two fixed frames identical to v57, four laps of 240 s at 600 W and at 1500 W without limit (falls only on the daily course, 2 each, as in v57), suspension measured on the drawn model, two players, version switch. Not tried on a phone.

## Handlebars, v59

Built after photos of a real bike: one curved bar that tapers to the grips, stem with a four bolt plate, blue phone mount, display, bell, seatpost paddle, light button, wireless shifter, brakes, lock-on grips, headlight and cables. `onBar` and `MB` give a place on the bar's curve, `ink` lays print on any surface.

- The display is a small canvas picture (`DASH`) with real speed, battery and motor effort. It is redrawn at most about five times a second and only when a number changes.
- Helmet camera on the bike: upright screens show the whole cockpit, wide screens show the bar and keep more of the track in view.
- Triangles of the bike: 69,000 on a phone, 132,000 on a computer (sled 75,000 and 151,000).
- Checked: snowmobile physics identical on four courses, two fixed snowmobile frames identical to v57, two players, version switch, a run on software WebGPU without errors, nine Node tests, 120 s of riding on four courses. Not tried on a phone.

## The rider moves, v60

Only the e-bike rider changed. The snowmobile and its steering slider are as before.

- Poses follow the slope, speed, brakes, bends and bumps. Climb: forward on the saddle, chest low, elbows in. Steepest climbs: standing, bike swaying. Descent: standing, hips back, flat back, elbows wide. Bend: the bike leans more than the rider, outer foot down, outer elbow up, inside knee out, hips, shoulders and head turned in.
- Weight (`BKS.w`, -1 back to 1 forward) shifts the real centre of mass in `driveBike`. On flat ground at 6 m/s the front wheel carries 0.95 in the middle, 0.51 back and 1.26 forward (rear 1.04, 1.41, 0.78). In the air it pitches the bike.
- Input: on the bike the stick at the bottom left is round and works in all directions. Up is forward. There is a dead zone of 24% so that steering alone does not move the weight. Keys E (forward) and Q (back), PageUp and PageDown for player 2, left stick on a controller.
- Checked: snowmobile physics identical on four courses, two fixed snowmobile frames identical to v57, suspension limits and climbing speeds as in v59, two players, version switch, a run on software WebGPU, nine Node tests, stick in upright and wide screens. 120 s of autopilot on four courses: no falls on three, two on the daily course at over 40 km/h (v59: one). Not tried on a phone or with a real controller.

## The rider moves the bike, v61

The e-bike has new physics. The snowmobile is as before.

- Two bodies. The bike (22 kg) and the rider (86 kg) are separate masses, held together by hands and feet through springs with a limit. What the rider does pushes the bike the other way. Trunk turning is a reaction body with its own angular velocity.
- Bars turn by torque (`BKS.dl`, `BKS.dv`, `BKS.hand`, at most 65 Nm from the hands), with trail, gyroscopic and tyre forces. No input sets the bar angle directly above walking speed: input asks for a lean (`S.steer`) or a body position (`BKS.w` fore and aft, `BKS.wx` to the side, plus is left), and countersteering follows from that.
- Wheels turn by themselves (`w.om`), can spin and lock. Tyre force is shared between sideways and lengthways.
- Two brakes: `BKS.bf` front, at most 370 Nm, `BKS.br` back, at most 210 Nm. A trigger (`gp.bf`, `gp.br`) is taken as it is. Keys and screen buttons know only on and off, so there the rider squeezes only as hard as the tyre can take.
- Rider: puts either foot down when slow (`BKS.ft`), props himself up, holds the bike on a hill, walks it backwards with the brake held or his weight fully back. The pelvis in `poseBiker` is solved so that the centre of mass of all body parts sits at `BKS.r`; arms and legs follow by IK to grips and pedals.
- Input. Controller: A or LB pedal, LT front brake, RT back brake (`cfg.lever` swaps them), right stick body, left stick lean, RB crouch and hop. Keys: W pedal, A D lean, S both brakes, J front, K back, arrows body, Q E weight, Space crouch. Touch: round stick lean and weight, Pedal, Front, Back (slide up pulls harder), Crouch. The snowmobile keeps its own bindings.
- The autopilot slows for edges on the bike only.
- Checked: snowmobile ride identical on four courses, two fixed snowmobile frames identical to v60 to the pixel, suspension within its travel over 4,200 frames, climbing speeds at six motor settings, two players, version switch, software WebGPU, nine Node tests, touch controls upright and wide, a simulated controller. 54 s of autopilot on four courses: no falls on three, one on `#d-4k7q2`.
- Known: wild riding falls often, a start on more than about 30% slope does not work, a hop in the middle of a slow bend usually ends on the side.
- Not tried on a phone, with a real controller, or by ear.

## Softer throttle and the rider's own weight shifting, v62

Only the e-bike changed.

- Throttle: the motor follows the legs (`L.mo`). From a standstill the push builds up over about a second and a half, quicker once rolling. When the back tyre starts to slip, legs and motor ease off until it grips (`L.tc`). In the node test a full throttle start on 6 cm of snow went from 1.2 s of wheel spin with a fall to none. On bare ice it still slips a little.
- Own weight shifting (`cfg.self`, `BKS.self`): 0 not with a controller (default, the last device used counts), 1 always, 2 never. It covers: forward on a climb or ramp (about 10 cm), back at the lip of a kicker (about 15 cm), up to 50 cm back and 20 cm lower over a steep edge with soft legs and a pull on the bars, back when braking, levelling the bike in the air, and the reflex that takes over when he is about to fall. When off, only the stick moves him. Balance by the bars, leaning into bends, the foot on the ground, crouch and hop stay.
- Fixed: standing still he slowly tipped over his foot and could fall. The leg now pushes just as hard as it takes to stand.
- Checked: snowmobile ride identical on four courses, two snowmobile frames identical to the pixel, suspension, climbing speeds at six motor settings, a simulated controller, two players, version switch, nine Node tests, 54 s of autopilot on four courses (one fall, on `#d-4k7q2`). `nh` tests: st.mjs (starts), ramp.mjs (ramps with and without), idle.mjs (standing), trail.mjs.
- Not tried with a real controller or phone.

## Steering like a real bike, and a view of the forces, v63

Only the e-bike changed.

- Cause of the odd feel: below about 5 m/s the tyres chattered sideways, because one step of 1/360 s is too long for a tyre that stiff. The mean grip collapsed, the bike answered late and kept circling after the stick was let go. The steps are now shorter when he is slow (`N` in drive.js, 7 to 16 a frame).
- Left stick: the bend he wants. A small reference (`L.Lt`, `L.Lv`, `L.La`) plans how the lean gets there, with a countersteer capped at 0.9 m/s2 (`CS`). First yaw to the wrong side at 8 m/s went from .80 to .10 rad/s, at 12 m/s from .72 to .09. Lean is reached in about .8 s without overshoot. Full stick: radius about 4 m at 3 and 5 m/s, 8 m at 8 m/s, 14 m at 12 m/s. At walking speed the bars follow the stick directly, with the foot down if needed.
- Right stick: his body. Sideways it moves him about 19 cm and leans the bike the other way; it turns the bike only about a quarter as much as the left stick.
- Lean, falls and grip are measured against the ground (`ph`, `tip`), not the vertical. He looks .3 and .6 s ahead at the bank. Curved walls of 60 degrees and planks of 40 cm work.
- `bikeH`, `bikeSnow`, `bikeSlope` at the top of drive.js are the only way the bike asks for the ground.
- Force view (`forces.js`, `BKS.fv`, `cfg.forces`, key F, Settings > Debug): a flat canvas over the game, nothing in the 3D scene. Numbers are newtons with the game's 1.2 x gravity. The split between hands and feet is worked out from weight and position, everything else is what the physics uses.
- Sources: Kooijman, Schwab and Moore 2010 (riders steer, they hardly lean the upper body), Wikipedia "Bicycle and motorcycle dynamics" (countersteer, lean angles), singletracks.com cornering guides (lean the bike, not the body).
- Checked: snowmobile ride identical on four courses, two snowmobile frames identical to the pixel, suspension, climbing at seven motor settings, a simulated controller, touch, two players, version switch, nine Node tests, 50 s of autopilot on four courses (one fall, on `#d-4k7q2`), one fall in 8 min on the node trail (v62: 3 in 4 min). `t/step.mjs` measures the answer to the sticks.
- Not tried with a real controller or phone.

## Bike park, v64

A downhill trail for the e-bike, code `#b-1`, Settings > Track > Ride the bike park. 1.28 km down, about 107 m of drop, 20 features, then a lift of 300 m back to the top. The other courses and the snowmobile are unchanged. In the park only the bike can be ridden.

- Reading of the wish: a snow bike park. The lane is the hard packed base, jumps and berms are shaped from it, ladders, ramps and walls are wood.
- Features in order: Rollers, First table, Table two, First berm, Ladder bridge, Kicker gap, The Wall, Skinny (60 cm), Drop, Doubles, Big berm, Canyon gap, Double wall, Log ride (40 cm), Third berm, Step-down, Rainbow, Last berm, Big table, Finish jump. Each has a sign, a label on screen and its own run-up. Sizes follow common trail building figures, scaled so that 30 to 40 km/h is enough.
- After a crash he starts on the run-up of the last feature, rolling at the speed it needs. R (or restart on the controller) does the same without a crash. A run-up never begins inside the feature before. After three failed tries a message says that the feature can be passed on the side.
- A feature counts as cleared when it was really ridden: gap jumped, planks not left, up on the wall. The clock runs from gate to gate, best time per course as elsewhere.
- Lift: roll onto the platform and brake. Holding Pedal makes it faster.
- Code: `bikePark()` makes the lane and all shapes, `woodY` and `bikeSlope` give the bike the wood under its wheels, `parkTick` follows the features, `retry` puts him back, `placePark` builds decks, walls, signs and lift. `PARK` is null on every other course.
- Checked: a node test rides every feature on its own at several speeds, a full run with lift in the real page, falls and restarts, two players, touch layout, night, snowmobile identical on other courses, nine Node tests.
- Known: a hop released right at the lip (the last 2 m) turns the bike nose down and ends in a fall. Released about 3 m before the lip it gives the longest clean flight, up to a second on the Big table.
- Not tried on a phone, with a real controller, or by a person.

## Hopping at the edge of a jump, v65

Only the e-bike changed (`drive.js`), on top of the bike park of v64.

- When the crouch is let go with an edge less than about a quarter of a second ahead, there is no time to pull the front wheel up first. He then pushes off both wheels at once (`L.pp`). Less than .08 s before the edge, or with the front wheel already over it, he stays low, moves back and lets the bike roll off (`L.late`). Before, he pushed through the back wheel alone and went over the bars. Hops on open ground are unchanged. Tuning values: `PX`.
- In the game, letting go 0 to 3 m before the edge of eight park jumps: 1 fall in 56 (v64: 24). `parkhop.mjs`. In node, seven jumps in .25 m steps: 2 falls in 400. `hp.mjs`.
- Still nose down by 35 to 45 degrees off the Canyon gap when the hop comes too late.
- Checked: snowmobile ride identical on four courses, two frames identical, suspension, nine Node tests, autopilot on four courses, a lap of the park (two falls at the same place as in v64, near 855 m).

## Berms and the autopilot button, v66

- The berms were banked 14 degrees with a 14 m radius. In the node test a rider holding the lean stick over at 30 km/h drifted 6.5 m out, and fell at 35 km/h. Now the radius is 17.5 m and the berm is a bowl (`T.bermP`): about 18 degrees in the middle of the lane, 33 at 2 m, 43 at 4 m. Ride it one to four metres outside the middle, off the brakes, looking through the bend.
- Node test `human2.mjs`, a rider who looks only a few metres ahead: 25 to 35 km/h with a half or a firm stick passes in 22 of 24 runs. With no stick at all at 30 km/h the bowl alone carries him round (the Third berm run starts on the Log ride and does not count). Holding the stick fully over the whole time at 25 km/h or 40 km/h still ends in a slide.
- The side a berm stands on comes from the bend (`T.BS`), not from the sign of the curvature, which is noise on straights and left steps of up to 30 cm between two bends.
- Button "Watch autopilot" on screen in the park and "Watch the autopilot ride the bike park" in Settings > Track: the autopilot rides with the force view on. Any key, stick or pedal takes over and the force view goes back to what it was.
- The riding itself (`drive.js`) is unchanged from v65.

## More cameras, v67

- New places on the rider: chest (3), chin (4), top of helmet (5). They use `helmetCam` with other numbers from `POV`. Stored numbers 0 chase, 1 helmet and 2 top-down keep their meaning.
- Several at once (6): the screen is cut into four, `CUTS` for upright, wide with touch buttons, wide without. Together the pieces have as many pixels as one full picture. The fork and damper pictures take turns, each is drawn every second frame. The rider is left out of the damper picture, his legs would cover it. On the snowmobile they show the skis and the track.
- Cost on software WebGPU at 448 x 847: about 1.7 times one picture per frame. Only the ratio counts. Automatic resolution makes up for it by lowering the resolution. Not measured on a phone.
- Checked: both vehicles, bike park with forces, falls in all rider cameras, turning the screen, two players, WebGPU without errors, riding identical to v66 on the snowmobile, nine Node tests.

## Leaning, brakes and tyres of the e-bike, v68

Only the e-bike's riding changed (`drive.js`), and the park autopilot steers harder on the wooden walls (`parkPilot`, gain 3.2 for 2.2).

- **Leaning in:** he countersteers harder (`CS`, up to 2.2 m/s2, was .9) and uses about 80% of the grip in a bend (`AQ`, was 62%). On rough ground he keeps up to 30% in reserve, but not on a bank. Full stick at 30 km/h: radius 7.7 m (was 10.2), 45 degrees of turn after 1.55 s (was 1.9).
- **Small corrections stay gentle** (`FS`): half a stick gives about half the lean as before, only a full stick gets the full lean and the hard countersteer. Without this he fell off narrow planks. Now 1 fall in 45 on the Log ride with small errors at the start (v65: 36), 0 on the Skinny (4). `log.mjs`.
- **Never faster into the bend than he can catch:** the speed of leaning is limited by what the tyres can stop at the end of it. Before, he fell past his target where the ground tilts the wrong way and slid out.
- **Banks:** he trusts a bank after about a quarter of a second, before it was most of a second.
- **Brakes:** he braces with hips back and low, by as much as the tyres really slow him (`BR`), with a controller too. Full back brake on the flat: nose .1 degrees up, before .7 down. The first moment still dips by .8 degrees, because the load moves to the front wheel. Anti-rise of the frame is 49 to 57%.
- **Tyres:** new are the side push of a leaning tyre (camber thrust, .01 of the load per degree) and 12% less grip once a tyre really slides.
- Not in the model: the short way a tyre rolls before its side force has built up, the tyre as a spring of its own, flex of frame and wheels, wind from the side.
- Checked: berms at 22 to 36 km/h 0 falls in 96, a rider with late, full stick 5 falls in 32 (was 24; at 35 km/h he can still run wide), bumpy trail 1 fall in 8 minutes (same), all 20 park features, park laps in the game with the autopilot, hops at an edge 1 fall in 56, snowmobile ride identical.
- Sources: https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_dynamics, https://velopedia.com/entry/anti-rise/, https://core.ac.uk/download/217184479.pdf (tyre measurements)

## Sticks, one wheel, drift and pumping, v69

Left stick: bars sideways (he still keeps the balance: with the stick straight on the bars he falls within half a second), up and down his legs. Right stick: where he puts his weight, in four directions. All numbers are in `WH` in the riding block.

- **Weight sideways** counts .6 of a full bend (.25 before): 32 degrees a second at 30 km/h with the right stick alone (12 before).
- **Wheelie**: stick back and pedal. Body and motor hold the nose near 20 degrees, a finger on the back brake catches him before he goes over, a twist of hips and trunk keeps him upright, so he can steer on one wheel. When he tips sideways too far he puts the front down. Easing the stick to a third keeps it up.
- **Manual**: legs low, then stick back. About a second. Only when he is upright and hardly steering, or the throw makes him fall.
- **Nose wheelie**: stick forward and front brake above half. His weight and the finger on the lever hold the back near 25 degrees until he stops.
- **Drift**: in a bend the back brake sets how much the back wheel slips (18 to 27 %) in place of locking it. His bars follow the slide. In a straight line it still locks.
- **Pumping**: only from the push of his legs. Nothing is added. Ten rollers of 30 cm, 32 km/h in: 12 km/h out sitting still, about 22 well timed, stopped when badly timed.
- **Over an edge** (ground more than .46 m lower ahead of the front wheel): legs give way and the arms hold the bike level, so rider and bike fall together. In the air arms and legs bring the bike to the angle of its path; the right stick shifts that by up to 28 degrees. This now also works with a controller and no stick. The shifting before a ramp is still off with a controller.
- **Crash**: legs carry up to 6500 N on landing (3200 before), then the hips meet the saddle. He comes off when he still sinks faster than about 7 m/s there. Level bike on flat ground: 4 m holds, 5 m does not. Leaned 25 degrees: 2 m. Tipped over counts from 69 degrees (63 before).
- **L3**: inside foot out while held, no pedalling. Touches the ground from about 29 degrees of lean and carries up to 650 N, with friction. Slides on ice and under the back brake: 20 falls of 45 instead of 34.
- **R3**: saddle up or down. He does it himself until the first press, then it stays as set until the page is loaded again. Up: less room to go back and down, so landings are harder. Down: a little more room to the back, and he pedals standing.

## Drops in the bike park, v70

- Seven drops on 420 m of new trail; the park is now 1.67 km long with 141 m of fall and 27 features. The two bottom lanes were made longer for it.
- Heights from the edge to the point where he lands at normal speed, and landing: Curb drop 0.8 m, flat. Roll-off 1.5 m, sloped. Double drop 1.2 m twice, flat. Flat drop 2 m, flat. Side hill 2 m, landing tilts 17 degrees to the side. Cliff drop 3 m, steep. Big drop 4 m, steep. Faster means further down the slope, up to about 5.4 m on the Big drop.
- Every edge is a wooden deck that points up about 5 degrees at the end. All can be passed on the side.
- `drop()` in `bikePark()` takes height, slope and tilt of the landing and the speed it is made for. `dt.mjs` prints flight, height and pitch at touchdown for each.
- The riding that keeps him level in the air and the crash limits are in `drive.js` (see the riding section before this one).

## Side view of the features, v71

- In the bike park a camera rolls along beside the trail, square to it. It comes on shortly before each feature and goes after it. `cfg.side`: 0 off, 1 small picture (default), 2 half the screen, always on while on the trail, 3 whole screen.
- `sidePlan` picks the side and the distance for each feature at loading time, so that no tree, sign or snow bank is in between. In bends the camera stands on the inside. He rides from left to right wherever that is possible.
- The orange line is the real surface under his wheels, read from `terrainH` and `T.deck`, with lip and landing as dots. The blue line is the way he has come through the air. Nothing here changes the riding: a full run ends in exactly the same place as in v70.
- For tutorials: `sideView({view:'half',cam:1})` switches on side view plus rider view, `sideView(null)` switches it off. view is small, half or full, cam is the camera of the other picture. It then stays on wherever he is, also on the autopilot.
- With the forces shown, the arrows are drawn in the small side picture too.
- Cost on software WebGPU at 448 x 847: small about 1.3 to 1.6 times one picture, half about 1.4 to 1.8, whole screen the same as one. Only ratios count. On touch screens the small picture is drawn every second frame. No new shaders. Not measured on a phone.

## Bike park on hard-packed ground

- The park has settings of its own, kept apart from the snow courses (`powder-park` in the browser's storage). Default is **Packed dirt**: no powder on or beside the trail, no ice, no snowfall, no snow building up, no wind. Settings, World, "Ground in the bike park" switches to **Packed snow**, which is the look of v64 to v70, also calm and dry until changed.
- For the bike packed dirt is the hard base: grip .80, rolling resistance .022, nothing to sink into. All bike tests are run on it. `PARK.dirt` tells the code which ground it is.
- The trail is trodden soil with small stones, 6 m wide, wider at jumps, landings and lift, and over the whole bowl of a berm (`T.soil(s,d)`, metres inside the edge). It travels to the shader in the fourth value of the course texture, which holds the powder depth on snow courses. Beside it are grass and needles. Trees, wood and signs carry no snow, spray is dust.
- **Ramps.** Tables, doubles and step-down used to end in a straight piece. Legs and springs let go there before the edge, and the bike hardly left the ground. Now they are one steady curve up to the edge, 20 to 25 degrees steep there.
- **Features list.** Settings, Features, or the button under the feature's name. `goTo(k)` starts in front of feature k. `startOf(k)` works out where: as far back as the feature before it allows, up to 45 m, and rolling just fast enough that pedalling (1.1 m/s² assumed) reaches the feature's speed. R and a fall go back to the same place until the feature is passed. Test: `go.mjs`, all 27 cleared by the autopilot through the player's inputs.

## Bunny hop and preload with the sticks, and a rider who stands still (v73)

- **Bunny hop without a button.** Nothing is scripted. Left stick down bends the legs, up stretches them. Right stick back moves the weight back. Both back, then the left stick up while the weight stays back, then the right stick forward and the left one down: the front wheel comes up by the throw of his weight, the back wheel follows because he moves forward over it. Measured in the bike park through a simulated controller, 14 to 25 km/h: 44 to 49 cm with the trained timing, about 35 cm with a simple pattern a player can learn (height of an obstacle that both wheels clear). A throw now starts from half stick (it needed 70 %).
- **Preload.** Low before the ramp, stretch and pull just before the front wheel reaches the edge. Springs, legs and the curve of the ramp then push together. Test ramp of 4 m and 22 degrees at 43 km/h: 0.33 s in the air standing still, about 0.9 s with preload. The window for the release is about 0.15 s wide.
- **Cause of falls on the gaps.** The reflex that lets the bike fall away over a drop also started behind a kicker, so his arms went soft and he was thrown off. It now needs a bike that is not on its way up.
- **The autopilot rides fair in the bike park** (`BKS.fair`): no weight shift of its own, only the same stick values a player has. `SKILL.preload(q,dt,amt)` and `SKILL.hop(q,dt,amt)` return `wy` (left stick) and `wt` (right stick), `parkPilot` writes them to `inp.wy` and `inp.wt`. Trained over 7 to 13 m/s, three ramps and 30 ms timing errors.
- **Standing still.** The trunk correction ran per frame, the spring behind it per second. On a real screen, where frames are not equally long, that shook his trunk at 30 Hz by up to half a degree. Both now run on an even clock. He also brakes with the foot when he rolls out; before, the foot pushed him on forever at 2 km/h.
- **Foot on the ground.** The boot stood on the ground up to 27 cm away from the shin. Now the saddle drops, or he slides off the front of it if the saddle is locked up, his hips come down on that side and he lifts the heel if it is still too far.
- **Shoulders.** The shoulder joint was fixed to the chest. With the arms up beside the head the skin folded into a lump. Now the shoulder blade carries the joint up to 10 cm along with the arm (`SHB`).
- Tests in tools/v73: tsk.mjs (training), tk.mjs (both skills over speed and timing), rf.mjs (jumps of the park), still7.mjs (standing), boot.mjs, xpose.mjs (body positions).

## Suspension settings and a hardtail, v74

**Settings.** Every spring and damper number of the bike is now a share of the standard setup (`SDEF`, `SETUPS`, `SUS` before `driveBike`). With the standard values the bike rides bit for bit as before. Sag sets the spring rate, tokens the firmness of the last part of the travel. Slow damping works below about 0.2 m/s of wheel travel, fast damping above 1 m/s, with a smooth change between. End damping acts in the last fifth. For the linkage: anti-squat and anti-rise in % at sag, the change of leverage over the travel, and how far the axle moves backwards on its way up. That last one is a real path: the wheel moves back in the contact calculation and in the picture, and the spring feels a bump along that path.

**What a high pivot brings.** Numbers after a high-pivot trail bike (26 mm rearward, high anti-rise). On square stones of 5 cm at 6 m/s the jolts are about 12% softer. On the smooth bike park track there is almost no difference.

**Hardtail** (`cfg.bike` 1). No motor, 14 kg, no damper. The back is the tyre alone: 60 N per mm (radial stiffness measured on knobby tyres, Appl. Sci. 2020, 10, 3156), and the rim meets the ground after 45 mm. Wheels, fork and geometry are those of the e-bike, so that only the back end differs. The chain cannot lift the back, because there is nothing to lift.

**At an edge** the push on the stiff back wheel comes from the point of the rim that touches (`w.to`). With the slope measured over 0.6 m, as for the e-bike, the stiff tyre gained energy at every ledge and threw the rider off.

**Limit.** The e-bike still uses the smoothed slope, so square edges hit softer than in reality.

## Lessons for kickers, gaps, drops and doubles (v75)

- Settings, Features, Lessons. "Show me": the autopilot rides First table, Kicker gap, Flat drop or Doubles through the player's inputs (`parkPilot`, `SKILL.preload`), with side view and helmet view next to each other. Below the text the inputs are drawn as they are at that moment: both sticks, pedal, brakes, hop. From about a second before the edge until the landing the ride runs at 30 % speed (`PK.slow`), the physics are the same.
- Then the picture stops (`PK.hold`) and asks: ride it yourself, watch again, next lesson, close. Steering or pedalling while the autopilot shows it hands over the bike at the start of the feature.
- After an own try it says what happened: speed at the start, time in the air, where the back wheel landed, and what was missing (speed, or bending and letting go too early or late).
- The words follow the controls. Two sticks can stretch and pull. Touch and keys have only Crouch: hold it into the ramp and let go at the edge. Measured with Crouch alone at the lesson's speed: First table is cleared with good timing, Kicker gap is cleared, Doubles lands about 0.6 m short at best and needs a little more speed.
- Tests: `les.mjs` (show, own ride, no technique, Crouch), `cr.mjs` (timing of Crouch), `film.mjs` (video).

## Over an edge: a deep crouch, not flat on the frame (v76)

- Until v75 the reflex over an edge did two things at once: it asked for a lower body (up to 26 cm) and made the legs almost limp. His weight sank from 1.14 m to 0.56 m above the bike. No pose fits that, so he lay along the frame with his head through the bars.
- Now he no longer asks for a lower body there, and the legs go less soft (`L.soft` .24 with a wheel on the ground, .32 without; before .6 and .8). His weight stays at 0.8 to 1.0 m on all eight drops. The nose angle in the air is the same as before.
- Tried and dropped: a hard stop for the legs at 0.88 m. The hardtail then went over the bars on drops when Crouch was held into the edge, because the push of the legs tips the bike nose down.
- Not changed: Crouch held right over an edge still lets him sink to about 0.55 m, with and without his own weight shifting.
- Tests: `fd5.mjs` (lowest point and trunk on all eight drops), `fd6.mjs` (close side view), `cd2.mjs` (Crouch at five timings on six drops, both bikes), `les.mjs`, `player.mjs`.

## Riding assists and levels, v77

Everything the rider does without being told can now be switched off, under Settings > Assists. Levels are ready sets of these switches: Easy, Normal, Hard, All by hand. Changing one switch makes it "My own".

| Assist | Field | Easy | Normal | Hard | All by hand |
| --- | --- | --- | --- | --- | --- |
| Steering help towards the trail | aSteer | strong | off | off | off |
| Brake help before bends and jumps | aSlow | on | off | off | off |
| Levels the bike in the air | aAir | fully | you | you | you |
| Soft legs over a drop | aDrop | on | off | off | off |
| Shifts his weight by himself | self | always | not with a controller | never | never |
| Braces when braking | aBrace | on | on | off | off |
| Brakes cannot lock | aAbs | always | not with triggers | not with triggers | never |
| Motor eases off before slip or flip | aTrac | on | on | on | off |
| Holds the balance on one wheel | aWheel | on | on | off | off |
| Hop button on a controller | aHop | on | on | on | off |

- `AS` in the riding code holds what is active in this frame, `helpIn` adds the steering and brake help for both rides, the snowmobile included. With both off the snowmobile rides exactly as before.
- In the air without help the weight stick turns the bike (`WH.mn`, damped by `WH.md`), the left stick rolls it (`WH.mr`, `WH.mq`). What he can turn is limited, because the trunk has to turn the other way. So a nose that already falls fast cannot be caught: the lean back before the edge is what counts.
- Countersteering stays in every level. Two sticks cannot balance a bicycle.
- The autopilot in the park levels the bike himself (`SKILL.drop`, trained): a short pull back at the edge on the e-bike, a manual almost a second long before flat drops on the hardtail (`dropT`, and `dropS` for a second edge). He never shifts his weight by himself there. The main track keeps the old help for him.
- Known: on a full lap the autopilot falls once at the Log ride (e-bike) or the Skinny (hardtail, as in v76). The hardtail falls on most tries at the second edge of the Double drop.

## Poses a real body can do (v78)

Measured with `body.mjs` in 34 riding situations (joint angles, contact with the bike, speed of the body), then fixed. The crash ragdoll stays as it was: he has no control there.

- **Saddle:** the saddle holds his hips through `seatHold`. The hold comes and goes at 2.6 m/s at most. Before, the hips could jump up to 22 cm in one frame.
- **Dropper post:** by itself fully down in the whole park, wherever it goes downhill, and in the air. The saddle button (R3) still sets it by hand.
- **Back tyre:** the middle of his hips stays 16 cm away from the tyre (`offTyre`), also when the back wheel comes up into the frame. He folds the trunk instead.
- **Handlebar:** the helmet keeps 25 cm between its middle and the bar (`headRoom`).
- **Neck:** neck and upper back bend 80 degrees together at most. With the nose far down he looks a little further down.
- **Foot:** no foot on the ground while the back wheel stands up more than about 14 to 18 degrees. This is in the physics, his foot does not carry him there either.
- **Hard landings:** with both wheels on the ground his legs fold until his weight is 0.80 m above the bike (`WH.fold`), then his bones carry the load. Holds in every level, it does not help to land. In 280 hand-ridden drops the number of falls was the same with and without it.
- **Approach to a drop:** the rider does nothing by himself. The autopilot bends the legs with the legs stick (`K.ap`: 1.1 s before the edge, -0.54, let out over 0.35 s in the air), on the e-bike and on high drops with the hardtail. The hardtail's other drops keep their own timing.
- **Known:** with the helps for drops and levelling on, holding Crouch right over an edge still folds him to about 0.55 m. A limit there made the hardtail fall more often, so it is left out.

## Pedalling and landing sounds (v79)

Feedback: pedalling clicked far too loud, and the landings of both rides made no sense. Cause: pedalling was mixed as loud as or louder than the freehub, and both rides played the snowmobile's `landHard`, a deep falling tone that also turned the machine down for a moment.

Levels below are A-weighted, measured in an offline mix of the real player (`hits.mjs`, `loud.py`).

| | Before | Now |
|---|---|---|
| Pedalling against the freehub at 29 km/h | 0.6 to 3.5 dB louder | 10 to 7 dB quieter |
| Bike landing over the ride's own sound, medium | 13 dB | 6 dB |
| Snowmobile landing over engine and track, medium | 9 dB | 4 dB |
| Same, energy between 40 and 120 Hz (share) | -4 dB | -17 dB |

- **Pedalling:** new recording of a chain close by (`bike-4`), its sharp clicks held down until a soft rattle is left.
- **Bike landing** (`bikeLand`, `bikeDrop`, both from `bikeDown`): two soft tyres one after the other, then the chain slapping and small parts shaking for about a third of a second. Shaped after a recording of a mountain bike dropped on a dirt trail (Freesound 728235, not for commercial use, so it was only measured and is not in the game). Falls and walls on the bike use it too, where the snowmobile's hood was heard before.
- **Snowmobile landing** (`landSoft`, `landHard`, `bottomOut`): recorded landings in snow (`land-1`, `land-2`), damped running boards and a short settling of the suspension. No falling tone, and the engine is not turned down any more.
- **Grunts:** on the bike only from a strength of 0.6, so that a small landing stays small.
- **Files:** the game now loads `powder-sound-2.js`. `powder-sound.js` stays for v54 to v78, which share the folder. Nothing in the physics changed: `ident.mjs` gives the same numbers as v78.

## The Prepare button, v80

On the bike the crouch button (touch button, RB, Space) can prepare a jump or a drop: assist `aPrep`, on in Easy and Normal, off in Hard and All by hand. On the snowmobile nothing changes.

- Held, he crouches as before and looks for an edge ahead (`edgeAhead`): the first point where the ground falls away faster than he would fly. It reads the ground itself, so it works on every course. A slope of more than 12 % before the edge counts as a ramp, everything else as a drop.
- At the right moment he moves the two sticks with the numbers of the park autopilot (`SKILL.K`): off a ramp legs up and weight back, over a drop weight back. That goes into the same inputs as the player's sticks (`PR.wt`, `PR.wy`), nothing is added to the physics. A stick held by the player wins.
- It ends when both wheels are in the air. Levelling is not part of it.
- Letting go up to .6 s before an edge no longer turns into a hop, he still waits for the edge. With no edge near, letting go is a hop as before.
- Without his own weight shift the pull off a ramp is 40 % weaker from about 9 m/s, or the bike turns over backwards in the Kicker gap.
- In Easy the soft legs already carry him over a drop. There the button only makes him crouch.
- In All by hand he does nothing before an edge: his body stays within 2 cm forward and back, only the springs of the bike move him.

Simulated rider, e-bike, Normal, 48 tries over 16 jumps and drops: touch with the button and hands off otherwise 48, without 38. Controller with the button and levelled by hand 48. First table .7 s in the air instead of .16. Hardtail 43 with touch, 45 with a controller, mostly the Double drop is missing. Not tried on a real phone or controller.

## No real brand names, v81

- Tyres, rims, fork, grips, bar, brake levers, phone mount and frame carry made-up lettering (`TRAIL`, `WIDE RIM`, `AIR 160`, `GRIP`, `ALLOY RISER BAR`, `BRAKE`, `MOUNT`, `PEAK`). The letter table `GLY` got L, Y, 0 and 1.
- The constant with the bike's geometry is now called `EBIKE` in the code, the table of its linkage `EBIKET`. The numbers are the same.
- The same was done in the versions v56 to v80 under Settings, Versions. Older ones lost a snowmobile brand in the page description. Nothing else was touched.

## Two players over the internet, v82

Settings, Multiplayer. One player hosts, the other joins, browser to browser over WebRTC. The game needs no server of its own and runs from static hosting.

- **Meeting.** With a room name and password, public relays introduce the two browsers (Trystero, in `dist/net.js`). With an invite link and an answer code no relay is needed. There is no TURN relay, so some pairs of networks refuse the connection. The menu then says so.
- **Who decides.** The host sets course, ground, weather, snow and physics. The guest's own settings are kept apart (`NET.mine`) and come back afterwards. Another course means loading the page again. Both then meet in the same room by themselves (`N.go`, `travel`, session storage `powder-net`).
- **The rider.** 30 packets a second, 578 bytes on the snowmobile and 704 on the bike, about 21 kB/s at most. A packet holds position, speed, every part that moves and the contact record for the snow. Lost packets are not repeated. `makeGhost` shows the rider where he should be now (at most 0.2 s ahead), and corrections fade within a tenth of a second.
- **The snow.** Both sides run the same grid. The host sends his grid once at the start, then two rows every quarter second. Tracks made before somebody joined are sent too. Blasts, slabs and snow falling off trees are messages.
- **Bumps.** Each side moves only its own rider. Until the other side has answered, the same push is added to the stand-in, so nobody is hit twice.
- **Race.** Countdown on the host's clock, then laps, or one run on downhill courses and in the bike park. The game goes on behind the menu.

Measured with two separate browsers on one machine, 60 to 85 ms one way and 5 % loss added: the other rider is shown 0.2 to 0.3 m from his true place at 13 m/s, height within 5 cm. Without delay 0.1 to 0.4 m. Loose snow after a race differs by 0.02 mm on average, 1.2 cm at worst. "Go" fell within 5 ms.

Not tested: real relays from this build, two different networks with the whole game, phones, WebGPU.

## Start of the game, v83

Loading bar, then the main menu, then the ride. Section 14 of the page (`FRONT`), scripts in `tools/v83` of the project files.

- **Loading.** Five steps (`self.__load`, right below `#load`): download, course, snow or trail, shaders, first picture. The page is blocked for most of that time, so each step is one long CSS transition that the browser keeps moving by itself. How long each step took is kept per place in `powder-load`, so the bar is right from the second start on.
- **Order.** Singleplayer: where to ride. Multiplayer: room and password, invite link or same screen, then open or join, and only the host is asked where to ride. Whoever joins gets the course of the host.
- **The other place.** A course is built while the page loads, so it means loading again. The choice waits in session storage `powder-flow` (`ride`, `split`, `room`, `invite`) and goes on right after. `stay` is written by course changes from the settings (`self.__again`), which go straight back to the ride. The last snow course is kept in `powder-snow`.
- **Links.** An invite link or a room link opens the matching page of the menu. A room to come back to (`powder-net`) shows the waiting page and closes by itself once both are there.
- **While waiting.** The multiplayer page of the settings is moved into the menu (`#fpane`) and given back when it closes, so there is only one of it.
- **States.** `FRONT.on`: the menu is open, perhaps under the settings. `FRONT.vis()`: it is what the player sees. `sheet` is true for both menus. `menu(false)` closes everything, `shut()` goes back one level.
- **Tests.** With `window.__manual` the menu stays away unless `window.__front` is set.

Not tested: real phones, real controllers, WebGPU.

## Shadows of scenery and the wall rides, v84

The two shadow maps store how far a surface is towards the sun, measured from the middle of the map. three.js cuts colours of a basic material off at zero, so every negative distance was stored as 0. A prop further from the sun than the middle of the map (26 m ahead of the rider) then looked as if something stood 0 to 90 m in front of it, and shaded itself completely. The map moves on every 7 m, so the shade jumped along a wall ride and went away once the rider was close. The low sun of Golden hour made it most visible. Signs, decks, gates and flags had the same fault, and parts of the bike, sled and rider in the small map as well.

`sunDist` now writes positive distances into the green channel and negative ones into the blue channel, `occl` puts them back together. This costs one subtraction for each sample.

Boards that people ride on are marked with roughness .87 and get only the thin frost, not the caked snow of the snowmobile. At both ends of a wall ride, where it twists out of the ground, every section now has the same number of board rows, each a little narrower. Before, whole rows were cut off and left holes under the rail. `T.deck`, which the wheels ride on, is unchanged.

Tests in powder/tools/v84: `wl.mjs` (fixed camera, rider at several distances), `cmpf.mjs` (how much each feature changes while the rider comes closer), `fm.mjs` (reads the shadow map), `cl.mjs` (close-ups of bike and sled).

# Ground without snow (v85)

The bike park and all other courses can be ridden on dry ground. `GND` is the kind: 0 mixed, 1 snow, 2 dry and packed, 3 sandy, 4 after the rain. `DIRT` is true for all but 1. The park keeps its choice in `powder-park`, the other courses in `powder-dry`, and both players of a network game get the one of the host. Dry ground is for the bike only.

**One map for eye and wheel.** `bakeSoil` fills `SO.d`, 1024 x 1024 points of half a metre: sand (up to 40 cm), mud, water level, gravel. The shader reads it as a texture, the wheels read the same numbers with `softAt`, `waterAt` and `surfAt`. Sand and mud are depth for the same track simulation as the snow, so ruts, resistance and sinking come from one calculation. Puddles are bowls dug into the terrain, filled to a level. Zones are listed in `soilPlan`. On the courses, puddles lie only where the ground is nearly level, and climbs get stones instead of sand or mud.

**Grip and resistance** (`tyreOn`): packed dirt .80, grass .70, gravel .68, sand .56, mud .42, under water at most .46. Pushing through sand costs 3.2 times and through mud 3.8 times as much as through snow of the same depth. Water brakes with the square of the speed. These are our estimates, chosen for feel, not measured.

**Picture** (`dirtColor`): a shader of its own, so nobody pays for snow that is not there. Five tiling pictures (colour and height, `dist/ground/`) are blended by height. "Snow and ground detail" sets how much is done:

| Detail | Parallax steps | Up to | Small shadows |
| --- | --- | --- | --- |
| Low | none | | no |
| Phone | 5 | 5 m | no |
| Medium | 12 | 9 m | yes |
| High | 24 | 14 m | yes |

Touch devices load the pictures at 512 pixels, others at 1024. Parallax occlusion walks along the view ray through the height picture. Browsers have no hardware tessellation. Ruts and puddle bowls are real geometry of the moving mesh, 3.1 cm between points on a phone and 1.7 cm on High.

Grass and stones beside the trail (`grass.js`) are placed from the number of their square of ground and need no memory. They have their own setting.

**Checked:** complete park runs with both bikes and the autopilot, no falls. All 27 features cleared with the e-bike. All four lessons. WebGPU and WebGL 2 without errors in a software renderer. The bike park on packed snow gives the same picture as v84 pixel by pixel, the snow course differs only by moving particles. Same terrain, mud and water at both players of a network game. On the phone setting a software renderer needs about the same time per picture as before. **Not checked:** a real phone or graphics card.

Known: the autopilot does not get up the first climb of the original course with the hardtail, on snow as well as on dry ground.

# Water that moves (v86)

`waterStep` simulates the puddle the rider is at: a field of water columns over the real bowl (`WET`), 128 x 128 points, 96 x 96 on touch devices, on the processor. Water flows down the difference of level between neighbours, keeps its amount, is slower where it is shallow, returns from the edge and creeps up on it. The field sleeps when the water is still. The picture reads height, slopes and stirred up air from one small texture, and the mesh of the ground follows the height.

A wheel pushes on the water with the force that brakes it (`waterPush`), mostly to both sides. Waves in 8 cm of water travel at about 0.9 m/s (root of g times depth). A slower wheel sends rings ahead, a faster one drags a wedge with sin(angle) = wave speed / wheel speed, so the wedge gets narrower with speed. This follows from the calculation, it is not drawn. Falling drops make small rings.

Simplified: all wave lengths travel at the same speed, finer ripples on the waves are a texture, the slopes are drawn 1.7 times as steep to be seen, and the wheels feel the still water level, not the waves. Only one puddle moves at a time in each view. In a network game each device calculates its own waves, also those of the other rider.

Spray in water: thin streaks along the way of each drop instead of mist.

Cost: about 1 ms a frame on the test machine while water moves, nothing otherwise. Not measured on a phone.

# The manual bunny hop (v87)

What was wrong in v86, measured on hard flat ground: with both sticks back he sank into the crouch and at the same moment threw himself up and back with 390 Nm for .47 s. So the front wheel rose while he was still winding up, the result hung on how long that lasted, and without the balance help he always fell backwards. The hips went back so hard that the push through the bars lifted the back wheel (67 to 100 ms). In the crouch his feet pulled the bike up, which feet on flat pedals cannot do.

Now each stick does one thing, and nothing starts by itself:

- Both back (`L.hp`, wound up in .18 s): crouch, hips back, chest low. No pull. The hips speed up with at most 5.9 m/s2 and he sinks no faster than his weight lets him, so both wheels stay down. He can wait there as long as he likes.
- Left up: he stretches and pulls. A short push is enough, a jump that has begun is finished (`WH.wm`). The pull lasts as long as his hips are behind (`WH.b0`, `b1`), not for a fixed time, and fades as the nose reaches about 45 degrees (`WH.nt`), less on a ramp.
- Right forward: he pushes the bars away until the bike is level (`WH.fk`, `fd`, `fm`), which brings the back wheel up. Left back: legs up.
- Both let go in the air: he holds the bike still against his trunk (`WH.hd`), he does not level it.

The hop button, the autopilot and everything that does not begin with both sticks back ride exactly as in v86. Numbers in `WH` after `mq`. In All by hand, full power with the weight held back still flips the e-bike.

# Wheelie and manual out of the crouch (v88)

v87 only knew one way out of the crouch, the hop. If the right stick stays back and the left one is only let go (not pushed up) for .08 s (`WH.mw`), he now throws his weight back as he does from a low position without the wind-up (`WH.tt`, hardtail `WH.mt`), and the balance on one wheel takes over if that help is on. If he waits in the crouch for more than .6 s his hips come forward by 12 cm (`WH.zh`). Before, the front wheel stayed so light that the bike could tip over sideways after a few seconds, mostly the hardtail.

## 15. Another world without loading the page again (v89)

Until v88 every change of course or ground loaded the page again. Now the page stays, and only the world is built anew.

- `makeWorld()` makes what belongs to one course: track, ground, soil map. `game(HOST, WORLD)` unpacks it at the top. New world constants go into both places, never into a constant of the module, which would stay on the first course.
- `self.__travel()` (section 15 of the page) builds the course that stands in the address and in `powder-track`, exactly what a fresh page would build. It shows a picture of the place, ends the old game, frees its memory on the graphics card, puts fresh copies of `#hud` and `#menu` into the page, runs `game()` again and fades over. If anything fails on the way, the page loads again as before.
- What stays: the renderer and its finished shaders (`pin`), the sound player, the network connection (`N.part`, `resume`) and everything made with `G.once(key, make)`: rider, helmet, bike parts, branches, ground pictures. Shared textures are marked with `G.stay`.
- A game listens to the page only through `on`, `addEventListener` and `onDoc` inside `game()`. These end with it (`SIG`).
- Everything that reaches the graphics card registers for `dispose`, which `G.used` notes. That is how a world can be freed completely.
- Measured with a graphics card that does nothing (only the game's own work, slow test computer): fresh start 6.0 s, change to snow about 2.6 s, to the bike park about 4 s. After 15 changes in a row memory is the same. When a world comes back, WebGPU builds 2 pipelines instead of 60.
- Not tested: real phones, real graphics cards.
- Tests: powder/tools/v89/tests, `t-switch.mjs` (gpu, nogpu 3), `t-real.mjs` (phone, split, input, fail), `t-net.mjs`, `t-front.mjs`.

## The legs on the hardtail (v90)

Up to v89 the hardtail had the light legs of the e-bike rider: at most 55 Nm at the crank and 240 W. The motor grew with the gravity setting (1.2), the legs did not. On the first hill of the original course he came to a stop where it gets steeper than 20 %.

Now `RG` in `driveBike`, for the hardtail only:

- `t` 88 Nm: he stands on the pedal with his 86 kg on 165 mm cranks, the mean over a turn.
- `p` 260 W: what he can hold for a long time. `top` 520 W: for a short climb.
- `w` 20 kJ: the reserve above `p` (critical power model, W'). It empties while he gives more than 260 W and fills again when he gives less, rolls or coasts. Below 40 % of the reserve the top power fades towards 260 W.
- All of it grows with the gravity setting, like the motor.

The four numbers are estimates for a fit amateur, not measurements of a person. With an empty reserve he still gets over the first hill, only slower.

The force view now shows motor and legs together, it only counted the motor. The park autopilot brakes earlier for the planks, because the hardtail arrives faster. The e-bike and the snowmobile ride exactly as in v89 (the e-bike in the park follows the changed autopilot).

## Real wood, v91

Decks, drops, ramps, wall rides and their timber used one flat colour for each beam, so they looked like clay. They now have a material of their own (`mkWood`), and `beam` puts everything made of timber into the class `Wood`, which gives each vertex board coordinates in metres: u along the board, v across it, its width and its length. `place3` makes a second mesh for it.

`wood.jpg` holds eight sawn boards of 3.2 m, made by `bake_wood.py` without outside sources. A board is a cut through a modelled log: year rings around a heart that wanders and lies deeper or shallower below the face, which gives straight grain or the pointed arches, late wood darker than early wood, rings bent around knots, drying cracks. Red is the tone, green and blue are the slope of the surface.

The shader gives every board one of the eight at a random place and side, its own shade and its own amount of grey from the sun. Grooves, end joints, broken edges and two screws at each support come from the same coordinates and fade out when they are smaller than a pixel, so they do not flicker. Orange parts are paint worn off along the grain. After rain the wood is dark and shiny, on snow it has frost in the plane of the boards, and tyres leave dirt low on the walls and in the middle of the decks.

Wall rides are now one skin of boards 4 m long and 20 cm wide, joined on the posts, instead of a box for every metre. The surface the wheels ride on (`T.deck`) is unchanged. The material uses its own set of textures and does not touch the ground shader. In a software renderer with phone settings and the wall filling the screen, a picture took about as long as before (304 to 316 ms).

Scripts in powder/tools/wood: `bake_wood.py`, `wood.js`, `wood.py`, `rel91.py`. Pictures with `wl.mjs` from powder/tools/v84, time with `gp.mjs`.

## Trail network for the bike, v92

Course B-2 (`#b-2`, "Dirt trails" in the start menu). One mountain side, 108 m of fall, a lift, and three places on the way down where three trails part: a flow trail, and two steeper ones (roots, jumps, rocks, or straight down). 27 ways to get to the bottom, 1.0 to 1.6 km each, best time kept for every one of them.

What was taken from real bike parks:

- Grade. The random snow courses fall 23 to 28 % on average and up to 58 %. Published figures of well-known park trails are 8 to 12 % for flow and jump trails and 14 to 18 % for steep, rooty ones. Here: flow 6 to 8 %, jumps 9 %, roots 7 and 17 %, rocks 15 %, straight 16 %.
- Rhythm. A bend, a straight, a bend. Jumps stand on straights, with 10 to 24 m of rest between them, each a little bigger than the last. Tables only, so whoever is too slow rolls over. Bends have berms, except where trails part.
- Choice. The trails part on open ground, after a board with name, kind, level and direction. All end at the same place, so nobody gets lost.

How it is built (`trailNet` in the page):

- `NETL` holds the lines as points with bend radius, `on('flow1',…)` what stands on each. All lines sit in one index array: the main loop first, then the side trails, each with a copy of the start of the next trail behind it, so that looking ahead never ends. `can[i]` leads a copy back to its original, `EDGE[i]` says which line it is, `W(i)` wraps the main loop.
- `T.stamp` finds the nearest and second nearest line of every half metre of ground, `T.ground` lets their beds flow into each other.
- Ground follows the hill (`M.soil`): packed dirt on built trails, gravel where it is steeper than 11.5 % (16.5 % on natural trails) because water washes the fine stuff out, mud only on level ground in the woods, dark needle soil under trees. The creek (`M.brook`) is cut into the finished ground in steps of pools.
- Stones and roots are real height for the wheels: `T.hard(x, z)`, the same shape that is drawn (`stoneY`). Grip on stone .76, on roots .62, less after rain.
- The autopilot (`netPilot`) picks a line at every fork (`PK.plan`) and rides with the player's inputs.

Checked with the autopilot, e-bike and hardtail: all nine trails without a fall, all 44 features started from the list, lift, race of two, WebGPU and WebGL, bike park and snow courses ride exactly as before. Not checked: real phones, real graphics cards, a real controller.

## Restarts after a crash and trail gates, v93

Before, a restart put the rider about 12 m before the feature at its full speed (up to 40 km/h). Whoever was not ready crashed again at once. Away from features he was sent to the top.

- The player chooses before a ride on the bike (`SCR.back` in the start menu, later under Settings, Ride): `cfg.back` 0 is the feature, 1 the gate. R does the same as a crash.
- Feature: `startOf(k)` starts at about 11 km/h, with the distance it takes to pedal up to the speed of the feature (10 to 45 m). It may start inside a bend or on rollers, never on a ramp, a gap or planks. With little room the start is a bit faster, at most 18 km/h. The Double wall in the bike park is the exception: 14 m of room, and a bike slides off a wall when slow, so 29 km/h. A fall right after a feature gives that feature again. Without a feature near, he starts 14 m before the place of the fall.
- Gate: every trail has a gate (`gate` in `NETL`, metres after the fork, where the trails have parted). `PK.gate` is the last one passed, `atGate()` puts him there, standing. Before the first gate and in the bike park it is the start gate at the top. A feature picked from the list is always tried again at the feature.
- The gates are real wood, the posts are solid, the bands have the colour of the trail type.

Checked with a crash forced at every feature (`tools/v93/tests/crash.mjs`): all 71 features with both bikes, the game restarts by itself and the autopilot rides through without a second fall. Gate mode in the network at all 44 features, in the bike park at every sixth. Not checked: real phones, a real controller.

## Brakes, v94

Up to v92 a full pull at the front made 370 Nm at the wheel. The bike tips over the front wheel at about 270 Nm on level ground (hardtail 240), so everything past about 70 % of the trigger threw the rider over the bars.

- `BDEF` holds the settings, `BRK` what follows from them, `brakes()` turns one into the other. `bF`, `bR`: power in %, 100 is 185 Nm at the front and 210 Nm at the back. `bFh`, `bRh`: how much of that is there with the lever half pulled (35 and 41 %). `bFd`, `bRd`: disc in mm, torque grows with it. A front power of 200 is the old brake.
- There is no hidden help in this. With more power a full pull still throws him over the bars.
- The autopilot and the brake help know how hard they want to slow down, so they pull the front lever further than before.
- Bracing against the brakes (an assist) no longer comes on top of leaning back by hand. Both together took the weight off the front wheel, and it washed out downhill.

Measured on packed ground, All by hand, standing in the middle, front brake alone, full pull at 30 km/h: 6.6 m, no fall. Both brakes: 5.5 m, leaning back 4.9 m. Also no fall on 15 and 30 % downhill, at 15 to 45 km/h, over bumps of 5 and 9 cm and in a bend. Old brake at the same places: over the bars or slid out. Limit: in the easier levels, leaning fully back on 30 % and pulling only the front brake fully, the front wheel can still lock and slide away.

## Bike setup screen, v95

The wrench button (`#setb`) or Settings > Ride opens it. Brakes, levers, fork, shock, linkage and motor are set there; the Suspension tab and the rows for brakes and motor in Settings are gone.

- `SU` (setup.js) is the screen. `PT` lists the parts: name, short value, where it sits on the bike, the view, the settings and the curve. A new setting is one more line in `r`.
- The picture is the bike of the ride itself. `draw3` poses it, puts it into an empty room 60 m above the course, draws it and puts everything back, light included. So nothing there can change the ride. Only the first player has it.
- `DIAL` changes the parts: disc size and place of the calliper, lever while it is set, blue adjusters on the fork. It moves points of the finished meshes, found once by place and material, so the ride draws nothing more than before. If a part is modelled anew, check `__snow.DIAL.cnt`: no number may be 0.
- How deep the bike sits is its sag. The test push uses `forkN` and `shockN`, the same springs and dampers as the ride (`BKS.spr`). They were only moved into functions, rides are bit for bit the same.
- The line "over the bars" is 265 Nm (hardtail 240), "wheel locks" 116 Nm (105), measured on level packed ground standing in the middle. Leaning, slopes and other ground shift both.
- Controller: up and down choose, left and right change, A opens a part, LB and RB go to the next part, the right stick turns the bike, B goes back, Start closes.

Not tested: real phone, real controller, real graphics card.

## No Materials choice, v96

On request, this takes out the PBR button and keep PBR off. Settings > Graphics has no Materials row any more and a saved choice is ignored.

- `PBR` (top of the uniforms) is 0. The shaders of sled, bike, props and bark are built without the surface pictures and the clear coat, and `metal_plate.jpg`, `leather_white.jpg` and `bark.jpg` are not loaded. Older versions in the game still use these files. `PBR=1` brings all of it back.
- Everything looks like "Original" did before. Rider and dry ground have their own light and are unchanged.
- Measured on v92 with software WebGPU: no difference beyond the noise with and without it, and turning the old button off never saved anything, because the shader stayed the same.

## v97: tyres with side knobs, and what they do on screen

**The switch.** Settings > Physics > Bike tyres: Simple (as before, the default) or Side knobs. With Simple the ride is the same as in v96, checked to the last digit over 40 s with both bikes.

**The model.** Each tyre knows its own lean to the ground (`knob()`, values in `BKS.kn`). From 24 to 40 degrees the side knobs take over. Fully on them the grip is higher by 8 % on packed dirt, 20 % on loose dirt, 12 % on sand and mud, 10 % on snow, 0 on wood and stone. Between the centre and the side knobs there is a dip of 4 %. Grip per load falls a little when a tyre is loaded more (power -0.05). These numbers are estimates: no measured values for knobs on dirt were found.

**The body.** With Side knobs the right stick moves only his body and no longer steers. Easy and Normal move his hips to the outside by themselves (`aBody`, Settings > Assists), Hard and All by hand do not. On planks the automatic does nothing, as there is nothing for the knobs to bite.

**What it changes.** On flat loose dirt, 25 km/h, full left stick: radius 7.8 m with the hips centred, 6.8 m with the hips outside. On packed dirt 6.6 and 6.4 m. In seven tight corners of Root Cellar and Boneyard a simulated rider with the hips outside was as good as with the left stick alone, not better. Before, hips outside ruined the corner.

**The force view** (F, or Settings > Debug > Forces) has two more pictures, `cards.js`: both tyres from behind with their lean, the knobs in contact, the grip in use as a circle and a table, and the bike from the side with a stick figure, the ground and the forces. Not shown with several players or cameras.

**Known.** The autopilot falls off Log ride with both tyre models. Not tried on a real phone, controller or graphics card.

## v98: a park e-bike with 180 mm of travel

**What it is.** A third bike, `cfg.bike` 2 (`bike2` for player 2), Settings > Ride > Your bike or the bike setup screen: "Park e-bike, 180 mm". Modelled after photos and data of a real long-travel e-bike. All lettering in the game is made up. The other two bikes ride exactly as in v97 (checked to the last digit over 1500 frames).

**Published values.** 180 mm front and back, dual crown air fork with 35 mm stanchions, air shock with 62.5 mm of stroke, motor 90 Nm and 565 W, 700 Wh, 32 teeth with a 10-52 cassette, cranks 160 mm, four-piston brakes with 220 mm discs, tyres 27.5 x 2.6 on aluminium rims, bar 800 mm, stem 50 mm. Geometry in S3: head angle 64.5, seat angle 78, chainstay 454, reach 475, stack 611, wheelbase 1263, bottom bracket 351 mm. Leverage 3.3 to 2.65, anti-squat over 100 %, anti-rise 61 % (independent linkage analysis).

**Estimated.** The pivots, read off photos and fitted to that leverage (`GEOS`, result 3.31 to 2.68). Mass 24.5 kg with pedals (reviews weighed 23.9 and 24.1 kg). Turning inertias. Wheels 1.4 times as hard to spin up. Tyre grip +4 %, rolling drag +20 %. Size S3, so the same rider fits.

**Code.** `GEOS`, `setGeo(i)`, `wearBike(i)` change geometry and model, the physics reads them in `setup()`. `BKA` and `BKB` are the two sets of parts. Each kind of bike keeps its own setup: the one not in use waits in `cfg.kept`, `takeBike(b)` swaps them, `ofBike(b,k)` reads one value. In code always change bikes with `takeBike(b)` before setting `cfg.bike`. Over the network: flag 16 in the packet, moving parts in `NODES[2]`.

**Tests** (simulated only). Bike park lap 225 s and one fall, e-bike 223 s and one fall. B-2 down all three easy, middle and hard lines without a fall. It tips over at about 261 Nm of front brake on level ground, a full pull gives 200 at 100 %. The back wheel locks at 122 Nm. Stick hops 22 of 24, e-bike 24 of 24. The autopilot falls off Log ride, a known weak spot. Not tried on a real phone, controller or graphics card.

## The bigger trail network, v99

Five new trails on the same mountain side, twice the trail length of before (14 trails, 7.6 km with the lift line, 110 features). The nine trails of v92 kept their course.

- Skyline (flow, 800 m), Boardwalk (wooden bridges, 270 m), Grand Tour (jump line, 790 m), Old Timber (natural trail, 660 m), Cliffhanger (rock drops and steep chutes, 930 m, the longest without a fork).
- The network is a graph now. `T.net.hubs` are the places where trails part or join, A to G from top to bottom, each with `out`, `in`, `lead` and `p` (how far down). Every line has `h0` and `h1`. A long trail can skip hubs. `L.link` marks two short pieces without a choice. `PK.plan[h]` is the way out of hub h.
- A long trail follows the hill (`hill` in `NETL`): gentle where it crosses it, steep where it goes down.
- The world is a tile of 512 m that repeats, so trails may cross its edge (x below 0).
- New to build with (in `trailNet`): `rdrop` (edge of rock), `slab`, `stairs`, `log`, `stepup`, `bridge`, `wash`, `gully`, `camber`, `bed` (sand, scree or mud where the trail has it for a reason: sand on the dry ridge, scree in the chute, mud under the bridges).
- Rock is a deck of kind 'rock', exact under the wheels, drawn as broken plates. Logs are in `T.hard`, as round as they look: too slow and too low means over the bars. The autopilot hops them with the two sticks (`SKILL.hop`).
- The creek ends 8 m earlier, it ran into Grand Tour. The autopilot brakes earlier for bends, it slid out on Morning Glide since the tyres of v97.

Checked: all trails with the e-bike and the park e-bike without a fall, all 110 features from the list and after a forced crash. The hardtail fell once in a full run, on Old Timber at the second of the twin logs. Snow, sand and wet ground with the e-bike. Not checked: real phones, a real controller.

## Races down chosen trails, v100

After two players have met, the host is asked: freeride or race (`FRONT` screens `mode`, `laps`, `result`). The guest rides until then. In freeride both ride wherever they want. Only the host starts races, also from Settings, Multiplayer.

- **Picking the trails** (`PICK`, pick.js). A model of the mountain (`RELIEF`, relief.js) beside a panel. The run is always connected from the top gate to the finish: tapping any trail puts it in and changes as little as possible of the rest (`RACE.through`). A section shows its trails to choose from, a slideshow of every feature with pictures taken in the game (`stand`, `shoot`), the height profile, the shares of ground and the best times of both players. The last run is kept in `powder-run-<code>`.
- **The run** (`RACE`, race.js). Sent as a list of trail ids, both sides work out the same checkpoints (`plan`, `points`): about every 130 m and soon after each fork, on straight plain ground, never on or just behind something to jump. New trails in `T.net` need no change here.
- **Checkpoints.** Two flags each: orange is the next one, blue comes later, green is done. Riding past the flags, a crash, or 2.6 s off the run puts the rider back before the last checkpoint passed, with run-up for what comes next (`back`). Without all checkpoints the finish does not count.
- **Signs.** A board with an arrow at every fork and a small label with name and arrow at the top of the screen from 55 m before it. The angle is measured from the trail 13 m into the fork and drawn 2.2 times as large.
- **Timer and map.** Time, checkpoint and gap to the other player at the last checkpoint stand under the speed. The small map shows the run in full colour and all other trails pale. The small map used to be mirrored left to right on downhill courses, it is a plain view from above now.
- **Best time per trail** (`SECT`), from fork to fork, in races and in free rides, stored in `powder-sec-<code>`.
- Messages: `race` (with run), `pick`, `free`, `best`, `cp`, `fin` (with restarts). In the bike park B-1 a race is the one trail with checkpoints. On snow and dirt it is laps as before.

**Checked** in tools/v100/tests: t-trail (two browsers, whole flow), full (whole runs with the autopilot, three bikes), cps (restart at each of 54 checkpoints), forks (arrows), park1, key (keys and a simulated controller), photos. The autopilot on the hardtail slides out once on Old Timber, 44 m after the restart at checkpoint 11. Not checked: real phones, a real controller, two different networks. Two players at most, not on a split screen.

## Freeride or race alone, and the level of help in the menu, v101

- **Alone.** After the place, the menu asks: freeride or race (screen `how`). A race on the trails opens the trail map right after the world is built, the bike park has its one run, snow and dirt loops ask for the number of laps. The Race button in the head of the settings opens the same during a ride, and stops a race.
- **One race code for both.** `startRace` without a connection goes to `solo`, which sets `N.race.solo`. The clock is `N.race.t`, counted from the steps of the ride, so a pause stops it. Checkpoints, restarts, signs and map are those of v100.
- **Best times** of whole runs in `powder-race-<code>`, one per run (trail ids, or number of laps) and per vehicle, with the times at the checkpoints. The gap on the screen is the gap to that ride. A run finished by the autopilot does not count.
- Restart, and R on the snow, start the same race again. On the trails R goes back to the last checkpoint. Any other fresh start (`restart()`) ends the race.
- **Riding help** (`assist` in the menu): Easy, Normal, Hard, All by hand as icons, the one in use is already chosen. My own shows up when the settings are mixed, and comes back when chosen again. Pointing at one or tapping it shows what it does. It stands under freeride or race, for the guest under the room form, for a split screen under the places.
- In a row of choices left and right move along it, up and down leave it.

Checked with simulated input: tests/t-solo.mjs (trails, laps, park, help), t-front, t-net, t-trail. Not checked: a real phone, a real controller.

## Picking the trails step by step, v102

- **One fork after the other** (`PICK`, section 13d). Boxes show the trails that can come next (`opts(hub)`, links without a choice are taken along silently). The marked one is white, lit on the mountain, and stands beside it as a diorama. Taking it leads to the next fork, back to the one before, and the bar below is the run so far. In a finished run one trail can be changed, and the rest stays if it still fits. Everything is worked out from `T.net`.
- **Three layouts** (`data-lay`): wide (boxes in a column, preview on the right), tall and flat for phones (boxes side by side, swiped, preview above them, the rest behind Details).
- **Hands.** Mouse: point to mark, click to take. Touch: swipe or tap to mark, the button or a second tap takes. Keys: arrows or WASD, Enter, Q and E for the features, Escape back. Controller: cross or left stick, A, B, LB and RB for the features, right stick turns. LB used to count as a yes in menus on the bike, which is fixed.
- **Dioramas** (`DIO`, section 13b). `strip(r)` cuts a whole trail out of the ground as a winding strip, 9 to 19 m to each side, bumps drawn higher than they are. `make(f)` is a block around one feature. Wood, slabs and logs are copied from the parts on the course, stones and roots are drawn simply. Light and shadow are kept in the colours of the points. They are drawn without perspective, by a matrix of their own (`vertexNode`), in the same pass as the mountain.
- The page stops every drag of a finger except in a short list of places (`touchmove`). New lists that scroll must be added there.
- The other player reads the trails while they are picked, with "…" until the run is complete.

Checked with simulated input: hand.mjs (keys, mouse, swipes, controller), t-solo, t-trail, t-net, t-front, t-loop, WebGPU picture. Not checked: a real phone, a real controller.

## v103: deep mud with ruts (test pit)

One pit so far, 28 x 9 m, beside the finish straight of the dirt trails (B-2), reached with Settings > Features > "Deep mud, test pit". Left: wet mud, 12 cm deep, with three puddles. Right: old ruts, dried hard.

**The mud is a field of columns, 2 cm wide.** Each knows how high it stands, how wet it is and how much a wheel has worked it. Each wheel is solved against it in every small step of the bike (at least 960 a second near the pit): 11 points along the tyre, 15 across. Mud carries up to its strength and then flows. Strength follows from the water in it, 11 kPa as soup, 250 kPa dry (estimates). From that alone come how deep he sinks, the drag, the grip, the walls of the rut, and their push against the tyre.

**In a rut.** The walls push where they touch the tyre. In front of the axle that also turns the bars straight. A leaning wheel rests on the upper edge of the wall, which holds the bike up a little. The rider cannot balance with the bars there, so he does it with his hips and holds the bars loosely unless told to steer (`RT`, `L.rt`). Wet walls give way. Dry walls do not, so hard steering makes the front wheel climb or stick while the bike leans over, and he can fall. Nothing of that is scripted.

**Drying.** Worked mud dries within the time set in World (30 s, 1.5 min, 5 min, never), untouched mud hardly, mud under water not at all. Water runs from the puddles into ruts that reach them and seeps away slowly there. Soup sags back, stiffer mud stands.

**Same physics everywhere.** Mud, water and drying run in fixed steps and do not depend on any graphics setting. "Snow and ground detail" only changes the mesh, the shading, how often the picture is sent to the graphics card and how many of the flying lumps are drawn.

**Code.** `makeMud` (field and wheel, no graphics, runs in node), `MU` (the pit), `mudWheel` (in the bike), `mudTick` (between the steps), `muMesh` (picture). A second pit needs an entry like `T.mud` with its bed in the terrain, and `MU` would have to become a list.

## v104: cheaper deep mud, calmer in the ruts

**Step rate.** Asked: is 240 Hz enough for the whole bike? Compared with a reference of 5760 Hz: 720 Hz and more match it. 480 Hz matches on the e-bikes if the side force of the tyre is damped (`fl = old + (new - old) / (1 + h * grip / (v0 * D * 12 kg))`), the hardtail is a little off. At 240 Hz the tyres chatter at walking pace. The bike is cheap: with the processor slowed to a quarter, 480 Hz saved .3 of 11.6 ms in the pit. So the bike stays at 720 to 960 Hz. The mud is now solved every second step.

**Where the time went.** Mostly puddle water and copying the picture. Water falls asleep after about 3 s instead of 33 s, dry columns are skipped, and the picture around the bike is only sent while a wheel is in the mud. The parts of the mud together: 1.07 to about .65 ms a frame on the test machine.

**In old ruts.** v103 let go of the bars in a rut, so the bike weaved more and more and fell in 20 of 36 rides without any steering. Now he keeps balancing with bars and hips (`RT[0]` = 0): no falls in 36 rides straight, 36 with a little and 36 with medium steering, 9 to 11 in 36 at full stick. The hardtail still falls easily in a 12 cm rut it has just made itself.

## v105: hands, shoes and feet on the bikes

Asked with a marked picture: the hand was bent at a strange angle, the index finger belongs on the brake lever and the others around the grip, the boots were the ones from the snowmobile, and the feet stood at a strange angle.

**What he wears.** `gearGeometry` (from `gear.js`) shapes one glove and one low flat shoe, mirrors them, and takes in the cuffs of trousers and sleeves. `wear2` swaps the mesh of the rider when the ride changes, so nothing more is drawn than before. The snowmobile keeps boots and gloves. Shaping takes about 150 ms at the start of the game on the test machine.

**Hands.** The brakes were turned up above the fingers. They were about 23 degrees above level and are now about 7 below, 55 mm in front of the grip. The hand turns around the grip with the forearm (`BRI.hr`), so the wrist stays nearly straight. Two more bones, `gr0` and `gr1`, stay with the handlebar and hold the index fingers on the levers (`gripBones`). They are not sent over the network, the other game works them out from hand and fork.

**Elbows.** The forearm comes in at no more than 33 degrees seen from the grip, 10 of them are built into the hand. Beyond that the elbow swings back and down. On climbs the elbows are tucked in less than before, so that the wrist does not fold.

**Feet.** The heel drops 18 degrees at most (was up to 33). An ankle bends about 33 degrees forward, then the heel comes up (`BRI.sh`). The ball of the foot stands over the axle, and the pedal tilts with the shoe.

**Measured** over 75 s of the bike park on the autopilot, both e-bikes: wrist bent back 9 degrees half of the time, under 22 in 98 of 100 moments. Sideways 23 degrees half of the time. Position and speed after 25 s are the same number for number as in v104, so the ride itself did not change.

**Not done.** The levers do not move when he brakes. Not tested on a real phone or graphics card.

## v106: a sharp trail chooser on phones

Reported from a phone: the 3D trail chooser was very pixelated.

**Why.** The chooser is drawn into the same picture as the ride and took over its resolution. On a phone the ride uses at most 1.6 pixels per point, although screens have about 2.6 to 3. While riding, the automatic pacing lowers that further, down to half, to hold the frame rate. At worst the chooser was drawn 330 pixels wide on a screen of 1081. With several camera pictures on, it also got only the share of the main picture.

**Now.** While the trail chooser or the bike setup is open (`crisp`), the picture has the full sharpness of the screen, up to 3 pixels per point and 2.7 million pixels on a phone (6 million on a computer), so that the memory suffices. Both draw far less than the ride. If frames still take longer than 27 ms, `stillPace` lowers the sharpness in steps, never below 1.5 pixels per point. The pacing of the ride (`rs`) rests meanwhile, and the ride gets back exactly the resolution it had.

**Not done.** Frame rate not measured on a real phone.

## v107: every course is a file, and Cypress Mountain

**Courses as files.** The courses used to stand in the page itself. Now each one is a folder in `dist/tracks/` with a `track.js`, and `tracks/list.js` names them in the order of the menu. `tracks/README.md` tells how to add one, with a complete example of 20 lines. The page reads the list at the start (`courses.js` in section 1b of the script: `COURSES`, `courseOf`, `makeTrack`). The menu, the race menu, the settings, the loading bar and the checkpoints take everything from the course. A course with an error is left out, and if the data of a course cannot be fetched, the game goes to the snow and says so.

Checked: the finished worlds of the old courses (heights, soil, trees, line) are identical to v106 to the last bit, for the snow course, B-1, B-2, T-1 and a random one.

**Bigger maps.** A course gives the side of its world: 512 m as before, 1024 or 2048. The grids keep their number of points, so a bigger map costs hardly more, but the hills between the trails are coarser. Caves and overhangs work only at 512.

**Cypress Mountain (C-1).** Built by Astra as an add-on for v101, moved into the new format. Real terrain, 2048 m wide, 1.8 km of trail, 506 m of drop, steepest part 51 %, 12 features. The credits stand under the cards where the course is chosen, the whole notice behind "All credits", again in Settings > Track, and as `tracks/cypress/CREDITS.md`.

What had to change so that it can be ridden: the surveyed line was a chain of kinks. It is smoothed (2 m on average, 8 m at most, no bend tighter than 16 m). As delivered, the autopilot fell at 10 of 11 features. Jumps and landings are now worked out from the speed and the slope at that place (`launch` and `step` in `kit.js`), and the autopilot keeps to a speed worked out from bends, slope and jumps (`pacer`). It now reaches the finish with all three bikes, with one fall at most. There is no lift: whoever stops behind the finish is back at the top. The far mountains come down with the rider. The model of the mountain in the race menu fits bigger maps.

**Not done.** Not tested on a real phone or graphics card. The route and features are estimates, as Astra notes.
