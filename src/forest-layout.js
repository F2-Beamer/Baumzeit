// Feste Plätze im Wald: Jeder Baum nimmt der Reihe nach die nächste freie Stelle
// rund um die Mitte. Spätere Bäume verändern frühere Plätze nie, deshalb müssen
// Positionen nicht gespeichert werden (Sessions werden nur angehängt).

import { mulberry32 } from './draw.js';

export const FOREST_CENTER = { x: 450, y: 284 };

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const STEP = 6;
const STRETCH = 2.6; // Der Wald wächst stärker in die Breite als in die Tiefe.
const INNER_SKIP = 5;
const NEIGHBOURS = [0, -1, 1]; // Die eigene Zelle zuerst, sie ist am ehesten belegt.
const CELL = 64;     // Größer als jeder mögliche Mindestabstand.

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

function place(session, index, grid) {
  const minutes = Math.max(1, Number(session.minutes) || 1);
  const size = 0.60 + (Math.min(60, minutes) / 60) * 0.72;
  const rnd = mulberry32((Number(session.seed) || index + 1) * 977 + index * 37);
  const turn = rnd() * Math.PI * 2;
  // Der innere Bereich ist bei vielen Bäumen praktisch voll und wird übersprungen.
  for (let k = index * INNER_SKIP; ; k += 1) {
    const radius = STEP * Math.sqrt(k + rnd() * 0.5);
    const angle = turn + k * GOLDEN_ANGLE;
    const x = FOREST_CENTER.x + Math.cos(angle) * radius * STRETCH;
    const y = FOREST_CENTER.y + Math.sin(angle) * radius;
    const depth = Math.min(1, Math.max(0, 0.5 + (y - FOREST_CENTER.y) / 400));
    const tree = { x, y, scale: size * (0.90 + depth * 0.16) };
    if (isFree(tree, grid)) return tree;
  }
}

const cache = { keys: [], trees: [], grid: new Map() };

/** Plätze {x, y, scale} in der Reihenfolge der Sessions. */
export function layoutForest(sessions) {
  const keys = sessions.map((s) => s.seed + '|' + s.minutes);
  if (keys.length < cache.keys.length || cache.keys.some((key, i) => key !== keys[i])) {
    cache.keys = [];
    cache.trees = [];
    cache.grid = new Map();
  }
  for (let i = cache.keys.length; i < keys.length; i += 1) {
    const tree = place(sessions[i], i, cache.grid);
    const cell = cellKey(tree.x, tree.y);
    if (!cache.grid.has(cell)) cache.grid.set(cell, []);
    cache.grid.get(cell).push(tree);
    cache.trees.push(tree);
    cache.keys.push(keys[i]);
  }
  return cache.trees.map((tree) => ({ ...tree }));
}
