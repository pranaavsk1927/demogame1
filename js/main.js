import { BenchRenderer, WORLD_WIDTH, WORLD_HEIGHT } from './renderer.js';

const GAME_CONFIG = {
  title: 'Fresnel Polariscope',
  phase: 2,
  levels: ['easy', 'medium', 'hard'],
};

let renderer = null;
let rafId = null;

function startLoop(statusEl) {
  const render = (nowMs) => {
    const timeSec = nowMs * 0.001;
    renderer.beginFrame();
    renderer.drawOpticalBench(timeSec);
    renderer.endFrame();

    statusEl.textContent =
      `Bench ${WORLD_WIDTH}×${WORLD_HEIGHT} · DPR ${renderer.dpr.toFixed(1)}x · Scale ${(renderer.scale * 100).toFixed(0)}%`;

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
    phaseBadge.textContent = `Phase ${GAME_CONFIG.phase} · Optical Bench Grid`;
  }

  startLoop(statusEl);
  window.addEventListener('beforeunload', () => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    renderer?.destroy();
  });

  console.info(`${GAME_CONFIG.title} initialized (Phase ${GAME_CONFIG.phase}).`);
}

document.addEventListener('DOMContentLoaded', initApp);
