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
import { ELEMENT_SPECS } from './elements.js';
import { saveLevelResult, getBestStarsMap } from './storage.js';
import { LEVELS } from './levels.js';

const GAME_CONFIG = {
  title: 'Fresnel Polariscope',
  version: 'v1.0',
  phase: 22,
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

function wireToolbarExtras(onUndo) {
  const muteBtn = document.getElementById('btn-mute');
  if (muteBtn) {
    muteBtn.addEventListener('click', () => {
      const muted = sound.toggleMute();
      muteBtn.textContent = muted ? 'SFX Off' : 'SFX On';
      muteBtn.setAttribute('aria-pressed', String(muted));
      muteBtn.classList.toggle('is-muted', muted);
      if (!muted) sound.playClick();
    });
  }

  const undoBtn = document.getElementById('btn-undo');
  undoBtn?.addEventListener('click', onUndo);

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      e.preventDefault();
      onUndo();
    } else if (e.key === 'Escape') {
      const guideDrawer = document.getElementById('guide-drawer');
      if (guideDrawer && !guideDrawer.hidden) {
        guideDrawer.hidden = true;
        const guideBtn = document.getElementById('btn-guide');
        guideBtn?.classList.remove('is-active');
        guideBtn?.setAttribute('aria-expanded', 'false');
      }
      hud?.toggleHint(false);
    }
  });

  // Populate Optics Guide from ELEMENT_SPECS
  const guideDrawer = document.getElementById('guide-drawer');
  const guideList = document.getElementById('guide-list');
  const guideBtn = document.getElementById('btn-guide');
  const guideClose = document.getElementById('btn-guide-close');

  if (guideList) {
    guideList.innerHTML = '';
    for (const spec of Object.values(ELEMENT_SPECS)) {
      const item = document.createElement('div');
      item.className = 'guide-item';
      item.innerHTML = `
        <div class="guide-item-head">
          <span class="guide-code" style="background:${spec.color}">${spec.shortCode}</span>
          <strong>${spec.label}</strong>
        </div>
        <p>${spec.description}</p>
      `;
      guideList.appendChild(item);
    }
  }

  const setGuideOpen = (open) => {
    if (guideDrawer) guideDrawer.hidden = !open;
    guideBtn?.classList.toggle('is-active', open);
    guideBtn?.setAttribute('aria-expanded', String(open));
  };

  guideBtn?.addEventListener('click', () => {
    sound.playClick();
    setGuideOpen(guideDrawer?.hidden ?? false);
  });
  guideClose?.addEventListener('click', () => {
    sound.playClick();
    setGuideOpen(false);
  });
}

function startLoop(canvas, statusEl) {
  let lastActionNote = 'Select a difficulty to start';
  let lastTimeMs = performance.now();
  const undoBtn = document.getElementById('btn-undo');

  sound = new SoundEngine();
  effects = new EffectsManager();

  const handleUndo = () => {
    if (!gameState || modals?.isMenuOpen()) return;
    const undone = gameState.undoLastMove();
    if (undone) {
      sound.playClick();
      effects.emitDetentPulse(undone.element);
      lastActionNote = `Undid ${undone.element.label} → ${Math.round(undone.prevAngle)}°`;
    }
  };

  wireToolbarExtras(handleUndo);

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
        modals.showMenu(getBestStarsMap());
      }
    },
    onOpenMenu: () => {
      sound.playClick();
      interaction?.setEnabled(false);
      modals.renderLevelCards(getBestStarsMap());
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
      saveLevelResult(snap.level.id, {
        stars: snap.stars,
        moves: snap.moves,
        elapsedSec: snap.elapsedSec,
      });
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
  modals.showMenu(getBestStarsMap());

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
    if (undoBtn) undoBtn.disabled = !snap.canUndo;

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
    phaseBadge.textContent = `${GAME_CONFIG.version} · Complete`;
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
