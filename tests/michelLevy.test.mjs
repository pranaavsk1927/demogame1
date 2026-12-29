import assert from 'node:assert/strict';
import {
  retardanceToNm,
  getInterferenceOrder,
  michelLevyRgb,
  michelLevyColor,
  sampleStressColor,
} from '../js/michelLevy.js';

// Zero OPD produces extinction (black)
const dark = michelLevyRgb(0);
assert.deepEqual(dark, [0, 0, 0], 'Zero retardance is extinguished');

// Retardance to nm conversion
assert.equal(retardanceToNm(180, 550), 275);
assert.equal(retardanceToNm(360, 550), 550);

// 1st-order white (~260 nm) is bright across all RGB channels
const white1 = michelLevyRgb(260);
assert.ok(white1[0] > 180 && white1[1] > 180 && white1[2] > 180, `Expected bright white, got ${white1}`);

// Sensitive tint around 550 nm suppresses green relative to red/blue (magenta/violet)
const tint550 = michelLevyRgb(550);
assert.ok(tint550[0] > tint550[1] && tint550[2] > tint550[1], `Expected magenta tint at 550nm, got ${tint550}`);

// Channel bounds hold across high orders
for (let nm = 0; nm <= 2200; nm += 137) {
  const [r, g, b] = michelLevyRgb(nm);
  assert.ok(r >= 0 && r <= 255 && g >= 0 && g <= 255 && b >= 0 && b <= 255);
}

// Interference order helper
assert.equal(getInterferenceOrder(0), 0);
assert.equal(getInterferenceOrder(250), 1);
assert.equal(getInterferenceOrder(600), 2);
assert.equal(getInterferenceOrder(1200), 3);

// CSS rgba string helpers
assert.match(michelLevyColor(400, 0.8), /^rgba\(\d+, \d+, \d+, 0\.8\)$/);
assert.match(sampleStressColor(0.5, 200, 0.7, 0.9), /^rgba\(\d+, \d+, \d+, 0\.9\)$/);

console.log('All Michel-Levy interference color checks passed.');
