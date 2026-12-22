// Umpflanzen: Bäume im Wald per Ziehen oder Anklicken auf ein anderes Feld setzen.

import { moveTree, nearestSpot, resolveSpots, spotCenter } from './forest-layout.js';

const DRAG_START = 5; // Pixel, ab denen aus einem Klick ein Ziehen wird

export class ForestEditor {
  /**
   * @param {{host: Element, sessions: () => Array, render: () => void, save: () => void}} options
   */
  constructor({ host, sessions, render, save }) {
    Object.assign(this, { host, sessions, render, save });
    this.active = false;
    this.selected = null;
    this.drag = null;
    this.history = [];
    host.addEventListener('pointerdown', (event) => this.onDown(event));
    host.addEventListener('pointermove', (event) => this.onMove(event));
    host.addEventListener('pointerup', (event) => this.onUp(event));
    host.addEventListener('pointercancel', () => this.cancelDrag());
  }

  get dragging() { return !!(this.drag && this.drag.moved); }

  start() {
    this.active = true;
    this.selected = null;
    this.history = [];
    this.render();
  }

  stop() {
    if (!this.active) return;
    this.active = false;
    this.selected = null;
    this.drag = null;
    this.history = [];
    this.render();
  }

  escape() {
    if (!this.active) return;
    if (this.drag) this.cancelDrag();
    else if (this.selected) this.select(null);
    else this.stop();
  }

  select(id) {
    this.selected = id;
    this.render();
  }

  undo() {
    const before = this.history.pop();
    if (!before) return;
    this.sessions().forEach((s) => { if (before.has(s.id)) s.spot = before.get(s.id); });
    this.selected = null;
    this.save();
    this.render();
  }

  arrange() {
    const sessions = this.sessions();
    const spots = resolveSpots(sessions.map((s) => ({ ...s, spot: null })));
    this.change(() => sessions.forEach((s, i) => { s.spot = spots[i]; }));
  }

  move(id, spot) {
    this.change(() => moveTree(this.sessions(), id, spot));
  }

  change(action) {
    const before = new Map(this.sessions().map((s) => [s.id, s.spot]));
    this.selected = null;
    if (action() !== false) {
      this.history.push(before);
      this.save();
    }
    this.render();
  }

  // ---------- Zeiger ----------

  toScene(event) {
    const matrix = this.host.querySelector('.forest-scene > svg')?.getScreenCTM();
    return matrix ? new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()) : null;
  }

  spotAt(x, y) {
    const { cols, rows } = this.host.querySelector('.bz-grid').dataset;
    const pair = (text) => text.split(',').map(Number);
    return nearestSpot(x, y, { cols: pair(cols), rows: pair(rows) });
  }

  highlight(spot) {
    const mark = this.host.querySelector('.bz-target');
    if (!mark) return;
    const { x, y } = spotCenter(spot);
    mark.setAttribute('cx', x);
    mark.setAttribute('cy', y);
    mark.classList.add('is-on');
  }

  onDown(event) {
    if (!this.active || event.button !== 0 || !event.target.closest('.forest-scene')) return;
    event.preventDefault();
    const tree = event.target.closest('.bz-tree');
    const session = tree && this.sessions().find((s) => s.id === tree.dataset.tree);
    this.pressed = true;
    if (session) {
      this.drag = {
        id: session.id, tree, from: this.toScene(event), foot: spotCenter(session.spot),
        startX: event.clientX, startY: event.clientY, moved: false
      };
    }
    this.host.setPointerCapture(event.pointerId);
  }

  onMove(event) {
    if (!this.active) return;
    const point = this.toScene(event);
    if (!point) return;
    const drag = this.drag;
    if (!drag) {
      if (this.selected && (this.pressed || event.target.closest('.forest-scene'))) this.highlight(this.spotAt(point.x, point.y));
      return;
    }
    if (!drag.moved) {
      if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < DRAG_START) return;
      drag.moved = true;
      drag.tree.classList.add('is-selected');
      drag.tree.parentNode.append(drag.tree); // beim Ziehen vor allen anderen
    }
    const x = drag.foot.x + point.x - drag.from.x;
    const y = drag.foot.y + point.y - drag.from.y;
    drag.spot = this.spotAt(x, y);
    drag.tree.setAttribute('transform', drag.tree.getAttribute('transform')
      .replace(/translate\([^)]*\)/, `translate(${x.toFixed(1)} ${y.toFixed(1)})`));
    this.highlight(drag.spot);
  }

  onUp(event) {
    if (!this.active || !this.pressed) return;
    const drag = this.drag;
    this.drag = null;
    this.pressed = false;
    if (drag && drag.moved) {
      this.move(drag.id, drag.spot);
    } else if (this.selected) {
      const point = this.toScene(event);
      if (!point || (drag && drag.id === this.selected)) this.select(null);
      else this.move(this.selected, this.spotAt(point.x, point.y));
    } else if (drag) {
      this.select(drag.id);
    }
  }

  cancelDrag() {
    this.pressed = false;
    if (!this.drag) return;
    this.drag = null;
    this.render();
  }
}
