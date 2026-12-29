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

const GAME_CONFIG = {
  title: 'Fresnel Polariscope',
  phase: 8,
  levels: ['easy', 'medium', 'hard'],
};

let renderer = null;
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

function startLoop(statusEl, elements) {
  const trace = traceBeam(elements);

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
      : 'No beam at detector';

    statusEl.textContent =
      `Bench ${WORLD_WIDTH}×${WORLD_HEIGHT} · DPR ${renderer.dpr.toFixed(1)}x · ${detInfo}`;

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
    phaseBadge.textContent = `Phase ${GAME_CONFIG.phase} · Optical Elements`;
  }

  const previewElements = buildPreviewBench();
  startLoop(statusEl, previewElements);

  window.addEventListener('beforeunload', () => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    renderer?.destroy();
  });

  console.info(`${GAME_CONFIG.title} initialized (Phase ${GAME_CONFIG.phase}).`);
}

document.addEventListener('DOMContentLoaded', initApp);
