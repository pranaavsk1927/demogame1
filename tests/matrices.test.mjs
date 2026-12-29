import assert from 'node:assert/strict';
import {
  linearJones,
  circularJones,
  jonesIntensity,
  analyzePolarization,
  polarizationMatchScore,
} from '../js/optics.js';
import {
  applyMatrix,
  matMul,
  linearPolarizerMatrix,
  quarterWavePlateMatrix,
  halfWavePlateMatrix,
  fresnelRhombMatrix,
  birefringentCrystalMatrix,
  wavePlateMatrix,
  mirrorMatrix,
  applyElementMatrix,
} from '../js/matrices.js';

const approx = (actual, expected, tol = 1e-6, label = '') => {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${label} expected ${expected}, got ${actual}`
  );
};

// Malus's Law through polarizer -> analyzer
const inputH = linearJones(0);
for (const angle of [0, 30, 45, 60, 90]) {
  const out = applyMatrix(linearPolarizerMatrix(angle), inputH);
  const expected = Math.cos((angle * Math.PI) / 180) ** 2;
  approx(jonesIntensity(out), expected, 1e-6, `Malus at ${angle}deg`);
}

// QWP at 45° converts horizontal linear light into circular light
const qwp45Out = applyMatrix(quarterWavePlateMatrix(45), inputH);
const qwp45State = analyzePolarization(qwp45Out);
approx(qwp45State.intensity, 1, 1e-6, 'QWP45 intensity');
approx(Math.abs(qwp45State.ellipticityDeg), 45, 1e-5, 'QWP45 circular ellipticity');

// QWP at 0° leaves horizontal linear light linear
const qwp0Out = applyMatrix(quarterWavePlateMatrix(0), inputH);
approx(analyzePolarization(qwp0Out).ellipticityDeg, 0, 1e-6, 'QWP0 stays linear');

// Two aligned QWPs equal a half-wave plate (rotates 0° -> 90° when oriented at 45°)
const doubleQwp = matMul(quarterWavePlateMatrix(45), quarterWavePlateMatrix(45));
const hwp45 = halfWavePlateMatrix(45);
approx(
  polarizationMatchScore(applyMatrix(doubleQwp, inputH), applyMatrix(hwp45, inputH)),
  1,
  1e-6,
  'QWP*QWP === HWP'
);

// HWP at 22.5° rotates horizontal (0°) polarization to +45°
const hwpOut = applyMatrix(halfWavePlateMatrix(22.5), inputH);
const hwpState = analyzePolarization(hwpOut);
approx(hwpState.azimuthDeg, 45, 1e-5, 'HWP 22.5 rotates 0->45');
approx(hwpState.ellipticityDeg, 0, 1e-5, 'HWP preserves linearity');

// Fresnel rhomb at 45° converts linear to nearly circular across wavelengths
const rhombOut = applyMatrix(fresnelRhombMatrix(45, 90, 550), inputH);
approx(Math.abs(analyzePolarization(rhombOut).ellipticityDeg), 45, 1e-5, 'Fresnel rhomb 550nm');
const rhombRed = applyMatrix(fresnelRhombMatrix(45, 90, 650), inputH);
assert.ok(Math.abs(analyzePolarization(rhombRed).ellipticityDeg) > 44, 'Rhomb remains achromatic');

// Birefringent crystal with 90° retardance at 45° produces circular light
const crystalOut = applyMatrix(birefringentCrystalMatrix(45, 90, 0), inputH);
approx(Math.abs(analyzePolarization(crystalOut).ellipticityDeg), 45, 1e-5, 'Crystal 90° retardance');

// Crystal optical activity rotates polarization plane
const activeOut = applyMatrix(birefringentCrystalMatrix(0, 0, 30), inputH);
approx(analyzePolarization(activeOut).azimuthDeg, 30, 1e-5, 'Crystal optical activity');

// Mirror preserves intensity and flips circular handedness
const mirrorRHC = applyMatrix(mirrorMatrix(), circularJones('right'));
approx(jonesIntensity(mirrorRHC), 1, 1e-6, 'Mirror preserves intensity');
assert.equal(analyzePolarization(mirrorRHC).handedness, 'left');

// Dispatcher works for element objects
const dispatched = applyElementMatrix({ type: 'qwp', angleDeg: 45 }, inputH);
approx(Math.abs(analyzePolarization(dispatched).ellipticityDeg), 45, 1e-5, 'Dispatcher QWP');
assert.ok(wavePlateMatrix(0, 30), 'wavePlateMatrix returns valid object');

console.log('All Jones matrix unit checks passed.');
