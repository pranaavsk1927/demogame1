function formatTime(sec) {
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export class HudController {
  constructor(callbacks = {}) {
    this.onSelectLevel = callbacks.onSelectLevel ?? (() => {});
    this.onReset = callbacks.onReset ?? (() => {});

    this.levelTabs = Array.from(document.querySelectorAll('.level-tab'));
    this.diffEl = document.getElementById('hud-diff');
    this.levelNameEl = document.getElementById('hud-level-name');
    this.briefEl = document.getElementById('hud-brief');
    this.matchPctEl = document.getElementById('hud-match-pct');
    this.matchBarEl = document.getElementById('hud-match-bar');
    this.lockLabelEl = document.getElementById('hud-lock-label');
    this.lockBarEl = document.getElementById('hud-lock-bar');
    this.movesEl = document.getElementById('hud-moves');
    this.timeEl = document.getElementById('hud-time');
    this.selectedEl = document.getElementById('hud-selected');
    this.resetBtn = document.getElementById('btn-reset');
    this.hintBtn = document.getElementById('btn-hint');
    this.hintDrawer = document.getElementById('hud-hint-drawer');
    this.hintTextEl = document.getElementById('hud-hint-text');

    this.hintOpen = false;
    this.bind();
  }

  bind() {
    for (const tab of this.levelTabs) {
      tab.addEventListener('click', () => {
        const levelId = tab.dataset.level;
        if (levelId) this.onSelectLevel(levelId);
      });
    }

    this.resetBtn?.addEventListener('click', () => this.onReset());
    this.hintBtn?.addEventListener('click', () => this.toggleHint());
  }

  toggleHint(forceState) {
    this.hintOpen = typeof forceState === 'boolean' ? forceState : !this.hintOpen;
    if (this.hintDrawer) this.hintDrawer.hidden = !this.hintOpen;
    this.hintBtn?.classList.toggle('is-active', this.hintOpen);
  }

  setLevel(level) {
    for (const tab of this.levelTabs) {
      tab.classList.toggle('is-active', tab.dataset.level === level.id);
    }
    if (this.diffEl) {
      this.diffEl.textContent = level.difficulty;
      this.diffEl.style.background = level.accentColor ?? '#34d399';
    }
    if (this.levelNameEl) this.levelNameEl.textContent = level.name;
    if (this.briefEl) this.briefEl.textContent = level.brief;
    if (this.hintTextEl) this.hintTextEl.textContent = level.hint ?? '';
    this.toggleHint(false);
  }

  update(snapshot, selectedElement = null) {
    const scorePct = Math.round((snapshot.evaluation?.score ?? 0) * 100);
    const holdPct = Math.round((snapshot.holdProgress ?? 0) * 100);
    const targetMet = Boolean(snapshot.evaluation?.targetMet);

    if (this.matchPctEl) this.matchPctEl.textContent = `${scorePct}%`;
    if (this.matchBarEl) {
      this.matchBarEl.style.width = `${scorePct}%`;
      this.matchBarEl.classList.toggle('is-locked', targetMet || snapshot.mode === 'won');
    }

    if (this.lockBarEl) this.lockBarEl.style.width = `${holdPct}%`;
    if (this.lockLabelEl) {
      if (snapshot.mode === 'won') {
        this.lockLabelEl.textContent = `Solved! ${'★'.repeat(snapshot.stars)}${'☆'.repeat(3 - snapshot.stars)}`;
      } else if (targetMet) {
        this.lockLabelEl.textContent = `Locking target… ${holdPct}%`;
      } else {
        this.lockLabelEl.textContent = 'Align beam to target';
      }
    }

    if (this.movesEl) this.movesEl.textContent = `${snapshot.moves} / ${snapshot.parMoves}`;
    if (this.timeEl) this.timeEl.textContent = formatTime(snapshot.elapsedSec);

    if (this.selectedEl) {
      if (!selectedElement) {
        this.selectedEl.textContent = '—';
      } else if (selectedElement.type === 'source' || selectedElement.type === 'detector') {
        this.selectedEl.textContent = selectedElement.shortCode;
      } else {
        this.selectedEl.textContent = `${selectedElement.shortCode} ${Math.round(selectedElement.angleDeg)}°`;
      }
    }
  }
}
