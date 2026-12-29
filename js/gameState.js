import { traceBeam } from './beam.js';
import { setElementAngle } from './elements.js';
import { getLevelById, getNextLevelId, evaluateLevel } from './levels.js';

export const HOLD_DURATION_SEC = 0.8;

export function calculateStars(moves, parMoves) {
  if (moves <= parMoves) return 3;
  if (moves <= parMoves * 2) return 2;
  return 1;
}

export class GameStateManager {
  constructor(initialLevelId = 'easy', callbacks = {}) {
    this.holdDurationSec = callbacks.holdDurationSec ?? HOLD_DURATION_SEC;
    this.onLevelLoad = callbacks.onLevelLoad ?? (() => {});
    this.onWin = callbacks.onWin ?? (() => {});
    this.onStateChange = callbacks.onStateChange ?? (() => {});

    this.level = null;
    this.elements = [];
    this.trace = null;
    this.evaluation = null;

    this.mode = 'playing';
    this.moves = 0;
    this.elapsedSec = 0;
    this.holdSec = 0;
    this.stars = 0;
    this.bestMatch = 0;
    this.undoStack = [];

    this.loadLevel(initialLevelId);
  }

  loadLevel(levelId) {
    this.level = getLevelById(levelId);
    this.elements = this.level.createElements();
    this.mode = 'playing';
    this.moves = 0;
    this.elapsedSec = 0;
    this.holdSec = 0;
    this.stars = 0;
    this.bestMatch = 0;
    this.undoStack = [];

    this.retrace();
    this.onLevelLoad(this.getSnapshot());
    this.onStateChange(this.getSnapshot());
  }

  resetLevel() {
    this.loadLevel(this.level.id);
  }

  nextLevel() {
    const nextId = getNextLevelId(this.level.id);
    if (!nextId) return false;
    this.loadLevel(nextId);
    return true;
  }

  retrace() {
    this.trace = traceBeam(this.elements);
    this.evaluation = evaluateLevel(this.level, this.trace);
    if (this.evaluation.score > this.bestMatch) {
      this.bestMatch = this.evaluation.score;
    }
    return this.evaluation;
  }

  recordMove(element, startAngle, endAngle) {
    if (this.mode !== 'playing') return;
    if (Math.abs(endAngle - startAngle) <= 0.01) return;
    this.undoStack.push({
      elementId: element.id,
      prevAngle: startAngle,
      nextAngle: endAngle,
    });
    this.moves += 1;
    this.retrace();
    this.onStateChange(this.getSnapshot());
  }

  canUndo() {
    return this.mode === 'playing' && this.undoStack.length > 0;
  }

  undoLastMove() {
    if (!this.canUndo()) return null;
    const entry = this.undoStack.pop();
    const el = this.elements.find((item) => item.id === entry.elementId);
    if (!el) return null;

    setElementAngle(el, entry.prevAngle, { respectLock: false });
    this.moves = Math.max(0, this.moves - 1);
    this.holdSec = 0;
    this.retrace();
    this.onStateChange(this.getSnapshot());
    return { element: el, ...entry };
  }

  update(dtSec) {
    const dt = Math.max(0, Math.min(0.1, dtSec));
    if (this.mode !== 'playing') return;

    this.elapsedSec += dt;

    if (this.evaluation.targetMet) {
      this.holdSec = Math.min(this.holdDurationSec, this.holdSec + dt);
      if (this.holdSec >= this.holdDurationSec) {
        this.mode = 'won';
        this.stars = calculateStars(this.moves, this.level.parMoves);
        const summary = this.getSnapshot();
        this.onWin(summary);
        this.onStateChange(summary);
      }
    } else if (this.holdSec > 0) {
      this.holdSec = Math.max(0, this.holdSec - dt * 1.8);
    }
  }

  getHoldProgress() {
    return Math.min(1, this.holdSec / this.holdDurationSec);
  }

  getSnapshot() {
    return {
      level: this.level,
      elements: this.elements,
      trace: this.trace,
      evaluation: this.evaluation,
      mode: this.mode,
      moves: this.moves,
      parMoves: this.level.parMoves,
      elapsedSec: this.elapsedSec,
      holdProgress: this.getHoldProgress(),
      stars: this.stars,
      bestMatch: this.bestMatch,
      canUndo: this.canUndo(),
      nextLevelId: getNextLevelId(this.level.id),
    };
  }
}
