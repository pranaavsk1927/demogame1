const GAME_CONFIG = {
  title: 'Fresnel Polariscope',
  phase: 1,
  levels: ['easy', 'medium', 'hard'],
};

function initApp() {
  const canvas = document.getElementById('polariscope-canvas');
  const statusEl = document.getElementById('bench-status');

  if (!canvas) {
    console.error('Polariscope canvas element not found.');
    return;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    statusEl.textContent = 'Canvas 2D unavailable';
    return;
  }

  statusEl.textContent = `Bench shell active · ${GAME_CONFIG.levels.length} levels planned`;
  console.info(`${GAME_CONFIG.title} initialized (Phase ${GAME_CONFIG.phase}).`);
}

document.addEventListener('DOMContentLoaded', initApp);
