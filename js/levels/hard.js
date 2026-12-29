import {
  createSource,
  createPolarizer,
  createHWP,
  createMirror,
  createFresnelRhomb,
  createCrystal,
  createAnalyzer,
  createDetector,
} from '../elements.js';

export const HARD_LEVEL = Object.freeze({
  id: 'hard',
  order: 3,
  name: 'Folded Polariscope',
  difficulty: 'Hard',
  accentColor: '#f472b6',
  parMoves: 8,
  minScore: 0.985,
  minIntensity: 0.95,
  brief: 'Route and transform the folded Z-bench beam through HWP, Fresnel Rhomb, Crystal, and Analyzer to hit 60° linear at 95%+ intensity.',
  hint: 'Try λ/2 at 15°, Fresnel Rhomb at 15° (circular through both mirrors), Crystal at 105° (60° linear), and Analyzer at 60°.',
  target: {
    intensity: 1,
    azimuthDeg: 60,
    ellipticityDeg: 0,
  },
  solution: {
    hwp: 15,
    rhomb: 15,
    crystal: 105,
    ana: 60,
  },
  createElements() {
    return [
      // Top horizontal leg
      createSource({ id: 'src', x: 115, y: 185, angleDeg: 0, beamAngleDeg: 0, intensity: 1 }),
      createPolarizer({ id: 'pol', x: 265, y: 185, angleDeg: 0, locked: true }),
      createHWP({ id: 'hwp', x: 455, y: 185, angleDeg: 5, locked: false }),
      createMirror({ id: 'mir1', x: 660, y: 185, benchAngleDeg: 45, locked: true }),
      // Vertical leg
      createFresnelRhomb({ id: 'rhomb', x: 660, y: 350, angleDeg: 50, locked: false }),
      createMirror({ id: 'mir2', x: 660, y: 515, benchAngleDeg: 45, locked: true }),
      // Bottom horizontal leg
      createCrystal({
        id: 'crystal',
        x: 810,
        y: 515,
        angleDeg: 25,
        retardanceDeg: 90,
        stressLevel: 0.9,
        locked: false,
      }),
      createAnalyzer({ id: 'ana', x: 950, y: 515, angleDeg: 150, locked: false }),
      createDetector({
        id: 'det',
        x: 1085,
        y: 515,
        target: { ...this.target },
      }),
    ];
  },
});
