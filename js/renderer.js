export const WORLD_WIDTH = 1200;
export const WORLD_HEIGHT = 680;

export class BenchRenderer {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.worldWidth = options.worldWidth ?? WORLD_WIDTH;
    this.worldHeight = options.worldHeight ?? WORLD_HEIGHT;

    this.dpr = 1;
    this.cssWidth = 0;
    this.cssHeight = 0;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;

    this.resizeObserver = null;
    this.onResize = () => this.resize();
    this.resize();
    this.bindResize();
  }

  bindResize() {
    window.addEventListener('resize', this.onResize);
    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(this.onResize);
      this.resizeObserver.observe(this.canvas.parentElement);
    }
  }

  destroy() {
    window.removeEventListener('resize', this.onResize);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
  }

  resize() {
    const parent = this.canvas.parentElement;
    const rect = parent
      ? parent.getBoundingClientRect()
      : { width: window.innerWidth, height: window.innerHeight };

    this.cssWidth = Math.max(1, Math.floor(rect.width));
    this.cssHeight = Math.max(1, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.cssWidth * this.dpr);
    this.canvas.height = Math.round(this.cssHeight * this.dpr);
    this.canvas.style.width = `${this.cssWidth}px`;
    this.canvas.style.height = `${this.cssHeight}px`;

    const padX = 28;
    const padY = 24;
    const availW = Math.max(1, this.cssWidth - padX * 2);
    const availH = Math.max(1, this.cssHeight - padY * 2);

    this.scale = Math.min(availW / this.worldWidth, availH / this.worldHeight);
    this.offsetX = (this.cssWidth - this.worldWidth * this.scale) * 0.5;
    this.offsetY = (this.cssHeight - this.worldHeight * this.scale) * 0.5;
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    return {
      x: (x - this.offsetX) / this.scale,
      y: (y - this.offsetY) / this.scale,
    };
  }

  worldToScreen(worldX, worldY) {
    return {
      x: this.offsetX + worldX * this.scale,
      y: this.offsetY + worldY * this.scale,
    };
  }

  beginFrame() {
    const { ctx } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.cssWidth, this.cssHeight);

    this.drawStageBackdrop();

    ctx.save();
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);
  }

  endFrame() {
    this.ctx.restore();
  }

  drawStageBackdrop() {
    const { ctx, cssWidth, cssHeight } = this;
    const bg = ctx.createRadialGradient(
      cssWidth * 0.5,
      cssHeight * 0.45,
      cssWidth * 0.05,
      cssWidth * 0.5,
      cssHeight * 0.5,
      Math.max(cssWidth, cssHeight) * 0.72
    );
    bg.addColorStop(0, '#0e1726');
    bg.addColorStop(0.65, '#080e18');
    bg.addColorStop(1, '#05080f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cssWidth, cssHeight);
  }

  drawOpticalBench(timeSec = 0) {
    const { ctx, worldWidth: w, worldHeight: h } = this;
    const pad = 20;
    const innerX = pad;
    const innerY = pad;
    const innerW = w - pad * 2;
    const innerH = h - pad * 2;
    const axisY = h * 0.5;

    // Bench plate surface
    this.roundedRect(innerX, innerY, innerW, innerH, 18);
    const plateGrad = ctx.createLinearGradient(0, innerY, 0, innerY + innerH);
    plateGrad.addColorStop(0, '#101a2a');
    plateGrad.addColorStop(0.5, '#0c1422');
    plateGrad.addColorStop(1, '#0a111d');
    ctx.fillStyle = plateGrad;
    ctx.fill();

    // Fine and major grid clipped inside bench plate
    ctx.save();
    this.roundedRect(innerX, innerY, innerW, innerH, 18);
    ctx.clip();

    const minorStep = 40;
    const majorStep = 120;

    ctx.strokeStyle = 'rgba(110, 175, 255, 0.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = innerX; x <= innerX + innerW; x += minorStep) {
      ctx.moveTo(x, innerY);
      ctx.lineTo(x, innerY + innerH);
    }
    for (let y = innerY; y <= innerY + innerH; y += minorStep) {
      ctx.moveTo(innerX, y);
      ctx.lineTo(innerX + innerW, y);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(110, 195, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = innerX + majorStep; x < innerX + innerW; x += majorStep) {
      ctx.moveTo(x, innerY);
      ctx.lineTo(x, innerY + innerH);
    }
    for (let y = innerY + majorStep; y < innerY + innerH; y += majorStep) {
      ctx.moveTo(innerX, y);
      ctx.lineTo(innerX + innerW, y);
    }
    ctx.stroke();

    // Optical breadboard mounting holes
    const holeSpacing = 40;
    for (let x = innerX + 40; x < innerX + innerW - 10; x += holeSpacing) {
      for (let y = innerY + 40; y < innerY + innerH - 10; y += holeSpacing) {
        const distFromAxis = Math.abs(y - axisY);
        const alpha = distFromAxis < 120 ? 0.34 : 0.2;
        ctx.fillStyle = `rgba(180, 215, 255, ${alpha * 0.35})`;
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(3, 6, 12, 0.78)';
        ctx.beginPath();
        ctx.arc(x, y, 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle ambient pulse along the primary optical axis
    const pulseX = innerX + ((timeSec * 140) % (innerW + 240)) - 120;
    const axisGlow = ctx.createLinearGradient(pulseX - 110, 0, pulseX + 110, 0);
    axisGlow.addColorStop(0, 'rgba(77, 226, 255, 0)');
    axisGlow.addColorStop(0.5, 'rgba(77, 226, 255, 0.16)');
    axisGlow.addColorStop(1, 'rgba(77, 226, 255, 0)');
    ctx.fillStyle = axisGlow;
    ctx.fillRect(innerX, axisY - 1.5, innerW, 3);

    // Primary optical axis rail line
    ctx.save();
    ctx.strokeStyle = 'rgba(77, 226, 255, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(innerX + 24, axisY);
    ctx.lineTo(innerX + innerW - 24, axisY);
    ctx.stroke();
    ctx.restore();

    // Millimeter-style scale ticks along top and bottom rails
    ctx.strokeStyle = 'rgba(142, 165, 198, 0.32)';
    ctx.fillStyle = 'rgba(142, 165, 198, 0.48)';
    ctx.font = '500 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';

    for (let x = innerX + 80; x <= innerX + innerW - 80; x += 40) {
      const mm = Math.round((x - innerX) * 0.5);
      const isMajor = (x - innerX) % 120 === 0;
      const tickLen = isMajor ? 10 : 5;

      ctx.beginPath();
      ctx.moveTo(x, innerY + 1);
      ctx.lineTo(x, innerY + tickLen);
      ctx.moveTo(x, innerY + innerH - 1);
      ctx.lineTo(x, innerY + innerH - tickLen);
      ctx.stroke();

      if (isMajor) {
        ctx.fillText(`${mm}mm`, x, innerY + innerH - 14);
      }
    }

    // Center axis label
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(77, 226, 255, 0.45)';
    ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('OPTICAL AXIS · 0°', innerX + 26, axisY - 10);

    // Subtle bench edge vignette
    const vignette = ctx.createRadialGradient(
      w * 0.5,
      h * 0.5,
      Math.min(w, h) * 0.25,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.65
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.36)');
    ctx.fillStyle = vignette;
    ctx.fillRect(innerX, innerY, innerW, innerH);

    ctx.restore();

    // Bench plate border and corner registration brackets
    this.roundedRect(innerX, innerY, innerW, innerH, 18);
    ctx.strokeStyle = 'rgba(125, 196, 255, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    this.drawCornerBrackets(innerX + 12, innerY + 12, innerW - 24, innerH - 24);
  }

  drawCornerBrackets(x, y, w, h) {
    const { ctx } = this;
    const len = 18;
    ctx.strokeStyle = 'rgba(77, 226, 255, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(x, y + len);
    ctx.lineTo(x, y);
    ctx.lineTo(x + len, y);
    // Top-right
    ctx.moveTo(x + w - len, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + len);
    // Bottom-right
    ctx.moveTo(x + w, y + h - len);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w - len, y + h);
    // Bottom-left
    ctx.moveTo(x + len, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + h - len);
    ctx.stroke();
  }

  roundedRect(x, y, w, h, r) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
