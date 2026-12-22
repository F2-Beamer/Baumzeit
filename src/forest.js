// Die große Wald-Ansicht als SVG – inklusive Weihnachtszeit (Christbaum, Schnee).
// Reine String-Erzeugung ohne DOM, damit App und Vorschau dieselbe Szene nutzen.

import { treeSVG, stageForMinutes, meadowStageForMinutes, mulberry32 } from './trees.js';
import { layoutForest, gridRange, spotCenter, FOREST_CENTER } from './forest-layout.js';
import { groundCover } from './meadow.js';
import { christmasState, christmasTreeSVG } from './christmas.js';

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Standard: Farben kommen aus den CSS-Variablen (Hell/Dunkel-Theme).
export const VAR_PALETTE = {
  skyA: 'var(--forest-sky-a)',
  skyB: 'var(--forest-sky-b)',
  hillFar: 'var(--forest-hill-far)',
  hillNear: 'var(--forest-hill-near)',
  groundA: 'var(--forest-ground-a)',
  groundB: 'var(--forest-ground-b)',
  grass: 'var(--forest-grass)',
  grassLight: 'var(--forest-grass-light)',
  bird: 'var(--forest-bird, #33413a)'
};

// Feste Winterfarben für eigenständige Vorschau-Dateien (ohne CSS-Kontext).
export const WINTER_PALETTE = {
  skyA: '#eaf3fc',
  skyB: '#ccdff1',
  hillFar: '#dde9f3',
  hillNear: '#c9dae7',
  groundA: '#f7fbfe',
  groundB: '#dfeaf3',
  grass: '#b3a67e',
  grassLight: '#c9bf9c',
  bird: '#3a4a52'
};

// Vogel-Bonus: 3 Vögel ab 5 Lerntagen, 4 ab 10, 5 ab 15.
export function birdCountForStreak(streak) {
  const n = Number(streak);
  if (!Number.isFinite(n) || n < 5) return 0;
  if (n >= 15) return 5;
  if (n >= 10) return 4;
  return 3;
}

// Feste Formation, damit die Szene bei jedem Rendern gleich aussieht.
const BIRD_LAYOUT = [
  { x: 0, y: 0, scale: 0.80 },
  { x: 27, y: -16, scale: 0.66 },
  { x: 51, y: 7, scale: 0.54 },
  { x: 74, y: -9, scale: 0.60 },
  { x: 97, y: -24, scale: 0.50 }
];

function birdSVG(x, y, scale, color, index) {
  const delay = (-index * 0.15).toFixed(2);
  return '<g class="bz-bird" transform="translate(' + x + ' ' + y + ') scale(' + scale + ')">'
    + '<g transform="translate(1 -4)">'
    + '<g class="bz-wing bz-wing-far" style="animation-delay:' + delay + 's">'
    + '<path d="M0 0 C-5 -6 -10 -11 -14 -16 C-7 -14 -2 -9 0 -3 Z" fill="' + color + '" opacity=".55"/>'
    + '</g>'
    + '</g>'
    + '<path d="M-11 -1 L-20 -5 L-18 0 L-21 4 L-11 3 Z" fill="' + color + '"/>'
    + '<path d="M-12 0 C-9 -5 -2 -6 4 -4 C8 -3 10 -1 10 1 C10 4 5 6 0 6 C-6 5 -10 3 -12 0 Z" fill="' + color + '"/>'
    + '<circle cx="9" cy="-3" r="3.6" fill="' + color + '"/>'
    + '<path d="M12.2 -4 L18 -2 L12.2 0 Z" fill="#c08a4c"/>'
    + '<circle cx="10.6" cy="-4.2" r=".75" fill="#eef5ea"/>'
    + '<g transform="translate(1 -4)">'
    + '<g class="bz-wing bz-wing-near" style="animation-delay:' + delay + 's">'
    + '<path d="M0 0 C3 -9 9 -14 15 -14 C13 -7 8 -2 1 0 Z" fill="' + color + '"/>'
    + '</g>'
    + '</g>'
    + '</g>';
}

function birdFlockHTML(vbY, vbH, zoom, count, color) {
  const layout = BIRD_LAYOUT.slice(0, count);
  const birds = layout.map((b, i) => birdSVG(b.x, b.y, b.scale, color, i)).join('');
  return '<g transform="translate(0 ' + (vbY + vbH * 0.16).toFixed(1) + ')">'
    + '<g class="bz-bird-flock"><g transform="scale(' + zoom.toFixed(2) + ')">' + birds + '</g></g>'
    + '</g>';
}

