import { hitTestElement, setElementAngle, rotateElementBy } from './elements.js';

function pointerAngleDeg(element, worldPos) {
  return (Math.atan2(worldPos.y - element.y, worldPos.x - element.x) * 180) / Math.PI;
}

function shortestDeltaDeg(fromDeg, toDeg) {
  let diff = (toDeg - fromDeg) % 360;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return diff;
}

export class InteractionController {
  constructor(canvas, renderer, elements, callbacks = {}) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.elements = elements;
    this.onAngleChange = callbacks.onAngleChange ?? (() => {});
    this.onCommitMove = callbacks.onCommitMove ?? (() => {});
    this.onSelectionChange = callbacks.onSelectionChange ?? (() => {});

    this.hoveredElement = null;
    this.selectedElement = null;
    this.draggingElement = null;
    this.activePointerId = null;
    this.dragStartAngle = 0;
    this.dragStartPointerAngle = 0;
    this.dragBaseAngle = 0;
    this.enabled = true;

    this.handlePointerMove = (e) => this.onPointerMove(e);
    this.handlePointerDown = (e) => this.onPointerDown(e);
    this.handlePointerUp = (e) => this.onPointerUp(e);
    this.handleWheel = (e) => this.onWheel(e);
    this.handleKeyDown = (e) => this.onKeyDown(e);

    this.bind();
  }

  bind() {
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: false });
    window.addEventListener('keydown', this.handleKeyDown);
  }

  destroy() {
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    this.canvas.removeEventListener('wheel', this.handleWheel);
    window.removeEventListener('keydown', this.handleKeyDown);
  }

  setElements(elements) {
    this.elements = elements;
    this.hoveredElement = null;
    this.selectedElement = null;
    this.draggingElement = null;
    this.activePointerId = null;
    this.updateCursor();
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.draggingElement = null;
      this.activePointerId = null;
      this.clearHover();
      this.canvas.style.cursor = 'default';
    }
  }

  findElementAt(worldPos) {
    for (let i = this.elements.length - 1; i >= 0; i -= 1) {
      const el = this.elements[i];
      if (hitTestElement(el, worldPos.x, worldPos.y, 10)) {
        return el;
      }
    }
    return null;
  }

  clearHover() {
    if (this.hoveredElement) {
      this.hoveredElement.hovered = false;
      this.hoveredElement = null;
    }
  }

  selectElement(el) {
    if (this.selectedElement === el) return;
    if (this.selectedElement) this.selectedElement.selected = false;
    this.selectedElement = el;
    if (this.selectedElement) this.selectedElement.selected = true;
    this.onSelectionChange(this.selectedElement);
  }

  updateCursor() {
    if (this.draggingElement) {
      this.canvas.style.cursor = 'grabbing';
      return;
    }
    if (!this.hoveredElement) {
      this.canvas.style.cursor = 'default';
      return;
    }
    if (this.hoveredElement.rotatable && !this.hoveredElement.locked) {
      this.canvas.style.cursor = 'grab';
    } else if (this.hoveredElement.type !== 'source' && this.hoveredElement.type !== 'detector') {
      this.canvas.style.cursor = 'not-allowed';
    } else {
      this.canvas.style.cursor = 'pointer';
    }
  }

  onPointerMove(e) {
    if (!this.enabled) return;
    const worldPos = this.renderer.screenToWorld(e.clientX, e.clientY);

    if (this.draggingElement && e.pointerId === this.activePointerId) {
      const currentPointerAngle = pointerAngleDeg(this.draggingElement, worldPos);
      const delta = shortestDeltaDeg(this.dragStartPointerAngle, currentPointerAngle);
      const prevAngle = this.draggingElement.angleDeg;
      const snapStep = e.shiftKey ? 15 : 0;

      if (setElementAngle(this.draggingElement, this.dragBaseAngle + delta, { snapStep })) {
        this.onAngleChange(this.draggingElement, prevAngle, this.draggingElement.angleDeg, 'drag');
      }
      return;
    }

    const hit = this.findElementAt(worldPos);
    if (hit !== this.hoveredElement) {
      this.clearHover();
      if (hit) {
        hit.hovered = true;
        this.hoveredElement = hit;
      }
      this.updateCursor();
    }
  }

  onPointerDown(e) {
    if (!this.enabled || e.button !== 0) return;
    const worldPos = this.renderer.screenToWorld(e.clientX, e.clientY);
    const hit = this.findElementAt(worldPos);

    this.selectElement(hit);

    if (hit && hit.rotatable && !hit.locked) {
      this.draggingElement = hit;
      this.activePointerId = e.pointerId;
      this.dragStartAngle = hit.angleDeg;
      this.dragBaseAngle = hit.angleDeg;
      this.dragStartPointerAngle = pointerAngleDeg(hit, worldPos);
      this.canvas.setPointerCapture?.(e.pointerId);
      this.updateCursor();
      e.preventDefault();
    }
  }

  onPointerUp(e) {
    if (!this.draggingElement || e.pointerId !== this.activePointerId) return;
    const el = this.draggingElement;
    const startAngle = this.dragStartAngle;
    const endAngle = el.angleDeg;

    this.canvas.releasePointerCapture?.(e.pointerId);
    this.draggingElement = null;
    this.activePointerId = null;
    this.updateCursor();

    if (Math.abs(endAngle - startAngle) > 0.01) {
      this.onCommitMove(el, startAngle, endAngle);
    }
  }

  onWheel(e) {
    if (!this.enabled) return;
    const target = this.hoveredElement || this.selectedElement;
    if (!target || !target.rotatable || target.locked) return;

    e.preventDefault();
    this.selectElement(target);

    const step = e.shiftKey ? 15 : 2;
    const delta = e.deltaY > 0 ? step : -step;
    const prevAngle = target.angleDeg;
    if (rotateElementBy(target, delta, { snapStep: e.shiftKey ? 15 : 0 })) {
      this.onAngleChange(target, prevAngle, target.angleDeg, 'wheel');
      this.onCommitMove(target, prevAngle, target.angleDeg);
    }
  }

  onKeyDown(e) {
    if (!this.enabled) return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.key === 'Escape') {
      this.selectElement(null);
      return;
    }

    if (e.key === 'Tab') {
      const rotatables = this.elements.filter((el) => el.rotatable && !el.locked);
      if (rotatables.length === 0) return;
      e.preventDefault();
      const idx = rotatables.indexOf(this.selectedElement);
      const dir = e.shiftKey ? -1 : 1;
      const next = rotatables[(idx + dir + rotatables.length) % rotatables.length];
      this.selectElement(next);
      return;
    }

    const target = this.selectedElement || this.hoveredElement;
    if (!target || !target.rotatable || target.locked) return;

    let dir = 0;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') dir = 1;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') dir = -1;
    if (dir === 0) return;

    e.preventDefault();
    const step = e.shiftKey ? 15 : 1;
    const prevAngle = target.angleDeg;
    if (rotateElementBy(target, dir * step)) {
      this.onAngleChange(target, prevAngle, target.angleDeg, 'keyboard');
      this.onCommitMove(target, prevAngle, target.angleDeg);
    }
  }
}
