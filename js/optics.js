// Core complex-number, Jones-vector, and Stokes-parameter polarization math.

export const DEG_TO_RAD = Math.PI / 180;
export const RAD_TO_DEG = 180 / Math.PI;
export const EPSILON = 1e-9;

export const degToRad = (deg) => deg * DEG_TO_RAD;
export const radToDeg = (rad) => rad * RAD_TO_DEG;

export function normalizeAngleDeg(deg, period = 180) {
  let a = deg % period;
  if (a < 0) a += period;
  if (Math.abs(a - period) < EPSILON || Math.abs(a) < EPSILON) a = 0;
  return a;
}

export function angularDistanceDeg(a, b, period = 180) {
  const diff = Math.abs(normalizeAngleDeg(a, period) - normalizeAngleDeg(b, period));
  return Math.min(diff, period - diff);
}

// --- Complex number helpers: { re, im } ---

export const complex = (re, im = 0) => ({ re, im });
export const cFromPolar = (mag, phaseRad) => ({
  re: mag * Math.cos(phaseRad),
  im: mag * Math.sin(phaseRad),
});
export const cAdd = (a, b) => ({ re: a.re + b.re, im: a.im + b.im });
export const cSub = (a, b) => ({ re: a.re - b.re, im: a.im - b.im });
export const cMul = (a, b) => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
export const cScale = (a, s) => ({ re: a.re * s, im: a.im * s });
export const cConj = (a) => ({ re: a.re, im: -a.im });
export const cAbsSq = (a) => a.re * a.re + a.im * a.im;
export const cAbs = (a) => Math.hypot(a.re, a.im);
export const cArg = (a) => Math.atan2(a.im, a.re);

// --- Jones vectors: { ex, ey } ---

export function jones(ex, ey) {
  return { ex, ey };
}

export function linearJones(angleDeg, amplitude = 1) {
  const theta = degToRad(angleDeg);
  return jones(
    complex(amplitude * Math.cos(theta), 0),
    complex(amplitude * Math.sin(theta), 0)
  );
}

export function circularJones(handedness = 'right', amplitude = 1) {
  const norm = amplitude / Math.SQRT2;
  const sign = handedness === 'left' ? -1 : 1;
  // Right-circular (RHC): [1, +i] / sqrt(2); Left-circular (LHC): [1, -i] / sqrt(2)
  return jones(complex(norm, 0), complex(0, sign * norm));
}

export function ellipticalJones(azimuthDeg, ellipticityDeg, amplitude = 1) {
  const psi = degToRad(azimuthDeg);
  const chi = degToRad(ellipticityDeg);
  const cosPsi = Math.cos(psi);
  const sinPsi = Math.sin(psi);
  const cosChi = Math.cos(chi);
  const sinChi = Math.sin(chi);

  return jones(
    complex(amplitude * cosPsi * cosChi, -amplitude * sinPsi * sinChi),
    complex(amplitude * sinPsi * cosChi, amplitude * cosPsi * sinChi)
  );
}

export function jonesIntensity(vec) {
  return cAbsSq(vec.ex) + cAbsSq(vec.ey);
}

export function jonesNormalize(vec) {
  const intensity = jonesIntensity(vec);
  if (intensity < EPSILON) {
    return jones(complex(0, 0), complex(0, 0));
  }
  const inv = 1 / Math.sqrt(intensity);
  return jones(cScale(vec.ex, inv), cScale(vec.ey, inv));
}

export function jonesScale(vec, factor) {
  return jones(cScale(vec.ex, factor), cScale(vec.ey, factor));
}

// --- Stokes parameters & derived state ---

export function jonesToStokes(vec) {
  const exSq = cAbsSq(vec.ex);
  const eySq = cAbsSq(vec.ey);
  const cross = cMul(cConj(vec.ex), vec.ey); // Ex* · Ey

  return {
    s0: exSq + eySq,
    s1: exSq - eySq,
    s2: 2 * cross.re,
    s3: 2 * cross.im,
  };
}

export function stokesToIntensity(stokes) {
  return stokes.s0;
}

export function stokesAzimuthDeg(stokes) {
  if (stokes.s0 < EPSILON) return 0;
  const polLinear = Math.hypot(stokes.s1, stokes.s2);
  if (polLinear < EPSILON) return 0; // Pure circular state has undefined azimuth
  const psiRad = 0.5 * Math.atan2(stokes.s2, stokes.s1);
  return normalizeAngleDeg(radToDeg(psiRad), 180);
}

export function stokesEllipticityDeg(stokes) {
  if (stokes.s0 < EPSILON) return 0;
  const ratio = Math.max(-1, Math.min(1, stokes.s3 / stokes.s0));
  return 0.5 * radToDeg(Math.asin(ratio));
}

export function phaseDifferenceDeg(vec) {
  const ax = cAbs(vec.ex);
  const ay = cAbs(vec.ey);
  if (ax < EPSILON || ay < EPSILON) return 0;
  const delta = radToDeg(cArg(vec.ey) - cArg(vec.ex));
  return normalizeAngleDeg(delta, 360);
}

export function classifyHandedness(ellipticityDeg, thresholdDeg = 1.5) {
  if (Math.abs(ellipticityDeg) <= thresholdDeg) return 'linear';
  return ellipticityDeg > 0 ? 'right' : 'left';
}

export function analyzePolarization(vec) {
  const stokes = jonesToStokes(vec);
  const intensity = stokes.s0;
  const azimuthDeg = stokesAzimuthDeg(stokes);
  const ellipticityDeg = stokesEllipticityDeg(stokes);
  const ellipticityRatio = Math.tan(degToRad(Math.abs(ellipticityDeg)));
  const phaseDiffDeg = phaseDifferenceDeg(vec);
  const handedness = classifyHandedness(ellipticityDeg);

  return {
    intensity,
    stokes,
    azimuthDeg,
    ellipticityDeg,
    ellipticityRatio,
    phaseDiffDeg,
    handedness,
  };
}

// Compute normalized similarity [0..1] between two Stokes states (Poincaré dot product).
export function polarizationMatchScore(actualVec, targetVec) {
  const a = jonesToStokes(actualVec);
  const t = jonesToStokes(targetVec);
  if (a.s0 < EPSILON || t.s0 < EPSILON) return 0;

  const dot =
    (a.s1 / a.s0) * (t.s1 / t.s0) +
    (a.s2 / a.s0) * (t.s2 / t.s0) +
    (a.s3 / a.s0) * (t.s3 / t.s0);

  return Math.max(0, Math.min(1, 0.5 * (dot + 1)));
}
