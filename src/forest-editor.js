// Umpflanzen: Bäume, Bank und Teich im Wald per Ziehen oder Anklicken auf ein anderes Feld setzen.

import {
  moveTree, canPlaceThing, nearestSpot, resolveForest, spotCenter, thingBox
} from './forest-layout.js';

const DRAG_START = 5; // Pixel, ab denen aus einem Klick ein Ziehen wird

export class ForestEditor {
  /**
   * @param {{host: Element, sessions: () => Array, things: () => Array, landscape: () => {spots: object},
   *   settle: () => void, render: () => void, save: () => void}} options
   *   things: Bank und Teich mit Feld; ihre Auswahl heißt '@bank' und '@teich'
   *   settle: löst doppelt belegte Felder auf
   */
  constructor({ host, sessions, things, landscape, settle, render, save }) {
    Object.assign(this, { host, sessions, things, landscape, settle, render, save });
    this.active = false;
    this.selected = null;
    this.refused = false;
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
    this.refused = false;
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
    this.refused = false;
    this.selected = id;
    this.render();
  }

  undo() {
    const before = this.history.pop();
    if (!before) return;
    this.sessions().forEach((s) => { if (before.trees.has(s.id)) s.spot = before.trees.get(s.id); });
    this.landscape().spots = before.spots;
    this.settle(); // Inzwischen kann ein neuer Baum gewachsen sein.
    this.refused = false;
    this.selected = null;
    this.save();
    this.render();
  }

  arrange() {
    const sessions = this.sessions();
    const fresh = resolveForest(
      sessions.map((s) => ({ ...s, spot: null })),
      this.things().map((t) => ({ ...t, spot: null }))
    );
    this.change(() => {
      sessions.forEach((s, i) => { s.spot = fresh.spots[i]; });
      fresh.things.forEach((t) => { this.landscape().spots[t.id] = t.spot; });
    });
  }

  move(id, spot) {
    this.change(() => {
      if (id[0] !== '@') return moveTree(this.sessions(), id, spot, this.things());
      const result = canPlaceThing(this.sessions(), this.things(), id.slice(1), spot);
      if (result === true) this.landscape().spots[id.slice(1)] = spot;
      return result;
    });
  }

  change(action) {
    const before = {
      trees: new Map(this.sessions().map((s) => [s.id, s.spot])),
      spots: { ...this.landscape().spots }
    };
    this.selected = null;
    const result = action();
    this.refused = result === 'belegt';
    if (result !== false && !this.refused) {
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

  highlight(spot, id) {
    const mark = this.host.querySelector('.bz-target');
    if (!mark) return;
    const { x, y, half } = id[0] === '@' ? thingBox({ id: id.slice(1), spot }) : { ...spotCenter(spot), half: 24 };
    mark.setAttribute('rx', half);
    mark.setAttribute('cx', x);
    mark.setAttribute('cy', y);
    mark.classList.add('is-on');
  }

  onDown(event) {
    if (!this.active || event.button !== 0 || !event.target.closest('.forest-scene')) return;
    event.preventDefault();
    const tree = event.target.closest('.bz-tree, .bz-thing');
    const { tree: treeId, thing: thingId } = tree ? tree.dataset : {};
    const item = treeId ? this.sessions().find((s) => s.id === treeId) : this.things().find((t) => t.id === thingId);
    this.pressed = true;
    if (item) {
      this.drag = {
        id: treeId || '@' + thingId, tree, from: this.toScene(event), foot: spotCenter(item.spot),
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
      if (this.selected && (this.pressed || event.target.closest('.forest-scene'))) this.highlight(this.spotAt(point.x, point.y), this.selected);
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
    this.highlight(drag.spot, drag.id);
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
