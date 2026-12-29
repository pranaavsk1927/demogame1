import {
  complex,
  cFromPolar,
  cAdd,
  cMul,
  degToRad,
  jones,
} from './optics.js';

// 2x2 complex matrix represented as { a, b, c, d } for [[a, b], [c, d]].
export const mat2 = (a, b, c, d) => ({ a, b, c, d });

export const identityMatrix = () =>
  mat2(complex(1, 0), complex(0, 0), complex(0, 0), complex(1, 0));

export function matMul(m1, m2) {
  return mat2(
    cAdd(cMul(m1.a, m2.a), cMul(m1.b, m2.c)),
    cAdd(cMul(m1.a, m2.b), cMul(m1.b, m2.d)),
    cAdd(cMul(m1.c, m2.a), cMul(m1.d, m2.c)),
    cAdd(cMul(m1.c, m2.b), cMul(m1.d, m2.d))
  );
}

export function applyMatrix(mat, vec) {
  return jones(
    cAdd(cMul(mat.a, vec.ex), cMul(mat.b, vec.ey)),
    cAdd(cMul(mat.c, vec.ex), cMul(mat.d, vec.ey))
  );
}

// Coordinate rotation into an element's local frame (by +theta).
export function rotationMatrix(angleDeg) {
  const rad = degToRad(angleDeg);
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return mat2(complex(c, 0), complex(s, 0), complex(-s, 0), complex(c, 0));
}

// Rotate an element's local Jones matrix so its axis aligns with angleDeg: R(-θ) * M * R(θ).
export function rotateMatrix(localMat, angleDeg) {
  const rFwd = rotationMatrix(angleDeg);
  const rInv = rotationMatrix(-angleDeg);
  return matMul(rInv, matMul(localMat, rFwd));
}

export function linearPolarizerMatrix(angleDeg = 0) {
  const theta = degToRad(angleDeg);
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return mat2(
    complex(c * c, 0),
    complex(c * s, 0),
    complex(c * s, 0),
    complex(s * s, 0)
  );
}

// General linear retarder with slow axis lagging fast axis by retardanceDeg.
export function wavePlateMatrix(retardanceDeg = 90, fastAxisDeg = 0) {
  const delta = degToRad(retardanceDeg);
  const local = mat2(
    complex(1, 0),
    complex(0, 0),
    complex(0, 0),
    cFromPolar(1, delta)
  );
  return rotateMatrix(local, fastAxisDeg);
}

export function quarterWavePlateMatrix(fastAxisDeg = 0) {
  return wavePlateMatrix(90, fastAxisDeg);
}

export function halfWavePlateMatrix(fastAxisDeg = 0) {
  return wavePlateMatrix(180, fastAxisDeg);
}

// Fresnel rhomb: achieves ~90° retardance via two total internal reflections (achromatic).
// Optional wavelengthNm slightly shifts effective retardance for subtle color realism.
export function fresnelRhombMatrix(orientationDeg = 0, retardanceDeg = 90, wavelengthNm = 550) {
  const dispersionDeg = (wavelengthNm - 550) * -0.008;
  return wavePlateMatrix(retardanceDeg + dispersionDeg, orientationDeg);
}

// Birefringent crystal: stress-induced linear retardance + optional optical activity rotation.
export function birefringentCrystalMatrix(
  fastAxisDeg = 0,
  retardanceDeg = 60,
  opticalActivityDeg = 0
) {
  const retarder = wavePlateMatrix(retardanceDeg, fastAxisDeg);
  if (Math.abs(opticalActivityDeg) < 1e-9) return retarder;
  const rotator = rotationMatrix(-opticalActivityDeg);
  return matMul(rotator, retarder);
}

// Ideal mirror flip in lab frame (s preserved, p phase-shifted by π).
export function mirrorMatrix() {
  return mat2(complex(1, 0), complex(0, 0), complex(0, 0), complex(-1, 0));
}

export function getElementMatrix(element, wavelengthNm = 550) {
  const angle = element.angleDeg ?? 0;
  switch (element.type) {
    case 'polarizer':
    case 'analyzer':
      return linearPolarizerMatrix(angle);
    case 'qwp':
      return quarterWavePlateMatrix(angle);
    case 'hwp':
      return halfWavePlateMatrix(angle);
    case 'fresnel-rhomb':
      return fresnelRhombMatrix(angle, element.retardanceDeg ?? 90, wavelengthNm);
    case 'crystal':
      return birefringentCrystalMatrix(
        angle,
        element.retardanceDeg ?? 60,
        element.opticalActivityDeg ?? 0
      );
    case 'mirror':
      return mirrorMatrix();
    default:
      return identityMatrix();
  }
}

export function applyElementMatrix(element, inputJones, wavelengthNm = 550) {
  return applyMatrix(getElementMatrix(element, wavelengthNm), inputJones);
}
