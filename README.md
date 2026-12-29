# Powder

A snow racing game for the browser. Ride a snowmobile or a mountain e-bike through deformable snow: a hard packed base with loose powder on top that falls, drifts in the wind, gets pressed into tracks and covers them again.

This is version 107. Older versions back to v9 are in the game under Settings > Versions.

## Play

The game is a static page without a build step. Serve the `dist` folder and open it:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Then open http://127.0.0.1:8000/. Opening the file directly does not work, because browsers block JavaScript modules there. A browser with WebGPU works best, WebGL 2 is the fallback. Keyboard, touch and controller are supported.

Two players can ride together over the internet: Multiplayer in the main menu. One hosts, the other joins with a room name and password or an invite link. The browsers connect directly, so nothing but this static page has to be hosted. This needs HTTPS (GitHub Pages has it) or localhost.

On GitHub Pages, choose Settings > Pages > Deploy from a branch, then `main` and `/ (root)`. The game then opens at the address shown there, and the connection test at `multiplayer-test/` below it.

## What is where

| Path | Content |
| --- | --- |
| `dist/index.html` | The whole game: code, styles and shaders |
| `dist/tracks/` | The courses, one folder each. `dist/tracks/README.md` tells how to add one |
| `dist/versions/` | Older versions, opened from the settings |
| `dist/samples/`, `dist/powder-sound-2.js` | Sounds (`powder-sound.js` is for older versions) |
| `docs/Handover.md` | Where things are in the code |
| `docs/Realism-and-Performance.md` | Snow, physics and performance notes |
| `multiplayer-test/` | A page that only tests the direct connection between two devices |
| `dist/net.js` | The connection for two players over the internet, source in `dist/net-src.js`, licences in `dist/THIRD-PARTY-LICENSES.txt` |
| `tests/` | Checks that run in Node.js, for example `node tests/layers.mjs` |

## Credits

Built with three.js (MIT, `dist/THREE-LICENSE.txt`). The course Cypress Mountain was built by Astra, its map data and notices are in `dist/tracks/cypress/CREDITS.md`. Textures and sound recordings are listed with authors and licences in `dist/CREDITS.txt`. Some recordings are CC BY and need that credit wherever the game is published.
