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

/**
 * Felder aller Sessions in deren Reihenfolge. Gültige, freie Felder bleiben;
 * fehlende oder doppelte werden automatisch vergeben. Verändert nichts.
 */
export function resolveSpots(sessions) {
  const taken = new Set();
  const grid = new Map();
  const occupy = (session, spot) => {
    const { x, y } = spotCenter(spot);
    taken.add(spotKey(spot));
    const cell = cellKey(x, y);
    if (!grid.has(cell)) grid.set(cell, []);
    grid.get(cell).push({ x, y, scale: scaleAt(treeSize(session), y) });
  };
  const spots = sessions.map((session) => {
    const spot = normalizeSpot(session.spot);
    if (!spot || taken.has(spotKey(spot))) return null;
    occupy(session, spot);
    return spot;
  });
  // Beim kompletten Neuanordnen ist die Mitte schnell voll und wird übersprungen.
  const skip = spots.every((spot) => !spot) ? INNER_SKIP : 0;
  return spots.map((spot, i) => {
    if (spot) return spot;
    const found = findSpot(sessions[i], i, grid, taken, i * skip);
    occupy(sessions[i], found);
    return found;
  });
}

/** Position und Größe {spot, x, y, scale} in der Reihenfolge der Sessions. */
export function layoutForest(sessions) {
  return resolveSpots(sessions).map((spot, i) => {
    const { x, y } = spotCenter(spot);
    return { spot, x, y, scale: scaleAt(treeSize(sessions[i]), y) };
  });
}

/** Setzt einen Baum um; ein belegtes Feld wird getauscht. Liefert false, wenn sich nichts ändert. */
export function moveTree(sessions, id, target) {
  const spot = normalizeSpot(target);
  const tree = sessions.find((s) => s.id === id);
  if (!spot || !tree || spotKey(tree.spot) === spotKey(spot)) return false;
  const other = sessions.find((s) => s !== tree && spotKey(s.spot) === spotKey(spot));
  if (other) other.spot = tree.spot;
  tree.spot = spot;
  return true;
}
