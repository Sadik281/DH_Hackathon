# AquaCrop - Intelligent Irrigation Simulator

AquaCrop is a responsive, browser-based agricultural dashboard that combines a recursive irrigation simulation, soil analytics, strategy optimization, and simulation-driven procedural audio.

**Tagline:** Smarter Water. Healthier Crops.

The app runs entirely in the browser. It uses no backend, paid API, or external runtime library.

## Features

- Interactive 8 x 8 demonstration field with configurable rows and columns
- Recursive spatial subdivision and water distribution
- Step-by-step, paused, and continuous simulation controls
- Clickable field zones with moisture and water details
- Soil moisture heatmap and distribution analytics
- Uniform, zone-based, and demand-based irrigation comparison
- Procedural music generated from simulation recordings
- Web Audio playback, volume and tempo controls, and WAV export
- LocalStorage save, load, rename, duplicate, and delete actions
- CSV zone export and plain-text report export
- Light, dark, and system theme options
- Responsive desktop, tablet, and mobile layout

## Master Prompt

The original project specification is maintained in [`master.txt`](master.txt). It defines the intended product behavior, architecture, algorithms, UI, and deliverables.

The current implementation follows that specification with one stack difference: it uses plain JavaScript, HTML5 Canvas, SVG, and Web Audio instead of React, Vite, and Tailwind CSS.

## Quick Start

Requirements: Node.js and npm.

```bash
npm install
npm start
```

Open the local URL shown by the serve command, usually `http://localhost:3000`.

You can also run the app without the npm server:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Test

Run the engine, audio, export, and UI integration tests:

```bash
npm test
```

The test suite boots the real `index.html` in jsdom and verifies navigation, simulation controls, analytics, optimization, saved simulations, sound generation, and WAV export.

## Build a Standalone HTML File

```bash
npm run build:single
```

This creates `dist/aquacrop-single.html`, with the application's scripts and styles inlined.

## Using the Demo

1. Open **Dashboard**.
2. Select **Load Demo Simulation**.
3. Open **Field Simulator** and inspect the field by selecting a zone.
4. Use **Step** or **Start** to run the recursive simulation.
5. Open **Soil Analytics** or **Irrigation Optimizer** to inspect the results.
6. Open **Soundscape Studio** to generate music from the recorded simulation.
7. Use **Export WAV** to render and download an audio file.

## Project Structure

```text
index.html                  Application shell and script load order
src/styles.css              Theme variables and responsive layout
src/app/                   Dashboard, navigation, pages, and UI helpers
src/engine/                Recursive field and irrigation calculations
src/audio/                 Procedural composition and WAV export
tests/integration.test.js   Engine and browser UI integration tests
scripts/build-single.mjs    Standalone HTML build script
master.txt                  Original development master prompt
dist/aquacrop-single.html   Generated standalone build
```

## Simulation Model

The values are illustrative and are **not scientifically validated**.

- The field is divided into connected rectangular regions through recursive spatial subdivision.
- Water is distributed through the irrigation network according to available supply, zone demand, flow, and distance from the central source.
- Soil absorption limits moisture gain.
- Moisture decreases by a small, soil-dependent evaporation amount between steps.
- Recursion depth is capped, and field and numerical inputs are validated.

## Sound Mapping

The procedural soundscape is composed directly from simulation recordings:

| Irrigation data | Music parameter |
|---|---|
| Flow rate | Rhythm density |
| Water received | Note intensity |
| Distance from source | Pitch |
| Network branching | Harmony |
| Soil moisture distribution | Ambient pad layers |
| Simulation step | Composition bar |

The composition does not depend on copyrighted recordings or an external music API.

## Scope Notes

- Reports export zone data as CSV and export the report as text; PDF generation is not implemented.
- Saved simulations use browser LocalStorage.
- The app is a frontend prototype, not a field calibration or agricultural advisory system.
