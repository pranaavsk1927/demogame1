import { degToRad } from './optics.js';
import { getBeamColor } from './beamRenderer.js';

// Compute a point on the polarization ellipse in screen-space (x right, y up flipped to canvas y down).
function ellipsePoint(phaseRad, radius, azimuthDeg, ellipticityDeg) {
  const psi = degToRad(azimuthDeg);
  const chi = degToRad(ellipticityDeg);
  const a = radius * Math.cos(chi);
  const b = radius * Math.sin(chi);

  const lx = a * Math.cos(phaseRad);
  const ly = b * Math.sin(phaseRad);

  const cosP = Math.cos(psi);
  const sinP = Math.sin(psi);
  return {
    x: lx * cosP - ly * sinP,
    y: -(lx * sinP + ly * cosP),
  };
}

function formatModeLabel(state) {
  if (!state || state.intensity < 0.005) return 'EXTINGUISHED';
  const absChi = Math.abs(state.ellipticityDeg);
  if (absChi <= 2) return 'LINEAR';
  if (absChi >= 41) return state.ellipticityDeg > 0 ? 'R-CIRCULAR' : 'L-CIRCULAR';
  return state.ellipticityDeg > 0 ? 'R-ELLIPTICAL' : 'L-ELLIPTICAL';
}

function drawEllipseTrace(ctx, radius, azimuthDeg, ellipticityDeg, options = {}) {
  const steps = 64;
  ctx.save();
  ctx.strokeStyle = options.color ?? '#4de2ff';
  ctx.lineWidth = options.lineWidth ?? 2;
  if (options.dashed) ctx.setLineDash([5, 4]);

  ctx.beginPath();
  for (let i = 0; i <= steps; i += 1) {
    const phi = (i / steps) * Math.PI * 2;
    const pt = ellipsePoint(phi, radius, azimuthDeg, ellipticityDeg);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawArrowhead(ctx, fromX, fromY, toX, toY, color, size = 6) {
  const ang = Math.atan2(toY - fromY, toX - fromX);
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(toX, toY);
  ctx.lineTo(toX - Math.cos(ang - 0.5) * size, toY - Math.sin(ang - 0.5) * size);
  ctx.lineTo(toX - Math.cos(ang + 0.5) * size, toY - Math.sin(ang + 0.5) * size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawPolarizationScope(ctx, x, y, options = {}) {
  const {
    width = 186,
    height = 178,
    title = 'DETECTOR SCOPE',
    state = null,
    targetState = null,
    timeSec = 0,
  } = options;

  const cx = x + width * 0.5;
  const cy = y + 84;
  const maxR = 46;

  ctx.save();

  // Translucent scope card
  ctx.fillStyle = 'rgba(10, 17, 30, 0.86)';
  ctx.strokeStyle = 'rgba(125, 196, 255, 0.24)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 14);
  ctx.fill();
  ctx.stroke();

  // Header label
  ctx.fillStyle = 'rgba(142, 165, 198, 0.9)';
  ctx.font = '600 9.5px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(title, x + 12, y + 10);

  // Mode tag at top-right
  const modeText = formatModeLabel(state);
  const beamColor = state && state.intensity > 0.005 ? getBeamColor(state, 0.95) : '#64748b';
  ctx.fillStyle = beamColor;
  ctx.font = '600 8.5px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(modeText, x + width - 12, y + 10);

  // Scope grid centered at (cx, cy)
  ctx.save();
  ctx.translate(cx, cy);

  // Reference circle
  ctx.strokeStyle = 'rgba(125, 196, 255, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, maxR, 0, Math.PI * 2);
  ctx.stroke();

  // Ex / Ey axes
  ctx.beginPath();
  ctx.moveTo(-maxR - 8, 0);
  ctx.lineTo(maxR + 8, 0);
  ctx.moveTo(0, -maxR - 8);
  ctx.lineTo(0, maxR + 8);
  ctx.stroke();

  ctx.fillStyle = 'rgba(142, 165, 198, 0.45)';
  ctx.font = '500 8.5px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Ex', maxR + 10, 0);
  ctx.textAlign = 'center';
  ctx.fillText('Ey', 0, -maxR - 13);

  // Target ellipse overlay (dashed amber/emerald reference)
  if (targetState) {
    const tAmp = Math.sqrt(Math.max(0.05, Math.min(1, targetState.intensity ?? 1)));
    drawEllipseTrace(ctx, maxR * tAmp, targetState.azimuthDeg ?? 0, targetState.ellipticityDeg ?? 0, {
      color: 'rgba(251, 191, 36, 0.72)',
      lineWidth: 1.6,
      dashed: true,
    });
  }

  // Actual polarization ellipse + live E-field phasor
  if (state && state.intensity > 0.005) {
    const amp = Math.sqrt(Math.min(1, state.intensity));
    const r = maxR * amp;

    // Soft glow trace
    ctx.save();
    ctx.shadowColor = beamColor;
    ctx.shadowBlur = 10;
    drawEllipseTrace(ctx, r, state.azimuthDeg, state.ellipticityDeg, {
      color: beamColor,
      lineWidth: 2.2,
    });
    ctx.restore();

    // Handedness direction arrow on ellipse perimeter
    if (Math.abs(state.ellipticityDeg) > 2) {
      const p0 = ellipsePoint(0.45, r, state.azimuthDeg, state.ellipticityDeg);
      const p1 = ellipsePoint(0.75, r, state.azimuthDeg, state.ellipticityDeg);
      drawArrowhead(ctx, p0.x, p0.y, p1.x, p1.y, beamColor, 6.5);
    }

    // Animated rotating E-field vector
    const phase = timeSec * 3.4;
    const tip = ellipsePoint(phase, r, state.azimuthDeg, state.ellipticityDeg);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
    ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NO SIGNAL', 0, 0);
  }

  ctx.restore();

  // Numeric readouts bar at bottom
  const footY = y + height - 24;
  ctx.fillStyle = 'rgba(20, 31, 50, 0.85)';
  ctx.beginPath();
  ctx.roundRect(x + 10, footY - 8, width - 20, 22, 6);
  ctx.fill();

  const iText = state ? `${Math.round(state.intensity * 100)}%` : '0%';
  const azText = state && state.intensity > 0.005 ? `${Math.round(state.azimuthDeg)}°` : '—';
  const elText = state && state.intensity > 0.005 ? `${Math.round(state.ellipticityDeg)}°` : '—';

  ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#dce8fa';
  ctx.fillText(`I ${iText}`, x + 40, footY + 3);
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText(`θ ${azText}`, x + width * 0.5, footY + 3);
  ctx.fillStyle = '#c4b5fd';
  ctx.fillText(`χ ${elText}`, x + width - 40, footY + 3);

  ctx.restore();
}
