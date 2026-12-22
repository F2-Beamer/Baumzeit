// Plätze im Wald: ein Raster mit versetzten Reihen. Jede Session merkt sich ihr
// Feld als spot { c, r } (Spalte, Reihe); der Nutzer kann es per Umpflanzen ändern.

import { mulberry32 } from './draw.js';

export const FOREST_CENTER = { x: 450, y: 284 };
export const FIELD_W = 56;
export const FIELD_H = 30;
const SPOT_LIMIT = 150;

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const STEP = 6;
const STRETCH = 2.6; // Der Wald wächst stärker in die Breite als in die Tiefe.
const INNER_SKIP = 5;
const NEIGHBOURS = [0, -1, 1]; // Die eigene Zelle zuerst, sie ist am ehesten belegt.
const CELL = 64;     // Größer als jeder mögliche Mindestabstand.

const spotKey = (spot) => spot.c + ',' + spot.r;
const isOdd = (r) => Math.abs(r % 2) === 1;

/** Mittelpunkt eines Feldes in Szenen-Koordinaten. */
export function spotCenter({ c, r }) {
  return {
    x: FOREST_CENTER.x + (c + (isOdd(r) ? 0.5 : 0)) * FIELD_W,
    y: FOREST_CENTER.y + r * FIELD_H
  };
}

/** Prüft ein geladenes Feld; ungültige Werte ergeben null. */
export function normalizeSpot(raw) {
  if (!raw || !Number.isInteger(raw.c) || !Number.isInteger(raw.r)) return null;
  if (Math.abs(raw.c) > SPOT_LIMIT || Math.abs(raw.r) > SPOT_LIMIT) return null;
  return { c: raw.c, r: raw.r };
}

/** Nächstgelegenes Feld zu einem Punkt; range begrenzt auf sichtbare Felder. */
export function nearestSpot(x, y, range) {
  const clamp = (v, [min, max]) => Math.min(max, Math.max(min, v));
  const row = Math.round((y - FOREST_CENTER.y) / FIELD_H);
  let best = null;
  for (const dr of NEIGHBOURS) {
    let r = row + dr;
    if (range) r = clamp(r, range.rows);
    let c = Math.round((x - FOREST_CENTER.x) / FIELD_W - (isOdd(r) ? 0.5 : 0));
    if (range) c = clamp(c, range.cols);
    const at = spotCenter({ c, r });
    // Tiefe zählt doppelt, weil die Felder perspektivisch flach sind.
    const distance = Math.hypot(at.x - x, (at.y - y) * 2);
    if (!best || distance < best.distance) best = { distance, spot: { c, r } };
  }
  return best.spot;
}

/** Felder rund um den Wald, damit er in jede Richtung wachsen kann. */
export function gridRange(spots) {
  const cs = spots.map((s) => s.c);
  const rs = spots.map((s) => s.r);
  const min = (list) => list.reduce((a, b) => Math.min(a, b), 0);
  const max = (list) => list.reduce((a, b) => Math.max(a, b), 0);
  const limit = (v) => Math.min(SPOT_LIMIT, Math.max(-SPOT_LIMIT, v));
  return {
    cols: [limit(min(cs) - 2), limit(max(cs) + 2)],
    rows: [limit(min(rs) - 2), limit(max(rs) + 2)]
  };
}

function treeSize(session) {
  return 0.60 + (Math.min(60, Math.max(1, Number(session.minutes) || 1)) / 60) * 0.72;
}

function scaleAt(size, y) {
  const depth = Math.min(1, Math.max(0, 0.5 + (y - FOREST_CENTER.y) / 400));
  return size * (0.90 + depth * 0.16);
}

function tooClose(a, b) {
  const scale = (a.scale + b.scale) / 2;
  const dx = Math.abs(a.x - b.x);
  const dy = Math.abs(a.y - b.y);
  if (Math.hypot(dx / (38 * scale), dy / (18 * scale)) < 1) return true;
  // Nicht direkt hintereinander, damit jeder Baum sichtbar bleibt.
  return dx < 25 * scale && dy < 44 * scale;
}

const cellKey = (x, y) => Math.floor(x / CELL) * 65536 + Math.floor(y / CELL);

