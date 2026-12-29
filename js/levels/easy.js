import {
  createSource,
  createPolarizer,
  createHWP,
  createAnalyzer,
  createDetector,
} from '../elements.js';

const CY = 340;

export const EASY_LEVEL = Object.freeze({
  id: 'easy',
  order: 1,
  name: 'Linear Alignment',
  difficulty: 'Easy',
  accentColor: '#34d399',
  parMoves: 3,
  minScore: 0.94,
  minIntensity: 0.85,
  brief: 'Rotate the Half-Wave Plate (λ/2) to align the beam with the 60° Analyzer and reach maximum intensity.',
  hint: 'A half-wave plate rotates linear polarization by 2× its fast-axis angle. Try 30°!',
  target: {
    intensity: 1,
    azimuthDeg: 60,
    ellipticityDeg: 0,
  },
  solution: {
    hwp: 30,
  },
  createElements() {
    return [
      createSource({ id: 'src', x: 130, y: CY, angleDeg: 0, beamAngleDeg: 0, intensity: 1 }),
      createPolarizer({ id: 'pol', x: 320, y: CY, angleDeg: 0, locked: true }),
      createHWP({ id: 'hwp', x: 560, y: CY, angleDeg: 0, locked: false }),
      createAnalyzer({ id: 'ana', x: 820, y: CY, angleDeg: 60, locked: true }),
      createDetector({
        id: 'det',
        x: 1030,
        y: CY,
        target: { ...this.target },
      }),
    ];
  },
});
