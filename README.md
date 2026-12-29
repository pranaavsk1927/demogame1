# Fresnel Polariscope

A 2D optical-lab polarization puzzle game built with pure **HTML, CSS, and JavaScript** (zero runtime dependencies). Rotate half-wave plates, Fresnel rhombs, birefringent crystals, and analyzers to shape and align polarized laser light onto the target detector.

## Quick Start

Because the game uses native ES modules, open it through any local HTTP server:

```bash
npx serve .
```

Then open the printed URL in your browser (or use the **Live Server** extension in VS Code).

## Levels

| Difficulty | Name | Elements | Par | Goal |
| --- | --- | --- | --- | --- |
| **Easy** | Linear Alignment | Polarizer, HWP (`λ/2`), Analyzer | 3 | Align beam to 60° linear polarization |
| **Medium** | Fresnel Phase Shift | Polarizer, Fresnel Rhomb (`FR`), Crystal (`CRY`) | 5 | Shape left-elliptical light (`θ=75°, χ=−15°`) |
| **Hard** | Folded Polariscope | HWP, Fresnel Rhomb, 2 Mirrors, Crystal, Analyzer | 8 | Route Z-bench beam to 60° linear (≥95% intensity) |

## Physics & Features

- **Jones & Stokes Optics (`js/optics.js`, `js/matrices.js`)**: Complex 2×2 Jones matrices for linear polarizers, analyzers, quarter/half-wave plates, achromatic Fresnel rhombs (with mild dispersion), birefringent crystals, and mirrors.
- **2D Beam Propagation (`js/beam.js`, `js/beamRenderer.js`)**: Real-time ray tracing with mirror reflection, crossed-polarizer extinction cutoff, animated E-field wave oscillation, handedness tinting (cyan = linear, violet = right-handed, emerald = left-handed), and photon pulses.
- **Michel-Lévy Stress Fringes (`js/michelLevy.js`, `js/elementRenderer.js`)**: Multi-band spectral integration of $I(\lambda) = \sin^2(\pi \Gamma / \lambda)$ rendering photoelastic interference bands inside birefringent crystals.
- **Polarization Ellipse Scope (`js/scope.js`)**: Live oscilloscope overlay comparing actual vs dashed target polarization ellipses with rotating E-field vector and handedness arrows.
- **Polish**: 0.8 s stability-hold win lock, par star ratings, undo stack, `localStorage` persistence, procedural Web Audio SFX (with mute toggle), particle bursts & lock-on resonance rings, Optics Guide drawer, responsive mobile layout, keyboard focus rings, and `prefers-reduced-motion` support.

## Controls

| Action | Input |
| --- | --- |
| Rotate optic | Click & drag around the optic, or scroll mouse wheel |
| Snap to 15° detents | Hold `Shift` while dragging, scrolling, or using Arrow keys |
| Select / cycle optics | Click an optic or press `Tab` / `Shift+Tab` |
| Fine nudge angle | `ArrowLeft` / `ArrowDown` (−1°), `ArrowRight` / `ArrowUp` (+1°) |
| Undo last move | **Undo** button or `Ctrl+Z` / `Cmd+Z` |
| Close drawer / hint | `Escape` |

## Project Structure

```text
index.html              App shell, HUD, modals, and Optics Guide drawer
css/style.css           Dark-room optical lab styling, responsive & a11y rules
js/
  main.js               Game loop & module wiring
  renderer.js           High-DPI canvas manager & optical breadboard grid
  optics.js             Complex numbers, Jones vectors, Stokes parameters
  matrices.js           2×2 Jones matrices for optical elements
  elements.js           Element specs, factories, angle snap & hit testing
  beam.js               2D ray/beam propagation & mirror reflections
  beamRenderer.js       Animated polarized beam & E-field wave rendering
  elementRenderer.js    Detailed canvas rendering for all 9 optical elements
  michelLevy.js         Michel-Lévy birefringence interference color mapper
  scope.js              Live polarization ellipse oscilloscope overlay
  interaction.js        Pointer drag, wheel, and keyboard controls
  levels.js             Level registry & detector match evaluation
  levels/               easy.js, medium.js, hard.js
  gameState.js          Timer, moves, undo stack, stars, stability-hold win
  hud.js                Telemetry card, match meter, switcher & hint drawer
  modals.js             Title/level-select menu & win summary modal
  audio.js              Procedural Web Audio API sound effects
  effects.js            Spark bursts, detent pulses & resonance rings
  storage.js            Safe localStorage persistence for best scores
tests/                  Zero-dependency Node unit & solvability tests
```

## Running Tests

Run all Node verification suites with:

```bash
node tests/optics.test.mjs
node tests/matrices.test.mjs
node tests/elements.test.mjs
node tests/beam.test.mjs
node tests/michelLevy.test.mjs
node tests/levels.test.mjs
node tests/gameState.test.mjs
node tests/storage.test.mjs
```

Built across **22 incremental phases / commits** as a complete browser-ready game.
