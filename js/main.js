import { BenchRenderer, WORLD_WIDTH } from './renderer.js';
import { renderBeamSegments } from './beamRenderer.js';
import { renderElements } from './elementRenderer.js';
import { InteractionController } from './interaction.js';
import { drawPolarizationScope } from './scope.js';
import { GameStateManager } from './gameState.js';
import { HudController } from './hud.js';
import { ModalsController } from './modals.js';
import { SoundEngine } from './audio.js';
import { EffectsManager } from './effects.js';
import { LEVELS } from './levels.js';

const GAME_CONFIG = {
  title: 'Fresnel Polariscope',
  phase: 19,
};

let renderer = null;
let interaction = null;
let gameState = null;
let hud = null;
let modals = null;
let sound = null;
let effects = null;
let rafId = null;

function formatTime(sec) {
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

function wireMuteButton() {
  const muteBtn = document.getElementById('btn-mute');
  if (!muteBtn) return;

  muteBtn.addEventListener('click', () => {
    const muted = sound.toggleMute();
    muteBtn.textContent = muted ? 'SFX Off' : 'SFX On';
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.classList.toggle('is-muted', muted);
    if (!muted) sound.playClick();
  });
}

function startLoop(canvas, statusEl) {
  let lastActionNote = 'Select a difficulty to start';
  let lastTimeMs = performance.now();

  sound = new SoundEngine();
  effects = new EffectsManager();
  wireMuteButton();

  hud = new HudController({
    onSelectLevel: (levelId) => {
      sound.playClick();
      modals?.hideMenu();
      modals?.hideWin();
      gameState.loadLevel(levelId);
    },
    onReset: () => {
      sound.playReset();
      modals?.hideWin();
      gameState.resetLevel();
      lastActionNote = 'Bench reset';
    },
  });

  modals = new ModalsController(LEVELS, {
    onStartLevel: (levelId) => {
      sound.playClick();
      gameState.loadLevel(levelId);
    },
    onReplay: () => {
      sound.playReset();
      gameState.resetLevel();
    },
    onNextLevel: () => {
      sound.playClick();
      if (!gameState.nextLevel()) {
        modals.showMenu();
      }
    },
    onOpenMenu: () => {
      sound.playClick();
      interaction?.setEnabled(false);
      lastActionNote = 'Level select';
    },
  });

  gameState = new GameStateManager('medium', {
    onLevelLoad: (snap) => {
      effects?.clear();
      interaction?.setElements(snap.elements);
      interaction?.setEnabled(!modals?.isMenuOpen());
      hud?.setLevel(snap.level);
      lastActionNote = `Loaded ${snap.level.difficulty}: ${snap.level.name}`;
    },
    onWin: (snap) => {
      interaction?.setEnabled(false);
      sound.playWinChord();
      const det = snap.elements.find((el) => el.type === 'detector');
      if (det) effects?.emitWinCelebration(det.x, det.y);
      const starText = '★'.repeat(snap.stars) + '☆'.repeat(3 - snap.stars);
      lastActionNote = `Solved ${snap.level.difficulty}! ${starText} in ${snap.moves} moves (${formatTime(snap.elapsedSec)})`;
      modals?.showWin(snap);
    },
  });

  interaction = new InteractionController(canvas, renderer, gameState.elements, {
    onAngleChange: (el, prevAngle, nextAngle) => {
      sound.playDialTick(nextAngle);
      const prevDetent = Math.floor(prevAngle / 15);
      const nextDetent = Math.floor(nextAngle / 15);
      if (prevDetent !== nextDetent || Math.abs(nextAngle % 15) < 0.01) {
        effects?.emitDetentPulse(el);
      }
      const evalRes = gameState.retrace();
      lastActionNote = evalRes.targetMet
        ? 'Locking target… hold steady!'
        : `${el.label} → ${Math.round(nextAngle)}°`;
    },
    onCommitMove: (el, startAngle, endAngle) => {
      gameState.recordMove(el, startAngle, endAngle);
    },
    onSelectionChange: (el) => {
      if (el) {
        sound.playSelect(el.locked);
        lastActionNote = `Selected: ${el.label}${el.locked ? ' (locked)' : ` (${Math.round(el.angleDeg)}°)`}`;
      }
    },
  });

  interaction.setEnabled(false);
  modals.showMenu();

  const render = (nowMs) => {
    const dtSec = (nowMs - lastTimeMs) * 0.001;
    lastTimeMs = nowMs;
    const timeSec = nowMs * 0.001;

    if (!modals.isMenuOpen()) {
      gameState.update(dtSec);
      if (gameState.mode === 'playing') {
        const hold = gameState.getHoldProgress();
        sound.playLockProgress(hold);
        if (hold > 0.02) {
          const det = gameState.elements.find((el) => el.type === 'detector');
          if (det) effects.emitLockSpark(det.x, det.y, dtSec, hold);
        }
      }
    }

    effects.update(dtSec);
    const snap = gameState.getSnapshot();
    const selected = interaction?.selectedElement ?? null;
    hud.update(snap, selected);

    renderer.beginFrame();
    renderer.drawOpticalBench(timeSec);
    renderBeamSegments(renderer.ctx, snap.trace.segments, timeSec);
    effects.render(renderer.ctx);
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
    phaseBadge.textContent = `Phase ${GAME_CONFIG.phase} · Visual Juice`;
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
