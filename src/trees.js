// Prozedurale Baum-SVGs für Baumzeit.
// Alle Bäume nutzen dieselbe viewBox (0 0 100 140) mit Bodenlinie y = 132.

import { mulberry32 } from './draw.js';
import { drawTree } from './tree-shapes.js';
import { meadowSVG } from './meadow.js';
import { treeLook } from './season.js';

export { mulberry32 };

export const SPECIES = {
  eiche:   { c: ['#4d7043', '#64884f', '#7f9f60', '#9eb978'], bark: '#75583f', dark: '#33502f' },
  birke:   { c: ['#7f9f4e', '#98b660', '#b1ca77', '#cbdd96'], bark: '#efebe0', dark: '#5d7d3c' },
  tanne:   { c: ['#2f5c4c', '#40705d', '#578671', '#7fa892'], bark: '#6b4f3a', dark: '#20443a' },
  ahorn:   { c: ['#6b8a36', '#86a344', '#a3ba57', '#c0cf77'], bark: '#84705b', dark: '#4a6828' },
  kirsche: { c: ['#cf8798', '#dfa0ae', '#edbcc5', '#f8dade'], bark: '#7d4a3f', dark: '#a9647a' },
  ulme:    { c: ['#527a4f', '#6a9162', '#85a878', '#a5c095'], bark: '#6d5a4b', dark: '#365a3b' }
};

export const SPECIES_LIST = [
  { id: 'eiche', name: 'Eiche', need: 0 },
  { id: 'birke', name: 'Birke', need: 10 },
  { id: 'tanne', name: 'Tanne', need: 25 },
  { id: 'ahorn', name: 'Ahorn', need: 40 },
  { id: 'kirsche', name: 'Kirsche', need: 60 },
  { id: 'ulme', name: 'Ulme', need: 80 }
];

// Fertige Bäume merken: Die Wald-Ansicht wird oft neu aufgebaut, die Bäume bleiben gleich.
const drawn = new Map();
const DRAWN_LIMIT = 600;

/** season: 'classic' (zeitlos), 'spring', 'summer', 'autumn' oder 'winter'. */
export function treeSVG(speciesId, stage, seed, cls, snow, meadowStage = 0, season = 'classic') {
  const species = Object.hasOwn(SPECIES, speciesId) ? speciesId : 'eiche';
  const step = Math.max(0, Math.min(4, Math.round(Number(stage)) || 0));
  const number = Number(seed) || 1;
  const meadow = Math.max(0, Math.min(4, Math.floor(Number(meadowStage)) || 0));
  // forest.js entfernt diese Ellipse anhand von cx/cy – Werte dort mitändern.
  const ground = '<ellipse cx="50" cy="133" rx="' + (step < 2 ? 11 : 23) + '" ry="4.5" fill="rgba(46,56,48,.12)"/>';
  // Eigener Zufall für die Wiese, damit der Baum beim Aufblühen seine Form behält.
  const key = [species, step, number, !!snow, meadow, season].join('|');
  let body = drawn.get(key);
  if (body === undefined) {
    body = drawTree(species, treeLook(species, SPECIES[species], season), step, mulberry32(number * 7919 + 13), !!snow)
      + meadowSVG(meadow, mulberry32(number * 6151 + 29), !!snow, season);
    if (drawn.size >= DRAWN_LIMIT) drawn.clear();
    drawn.set(key, body);
  }
  return '<svg class="' + (cls || '') + '" viewBox="0 0 100 140" aria-hidden="true">' + ground + body + '</svg>';
}

// Größe im Wald richtet sich nach der tatsächlichen Lernzeit.
export function stageForMinutes(minutes) {
  if (minutes >= 60) return 4;
  if (minutes >= 30) return 3;
  if (minutes >= 15) return 2;
  return 1;
}

export function meadowStageForMinutes(minutes) {
  if (minutes >= 120) return 4;
  if (minutes >= 105) return 3;
  if (minutes >= 90) return 2;
  if (minutes >= 75) return 1;
  return 0;
}

export function heightForMinutes(minutes) {
  const clamped = Math.max(1, Math.min(60, minutes));
  return Math.round(38 + (clamped / 60) * 52);
}

export function stageForProgress(progress) {
  if (progress < 0.25) return 1;
  if (progress < 0.5) return 2;
  if (progress < 0.75) return 3;
  return 4;
}
