import { BenchRenderer, WORLD_WIDTH, WORLD_HEIGHT } from './renderer.js';
import {
  createSource,
  createPolarizer,
  createFresnelRhomb,
  createCrystal,
  createAnalyzer,
  createDetector,
} from './elements.js';
import { traceBeam } from './beam.js';
import { renderBeamSegments } from './beamRenderer.js';
import { renderElements } from './elementRenderer.js';
import { InteractionController } from './interaction.js';

const GAME_CONFIG = {
  title: 'Fresnel Polariscope',
  phase: 9,
  levels: ['easy', 'medium', 'hard'],
};

let renderer = null;
let interaction = null;
let rafId = null;

function buildPreviewBench() {
  const cy = WORLD_HEIGHT * 0.5;
  return [
    createSource({ id: 'src', x: 110, y: cy, angleDeg: 0, beamAngleDeg: 0 }),
    createPolarizer({ id: 'pol', x: 280, y: cy, angleDeg: 0, locked: true }),
    createFresnelRhomb({ id: 'rhomb', x: 470, y: cy, angleDeg: 45 }),
    createCrystal({ id: 'cry', x: 670, y: cy, angleDeg: 25, retardanceDeg: 65 }),
    createAnalyzer({ id: 'ana', x: 870, y: cy, angleDeg: 35 }),
    createDetector({ id: 'det', x: 1070, y: cy }),
  ];
}

function startLoop(canvas, statusEl, elements) {
  let trace = traceBeam(elements);
  let lastActionNote = 'Drag, scroll, or use Arrow keys on unlocked optics (Shift snaps 15°)';

  interaction = new InteractionController(canvas, renderer, elements, {
    onAngleChange: (el) => {
      trace = traceBeam(elements);
      lastActionNote = `${el.label} → ${Math.round(el.angleDeg)}°`;
    },
    onSelectionChange: (el) => {
      if (el) {
        lastActionNote = `Selected: ${el.label}${el.locked ? ' (locked)' : ` (${Math.round(el.angleDeg)}°)`}`;
      }
    },
  });

  const render = (nowMs) => {
    const timeSec = nowMs * 0.001;
    renderer.beginFrame();
    renderer.drawOpticalBench(timeSec);
    renderBeamSegments(renderer.ctx, trace.segments, timeSec);
    renderElements(renderer.ctx, elements, trace.elementStates, timeSec);
    renderer.endFrame();

    const detReading = trace.detectorReadings.get('det');
    const detInfo = detReading
      ? `Det I=${(detReading.intensity * 100).toFixed(0)}% · θ=${detReading.state.azimuthDeg.toFixed(0)}° · χ=${detReading.state.ellipticityDeg.toFixed(0)}°`
      : 'Beam extinguished';

    statusEl.textContent = `${lastActionNote}  |  ${detInfo}`;
    rafId = requestAnimationFrame(render);
  };

  rafId = requestAnimationFrame(render);
}

function initApp() {
  const canvas = document.getElementById('polariscope-canvas');
  const statusEl = document.getElementById('bench-status');
  const phaseBadge = document.getElementById('phase-badge');

  if (!canvas) {
    console.error('Polariscope canvas element not found.');
    return;
  }

  try {
    renderer = new BenchRenderer(canvas);
  } catch (err) {
    console.error(err);
    statusEl.textContent = 'Canvas 2D unavailable';
    return;
  }

  if (phaseBadge) {
    phaseBadge.textContent = `Phase ${GAME_CONFIG.phase} · Interactive Controls`;
  }

  const previewElements = buildPreviewBench();
  startLoop(canvas, statusEl, previewElements);

  window.addEventListener('beforeunload', () => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    interaction?.destroy();
    renderer?.destroy();
  });

  console.info(`${GAME_CONFIG.title} initialized (Phase ${GAME_CONFIG.phase}).`);
}

document.addEventListener('DOMContentLoaded', initApp);
