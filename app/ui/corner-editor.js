// Corner editor: 4 draggable handles over the photo (pointer events + keyboard), SVG outline in image pixel space.
// Coordinates are in the scanner engine's image space (width x height reported by detect()), so the editor works
// at any display size: handles are positioned in percent, the SVG uses viewBox = 0 0 width height.

const NAMES = ['Top-left', 'Top-right', 'Bottom-right', 'Bottom-left'];

export function defaultCorners(w, h) {
  const ix = Math.round(w * 0.05), iy = Math.round(h * 0.05);
  return [{ x: ix, y: iy }, { x: w - 1 - ix, y: iy }, { x: w - 1 - ix, y: h - 1 - iy }, { x: ix, y: h - 1 - iy }];
}

// Convex quad, consistent winding, not tiny. Mirrors isValidQuad in cv/pipeline.js (no cv needed).
export function isConvexQuad(c, w, h) {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = c[i], b = c[(i + 1) % 4], d = c[(i + 2) % 4];
    const cross = (b.x - a.x) * (d.y - b.y) - (b.y - a.y) * (d.x - b.x);
    if (Math.abs(cross) < 1e-6) return false;
    if (sign === 0) sign = Math.sign(cross); else if (Math.sign(cross) !== sign) return false;
  }
  const area = Math.abs(c.reduce((s, p, i) => s + p.x * c[(i + 1) % 4].y - c[(i + 1) % 4].x * p.y, 0)) / 2;
  return area >= 0.01 * w * h;
}

export class CornerEditor extends EventTarget {
  constructor(root) {
    super();
    this.root = root;
    this.img = root.querySelector('img');
    this.svg = root.querySelector('svg');
    this.poly = root.querySelector('polygon');
    this.handles = [...root.querySelectorAll('.handle')];
    this.w = 1; this.h = 1; this.corners = defaultCorners(1, 1);
    this.handles.forEach((el, i) => this.#bind(el, i));
  }

  load(src, width, height, corners) {
    this.w = width; this.h = height;
    this.corners = corners.map((p) => ({ x: p.x, y: p.y }));
    this.svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    this.img.src = src;
    this.#render();
  }

  getCorners() { return this.corners.map((p) => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 })); }
  isValid() { return isConvexQuad(this.corners, this.w, this.h); }

  #render() {
    this.corners.forEach((p, i) => {
      const el = this.handles[i];
      el.style.left = `${(p.x / this.w) * 100}%`;      // CSSOM is allowed under style-src 'self'
      el.style.top = `${(p.y / this.h) * 100}%`;
      el.setAttribute('aria-label', `${NAMES[i]} corner, x ${Math.round(p.x)}, y ${Math.round(p.y)}`);
    });
    this.poly.setAttribute('points', this.corners.map((p) => `${p.x},${p.y}`).join(' '));
    this.dispatchEvent(new CustomEvent('change', { detail: { valid: this.isValid() } }));
  }

  #move(i, x, y) {
    this.corners[i] = { x: Math.min(this.w - 1, Math.max(0, x)), y: Math.min(this.h - 1, Math.max(0, y)) };
    this.#render();
  }

  #bind(el, i) {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.classList.add('dragging');
      el.focus();
    });
    el.addEventListener('pointermove', (e) => {
      if (!el.hasPointerCapture(e.pointerId)) return;
      const r = this.img.getBoundingClientRect();
      this.#move(i, ((e.clientX - r.left) / r.width) * this.w, ((e.clientY - r.top) / r.height) * this.h);
    });
    const end = (e) => { if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId); el.classList.remove('dragging'); };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('keydown', (e) => {
      const step = Math.max(1, Math.round(Math.max(this.w, this.h) / 300)) * (e.shiftKey ? 10 : 1);
      const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (!d) return;
      e.preventDefault();
      const p = this.corners[i];
      this.#move(i, p.x + d[0], p.y + d[1]);
    });
  }
}
