import { BenchRenderer, WORLD_WIDTH, WORLD_HEIGHT } from './renderer.js';
import { createSource, createQWP, createDetector } from './elements.js';
import { traceBeam } from './beam.js';
import { renderBeamSegments } from './beamRenderer.js';

const GAME_CONFIG = {
  title: 'Fresnel Polariscope',
  phase: 7,
  levels: ['easy', 'medium', 'hard'],
};

let renderer = null;
let rafId = null;

function buildPreviewBench() {
  return [
    createSource({ id: 'src', x: 140, y: WORLD_HEIGHT * 0.5, angleDeg: 0, beamAngleDeg: 0 }),
    createQWP({ id: 'qwp', x: 600, y: WORLD_HEIGHT * 0.5, angleDeg: 45 }),
    createDetector({ id: 'det', x: 1060, y: WORLD_HEIGHT * 0.5 }),
  ];
}

function drawPreviewAnchors(ctx, elements) {
  ctx.save();
  for (const el of elements) {
    ctx.strokeStyle = el.color;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(el.x, el.y, 18, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#e8f1ff';
    ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(el.shortCode, el.x, el.y + 34);
  }
  ctx.restore();
}

function startLoop(statusEl, elements) {
  const trace = traceBeam(elements);

  const render = (nowMs) => {
    const timeSec = nowMs * 0.001;
    renderer.beginFrame();
    renderer.drawOpticalBench(timeSec);
    renderBeamSegments(renderer.ctx, trace.segments, timeSec);
    drawPreviewAnchors(renderer.ctx, elements);
    renderer.endFrame();

    const detReading = trace.detectorReadings.get('det');
    const detInfo = detReading
      ? `Det I=${(detReading.intensity * 100).toFixed(0)}% · χ=${detReading.state.ellipticityDeg.toFixed(0)}°`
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
    phaseBadge.textContent = `Phase ${GAME_CONFIG.phase} · Polarized Beam`;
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
