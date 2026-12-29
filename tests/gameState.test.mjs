import assert from 'node:assert/strict';
import { setElementAngle } from '../js/elements.js';
import { GameStateManager, calculateStars, HOLD_DURATION_SEC } from '../js/gameState.js';

// Star rating thresholds
assert.equal(calculateStars(2, 3), 3);
assert.equal(calculateStars(3, 3), 3);
assert.equal(calculateStars(5, 3), 2);
assert.equal(calculateStars(6, 3), 2);
assert.equal(calculateStars(7, 3), 1);

let winSummary = null;
const game = new GameStateManager('easy', {
  onWin: (summary) => {
    winSummary = summary;
  },
});

assert.equal(game.level.id, 'easy');
assert.equal(game.mode, 'playing');
assert.equal(game.moves, 0);

// Timer advances, hold does not while unsolved
game.update(0.1);
assert.ok(game.elapsedSec > 0.09);
assert.equal(game.getHoldProgress(), 0);

// Solve Easy in 1 move
const hwp = game.elements.find((el) => el.id === 'hwp');
const start = hwp.angleDeg;
setElementAngle(hwp, 30);
game.recordMove(hwp, start, 30);
assert.equal(game.moves, 1);
assert.equal(game.canUndo(), true);
assert.equal(game.evaluation.targetMet, true);

// Undo restores previous angle and decrements move counter
const undone = game.undoLastMove();
assert.ok(undone, 'undoLastMove returns undone entry');
assert.equal(hwp.angleDeg, start);
assert.equal(game.moves, 0);
assert.equal(game.canUndo(), false);

// Re-apply solve move
setElementAngle(hwp, 30);
game.recordMove(hwp, start, 30);
assert.equal(game.moves, 1);
assert.equal(game.evaluation.targetMet, true);

// Halfway through stability hold -> still playing
for (let i = 0; i < 4; i += 1) game.update(0.1);
assert.equal(game.mode, 'playing');
assert.ok(game.getHoldProgress() >= 0.45 && game.getHoldProgress() < 1);

// Knock off target briefly -> hold decays
setElementAngle(hwp, 0);
game.retrace();
game.update(0.1);
assert.ok(game.getHoldProgress() < 0.45, 'Hold decays when off-target');

// Re-solve and complete full 0.8s stability lock-on
setElementAngle(hwp, 30);
game.recordMove(hwp, 0, 30);
for (let i = 0; i < 12; i += 1) game.update(0.1);

assert.equal(game.mode, 'won');
assert.ok(winSummary, 'onWin callback fired');
assert.equal(winSummary.stars, 3);
assert.ok(HOLD_DURATION_SEC === 0.8);

// Level progression Easy -> Medium -> Hard -> null
assert.equal(game.nextLevel(), true);
assert.equal(game.level.id, 'medium');
assert.equal(game.mode, 'playing');
assert.equal(game.moves, 0);

assert.equal(game.nextLevel(), true);
assert.equal(game.level.id, 'hard');

assert.equal(game.nextLevel(), false);

console.log('All game state and win detection checks passed.');
