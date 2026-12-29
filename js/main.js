import { BenchRenderer, WORLD_WIDTH, WORLD_HEIGHT } from './renderer.js';
import { traceBeam } from './beam.js';
import { renderBeamSegments } from './beamRenderer.js';
import { renderElements } from './elementRenderer.js';
import { InteractionController } from './interaction.js';
import { drawPolarizationScope } from './scope.js';
import { getLevelById, evaluateLevel } from './levels.js';

const GAME_CONFIG = {
  title: 'Fresnel Polariscope',
  phase: 13,
};

let renderer = null;
let interaction = null;
let rafId = null;

function startLoop(canvas, statusEl, level) {
  const elements = level.createElements();
  let trace = traceBeam(elements);
  let evaluation = evaluateLevel(level, trace);
  let lastActionNote = level.brief;

  interaction = new InteractionController(canvas, renderer, elements, {
    onAngleChange: (el) => {
      trace = traceBeam(elements);
      evaluation = evaluateLevel(level, trace);
      lastActionNote = evaluation.targetMet
        ? `Aligned! ${level.difficulty} target matched (${(evaluation.score * 100).toFixed(0)}%)`
        : `${el.label} → ${Math.round(el.angleDeg)}°`;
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
    renderElements(renderer.ctx, elements, trace.elementStates, timeSec, evaluation.matchScores);

    const selected = interaction?.selectedElement;
    const selectedState = selected ? trace.elementStates.get(selected.id)?.outgoing : null;
    const detReading = evaluation.reading;

    const showSelected = selected && selected.type !== 'detector' && selectedState;
    drawPolarizationScope(renderer.ctx, WORLD_WIDTH - 224, 38, {
      title: showSelected ? `${selected.shortCode} OUT` : 'DETECTOR SCOPE',
      state: showSelected ? selectedState : detReading?.state ?? null,
      targetState: showSelected ? null : level.target,
      timeSec,
    });

    renderer.endFrame();

    const detInfo = detReading
      ? `Match ${(evaluation.score * 100).toFixed(0)}% · I=${(detReading.intensity * 100).toFixed(0)}% · θ=${detReading.state.azimuthDeg.toFixed(0)}°`
      : 'Beam extinguished';

    statusEl.textContent = `[${level.difficulty}] ${lastActionNote}  |  ${detInfo}`;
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
    phaseBadge.textContent = `Phase ${GAME_CONFIG.phase} · Medium Level`;
  }

  startLoop(canvas, statusEl, getLevelById('medium'));

  window.addEventListener('beforeunload', () => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    interaction?.destroy();
    renderer?.destroy();
  });

  console.info(`${GAME_CONFIG.title} initialized (Phase ${GAME_CONFIG.phase}).`);
}

document.addEventListener('DOMContentLoaded', initApp);
