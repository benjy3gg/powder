# Tracks

Every course of the game is a folder here with a file `track.js`. `list.js` names the folders in the order of the menu. There is no build step: the game reads the files when it starts.

| Folder | Course | Code |
| --- | --- | --- |
| `snow` | The snow course, and the random courses that grow from a number | `D-...`, `R-...` |
| `snowpark` | The park for the snowboard. Jumps, boxes and pipe are shapes in its own file | `S-1` |
| `dirt-trails` | The trail network, in `network.js`. Its `track.js` is the smaller network of the versions up to v147 | `B-2` |
| `bike-park` | The bike park | `B-1` |
| `cypress` | Cypress Mountain, real terrain | `C-1` |
| `own` | Tracks made in the track editor of the game, all of them | `M-` and the whole track as letters |
| `test-strip` | Bumps for testing, hidden in the menu | `T-1` |

`kit.js` holds what they share: the line, jumps, drops, planks, berms, the shape of the ground.

## Add a course

1. Make a folder, for example `meadow`, with a `track.js`. Start from the example below.
2. Put `'meadow'` into `list.js`.
3. Start the game with `#e-1` behind the address, or choose it in the menu.

A course that has an error is left out and named in the browser's console. The others still work.

```js
import {polygon,trail} from '../kit.js';
// the corners of the line: x and z in metres (0 to 512) and the radius of the bend. The last side is the lift, back to the first corner
const CORNERS=[[40,40,18],[440,40,20],[440,110,20],[120,150,20],[120,220,20],[440,260,20],[440,400,20],[40,420,20]];
function build(){const B=trail(polygon(CORNERS)),{bends,E}=B;                    // E(k): metres at which bend k ends
  const liftA=bends[6][1]+7,liftB=bends[7][0]-7,fin=bends[6][0]-50;               // finish, bottom and top of the lift
  const EL=B.slope({fin,liftA,liftB,grade:10,parts:[[E(1),E(1)+40,6]]}),{launch}=B.flights(EL);
  B.table('First table',90,1,4,3,9,8);                                            // name, metre, height, ramp, top, landing, speed in m/s
  launch('Meadow gap',E(1)+120,7,9.5,{wood:true,tip:'Keep it straight'});         // name, metre of the lip, metres of flight, speed. Ramp and landing are worked out
  B.berm('Big berm',[2,3],8);                                                     // name, which bends, speed
  B.drop('Curb drop',E(3)+120,{L:10,r:.8,H:.8,v:6});
  return B.finish({EL,fin,liftA,liftB,name:'Meadow',code:'E-1',fall:EL[0]-Math.min(...EL)})}
export default {id:'meadow',code:'E-1',type:'bike',seed:101,name:'Meadow',word:'meadow',text:'A short trail to begin with.',card:'menu-dry.webp',go:'go-dry.webp',
  ground:2,grounds:[0,2,3,4],race:'From the top to the finish, with checkpoints and the clock',hello:'Meadow. Ride through the gate. R starts again.',about:'A short trail with two jumps.',build};
```

## The fields

| Field | Meaning |
| --- | --- |
| `id`, `name` | Short name for storage, name on the screen |
| `code` | Shown and shared, also behind `#` in the address. It must be new and must not begin with D or R |
| `type`, `seed` | `'bike'` and a number that no other course has. Both players of a race find the course by them |
| `word` | What is built, for the loading bar |
| `text`, `card`, `go` | Words and picture (640 x 360) of the menu card, picture while loading (1600 x 900). Paths from `dist` |
| `kind` | Kind of trail in the race map, for example `Mountain downhill` |
| `ground`, `grounds` | Ground at first, and those that can be chosen: 0 mixed, 1 snow, 2 dry, 3 sand, 4 after rain |
| `race`, `hello`, `about` | Lines in the race menu, at the start and in the settings |
| `credits` | `{by, short, full}`. `short` stands under the cards where the course is chosen, `full` behind "All credits". See `cypress/track.js` |
| `load()` | Optional: fetch big data. Only called for the course that is ridden |
| `build({spec, THREE})` | Makes the course |
| `hidden` | Not in the menu, only by its code |

## What finish() takes besides the line

| Field | Meaning |
| --- | --- |
| `size` | Side of the world in metres: 512 (usual), 1024 or 2048. Below ground a cave needs 512 |
| `terrain(H)` | Fill in your own height map instead of hills around the line |
| `rocks`, `tree`, `plan`, `scenery` | Loose rocks, where trees may stand, kinds of ground, extra models |
| `lift: false` | No lift. Whoever stops behind the finish is back at the top |
| `pace: B.pacer(EL)` | The autopilot keeps to a speed worked out from bends, slope and jumps. Good for steep courses |
| `flags` | How far outside the trail the checkpoint flags stand, 1.15 m unless given |

## Good to know

- Metres are always counted along the line from the start gate, `d` is metres to the left of the middle.
- `launch` and `step` work out ramp and landing from the speed, so a jump fits its slope. Leave 30 m of straight line before a jump and 20 m after it.
- Bends need a radius of about 17 m or more at speed.
- Watch the autopilot ride it (Settings, Ride) with all three bikes. Where it falls, a player will have trouble too.
- Later versions of the game read the same files. If a change would break older versions, use a new folder.

## Tracks from the editor

The game has a track editor (main menu, Track editor). It needs no files: a track is a short code like `m-wtdj...` that holds everything, corners, slopes and features. A link with the code behind `#` opens the track on any device, and in multiplayer the guest gets it from the host.

`own/track.js` turns a code into a course. Everything the editor and the game need is there: `KINDS` (the features), `encode`, `decode`, `tidy` (repairs whatever comes in), `plan` (line, bends, stretches, warnings), `room` (is there space and run-up for a feature), `make` (the course), `check` (parts of the trail too close to each other).

- A new feature goes at the end of `KINDS`, never in between, because its number is part of every code. It needs a size in `span`, a speed in `speed` and a few lines in `make`.
- Do not change how an existing feature or bend is built. Codes that people have shared would become another track, and two players with different versions would not ride the same ground. Add a new kind instead, or raise the version number at the beginning of the code (the first four bits).
- To make a track from the editor a fixed course of the game, build it with `make(decode(code), 'E-1')` in a file of its own.
