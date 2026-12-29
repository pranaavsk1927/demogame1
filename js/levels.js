import { ellipticalJones, polarizationMatchScore } from './optics.js';
import { EASY_LEVEL } from './levels/easy.js';
import { MEDIUM_LEVEL } from './levels/medium.js';
import { HARD_LEVEL } from './levels/hard.js';

export const LEVELS = Object.freeze([
  EASY_LEVEL,
  MEDIUM_LEVEL,
  HARD_LEVEL,
]);

export function getLevelById(id) {
  return LEVELS.find((lvl) => lvl.id === id) ?? LEVELS[0];
}

export function getNextLevelId(currentId) {
  const idx = LEVELS.findIndex((lvl) => lvl.id === currentId);
  if (idx === -1 || idx + 1 >= LEVELS.length) return null;
  return LEVELS[idx + 1].id;
}

export function evaluateLevel(level, trace) {
  const target = level.target;
  const targetVec = ellipticalJones(
    target.azimuthDeg ?? 0,
    target.ellipticityDeg ?? 0,
    Math.sqrt(Math.max(0.01, target.intensity ?? 1))
  );

  const detEntry = trace.detectorReadings.get('det');
  const matchScores = new Map();

  if (!detEntry || detEntry.intensity < 0.005) {
    matchScores.set('det', 0);
    return {
      score: 0,
      intensity: 0,
      intensityRatio: 0,
      targetMet: false,
      matchScores,
      reading: null,
    };
  }

  const stokesScore = polarizationMatchScore(detEntry.jones, targetVec);
  const targetIntensity = Math.max(0.05, target.intensity ?? 1);
  const intensityRatio = Math.min(1, detEntry.intensity / targetIntensity);

  // Combined score weighs polarization state accuracy heavily plus delivered intensity.
  const combinedScore = stokesScore * 0.7 + intensityRatio * 0.3;
  matchScores.set('det', combinedScore);

  const targetMet =
    stokesScore >= (level.minScore ?? 0.94) &&
    detEntry.intensity >= (level.minIntensity ?? 0.8);

  return {
    score: combinedScore,
    stokesScore,
    intensity: detEntry.intensity,
    intensityRatio,
    targetMet,
    matchScores,
    reading: detEntry,
  };
}