function isFree(tree, grid) {
  for (const cx of NEIGHBOURS) {
    for (const cy of NEIGHBOURS) {
      const near = grid.get(cellKey(tree.x + cx * CELL, tree.y + cy * CELL));
      if (near && near.some((other) => tooClose(tree, other))) return false;
    }
  }
  return true;
}

function freeSpotNear(x, y, taken) {
  const home = nearestSpot(x, y);
  for (let reach = 0; ; reach += 1) {
    let best = null;
    for (let r = home.r - reach; r <= home.r + reach; r += 1) {
      for (let c = home.c - reach; c <= home.c + reach; c += 1) {
        if (taken.has(c + ',' + r)) continue;
        const at = spotCenter({ c, r });
        const distance = Math.hypot(at.x - x, at.y - y);
        if (!best || distance < best.distance) best = { distance, spot: { c, r } };
      }
    }
    if (best) return best.spot;
  }
}

// Sucht spiralförmig von der Mitte aus eine lichte Stelle und rückt auf das nächste freie Feld.
function findSpot(session, index, grid, taken, firstStep) {
  const size = treeSize(session);
  const rnd = mulberry32((Number(session.seed) || index + 1) * 977 + index * 37);
  const turn = rnd() * Math.PI * 2;
  for (let k = firstStep; ; k += 1) {
    const radius = STEP * Math.sqrt(k + rnd() * 0.5);
    const angle = turn + k * GOLDEN_ANGLE;
    const x = FOREST_CENTER.x + Math.cos(angle) * radius * STRETCH;
    const y = FOREST_CENTER.y + Math.sin(angle) * radius;
    if (isFree({ x, y, scale: scaleAt(size, y) }, grid)) return freeSpotNear(x, y, taken);
  }
}

// ---------- Bank und Teich: Gegenstände auf dem Raster ----------

const THING_FIELDS = { bank: 1, teich: 2 }; // belegte Felder nebeneinander
const THING_START = { bank: -110, teich: 90 }; // Wunschplatz neben der Mitte
const COVER_DEPTH = 115; // So weit davor verdeckt eine Baumkrone den Gegenstand.

/** Alle Gegenstände, die ein Feld brauchen; ids sind erreichte Belohnungen. */
export function thingsOnGrid(ids, spots = {}) {
  return ids.filter((id) => THING_FIELDS[id]).map((id) => ({ id, spot: normalizeSpot(spots[id]) }));
}

/** Felder, die ein Gegenstand belegt. */
export function thingFields({ id, spot }) {
  return Array.from({ length: THING_FIELDS[id] }, (_, i) => ({ c: spot.c + i, r: spot.r }));
}

/** Mitte und halbe Breite eines Gegenstands in Szenen-Koordinaten. */
export function thingBox(thing) {
  const { x, y } = spotCenter(thing.spot);
  const extra = (THING_FIELDS[thing.id] - 1) * FIELD_W / 2;
  return { x: x + extra, y, half: 24 + extra };
}

const hides = (tree, box) => tree.y > box.y && tree.y < box.y + COVER_DEPTH && Math.abs(tree.x - box.x) < box.half + 26;

// Vorn, nahe am Wunschplatz und nicht hinter einem Baum. In der Reihe vor dem Wald ist immer Platz.
function findThingSpot(id, treeSpots, taken) {
  const trees = treeSpots.map(spotCenter);
  const { cols, rows } = gridRange(treeSpots);
  const front = rows[1] - 1;
  let best = null;
  for (let r = rows[0]; r <= front; r += 1) {
    for (let c = cols[0]; c <= cols[1]; c += 1) {
      const thing = { id, spot: { c, r } };
      if (thingFields(thing).some((f) => taken.has(spotKey(f)))) continue;
      const box = thingBox(thing);
      if (trees.some((t) => hides(t, box))) continue;
      // Lieber etwas weiter weg als direkt vor einem Stamm oder Schild.
      const crowded = trees.some((t) => box.y - t.y >= 0 && box.y - t.y < 40 && Math.abs(t.x - box.x) < box.half + 22);
      const cost = Math.abs(box.x - FOREST_CENTER.x - THING_START[id]) + (front - r) * 25 + (crowded ? 90 : 0);
      if (!best || cost < best.cost) best = { cost, spot: thing.spot };
    }
  }
  return best.spot;
}

