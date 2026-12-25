# SnowLab V · Powder 28

Standalone source snapshot of the phone benchmark build based on [Powder](https://benjy3gg.github.io/powder/).

## Run

Serve this folder with `python3 -m http.server 8000` and open http://localhost:8000/ in a browser. Use HTTPS for WebGPU on a phone. No build step or npm install is needed.

For GitHub Pages, place the contents in your publishing directory. To keep the original game at its current URL, use a subdirectory such as `snowlab/`. Keep the JavaScript files next to index.html.

## Source

- index.html contains the game, shaders, controls, snow simulation and benchmark scenes.
- snow-worker.js runs snow calculations off the main thread.
- diagnostics.js packages the diagnostic report.
- three.core.js, three.tsl.js and three.webgpu.js are the local Three.js r187 modules.

This snapshot preserves the tested files. The original Powder installation icon, app manifest and historical versions are optional and absent. On github.io the page may request app.webmanifest and icon-192.png. A previously selected Powder version can also trigger a request for versions/vNUMBER.html. The loader falls back to this build if that request fails.

Review diagnostic archives before sharing them publicly. They can contain browser and device details and screenshots.
