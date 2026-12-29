import { normalizeAngleDeg } from './optics.js';

export const ELEMENT_SPECS = Object.freeze({
  source: {
    type: 'source',
    label: 'Laser Source',
    shortCode: 'SRC',
    color: '#4de2ff',
    radius: 44,
    anglePeriod: 180,
    rotatable: false,
    defaultRetardanceDeg: 0,
    description: 'Emits coherent polarized light along the optical bench axis.',
  },
  polarizer: {
    type: 'polarizer',
    label: 'Linear Polarizer',
    shortCode: 'POL',
    color: '#38bdf8',
    radius: 46,
    anglePeriod: 180,
    rotatable: true,
    defaultRetardanceDeg: 0,
    description: 'Transmits the field component aligned with its pass axis (Malus’s law).',
  },
  qwp: {
    type: 'qwp',
    label: 'Quarter-Wave Plate',
    shortCode: 'λ/4',
    color: '#a78bfa',
    radius: 46,
    anglePeriod: 180,
    rotatable: true,
    defaultRetardanceDeg: 90,
    description: 'Introduces 90° phase retardance; converts linear ↔ circular light at ±45°.',
  },
  hwp: {
    type: 'hwp',
    label: 'Half-Wave Plate',
    shortCode: 'λ/2',
    color: '#c084fc',
    radius: 46,
    anglePeriod: 180,
    rotatable: true,
    defaultRetardanceDeg: 180,
    description: 'Introduces 180° phase retardance; reflects linear polarization across its fast axis.',
  },
  'fresnel-rhomb': {
    type: 'fresnel-rhomb',
    label: 'Fresnel Rhomb',
    shortCode: 'FR',
    color: '#2dd4bf',
    radius: 50,
    anglePeriod: 180,
    rotatable: true,
    defaultRetardanceDeg: 90,
    description: 'Achromatic prism using two total internal reflections for ~90° phase shift.',
  },
  crystal: {
    type: 'crystal',
    label: 'Birefringent Crystal',
    shortCode: 'CRY',
    color: '#f472b6',
    radius: 50,
    anglePeriod: 180,
    rotatable: true,
    defaultRetardanceDeg: 60,
    description: 'Stressed specimen with directional retardance producing interference colors.',
  },
  mirror: {
    type: 'mirror',
    label: 'Precision Mirror',
    shortCode: 'MIR',
    color: '#cbd5e1',
    radius: 46,
    anglePeriod: 360,
    rotatable: true,
    defaultRetardanceDeg: 0,
    description: 'Redirects the beam by reflection while applying a π phase flip to p-polarization.',
  },
  analyzer: {
    type: 'analyzer',
    label: 'Analyzer',
    shortCode: 'ANA',
    color: '#fbbf24',
    radius: 46,
    anglePeriod: 180,
    rotatable: true,
    defaultRetardanceDeg: 0,
    description: 'Second linear polarizer revealing phase retardation and stress extinction.',
  },
  detector: {
    type: 'detector',
    label: 'Target Detector',
    shortCode: 'DET',
    color: '#34d399',
    radius: 48,
    anglePeriod: 180,
    rotatable: false,
    defaultRetardanceDeg: 0,
    description: 'Measures incoming intensity, azimuth, ellipticity, and target match score.',
  },
});

let nextElementSeq = 1;

export function getElementSpec(type) {
  const spec = ELEMENT_SPECS[type];
  if (!spec) {
    throw new Error(`Unknown optical element type: "${type}"`);
  }
  return spec;
}

export function isOpticalModifier(type) {
  return type !== 'source' && type !== 'detector';
}

export function createElement(type, options = {}) {
  const spec = getElementSpec(type);
  const locked = Boolean(options.locked ?? !spec.rotatable);
  const angleDeg = normalizeAngleDeg(options.angleDeg ?? 0, spec.anglePeriod);

  return {
    id: options.id ?? `${type}-${nextElementSeq++}`,
    type: spec.type,
    x: options.x ?? 0,
    y: options.y ?? 0,
    angleDeg,
    // Physical mirror/bench mounting tilt in world degrees (e.g. 45° for a 90° bounce).
    benchAngleDeg: options.benchAngleDeg ?? 0,
    radius: options.radius ?? spec.radius,
    locked,
    rotatable: options.rotatable ?? !locked,
    retardanceDeg: options.retardanceDeg ?? spec.defaultRetardanceDeg,
    opticalActivityDeg: options.opticalActivityDeg ?? 0,
    wavelengthNm: options.wavelengthNm ?? 550,
    beamAngleDeg: options.beamAngleDeg ?? 0,
    intensity: options.intensity ?? 1,
    polarizationMode: options.polarizationMode ?? 'linear',
    handedness: options.handedness ?? 'right',
    ellipticityDeg: options.ellipticityDeg ?? 0,
    stressLevel: options.stressLevel ?? (type === 'crystal' ? 0.6 : 0),
    label: options.label ?? spec.label,
    shortCode: options.shortCode ?? spec.shortCode,
    color: options.color ?? spec.color,
    description: options.description ?? spec.description,
    target: options.target ? { ...options.target } : null,
    // Interactive UI flags
    hovered: false,
    selected: false,
  };
}

export function setElementAngle(element, angleDeg, options = {}) {
  const { respectLock = true, snapStep = 0 } = options;
  if (respectLock && (element.locked || !element.rotatable)) {
    return false;
  }

  const spec = getElementSpec(element.type);
  let targetAngle = angleDeg;
  if (snapStep > 0) {
    targetAngle = Math.round(targetAngle / snapStep) * snapStep;
  }

  const normalized = normalizeAngleDeg(targetAngle, spec.anglePeriod);
  const changed = Math.abs(normalized - element.angleDeg) > 1e-6;
  element.angleDeg = normalized;
  return changed;
}

export function rotateElementBy(element, deltaDeg, options = {}) {
  return setElementAngle(element, element.angleDeg + deltaDeg, options);
}

export function cloneElement(element) {
  return {
    ...element,
    target: element.target ? { ...element.target } : null,
  };
}

export function hitTestElement(element, worldX, worldY, padding = 6) {
  const dx = worldX - element.x;
  const dy = worldY - element.y;
  const r = element.radius + padding;
  return dx * dx + dy * dy <= r * r;
}

// Convenience typed factories
export const createSource = (opts = {}) => createElement('source', { locked: true, ...opts });
export const createPolarizer = (opts = {}) => createElement('polarizer', opts);
export const createQWP = (opts = {}) => createElement('qwp', opts);
export const createHWP = (opts = {}) => createElement('hwp', opts);
export const createFresnelRhomb = (opts = {}) => createElement('fresnel-rhomb', opts);
export const createCrystal = (opts = {}) => createElement('crystal', opts);
export const createMirror = (opts = {}) => createElement('mirror', opts);
export const createAnalyzer = (opts = {}) => createElement('analyzer', opts);
export const createDetector = (opts = {}) => createElement('detector', { locked: true, ...opts });