function flakeField(vbX, vbY, vbW, zoom) {
  const rnd = mulberry32(20261224);
  let out = '';
  for (let i = 0; i < 30; i += 1) {
    const x = (vbX + rnd() * vbW).toFixed(1);
    const y = (vbY + rnd() * 60).toFixed(1);
    const r = ((1 + rnd() * 1.7) * zoom).toFixed(2);
    const dur = (9 + rnd() * 8).toFixed(1);
    const delay = (-rnd() * dur).toFixed(1);
    const op = (0.45 + rnd() * 0.4).toFixed(2);
    out += '<circle class="bz-flake" cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#ffffff" opacity="' + op
      + '" style="animation-duration:' + dur + 's;animation-delay:' + delay + 's"/>';
  }
  return out;
}

// Bewusst SMIL statt CSS: Eine CSS-Animation legt den Baum in eine eigene Ebene,
// er läge dann beim Wachsen vor Bäumen, die eigentlich vor ihm stehen.
function growAnimation(elapsed) {
  return '<animateTransform attributeName="transform" type="scale" dur="1.5s" begin="' + -Math.round(elapsed) + 'ms"'
    + ' values="0;1.04;1" keyTimes="0;.7;1" calcMode="spline" keySplines=".2 .7 .3 1;.4 0 .6 1"/>';
}

// Alle Felder in einem Pfad, damit auch große Wälder schnell bleiben.
function plantingGrid({ cols, rows }) {
  let d = '';
  for (let r = rows[0]; r <= rows[1]; r += 1) {
    for (let c = cols[0]; c <= cols[1]; c += 1) {
      const { x, y } = spotCenter({ c, r });
      d += `M${x - 20} ${y}a20 8 0 1 0 40 0a20 8 0 1 0 -40 0`;
    }
  }
  return `<path class="bz-grid" data-cols="${cols}" data-rows="${rows}" d="${d}"/>`;
}

/**
 * Wald-Szene.
 * @param {Array} sessions gepflanzte Sessions
 * @param {{date?: Date|number|string, christmas?: boolean, palette?: object, streak?: number, grow?: {id: string, elapsed: number},
 *   edit?: {selected: string|null}}} options
 *   grow: frisch gepflanzter Baum, der noch wächst (elapsed in Millisekunden)
 *   edit: Raster zum Umpflanzen anzeigen
 */
