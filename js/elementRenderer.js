import { getBeamColor } from './beamRenderer.js';
import { retardanceToNm, michelLevyColor, sampleStressColor } from './michelLevy.js';

function drawMountRing(ctx, el, timeSec) {
  const r = el.radius;
  const active = el.hovered || el.selected;

  // Hover/selection halo
  if (active) {
    const pulse = 0.85 + 0.15 * Math.sin(timeSec * 5);
    ctx.save();
    ctx.strokeStyle = el.selected
      ? `rgba(77, 226, 255, ${0.85 * pulse})`
      : 'rgba(180, 220, 255, 0.48)';
    ctx.lineWidth = el.selected ? 3 : 2;
    ctx.setLineDash(el.selected ? [] : [6, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Drop shadow disc
  ctx.fillStyle = 'rgba(2, 5, 12, 0.55)';
  ctx.beginPath();
  ctx.arc(0, 4, r + 2, 0, Math.PI * 2);
  ctx.fill();

  // Outer machined mount ring
  const ringGrad = ctx.createLinearGradient(-r, -r, r, r);
  ringGrad.addColorStop(0, '#24344d');
  ringGrad.addColorStop(0.5, '#131d2d');
  ringGrad.addColorStop(1, '#1d2b40');
  ctx.fillStyle = ringGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = active ? el.color : 'rgba(148, 185, 230, 0.35)';
  ctx.lineWidth = active ? 2.2 : 1.5;
  ctx.stroke();

  // Degree dial ticks (every 30°, major every 90°)
  if (el.type !== 'source' && el.type !== 'detector') {
    ctx.strokeStyle = 'rgba(180, 210, 250, 0.28)';
    for (let deg = 0; deg < 360; deg += 30) {
      const rad = (deg * Math.PI) / 180;
      const inner = deg % 90 === 0 ? r - 8 : r - 5;
      ctx.lineWidth = deg % 90 === 0 ? 1.4 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
      ctx.lineTo(Math.cos(rad) * (r - 1.5), Math.sin(rad) * (r - 1.5));
      ctx.stroke();
    }
  }
}

function drawAxisIndicator(ctx, r, angleDeg, color, dashed = false) {
  ctx.save();
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  if (dashed) ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(-r + 10, 0);
  ctx.lineTo(r - 10, 0);
  ctx.stroke();

  // Rotation knob dot on the axis tip
  ctx.setLineDash([]);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(r - 10, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSource(ctx, el, state) {
  const beamColor = getBeamColor(state?.outgoing, 0.95);
  ctx.save();
  ctx.rotate((el.beamAngleDeg * Math.PI) / 180);

  // Laser emitter barrel
  const barrelGrad = ctx.createLinearGradient(0, -18, 0, 18);
  barrelGrad.addColorStop(0, '#334866');
  barrelGrad.addColorStop(0.5, '#19263a');
  barrelGrad.addColorStop(1, '#0e1624');
  ctx.fillStyle = barrelGrad;
  ctx.strokeStyle = 'rgba(125, 196, 255, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-34, -18, 60, 36, 8);
  ctx.fill();
  ctx.stroke();

  // Front aperture collimator lens
  ctx.fillStyle = beamColor;
  ctx.shadowColor = beamColor;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.roundRect(22, -11, 8, 22, 4);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Power LED
  ctx.fillStyle = '#34d399';
  ctx.beginPath();
  ctx.arc(-18, -7, 3, 0, Math.PI * 2);
  ctx.fill();

  // Polarizer emission tick
  ctx.strokeStyle = 'rgba(232, 241, 255, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-2, -10);
  ctx.lineTo(-2, 10);
  ctx.stroke();

  ctx.restore();
}

function drawPolarizer(ctx, el) {
  const innerR = el.radius - 10;
  ctx.save();
  ctx.rotate((el.angleDeg * Math.PI) / 180);

  // Optical glass disc
  ctx.fillStyle = el.type === 'analyzer'
    ? 'rgba(251, 191, 36, 0.12)'
    : 'rgba(56, 189, 248, 0.12)';
  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, Math.PI * 2);
  ctx.fill();

  // Parallel polarizer grid lines
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, innerR - 1, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = el.type === 'analyzer'
    ? 'rgba(251, 191, 36, 0.35)'
    : 'rgba(125, 211, 252, 0.35)';
  ctx.lineWidth = 1.1;
  for (let y = -innerR; y <= innerR; y += 7) {
    ctx.beginPath();
    ctx.moveTo(-innerR, y);
    ctx.lineTo(innerR, y);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
  drawAxisIndicator(ctx, el.radius, el.angleDeg, el.color);
}

function drawWavePlate(ctx, el) {
  const innerR = el.radius - 10;
  ctx.save();
  ctx.rotate((el.angleDeg * Math.PI) / 180);

  // Birefringent glass slab glow
  const grad = ctx.createLinearGradient(-innerR, -innerR, innerR, innerR);
  grad.addColorStop(0, el.type === 'qwp' ? 'rgba(167, 139, 250, 0.28)' : 'rgba(192, 132, 252, 0.3)');
  grad.addColorStop(1, 'rgba(77, 226, 255, 0.08)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, Math.PI * 2);
  ctx.fill();

  // Plate bar inside lens
  ctx.fillStyle = 'rgba(220, 200, 255, 0.16)';
  ctx.strokeStyle = el.color;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-innerR + 4, -9, (innerR - 4) * 2, 18, 5);
  ctx.fill();
  ctx.stroke();

  // Double notch for λ/2, single notch for λ/4
  ctx.strokeStyle = '#f5f3ff';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  if (el.type === 'hwp') {
    ctx.moveTo(-5, -12);
    ctx.lineTo(-5, 12);
    ctx.moveTo(5, -12);
    ctx.lineTo(5, 12);
  } else {
    ctx.moveTo(0, -12);
    ctx.lineTo(0, 12);
  }
  ctx.stroke();

  ctx.restore();
  drawAxisIndicator(ctx, el.radius, el.angleDeg, el.color, true);
}

function drawFresnelRhomb(ctx, el) {
  ctx.save();
  ctx.rotate((el.angleDeg * Math.PI) / 180);

  // Translucent parallelogram glass prism
  const w = 28;
  const h = 19;
  const skew = 11;
  ctx.beginPath();
  ctx.moveTo(-w + skew, -h);
  ctx.lineTo(w + skew, -h);
  ctx.lineTo(w - skew, h);
  ctx.lineTo(-w - skew, h);
  ctx.closePath();

  const glassGrad = ctx.createLinearGradient(-w, -h, w, h);
  glassGrad.addColorStop(0, 'rgba(45, 212, 191, 0.36)');
  glassGrad.addColorStop(0.5, 'rgba(125, 240, 226, 0.14)');
  glassGrad.addColorStop(1, 'rgba(20, 184, 166, 0.34)');
  ctx.fillStyle = glassGrad;
  ctx.fill();
  ctx.strokeStyle = '#5eead4';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Double total internal reflection zig-zag ray inside rhomb
  ctx.strokeStyle = 'rgba(230, 255, 250, 0.78)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-w - 2, 4);
  ctx.lineTo(-8, -h + 3);
  ctx.lineTo(10, h - 3);
  ctx.lineTo(w + 2, -4);
  ctx.stroke();

  ctx.restore();
}

function drawCrystal(ctx, el, state, timeSec) {
  const r = el.radius - 11;
  const incomingPower = state?.incoming ? Math.sqrt(Math.max(0, state.incoming.intensity)) : 0.35;
  const baseOpd = retardanceToNm(el.retardanceDeg ?? 60, el.wavelengthNm ?? 550);
  const stress = el.stressLevel ?? 0.65;
  const phaseDrift = 0.08 * Math.sin(timeSec * 2.2) * stress;

  ctx.save();
  ctx.rotate((el.angleDeg * Math.PI) / 180);

  // Hexagonal crystal facet path
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  // Base Michel-Levy fill
  const baseGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, r);
  baseGrad.addColorStop(0, michelLevyColor(baseOpd + 160, 0.85 * Math.max(0.4, incomingPower)));
  baseGrad.addColorStop(0.55, sampleStressColor(0.45 + phaseDrift, baseOpd, stress, 0.65 * Math.max(0.35, incomingPower)));
  baseGrad.addColorStop(1, sampleStressColor(1.0 + phaseDrift, baseOpd, stress, 0.45 * Math.max(0.3, incomingPower)));
  ctx.fillStyle = baseGrad;
  ctx.fill();

  // Clipped photoelastic isochromatic stress fringes from two internal stress foci
  ctx.save();
  ctx.clip();
  const focusOffset = r * 0.34;
  const foci = [
    [-focusOffset, -2],
    [focusOffset, 2],
  ];
  for (const [fx, fy] of foci) {
    for (let ring = 4; ring >= 1; ring -= 1) {
      const rr = (ring / 4) * r * 0.78;
      const ringColor = sampleStressColor(ring * 0.24 + phaseDrift, baseOpd, stress, 0.52 * Math.max(0.35, incomingPower));
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(fx, fy, rr, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Soft specular facet sheen
  const sheen = ctx.createLinearGradient(-r, -r, r, r);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
  sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.03)');
  sheen.addColorStop(1, 'rgba(0, 0, 0, 0.2)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();

  // Crystal facet outline tinted by central interference color
  ctx.strokeStyle = michelLevyColor(baseOpd + 220, 0.92, 1.15);
  ctx.lineWidth = 1.9;
  ctx.stroke();

  ctx.restore();
  drawAxisIndicator(ctx, el.radius, el.angleDeg, '#f9a8d4', true);
}

function drawMirror(ctx, el) {
  const tilt = el.benchAngleDeg !== 0 ? el.benchAngleDeg : el.angleDeg;
  ctx.save();
  ctx.rotate((tilt * Math.PI) / 180);

  // Dark backing block
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-34, -8, 68, 12, 3);
  ctx.fill();
  ctx.stroke();

  // Specular silver mirror face
  const faceGrad = ctx.createLinearGradient(-34, 0, 34, 0);
  faceGrad.addColorStop(0, '#94a3b8');
  faceGrad.addColorStop(0.5, '#f8fafc');
  faceGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.roundRect(-34, 1, 68, 5, 2);
  ctx.fill();

  ctx.restore();
}

function drawDetector(ctx, el, state, matchScore) {
  const incoming = state?.incoming;
  const r = el.radius - 10;
  const activeColor = incoming ? getBeamColor(incoming, 0.95) : '#334155';

  // Photodiode aperture
  const innerGrad = ctx.createRadialGradient(0, 0, 3, 0, 0, r);
  if (incoming && incoming.intensity > 0.01) {
    innerGrad.addColorStop(0, '#ffffff');
    innerGrad.addColorStop(0.35, activeColor);
    innerGrad.addColorStop(1, 'rgba(15, 23, 42, 0.92)');
  } else {
    innerGrad.addColorStop(0, '#1e293b');
    innerGrad.addColorStop(1, '#0b1120');
  }
  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Crosshair reticle
  ctx.strokeStyle = 'rgba(232, 241, 255, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-r + 5, 0);
  ctx.lineTo(r - 5, 0);
  ctx.moveTo(0, -r + 5);
  ctx.lineTo(0, r - 5);
  ctx.stroke();

  // Match score progress arc if provided
  if (typeof matchScore === 'number') {
    const clamped = Math.max(0, Math.min(1, matchScore));
    ctx.strokeStyle = clamped >= 0.96 ? '#34d399' : '#fbbf24';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, el.radius + 5, -Math.PI * 0.5, -Math.PI * 0.5 + clamped * Math.PI * 2);
    ctx.stroke();
  }
}

function drawBadgeAndAngle(ctx, el) {
  const yLabel = el.radius + 19;

  // Compact translucent pill
  const text = el.locked || el.type === 'source' || el.type === 'detector'
    ? el.shortCode
    : `${el.shortCode} · ${Math.round(el.angleDeg)}°`;

  ctx.save();
  ctx.font = '600 10.5px "Segoe UI", system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  const pw = tw + 14;
  const ph = 18;

  ctx.fillStyle = 'rgba(10, 16, 28, 0.86)';
  ctx.strokeStyle = el.locked ? 'rgba(148, 163, 184, 0.28)' : `${el.color}66`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(-pw * 0.5, yLabel - ph * 0.5, pw, ph, 9);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = el.hovered || el.selected ? '#ffffff' : '#dce8fa';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, yLabel + 0.5);

  // Small lock dot indicator at top-right of mount
  if (el.locked && el.type !== 'source' && el.type !== 'detector') {
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(el.radius * 0.68, -el.radius * 0.68, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(el.radius * 0.68, -el.radius * 0.68, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function renderElements(ctx, elements, elementStates, timeSec = 0, matchScores = null) {
  for (const el of elements) {
    const state = elementStates?.get(el.id) ?? null;
    const matchScore = matchScores?.get(el.id);

    ctx.save();
    ctx.translate(el.x, el.y);

    drawMountRing(ctx, el, timeSec);

    switch (el.type) {
      case 'source':
        drawSource(ctx, el, state);
        break;
      case 'polarizer':
      case 'analyzer':
        drawPolarizer(ctx, el);
        break;
      case 'qwp':
      case 'hwp':
        drawWavePlate(ctx, el);
        break;
      case 'fresnel-rhomb':
        drawFresnelRhomb(ctx, el);
        break;
      case 'crystal':
        drawCrystal(ctx, el, state, timeSec);
        break;
      case 'mirror':
        drawMirror(ctx, el);
        break;
      case 'detector':
        drawDetector(ctx, el, state, matchScore);
        break;
      default:
        break;
    }

    drawBadgeAndAngle(ctx, el);
    ctx.restore();
  }
}
