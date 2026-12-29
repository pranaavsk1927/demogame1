import assert from 'node:assert/strict';
import {
  createSource,
  createPolarizer,
  createQWP,
  createMirror,
  createAnalyzer,
  createDetector,
} from '../js/elements.js';
import { traceBeam, reflectDirection } from '../js/beam.js';

const approx = (actual, expected, tol = 1e-5, label = '') => {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${label} expected ${expected}, got ${actual}`
  );
};

// Straight beam: Source(0°) -> QWP(45°) -> Detector
const linearBench = [
  createSource({ id: 'src', x: 100, y: 340, angleDeg: 0, beamAngleDeg: 0 }),
  createQWP({ id: 'qwp', x: 450, y: 340, angleDeg: 45 }),
  createDetector({ id: 'det', x: 950, y: 340 }),
];
const res1 = traceBeam(linearBench);
assert.equal(res1.segments.length, 2);
assert.equal(res1.detectorReadings.has('det'), true);
const det1 = res1.detectorReadings.get('det');
approx(det1.intensity, 1, 1e-5, 'QWP keeps intensity');
approx(Math.abs(det1.state.ellipticityDeg), 45, 1e-4, 'Detector sees circular light');

// Crossed polarizers extinguish beam before detector
const crossedBench = [
  createSource({ id: 'src', x: 100, y: 340, angleDeg: 0 }),
  createPolarizer({ id: 'pol', x: 320, y: 340, angleDeg: 0 }),
  createAnalyzer({ id: 'ana', x: 640, y: 340, angleDeg: 90 }),
  createDetector({ id: 'det', x: 960, y: 340 }),
];
const res2 = traceBeam(crossedBench);
assert.equal(res2.detectorReadings.has('det'), false, 'Crossed analyzer extinguishes beam');
approx(res2.elementStates.get('ana').outgoing.intensity, 0, 1e-6, 'Zero intensity after crossed analyzer');

// Mirror reflection 90° downward (mirror surface tilted at 45°)
const refDir = reflectDirection(1, 0, 45);
approx(refDir.dx, 0, 1e-6, 'Reflected dx');
approx(refDir.dy, 1, 1e-6, 'Reflected dy');

const mirrorBench = [
  createSource({ id: 'src', x: 120, y: 200, angleDeg: 0, polarizationMode: 'circular', handedness: 'right' }),
  createMirror({ id: 'mir', x: 600, y: 200, benchAngleDeg: 45 }),
  createDetector({ id: 'det', x: 600, y: 540 }),
];
const res3 = traceBeam(mirrorBench);
assert.equal(res3.segments.length, 2);
assert.equal(res3.detectorReadings.has('det'), true, 'Reflected ray reaches bottom detector');
assert.equal(res3.detectorReadings.get('det').state.handedness, 'left', 'Mirror flips circular handedness');

// Unobstructed beam extends cleanly to bench edge
const openBench = [
  createSource({ id: 'src', x: 120, y: 340, angleDeg: 0 }),
];
const res4 = traceBeam(openBench);
assert.equal(res4.segments.length, 1);
approx(res4.segments[0].x2, 1180, 1e-5, 'Beam terminates at maxX bound');

// Mirror loop terminates cleanly via maxSteps
const loopBench = [
  createSource({ id: 'src', x: 300, y: 340, angleDeg: 0 }),
  createMirror({ id: 'm1', x: 500, y: 340, benchAngleDeg: 90 }),
  createMirror({ id: 'm2', x: 200, y: 340, benchAngleDeg: 90 }),
];
const res5 = traceBeam(loopBench, { maxSteps: 6 });
assert.equal(res5.segments.length, 6, 'maxSteps prevents infinite mirror bounce');

console.log('All beam propagation unit checks passed.');