export function forestSceneHTML(sessions, options = {}) {
  const date = options.date === undefined ? new Date() : new Date(options.date);
  const xmas = options.christmas === false ? null : christmasState(date);
  const winter = !!(xmas && xmas.active);
  const palette = options.palette || VAR_PALETTE;
  const birdCount = birdCountForStreak(options.streak);

  const trees = (sessions || []).filter((s) => s && Number(s.minutes) > 0);
  if (!trees.length && !winter) {
    return '<div class="empty-state">Noch kein Baum gepflanzt.<br>Starte deine erste Session – der Wald wächst mit jeder Minute.</div>';
  }

  const groundY = 318;
  const n = trees.length;
  const spots = layoutForest(trees);
  const placed = trees
    .map((s, i) => ({ s, ...spots[i] }))
    .sort((a, b) => a.y - b.y || a.x - b.x);

  const range = options.edit && placed.length ? gridRange(placed.map((p) => p.spot)) : null;
  const gridFrom = range && spotCenter({ c: range.cols[0], r: range.rows[0] });
  const gridTo = range && spotCenter({ c: range.cols[1] + 1, r: range.rows[1] });

  // Christbaum rechts neben dem Hain, deutlich größer als die Waldbäume.
  const xmasBaseY = groundY + 12;
  const forestEdge = placed.reduce((edge, p) => Math.max(edge, p.x + 55 * p.scale), range ? gridTo.x - 40 : 0);
  const xmasX = placed.length ? Math.max(735, forestEdge + 150) : FOREST_CENTER.x;
  const xmasBox = winter ? { x: xmasX - 100, y: xmasBaseY - 300, w: 200, h: 300 } : null;

  // Ausschnitt auf vorhandene Bäume zoomen (mit Rand), damit der Wald die Fläche füllt.
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const include = (x, y, w, h) => {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x + w);
    maxY = Math.max(maxY, y + h);
  };
  for (const p of placed) {
    include(p.x - 50 * p.scale, p.y - 132 * p.scale, 100 * p.scale, 136 * p.scale);
  }
  if (range) include(gridFrom.x - 20, gridFrom.y, gridTo.x - gridFrom.x, gridTo.y - gridFrom.y);
  if (xmasBox) include(xmasBox.x, xmasBox.y, xmasBox.w, xmasBox.h);

  minX -= 44;
  maxX += 44;
  minY -= 36;
  maxY = Math.max(groundY + 28, maxY + 34);
  // Seitenverhältnis begrenzen: breite Wälder bekommen mehr Himmel, schmale mehr Wiese daneben.
  const minAspect = placed.length ? 1.54 : 2.6;
  const maxAspect = 3;
  if ((maxX - minX) / (maxY - minY) > maxAspect) {
    minY = maxY - (maxX - minX) / maxAspect;
  } else if ((maxX - minX) / (maxY - minY) < minAspect) {
    const extra = (maxY - minY) * minAspect - (maxX - minX);
    minX -= extra / 2;
    maxX += extra / 2;
  }
  const vbX = Math.round(minX);
  const vbY = Math.round(minY);
  const vbW = Math.round(maxX - minX);
  const vbH = Math.round(maxY - minY);
  const right = vbX + vbW;
  const bottom = vbY + vbH;
  // Schneeflocken und Vögel wachsen mit dem Ausschnitt, sonst verschwinden sie im großen Wald.
  const zoom = Math.max(1, vbW / 900);

  const bank = (at, y, rx, ry, opacity) => '<ellipse cx="' + Math.round(vbX + vbW * at) + '" cy="' + y
    + '" rx="' + Math.round(vbW * rx) + '" ry="' + ry + '" fill="#ffffff" opacity="' + opacity + '"/>';
  const snowBanks = winter
    ? bank(0.17, groundY + 2, 0.22, 15, '.45') + bank(0.5, groundY + 5, 0.25, 17, '.38') + bank(0.82, groundY + 3, 0.2, 15, '.42')
    : '';

  // Die Wiese beginnt immer hinter dem hintersten Baum.
  const horizon = Math.round(Math.min(222, ...placed.slice(0, 1).map((p) => p.y - 14), ...(range ? [gridFrom.y - 14] : [])));
  const at = (t) => Math.round(vbX + vbW * t);
  const meadowPath = `M${vbX} ${horizon + 4} C${at(0.17)} ${horizon - 12} ${at(0.29)} ${horizon + 8} ${at(0.46)} ${horizon - 2}`
    + ` S${at(0.79)} ${horizon - 12} ${right} ${horizon + 4} V${bottom} H${vbX} Z`;
  const hill = (t, rx, ry, color, opacity) => `<ellipse cx="${at(t)}" cy="${horizon + 30}" rx="${Math.round(vbW * rx)}" ry="${Math.round(ry * zoom)}" fill="${color}" opacity="${opacity}"/>`;
  const cover = groundCover({ x: vbX, y: horizon, w: vbW, h: bottom - horizon, winter, palette });

  const hills = `
    <defs>
      <linearGradient id="forestSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${palette.skyA}"/>
        <stop offset="100%" stop-color="${palette.skyB}"/>
      </linearGradient>
      <linearGradient id="forestGround" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${palette.groundA}"/>
        <stop offset="100%" stop-color="${palette.groundB}"/>
      </linearGradient>
    </defs>
    <rect x="${vbX}" y="${vbY}" width="${vbW}" height="${vbH}" fill="url(#forestSky)"/>
    ${hill(0.2, 0.29, 72, palette.hillFar, 0.55)}
    ${hill(0.8, 0.31, 77, palette.hillFar, 0.5)}
    ${hill(0.5, 0.4, 62, palette.hillNear, 0.45)}
    <path class="bz-meadow" d="${meadowPath}" fill="url(#forestGround)"/>
    ${snowBanks}
    ${cover}
  `;

  const treeGroups = placed.map(({ s, scale, x, y }) => {
    const stage = stageForMinutes(s.minutes);
    const meadowStage = meadowStageForMinutes(s.minutes);
    const inner = treeSVG(s.species, stage, s.seed, '', winter, meadowStage)
      .replace(/^<svg[^>]*>/, '')
      .replace(/<\/svg>$/, '')
      .replace(/<ellipse[^>]*cx="50"[^>]*cy="133"[^>]*\/>/, ''); // Bodenschatten durch flacheren ersetzen
    const growing = options.grow && options.grow.id === s.id;
    const shadow = `<ellipse cx="51" cy="132.4" rx="${stage < 2 ? 9 : 22}" ry="3" fill="#1d2b20" opacity=".2"/>`;
    // Nullpunkt ist der Stammfuß, damit der Baum von dort aus wachsen kann.
    const chosen = options.edit && options.edit.selected === s.id;
    return `<g class="bz-tree${chosen ? ' is-selected' : ''}" data-tree="${esc(s.id)}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale.toFixed(3)})">`
      + (growing ? '<g class="bz-grow">' + growAnimation(options.grow.elapsed) : '')
      + `<g transform="translate(-50 -132)">${shadow}${inner}</g>`
      + (growing ? '</g>' : '') + '</g>';
  }).join('');

  const xmasTip = xmasBox
    ? 'Weihnachtsbaum · ' + xmas.day + '. Dezember · '
      + xmas.candles + ' ' + (xmas.candles === 1 ? 'Kerze' : 'Kerzen') + ', '
      + xmas.balls + ' ' + (xmas.balls === 1 ? 'Kugel' : 'Kugeln')
      + (xmas.star ? ' · Stern an der Spitze' : '')
    : '';

  const xmasTree = xmasBox
    ? '<g class="christmas-tree" transform="translate(' + xmasBox.x.toFixed(1) + ' ' + xmasBox.y.toFixed(1) + ') scale(1)">'
      + '<title>' + esc(xmasTip) + '</title>'
      + christmasTreeSVG({ ornaments: xmas.ornaments, star: xmas.star })
        .replace(/^<svg[^>]*>/, '')
        .replace(/<\/svg>$/, '')
      + '</g>'
    : '';

  const birds = birdCount ? birdFlockHTML(vbY, vbH, zoom, birdCount, palette.bird || '#33413a') : '';
  const birdFlyFrom = Math.round(vbX - 150 * zoom);
  const birdFlyTo = Math.round(right + 80);
  const birdStill = Math.round(vbX + vbW * 0.28);
  const birdLabel = birdCount ? ` und ${birdCount} Vögeln` : '';
  const label = winter
    ? `Verschneiter Wald mit ${n} Bäumen${birdLabel} und Weihnachtsbaum`
    : `Wald mit ${n} Bäumen${birdLabel}`;

  const scene = `<div class="forest-scene${winter ? ' winter' : ''}${range ? ' editing' : ''}" role="img" aria-label="${esc(label)}">
    <svg viewBox="${vbX} ${vbY} ${vbW} ${vbH}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <style>
        .bz-flake{animation-name:bzFall;animation-timing-function:linear;animation-iteration-count:infinite}
        @keyframes bzFall{0%{transform:translateY(-40px);opacity:0}12%{opacity:.9}88%{opacity:.9}100%{transform:translateY(${vbH}px);opacity:0}}
        .bz-bird-flock{animation:bzBirdsFly 34s linear infinite;animation-delay:-8s;opacity:0}
        @keyframes bzBirdsFly{0%{transform:translateX(${birdFlyFrom}px);opacity:0}8%{opacity:.82}88%{opacity:.82}100%{transform:translateX(${birdFlyTo}px);opacity:0}}
        .bz-wing{transform-box:fill-box}
        .bz-wing-near{transform-origin:0% 100%;animation:bzWingNear .68s ease-in-out infinite}
        .bz-wing-far{transform-origin:100% 100%;animation:bzWingFar .68s ease-in-out infinite}
        @keyframes bzWingNear{0%,100%{transform:rotate(-10deg)}50%{transform:rotate(38deg)}}
        @keyframes bzWingFar{0%,100%{transform:rotate(38deg)}50%{transform:rotate(-10deg)}}
        @media (prefers-reduced-motion: reduce){
          .bz-flake{animation:none;opacity:.5}
          .bz-bird-flock{animation:none;opacity:.82;transform:translateX(${birdStill}px)}
          .bz-wing-near,.bz-wing-far{animation:none}
          .bz-wing-near{transform:rotate(16deg)}
          .bz-wing-far{transform:rotate(18deg)}
        }
      </style>
      ${hills}
      ${birds}
      ${range ? plantingGrid(range) : ''}
      ${treeGroups}
      ${range ? '<ellipse class="bz-target" rx="24" ry="10"/>' : ''}
      ${xmasTree}
      ${winter ? flakeField(vbX, vbY, vbW, zoom) : ''}
    </svg>
  </div>`;

  if (!placed.length) {
    return scene + '<div class="empty-state">Noch kein Baum gepflanzt.<br>Starte deine erste Session – der Wald wächst mit jeder Minute.</div>';
  }
  return scene;
}
