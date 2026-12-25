# Powder: a snowmobile in deep snow

A 3D snow simulation and race course for the browser, built with three.js (WebGPU, with WebGL 2 as fallback).

**Play:** https://benjy3gg.github.io/powder/

- Skis and track press ruts into the snow, falling snow fills them again, and wind builds drifts and carves ripples
- Lap course with jumps, deep powder, ice and snow cannons
- One player, or two on a split screen with two controllers
- Touch, keyboard and gamepad controls

## Controls

| | Keyboard | Gamepad |
|---|---|---|
| Gas, brake | W, S | RT, LT |
| Steer | A, D | Left stick |
| Crouch, release to hop | Space | A |
| Change camera | C | X |
| Blast snow | X | D-pad up |
| Restart | R | B |
| Settings | Esc | Start |

On a phone, drag in the lower half to steer and in the upper half to look around.

## Files

- `index.html` is the whole game. There is no build step. It loads three.js from jsDelivr.
- `versions/` holds older builds, reachable in the game under Settings, Versions.

To run it locally, serve the folder, for example with `python3 -m http.server`, and open the address it prints.
