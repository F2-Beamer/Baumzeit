// Jahreszeiten: welche gerade ist und welche Farben Bäume und Wiese dann haben.
// 'classic' ist der zeitlose Look für Timer, Verlauf und ausgeschaltete Jahreszeiten.

import { mulberry32 } from './draw.js';

const DAY = 86400000;
const CHANGE_DAYS = 21; // So lange dauert es, bis alle Bäume gewechselt haben.

/** Meteorologische Jahreszeit: spring ab März, summer ab Juni, autumn ab September, winter ab Dezember. */
export function seasonAt(date) {
  return ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][date.getMonth()];
}

/** Jeder Baum wechselt an seinem eigenen Tag in den ersten drei Wochen einer Jahreszeit. */
export function treeSeason(date, seed) {
  const wait = Math.floor(mulberry32((Number(seed) || 1) * 4513 + 7)() * CHANGE_DAYS);
  return seasonAt(new Date(date.getTime() - wait * DAY));
}

const TREES = {
  spring: {
    eiche: { c: ['#6f9a45', '#8bb356', '#a8c96f', '#c6df93'], dark: '#4c7433' },
    birke: { c: ['#8db84e', '#a8cd62', '#c2df80', '#dbeea5'], dark: '#6b953c' },
    tanne: { c: ['#33644f', '#467a61', '#5f9073', '#b4d98f'], dark: '#224a3d' },
    ahorn: { c: ['#86ab3c', '#a3c34e', '#bdd76a', '#d8ea94'], dark: '#5f852c' },
    ulme: { c: ['#6c9f55', '#87b66a', '#a3cb84', '#c2dfa5'], dark: '#497a3f' }
  },
  summer: {
    kirsche: { c: ['#4f7c3a', '#67944a', '#84ad61', '#a6c884'], dark: '#38602c' }
  },
  autumn: {
    eiche: { c: ['#8a4f2a', '#a86635', '#c08346', '#d6a465'], dark: '#633518' },
    birke: { c: ['#c79420', '#dcae31', '#ebc650', '#f5dc83'], dark: '#9a6d14' },
    ahorn: { c: ['#b23a1e', '#cf5427', '#e57a35', '#f3a558'], dark: '#832715' },
    kirsche: { c: ['#a8402a', '#c45a34', '#d97b48', '#eaa26d'], dark: '#7a2c1f' },
    ulme: { c: ['#b08a24', '#c7a237', '#d9b950', '#e9d17c'], dark: '#7f6118' }
  }
};

/** Farben und Merkmale eines Baums; base ist der Eintrag aus SPECIES. */
export function treeLook(species, base, season) {
  const leafy = species !== 'tanne';
  const blossom = species === 'kirsche' && (season === 'classic' || season === 'spring');
  return {
    pal: { ...base, ...(TREES[season] && TREES[season][species]) },
    bare: leafy && season === 'winter',
    blossom,
    fruit: species === 'kirsche' && season === 'summer',
    litter: blossom || (leafy && season === 'autumn'),
    tint: season === 'autumn' ? ['#7a2c12', '#f0cf60'] : ['#2f5a4a', '#d9c36a']
  };
}

const SUMMER_GROUND = {
  hillFar: '#c4d8bf', hillNear: '#a9c4a3', groundA: '#b3cb8f', groundB: '#85a864',
  grass: '#6f9653', grassLight: '#c3d89c', bird: '#33413a'
};

/** Feste Bodenfarben, unabhängig vom Hell/Dunkel-Thema. */
export const GROUND = {
  classic: SUMMER_GROUND,
  summer: SUMMER_GROUND,
  spring: {
    hillFar: '#cbe0bd', hillNear: '#aed09b', groundA: '#bfdb8e', groundB: '#8dbb62',
    grass: '#6fa24c', grassLight: '#d3ea9f', bird: '#33413a'
  },
  autumn: {
    hillFar: '#dccdb0', hillNear: '#c7ad84', groundA: '#cfc07f', groundB: '#a99a58',
    grass: '#94843f', grassLight: '#dccb88', bird: '#40382f'
  },
  winter: {
    hillFar: '#dde9f3', hillNear: '#c9dae7', groundA: '#f7fbfe', groundB: '#dfeaf3',
    grass: '#b3a67e', grassLight: '#c9bf9c', bird: '#3a4a52'
  }
};

/** Farben von Laub und Blütenblättern, die am Boden liegen oder im Wind treiben. */
export const DRIFT_COLORS = {
  spring: ['#f3c6d0', '#fbe3e8', '#ffffff'],
  autumn: ['#d8702f', '#e3b13c', '#a9552b']
};
