import {
  degToRad,
  linearJones,
  circularJones,
  ellipticalJones,
  jonesIntensity,
  analyzePolarization,
} from './optics.js';
import { applyElementMatrix } from './matrices.js';

export const DEFAULT_BENCH_BOUNDS = Object.freeze({
  minX: 20,
  maxX: 1180,
  minY: 20,
  maxY: 660,
});

const MIN_HIT_DIST = 4;
const EXTINCTION_THRESHOLD = 1e-4;

export function getSourceInitialJones(source) {
  const mode = source.polarizationMode ?? 'linear';
  const amp = Math.sqrt(Math.max(0, source.intensity ?? 1));
  if (mode === 'circular') {
    return circularJones(source.handedness ?? 'right', amp);
  }
  if (mode === 'elliptical') {
    return ellipticalJones(source.angleDeg ?? 0, source.ellipticityDeg ?? 20, amp);
  }
  return linearJones(source.angleDeg ?? 0, amp);
}

// Reflect unit direction (dx, dy) off a mirror line tilted at mirrorAngleDeg (from +X axis).
// Surface tangent t = (cos θ, sin θ), normal n = (-sin θ, cos θ).
export function reflectDirection(dx, dy, mirrorAngleDeg) {
  const rad = degToRad(mirrorAngleDeg);
  const nx = -Math.sin(rad);
  const ny = Math.cos(rad);
  const dot = dx * nx + dy * ny;
  const rx = dx - 2 * dot * nx;
  const ry = dy - 2 * dot * ny;
  const len = Math.hypot(rx, ry) || 1;
  return { dx: rx / len, dy: ry / len };
}

function intersectRayBounds(ox, oy, dx, dy, bounds) {
  let tMin = Infinity;

  if (Math.abs(dx) > 1e-9) {
    const t = dx > 0 ? (bounds.maxX - ox) / dx : (bounds.minX - ox) / dx;
    if (t > 0 && t < tMin) tMin = t;
  }
  if (Math.abs(dy) > 1e-9) {
    const t = dy > 0 ? (bounds.maxY - oy) / dy : (bounds.minY - oy) / dy;
    if (t > 0 && t < tMin) tMin = t;
  }

  return Number.isFinite(tMin) ? tMin : 0;
}

function findNextHit(ox, oy, dx, dy, elements, lastElementId, hitRadiusScale = 0.78) {
  let best = null;
  let bestT = Infinity;

  for (const el of elements) {
    if (el.id === lastElementId || el.type === 'source') continue;

    const toX = el.x - ox;
    const toY = el.y - oy;
    const t = toX * dx + toY * dy;
    if (t <= MIN_HIT_DIST || t >= bestT) continue;

    const perp = Math.abs(toX * -dy + toY * dx);
    const captureRadius = Math.max(12, el.radius * hitRadiusScale);
    if (perp <= captureRadius) {
      bestT = t;
      best = el;
    }
  }

  return best ? { element: best, t: bestT } : null;
}

export function traceBeam(elements, options = {}) {
  const bounds = options.bounds ?? DEFAULT_BENCH_BOUNDS;
  const maxSteps = options.maxSteps ?? 20;

  const segments = [];
  const detectorReadings = new Map();
  const elementStates = new Map();

  const sources = elements.filter((el) => el.type === 'source');

  for (const source of sources) {
    let ox = source.x;
    let oy = source.y;
    const dirRad = degToRad(source.beamAngleDeg ?? 0);
    let dx = Math.cos(dirRad);
    let dy = Math.sin(dirRad);
    let currentJones = getSourceInitialJones(source);
    const wavelengthNm = source.wavelengthNm ?? 550;
    let lastId = source.id;

    elementStates.set(source.id, {
      incoming: null,
      outgoing: analyzePolarization(currentJones),
    });

    for (let step = 0; step < maxSteps; step += 1) {
      const hit = findNextHit(ox, oy, dx, dy, elements, lastId);
      const state = analyzePolarization(currentJones);

      if (!hit) {
        const tBound = intersectRayBounds(ox, oy, dx, dy, bounds);
        segments.push({
          x1: ox,
          y1: oy,
          x2: ox + dx * tBound,
          y2: oy + dy * tBound,
          dirX: dx,
          dirY: dy,
          jones: currentJones,
          state,
          wavelengthNm,
          fromId: lastId,
          toId: null,
        });
        break;
      }

      const target = hit.element;
      const hx = ox + dx * hit.t;
      const hy = oy + dy * hit.t;

      segments.push({
        x1: ox,
        y1: oy,
        x2: hx,
        y2: hy,
        dirX: dx,
        dirY: dy,
        jones: currentJones,
        state,
        wavelengthNm,
        fromId: lastId,
        toId: target.id,
      });

      if (target.type === 'detector') {
        detectorReadings.set(target.id, {
          elementId: target.id,
          jones: currentJones,
          state,
          intensity: state.intensity,
          wavelengthNm,
          hit: true,
        });
        elementStates.set(target.id, {
          incoming: state,
          outgoing: null,
        });
        break;
      }

      const nextJones = applyElementMatrix(target, currentJones, wavelengthNm);
      const nextState = analyzePolarization(nextJones);

      elementStates.set(target.id, {
        incoming: state,
        outgoing: nextState,
      });

      if (target.type === 'mirror') {
        const mirrorTilt = target.benchAngleDeg !== 0 ? target.benchAngleDeg : target.angleDeg;
        const reflected = reflectDirection(dx, dy, mirrorTilt);
        dx = reflected.dx;
        dy = reflected.dy;
      }

      if (jonesIntensity(nextJones) < EXTINCTION_THRESHOLD) {
        break;
      }

      ox = target.x;
      oy = target.y;
      currentJones = nextJones;
      lastId = target.id;
    }
  }

  return {
    segments,
    detectorReadings,
    elementStates,
  };
}
