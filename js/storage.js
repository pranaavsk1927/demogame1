const STORAGE_KEY = 'fresnel-polariscope-progress-v1';

let memoryStore = {};

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadProgress() {
  const store = getStorage();
  if (!store) return { ...memoryStore };

  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeProgress(data) {
  const store = getStorage();
  if (!store) {
    memoryStore = { ...data };
    return;
  }
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    memoryStore = { ...data };
  }
}

export function saveLevelResult(levelId, result) {
  const progress = loadProgress();
  const prev = progress[levelId];
  const candidate = {
    stars: Math.max(0, Math.min(3, result.stars ?? 0)),
    moves: Math.max(0, result.moves ?? 0),
    elapsedSec: Math.max(0, result.elapsedSec ?? 0),
  };

  const isBetter =
    !prev ||
    candidate.stars > prev.stars ||
    (candidate.stars === prev.stars && candidate.moves < prev.moves) ||
    (candidate.stars === prev.stars &&
      candidate.moves === prev.moves &&
      candidate.elapsedSec < prev.elapsedSec);

  if (isBetter) {
    progress[levelId] = candidate;
    writeProgress(progress);
  }
  return progress[levelId];
}

export function getBestStarsMap() {
  const progress = loadProgress();
  const map = {};
  for (const [levelId, entry] of Object.entries(progress)) {
    map[levelId] = entry?.stars ?? 0;
  }
  return map;
}

export function clearProgress() {
  memoryStore = {};
  const store = getStorage();
  if (store) {
    try {
      store.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  }
}
