function formatTime(sec) {
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export class ModalsController {
  constructor(levels, callbacks = {}) {
    this.levels = levels;
    this.onStartLevel = callbacks.onStartLevel ?? (() => {});
    this.onReplay = callbacks.onReplay ?? (() => {});
    this.onNextLevel = callbacks.onNextLevel ?? (() => {});
    this.onOpenMenu = callbacks.onOpenMenu ?? (() => {});

    this.menuOverlay = document.getElementById('menu-overlay');
    this.levelCardsEl = document.getElementById('level-cards');
    this.winModal = document.getElementById('win-modal');
    this.winTitleEl = document.getElementById('win-title');
    this.winSubtitleEl = document.getElementById('win-subtitle');
    this.winStarsEl = document.getElementById('win-stars');
    this.winMovesEl = document.getElementById('win-moves');
    this.winTimeEl = document.getElementById('win-time');
    this.winMatchEl = document.getElementById('win-match');
    this.btnWinMenu = document.getElementById('btn-win-menu');
    this.btnWinReplay = document.getElementById('btn-win-replay');
    this.btnWinNext = document.getElementById('btn-win-next');
    this.btnMenu = document.getElementById('btn-menu');

    this.renderLevelCards();
    this.bind();
  }

  renderLevelCards(bestStarsById = {}) {
    if (!this.levelCardsEl) return;
    this.levelCardsEl.innerHTML = '';

    for (const lvl of this.levels) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'level-card';
      card.dataset.level = lvl.id;
      card.style.setProperty('--card-accent', lvl.accentColor ?? '#4de2ff');

      const starsCount = bestStarsById[lvl.id] ?? 0;
      const starsHtml = '★'.repeat(starsCount) + '☆'.repeat(3 - starsCount);

      card.innerHTML = `
        <div class="level-card-top">
          <span class="level-card-diff">${lvl.difficulty}</span>
          <span class="level-card-stars" aria-label="${starsCount} of 3 stars">${starsHtml}</span>
        </div>
        <h3 class="level-card-title">${lvl.name}</h3>
        <p class="level-card-desc">${lvl.brief}</p>
        <div class="level-card-meta">
          <span>Par ${lvl.parMoves} moves</span>
          <span class="level-card-cta">Play →</span>
        </div>
      `;

      card.addEventListener('click', () => {
        this.hideMenu();
        this.hideWin();
        this.onStartLevel(lvl.id);
      });

      this.levelCardsEl.appendChild(card);
    }
  }

  bind() {
    this.btnMenu?.addEventListener('click', () => {
      this.hideWin();
      this.showMenu();
      this.onOpenMenu();
    });

    this.btnWinMenu?.addEventListener('click', () => {
      this.hideWin();
      this.showMenu();
      this.onOpenMenu();
    });

    this.btnWinReplay?.addEventListener('click', () => {
      this.hideWin();
      this.onReplay();
    });

    this.btnWinNext?.addEventListener('click', () => {
      this.hideWin();
      this.onNextLevel();
    });
  }

  showMenu(bestStarsById = {}) {
    this.renderLevelCards(bestStarsById);
    if (this.menuOverlay) this.menuOverlay.hidden = false;
  }

  hideMenu() {
    if (this.menuOverlay) this.menuOverlay.hidden = true;
  }

  showWin(snapshot) {
    if (!this.winModal) return;

    const starCount = snapshot.stars ?? 0;
    if (this.winTitleEl) this.winTitleEl.textContent = `${snapshot.level.name} Complete`;
    if (this.winSubtitleEl) {
      this.winSubtitleEl.textContent = snapshot.nextLevelId
        ? `${snapshot.level.difficulty} difficulty aligned and locked!`
        : 'All Fresnel Polariscope challenges mastered!';
    }
    if (this.winStarsEl) {
      this.winStarsEl.innerHTML = '';
      for (let i = 0; i < 3; i += 1) {
        const span = document.createElement('span');
        span.className = i < starCount ? 'star-lit' : 'star-dim';
        span.textContent = '★';
        this.winStarsEl.appendChild(span);
      }
    }
    if (this.winMovesEl) this.winMovesEl.textContent = `${snapshot.moves} / ${snapshot.parMoves}`;
    if (this.winTimeEl) this.winTimeEl.textContent = formatTime(snapshot.elapsedSec);
    if (this.winMatchEl) {
      this.winMatchEl.textContent = `${Math.round((snapshot.evaluation?.score ?? 1) * 100)}%`;
    }
    if (this.btnWinNext) {
      this.btnWinNext.hidden = !snapshot.nextLevelId;
    }

    this.winModal.hidden = false;
  }

  hideWin() {
    if (this.winModal) this.winModal.hidden = true;
  }

  isMenuOpen() {
    return Boolean(this.menuOverlay && !this.menuOverlay.hidden);
  }
}
