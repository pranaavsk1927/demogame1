import assert from 'node:assert/strict';
import { setElementAngle } from '../js/elements.js';
import { traceBeam } from '../js/beam.js';
import { LEVELS, getLevelById, evaluateLevel } from '../js/levels.js';

function testLevelSolvability(level) {
  const initialElements = level.createElements();
  const initialEval = evaluateLevel(level, traceBeam(initialElements));
  assert.equal(initialEval.targetMet, false, `${level.id} must NOT start already solved`);

  const solvedElements = level.createElements();
  for (const [id, angle] of Object.entries(level.solution)) {
    const el = solvedElements.find((item) => item.id === id);
    assert.ok(el, `${level.id} solution references missing element "${id}"`);
    assert.equal(setElementAngle(el, angle, { respectLock: true }), true, `${level.id} element "${id}" should be rotatable`);
  }

  const solvedEval = evaluateLevel(level, traceBeam(solvedElements));
  assert.equal(
    solvedEval.targetMet,
    true,
    `${level.id} should pass with solution (score=${solvedEval.score.toFixed(3)}, I=${solvedEval.intensity.toFixed(3)})`
  );
  assert.ok(solvedEval.score >= 0.97, `${level.id} expected near-perfect score, got ${solvedEval.score}`);
}

assert.ok(LEVELS.length === 3);
assert.equal(getLevelById('easy').difficulty, 'Easy');
assert.equal(getLevelById('medium').difficulty, 'Medium');
assert.equal(getLevelById('hard').difficulty, 'Hard');

for (const level of LEVELS) {
  testLevelSolvability(level);
}

console.log(`All ${LEVELS.length} level solvability check(s) passed.`);
