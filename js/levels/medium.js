import {
  createSource,
  createPolarizer,
  createFresnelRhomb,
  createCrystal,
  createDetector,
} from '../elements.js';

const CY = 340;

export const MEDIUM_LEVEL = Object.freeze({
  id: 'medium',
  order: 2,
  name: 'Fresnel Phase Shift',
  difficulty: 'Medium',
  accentColor: '#a78bfa',
  parMoves: 5,
  minScore: 0.96,
  minIntensity: 0.9,
  brief: 'Align the Fresnel Rhomb (FR) and stressed Birefringent Crystal (CRY) to match the target elliptical state (θ=75°, χ=−15°).',
  hint: 'Set the Fresnel Rhomb to 45° to create circular light, then rotate the Crystal to 30° to shape the target ellipse.',
  target: {
    intensity: 1,
    azimuthDeg: 75,
    ellipticityDeg: -15,
  },
  solution: {
    rhomb: 45,
    crystal: 30,
  },
  createElements() {
    return [
      createSource({ id: 'src', x: 130, y: CY, angleDeg: 0, beamAngleDeg: 0, intensity: 1 }),
      createPolarizer({ id: 'pol', x: 310, y: CY, angleDeg: 0, locked: true }),
      createFresnelRhomb({ id: 'rhomb', x: 540, y: CY, angleDeg: 10, locked: false }),
      createCrystal({
        id: 'crystal',
        x: 780,
        y: CY,
        angleDeg: 85,
        retardanceDeg: 60,
        stressLevel: 0.72,
        locked: false,
      }),
      createDetector({
        id: 'det',
        x: 1030,
        y: CY,
        target: { ...this.target },
      }),
    ];
  },
});
