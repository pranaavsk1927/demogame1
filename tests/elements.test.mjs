import assert from 'node:assert/strict';
import {
  ELEMENT_SPECS,
  createElement,
  createSource,
  createPolarizer,
  createQWP,
  createHWP,
  createFresnelRhomb,
  createCrystal,
  createMirror,
  createAnalyzer,
  createDetector,
  getElementSpec,
  isOpticalModifier,
  setElementAngle,
  rotateElementBy,
  cloneElement,
  hitTestElement,
} from '../js/elements.js';

// All 9 element specs registered
const types = [
  'source',
  'polarizer',
  'qwp',
  'hwp',
  'fresnel-rhomb',
  'crystal',
  'mirror',
  'analyzer',
  'detector',
];
assert.equal(Object.keys(ELEMENT_SPECS).length, types.length);
for (const type of types) {
  assert.equal(getElementSpec(type).type, type);
}
assert.throws(() => getElementSpec('unknown-optic'));

// Convenience factories and defaults
const src = createSource({ x: 100, y: 340, angleDeg: 0 });
assert.equal(src.locked, true);
assert.equal(isOpticalModifier(src.type), false);

const pol = createPolarizer({ x: 260, y: 340, angleDeg: 195 });
assert.equal(pol.angleDeg, 15, 'Polarizer angle wraps mod 180');
assert.equal(isOpticalModifier(pol.type), true);

const qwp = createQWP({ x: 420, y: 340 });
assert.equal(qwp.retardanceDeg, 90);

const hwp = createHWP({ x: 520, y: 340 });
assert.equal(hwp.retardanceDeg, 180);

const rhomb = createFresnelRhomb({ x: 640, y: 340, angleDeg: 45 });
assert.equal(rhomb.retardanceDeg, 90);
assert.equal(rhomb.shortCode, 'FR');

const crystal = createCrystal({ x: 760, y: 340, retardanceDeg: 120 });
assert.equal(crystal.retardanceDeg, 120);
assert.equal(crystal.stressLevel, 0.6);

const mirror = createMirror({ x: 860, y: 340, angleDeg: 225, benchAngleDeg: 45 });
assert.equal(mirror.angleDeg, 225, 'Mirror uses 360° period');
assert.equal(mirror.benchAngleDeg, 45);

const analyzer = createAnalyzer({ x: 960, y: 340, angleDeg: 90 });
assert.equal(analyzer.shortCode, 'ANA');

const det = createDetector({ x: 1080, y: 340, target: { azimuthDeg: 90, ellipticityDeg: 0 } });
assert.equal(det.locked, true);
assert.equal(isOpticalModifier(det.type), false);

// Lock enforcement & rotation snapping
assert.equal(setElementAngle(src, 45), false, 'Locked element rejects rotation');
assert.equal(src.angleDeg, 0);

assert.equal(setElementAngle(pol, 47, { snapStep: 15 }), true);
assert.equal(pol.angleDeg, 45, 'Snaps to nearest 15° detent');
assert.equal(rotateElementBy(pol, -15), true);
assert.equal(pol.angleDeg, 30);

// Cloning produces isolated target copy
const detClone = cloneElement(det);
detClone.target.azimuthDeg = 45;
assert.equal(det.target.azimuthDeg, 90);

// Hit testing
assert.equal(hitTestElement(pol, 260, 340), true);
assert.equal(hitTestElement(pol, 300, 340), true);
assert.equal(hitTestElement(pol, 400, 340), false);

// Generic factory sanity
assert.equal(createElement('qwp', { locked: true }).rotatable, false);

console.log('All optical element unit checks passed.');
