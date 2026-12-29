// Physically inspired Michel-Levy birefringence interference color mapper.
// Uses multi-band spectral integration of I(lambda) = sin^2(pi * Gamma / lambda).

const SPECTRAL_SAMPLES = Object.freeze([
  // [wavelengthNm, rWeight, gWeight, bWeight]
  [430, 0.24, 0.02, 0.72],
  [460, 0.04, 0.16, 0.88],
  [495, 0.0, 0.62, 0.62],
  [532, 0.18, 0.92, 0.14],
  [565, 0.68, 0.84, 0.02],
  [598, 0.94, 0.44, 0.0],
  [635, 0.86, 0.08, 0.02],
]);

const NORM_R = SPECTRAL_SAMPLES.reduce((s, [, r]) => s + r, 0);
const NORM_G = SPECTRAL_SAMPLES.reduce((s, [, , g]) => s + g, 0);
const NORM_B = SPECTRAL_SAMPLES.reduce((s, [, , , b]) => s + b, 0);

function clampByte(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

export function retardanceToNm(retardanceDeg, referenceWavelengthNm = 550) {
  return Math.max(0, (Math.abs(retardanceDeg) / 360) * referenceWavelengthNm);
}

export function getInterferenceOrder(opdNm, referenceWavelengthNm = 550) {
  if (opdNm <= 1) return 0;
  return Math.floor(opdNm / referenceWavelengthNm) + 1;
}

export function michelLevyRgb(opdNm, brightness = 1) {
  const gammaNm = Math.max(0, opdNm);
  let rAcc = 0;
  let gAcc = 0;
  let bAcc = 0;

  for (const [lambdaNm, wr, wg, wb] of SPECTRAL_SAMPLES) {
    const phase = (Math.PI * gammaNm) / lambdaNm;
    const t = Math.sin(phase) ** 2;
    rAcc += t * wr;
    gAcc += t * wg;
    bAcc += t * wb;
  }

  // Normalize and apply gentle display gamma so higher orders read vibrantly.
  const gain = Math.max(0, brightness);
  const r = Math.pow(Math.min(1, rAcc / NORM_R), 0.72) * 255 * gain;
  const g = Math.pow(Math.min(1, gAcc / NORM_G), 0.72) * 255 * gain;
  const b = Math.pow(Math.min(1, bAcc / NORM_B), 0.72) * 255 * gain;

  return [clampByte(r), clampByte(g), clampByte(b)];
}

export function michelLevyColor(opdNm, alpha = 1, brightness = 1) {
  const [r, g, b] = michelLevyRgb(opdNm, brightness);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function sampleStressColor(normDist, baseOpdNm, stressLevel = 0.6, alpha = 0.85) {
  const safeDist = Math.max(0, Math.min(1.5, normDist));
  const localOpd = baseOpdNm + safeDist * stressLevel * 680;
  return michelLevyColor(localOpd, alpha, 1.05);
}
