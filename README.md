# AquaCrop – Intelligent Irrigation Simulator

Smarter Water. Healthier Crops. A browser app that simulates irrigation with recursive algorithms and turns the simulation into procedural music.

Built with plain JavaScript, HTML5 Canvas, SVG and the Web Audio API. No backend, no paid APIs, no runtime dependencies. (This is not the React + Vite + Tailwind stack from the original brief.)

## Run

```
npm start            # serves the folder (npx serve .); or: python3 -m http.server 8000
npm install          # only needed for tests (jsdom)
npm test             # 13 engine, audio and full-UI integration tests
npm run build:single # writes dist/aquacrop-single.html (everything inlined)
```

Open the served URL. Press **Run Simulation** on the dashboard, or open **Field Simulator**.

## Structure

```
index.html                    app shell; loads the scripts below in order
src/styles.css                theme tokens (light/dark) and layout
src/engine/recursiveEngine.js subdivide, allocate, traverse, step, compare (no DOM)
src/audio/musicEngine.js      compose from simulation recordings, synth graph, scheduler (no DOM)
src/audio/audioExport.js      OfflineAudioContext render, WAV encoder, zip, save
src/app/core.js               helpers, moisture categories, seeded RNG
src/app/dashboard.js          dashboard page
src/app/simulator.js          Field Simulator page and canvas
src/app/navigation.js         page switching
src/app/analytics.js          Soil Analytics page
src/app/optimizer.js          Irrigation Optimizer page
src/app/studio.js             Soundscape Studio page
src/app/main.js               start-up
tests/integration.test.js     engine, audio and jsdom UI tests
scripts/build-single.mjs      inlines the project into one HTML file
```

Scripts are classic (non-module) files that share one global scope, so the load order in `index.html` matters.

## Model (simplified, not scientifically validated)

1 L raises a zone's moisture by 1 %. Water reaching a zone h hops from the source is `allocated × 0.96^h`. The zone absorbs `min(that × absorption, 100 − moisture)`; the rest is runoff. Each step moisture drops by an evaporation term set by soil type. Recursion depth is capped at 8 and inputs are validated.

## Music mapping

Flow rate → notes per bar · water reaching a zone → loudness · hops from source → pitch · network branching → chords · moisture distribution → pad layers · one simulation step → one bar.

## WAV export

The piece is rendered with `OfflineAudioContext` and encoded as 16-bit PCM WAV. In a normal browser it downloads `aquacrop-soundscape.wav`. Inside the hosted Claude artifact only certain file types can be saved, so there it is saved as a zip containing the WAV.

## Scope notes

- The Reports page exports zone data as CSV and a plain-text report; PDF export is not implemented.
- The frontend uses plain JavaScript, HTML5 Canvas, SVG and the Web Audio API rather than React, Vite or Tailwind CSS.
- Simulation results are illustrative and are not scientifically validated.
