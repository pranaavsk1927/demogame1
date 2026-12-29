import { BenchRenderer, WORLD_WIDTH } from './renderer.js';
import { renderBeamSegments } from './beamRenderer.js';
import { renderElements } from './elementRenderer.js';
import { InteractionController } from './interaction.js';
import { drawPolarizationScope } from './scope.js';
import { GameStateManager } from './gameState.js';
import { HudController } from './hud.js';

const GAME_CONFIG = {
  title: 'Fresnel Polariscope',
  phase: 16,
};

let renderer = null;
let interaction = null;
let gameState = null;
let hud = null;
let rafId = null;

function formatTime(sec) {
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

function startLoop(canvas, statusEl) {
  let lastActionNote = 'Ready';
  let lastTimeMs = performance.now();

  hud = new HudController({
    onSelectLevel: (levelId) => {
      gameState.loadLevel(levelId);
    },
    onReset: () => {
      gameState.resetLevel();
      lastActionNote = 'Bench reset';
    },
  });

  gameState = new GameStateManager('easy', {
    onLevelLoad: (snap) => {
      interaction?.setElements(snap.elements);
      interaction?.setEnabled(true);
      hud?.setLevel(snap.level);
      lastActionNote = `Loaded ${snap.level.difficulty}: ${snap.level.name}`;
    },
    onWin: (snap) => {
      interaction?.setEnabled(false);
      const starText = '★'.repeat(snap.stars) + '☆'.repeat(3 - snap.stars);
      lastActionNote = `Solved ${snap.level.difficulty}! ${starText} in ${snap.moves} moves (${formatTime(snap.elapsedSec)})`;
    },
  });

  interaction = new InteractionController(canvas, renderer, gameState.elements, {
    onAngleChange: (el) => {
      const evalRes = gameState.retrace();
      lastActionNote = evalRes.targetMet
        ? 'Locking target… hold steady!'
        : `${el.label} → ${Math.round(el.angleDeg)}°`;
    },
    onCommitMove: (el, startAngle, endAngle) => {
      gameState.recordMove(el, startAngle, endAngle);
    },
    onSelectionChange: (el) => {
      if (el) {
        lastActionNote = `Selected: ${el.label}${el.locked ? ' (locked)' : ` (${Math.round(el.angleDeg)}°)`}`;
      }
    },
  });

  const render = (nowMs) => {
    const dtSec = (nowMs - lastTimeMs) * 0.001;
    lastTimeMs = nowMs;
    const timeSec = nowMs * 0.001;

    gameState.update(dtSec);
    const snap = gameState.getSnapshot();
    const selected = interaction?.selectedElement ?? null;

    hud.update(snap, selected);

    renderer.beginFrame();
    renderer.drawOpticalBench(timeSec);
    renderBeamSegments(renderer.ctx, snap.trace.segments, timeSec);
    renderElements(
      renderer.ctx,
      snap.elements,
      snap.trace.elementStates,
      timeSec,
      snap.evaluation.matchScores
    );

    const selectedState = selected ? snap.trace.elementStates.get(selected.id)?.outgoing : null;
    const detReading = snap.evaluation.reading;
    const showSelected = selected && selected.type !== 'detector' && selectedState;

    drawPolarizationScope(renderer.ctx, WORLD_WIDTH - 224, 38, {
      title: showSelected ? `${selected.shortCode} OUT` : 'DETECTOR SCOPE',
      state: showSelected ? selectedState : detReading?.state ?? null,
      targetState: showSelected ? null : snap.level.target,
      timeSec,
    });

    renderer.endFrame();

    statusEl.textContent = lastActionNote;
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
    phaseBadge.textContent = `Phase ${GAME_CONFIG.phase} · Dark-Room HUD`;
  }

  startLoop(canvas, statusEl);

  window.addEventListener('beforeunload', () => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    interaction?.destroy();
    renderer?.destroy();
  });

  console.info(`${GAME_CONFIG.title} initialized (Phase ${GAME_CONFIG.phase}).`);
}

document.addEventListener('DOMContentLoaded', initApp);