/**
 * Felder aller Sessions (in deren Reihenfolge) und Gegenstände. Gültige, freie Felder
 * bleiben, Bäume haben dabei Vorrang; fehlende oder doppelte werden automatisch
 * vergeben. Neue Bäume wachsen nie auf oder direkt vor einem Gegenstand. Verändert nichts.
 */
export function resolveForest(sessions, things = []) {
  const taken = new Set();
  const grid = new Map();
  const occupy = (session, spot) => {
    const { x, y } = spotCenter(spot);
    taken.add(spotKey(spot));
    const cell = cellKey(x, y);
    if (!grid.has(cell)) grid.set(cell, []);
    grid.get(cell).push({ x, y, scale: scaleAt(treeSize(session), y) });
  };
  const kept = sessions.map((session) => {
    const spot = normalizeSpot(session.spot);
    if (!spot || taken.has(spotKey(spot))) return null;
    occupy(session, spot);
    return spot;
  });
  const occupied = new Set(taken); // nur wirklich belegte Felder
  const claim = (thing) => {
    thingFields(thing).forEach((f) => { taken.add(spotKey(f)); occupied.add(spotKey(f)); });
    return thing.spot;
  };
  const placed = things.map((thing) => {
    if (!thing.spot || thingFields(thing).some((f) => occupied.has(spotKey(f)))) return null;
    claim(thing);
    const box = thingBox(thing);
    for (let r = thing.spot.r + 1; r <= thing.spot.r + 4; r += 1) {
      for (let c = thing.spot.c - 2; c <= thing.spot.c + 3; c += 1) {
        if (hides(spotCenter({ c, r }), box)) taken.add(spotKey({ c, r }));
      }
    }
    return thing.spot;
  });
  // Beim kompletten Neuanordnen ist die Mitte schnell voll und wird übersprungen.
  const skip = kept.every((spot) => !spot) ? INNER_SKIP : 0;
  const spots = kept.map((spot, i) => {
    if (spot) return spot;
    const found = findSpot(sessions[i], i, grid, taken, i * skip);
    occupy(sessions[i], found);
    occupied.add(spotKey(found));
    return found;
  });
  return {
    spots,
    things: things.map((thing, i) => ({
      id: thing.id,
      spot: placed[i] || claim({ id: thing.id, spot: findThingSpot(thing.id, spots, occupied) })
    }))
  };
}

/** Nur die Baumfelder, siehe resolveForest(). */
export function resolveSpots(sessions, things) {
  return resolveForest(sessions, things).spots;
}

/** Position und Größe {spot, x, y, scale} in der Reihenfolge der Sessions. */
export function layoutForest(sessions, spots = resolveSpots(sessions)) {
  return spots.map((spot, i) => {
    const { x, y } = spotCenter(spot);
    return { spot, x, y, scale: scaleAt(treeSize(sessions[i]), y) };
  });
}

/**
 * Setzt einen Baum um; ein Feld mit Baum wird getauscht.
 * Liefert false, wenn sich nichts ändert, und 'belegt', wenn dort ein Gegenstand steht.
 */
export function moveTree(sessions, id, target, things = []) {
  const spot = normalizeSpot(target);
  const tree = sessions.find((s) => s.id === id);
  if (!spot || !tree || spotKey(tree.spot) === spotKey(spot)) return false;
  if (things.some((t) => thingFields(t).some((f) => spotKey(f) === spotKey(spot)))) return 'belegt';
  const other = sessions.find((s) => s !== tree && spotKey(s.spot) === spotKey(spot));
  if (other) other.spot = tree.spot;
  tree.spot = spot;
  return true;
}

/** Prüft ein neues Feld für einen Gegenstand: true, false (unverändert) oder 'belegt'. */
export function canPlaceThing(sessions, things, id, target) {
  const spot = normalizeSpot(target);
  const thing = things.find((t) => t.id === id);
  if (!spot || !thing || spotKey(thing.spot) === spotKey(spot)) return false;
  const taken = new Set(sessions.map((s) => spotKey(s.spot)));
  things.filter((t) => t !== thing).forEach((t) => thingFields(t).forEach((f) => taken.add(spotKey(f))));
  return thingFields({ id, spot }).some((f) => taken.has(spotKey(f))) ? 'belegt' : true;
}
