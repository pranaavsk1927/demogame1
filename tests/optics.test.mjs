import assert from 'node:assert/strict';
import {
  complex,
  cAdd,
  cMul,
  cAbs,
  linearJones,
  circularJones,
  ellipticalJones,
  jonesIntensity,
  jonesNormalize,
  jonesToStokes,
  analyzePolarization,
  polarizationMatchScore,
  angularDistanceDeg,
} from '../js/optics.js';

const approx = (actual, expected, tol = 1e-6, label = '') => {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${label} expected ${expected}, got ${actual}`
  );
};

// Complex math checks
const sum = cAdd(complex(2, 3), complex(-1, 5));
approx(sum.re, 1, 1e-9, 'cAdd.re');
approx(sum.im, 8, 1e-9, 'cAdd.im');

const prod = cMul(complex(1, 2), complex(3, -4));
approx(prod.re, 11, 1e-9, 'cMul.re');
approx(prod.im, 2, 1e-9, 'cMul.im');
approx(cAbs(complex(3, 4)), 5, 1e-9, 'cAbs');

// Horizontal linear light (0 deg)
const h = linearJones(0);
const hState = analyzePolarization(h);
approx(hState.intensity, 1, 1e-6, 'H intensity');
approx(hState.stokes.s1, 1, 1e-6, 'H S1');
approx(hState.stokes.s2, 0, 1e-6, 'H S2');
approx(hState.stokes.s3, 0, 1e-6, 'H S3');
approx(hState.azimuthDeg, 0, 1e-6, 'H azimuth');
approx(hState.ellipticityDeg, 0, 1e-6, 'H ellipticity');
assert.equal(hState.handedness, 'linear');

// +45 deg diagonal linear light
const d45 = analyzePolarization(linearJones(45));
approx(d45.stokes.s2, 1, 1e-6, 'D45 S2');
approx(d45.azimuthDeg, 45, 1e-6, 'D45 azimuth');

// Right & left circular polarization
const rhc = circularJones('right');
const rhcState = analyzePolarization(rhc);
approx(rhcState.stokes.s3, 1, 1e-6, 'RHC S3');
approx(rhcState.ellipticityDeg, 45, 1e-6, 'RHC ellipticity');
assert.equal(rhcState.handedness, 'right');

const lhc = circularJones('left');
const lhcState = analyzePolarization(lhc);
approx(lhcState.stokes.s3, -1, 1e-6, 'LHC S3');
approx(lhcState.ellipticityDeg, -45, 1e-6, 'LHC ellipticity');
assert.equal(lhcState.handedness, 'left');

// Elliptical state round-trip
const ell = ellipticalJones(30, 20, 2);
const ellNorm = jonesNormalize(ell);
approx(jonesIntensity(ell), 4, 1e-6, 'elliptical intensity');
approx(jonesIntensity(ellNorm), 1, 1e-6, 'normalized intensity');
const ellState = analyzePolarization(ellNorm);
approx(ellState.azimuthDeg, 30, 1e-5, 'elliptical azimuth');
approx(ellState.ellipticityDeg, 20, 1e-5, 'elliptical ellipticity');

// Match scores & angle distance
approx(polarizationMatchScore(linearJones(0), linearJones(0)), 1, 1e-6, 'same state');
approx(polarizationMatchScore(linearJones(0), linearJones(90)), 0, 1e-6, 'orthogonal state');
approx(polarizationMatchScore(rhc, lhc), 0, 1e-6, 'RHC vs LHC');
approx(polarizationMatchScore(linearJones(0), rhc), 0.5, 1e-6, 'linear vs circular');
approx(angularDistanceDeg(5, 175, 180), 10, 1e-6, 'wrap-around angle');

console.log('All optics unit checks passed.');
