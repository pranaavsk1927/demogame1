// Animated polarized beam renderer with intensity glow, E-field wave, and handedness tint.

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpRgb(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}

const COLOR_LINEAR = [77, 226, 255];      // Cyan
const COLOR_RIGHT_CIRC = [184, 120, 255]; // Violet (right-handed)
const COLOR_LEFT_CIRC = [52, 211, 153];   // Emerald-teal (left-handed)

export function getBeamRgb(state) {
  if (!state) return COLOR_LINEAR;
  const circMix = Math.min(1, Math.abs(state.ellipticityDeg ?? 0) / 45);
  const target = (state.ellipticityDeg ?? 0) >= 0 ? COLOR_RIGHT_CIRC : COLOR_LEFT_CIRC;
  return lerpRgb(COLOR_LINEAR, target, circMix * 0.9);
}

export function getBeamColor(state, alpha = 1) {
  const [r, g, b] = getBeamRgb(state);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function renderBeamSegments(ctx, segments, timeSec = 0) {
  if (!segments || segments.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const seg of segments) {
    const intensity = Math.max(0, Math.min(1, seg.state?.intensity ?? 0));
    if (intensity <= 0.002) continue;

    const power = Math.sqrt(intensity);
    const dx = seg.x2 - seg.x1;
    const dy = seg.y2 - seg.y1;
    const length = Math.hypot(dx, dy);
    if (length < 1) continue;

    const ux = dx / length;
    const uy = dy / length;
    const nx = -uy;
    const ny = ux;

    const [r, g, b] = getBeamRgb(seg.state);
    const coreColor = `rgba(${Math.min(255, r + 90)}, ${Math.min(255, g + 90)}, ${Math.min(255, b + 90)}, ${0.95 * power})`;
    const midColor = `rgba(${r}, ${g}, ${b}, ${0.52 * power})`;
    const outerColor = `rgba(${r}, ${g}, ${b}, ${0.2 * power})`;

    // Additive layered laser glow
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    ctx.strokeStyle = outerColor;
    ctx.lineWidth = 22 * power + 4;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();

    ctx.strokeStyle = midColor;
    ctx.lineWidth = 8 * power + 2;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();

    // Animated E-field transverse oscillation envelope
    const azimuthRad = ((seg.state?.azimuthDeg ?? 0) * Math.PI) / 180;
    const ellipticityRad = ((seg.state?.ellipticityDeg ?? 0) * Math.PI) / 180;
    const primaryAmp = (12 + 10 * Math.abs(Math.cos(azimuthRad))) * power * Math.max(0.35, Math.abs(Math.cos(ellipticityRad)));
    const secondaryAmp = 14 * power * Math.abs(Math.sin(ellipticityRad));
    const waveFreq = 0.09; // radians per world px
    const waveSpeed = 7.5; // radians per sec
    const step = 6;
    const handedSign = (seg.state?.ellipticityDeg ?? 0) >= 0 ? 1 : -1;

    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${0.65 * power})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let s = 0; s <= length; s += step) {
      const env = Math.sin(Math.min(1, s / 28) * Math.PI * 0.5) * Math.sin(Math.min(1, (length - s) / 28) * Math.PI * 0.5);
      const disp = Math.sin(s * waveFreq - timeSec * waveSpeed) * primaryAmp * env;
      const px = seg.x1 + ux * s + nx * disp;
      const py = seg.y1 + uy * s + ny * disp;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Orthogonal phase-shifted wave component for circular/elliptical polarization
    if (secondaryAmp > 1.2) {
      ctx.save();
      ctx.strokeStyle = `rgba(${Math.min(255, r + 55)}, ${Math.min(255, g + 55)}, ${Math.min(255, b + 55)}, ${0.42 * power})`;
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      for (let s = 0; s <= length; s += step) {
        const env = Math.sin(Math.min(1, s / 28) * Math.PI * 0.5) * Math.sin(Math.min(1, (length - s) / 28) * Math.PI * 0.5);
        const disp = Math.cos(s * waveFreq - timeSec * waveSpeed) * secondaryAmp * handedSign * env;
        const px = seg.x1 + ux * s + nx * disp;
        const py = seg.y1 + uy * s + ny * disp;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Crisp central core
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 2.6 * power + 0.8;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();

    // Travelling photon pulse highlights showing beam direction
    const spacing = 110;
    const travel = (timeSec * 165) % spacing;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.75 * power})`;
    for (let s = travel; s < length; s += spacing) {
      const px = seg.x1 + ux * s;
      const py = seg.y1 + uy * s;
      ctx.beginPath();
      ctx.arc(px, py, 2.2 * power + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  ctx.restore();
}
