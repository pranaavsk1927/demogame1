import assert from 'node:assert/strict';
import {
  saveLevelResult,
  loadProgress,
  getBestStarsMap,
  clearProgress,
} from '../js/storage.js';

clearProgress();
assert.deepEqual(loadProgress(), {});

// First result saved
saveLevelResult('easy', { stars: 2, moves: 4, elapsedSec: 25 });
assert.equal(getBestStarsMap().easy, 2);

// Worse result does not overwrite
saveLevelResult('easy', { stars: 1, moves: 9, elapsedSec: 12 });
assert.equal(loadProgress().easy.stars, 2);
assert.equal(loadProgress().easy.moves, 4);

// Tie on stars breaks by fewer moves
saveLevelResult('easy', { stars: 2, moves: 3, elapsedSec: 40 });
assert.equal(loadProgress().easy.moves, 3);

// Higher stars overwrites even if slower
saveLevelResult('easy', { stars: 3, moves: 2, elapsedSec: 50 });
assert.equal(getBestStarsMap().easy, 3);

clearProgress();
assert.deepEqual(getBestStarsMap(), {});

console.log('All persistence storage checks passed.');
