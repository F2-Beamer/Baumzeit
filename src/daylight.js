// Licht nach Uhrzeit: Himmel, Sonne, Mond und Sterne sowie die Einfärbung des Waldes.
// Reine Funktionen ohne DOM. Sonnenzeiten: feste Monatswerte für Mitteleuropa.

import { mix, mulberry32 } from './draw.js';

// [Aufgang, Untergang] zur Monatsmitte in Stunden Normalzeit
const SUN = [
  [8.2, 16.8], [7.5, 17.7], [6.5, 18.5], [5.5, 19.2], [4.6, 20.0], [4.2, 20.5],
  [4.5, 20.4], [5.2, 19.6], [5.9, 18.5], [6.7, 17.4], [7.5, 16.6], [8.2, 16.2]
];

const LOOKS = {
  night: { skyA: '#0d1733', skyB: '#2f4170', light: [0.46, 0.55, 0.8], night: 1 },
  dawn: { skyA: '#7fa3d1', skyB: '#f8c7ae', light: [1, 0.9, 0.86], night: 0 },
  day: { skyA: '#8cc3ea', skyB: '#dcf0f8', light: [1, 1, 1], night: 0 },
  dusk: { skyA: '#5b5f9c', skyB: '#f7a268', light: [1, 0.84, 0.72], night: 0 }
};

function summerTime(date) {
  const year = date.getFullYear();
  const standard = Math.max(new Date(year, 0, 1).getTimezoneOffset(), new Date(year, 6, 1).getTimezoneOffset());
  return date.getTimezoneOffset() < standard ? 1 : 0;
}

/** Sonnenauf- und -untergang in Stunden Ortszeit, zwischen den Monatsmitten fließend. */
export function sunTimes(date) {
  const days = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const position = date.getMonth() + (date.getDate() - 0.5) / days - 0.5;
  const from = Math.floor(position);
  const t = position - from;
  const a = SUN[(from + 12) % 12];
  const b = SUN[(from + 13) % 12];
  const shift = summerTime(date);
  return { rise: a[0] + (b[0] - a[0]) * t + shift, set: a[1] + (b[1] - a[1]) * t + shift };
}

function blend(from, to, t) {
  return {
    skyA: mix(from.skyA, to.skyA, t),
    skyB: mix(from.skyB, to.skyB, t),
    light: from.light.map((v, i) => v + (to.light[i] - v) * t),
    night: from.night + (to.night - from.night) * t
  };
}

/**
 * Lichtstimmung zu einem Zeitpunkt.
 * phase: night, dawn, day oder dusk; sun/moon: Weg über den Himmel (0…1) oder null.
 */
export function lightAt(date, winter = false) {
  const { rise, set } = sunTimes(date);
  const hour = date.getHours() + date.getMinutes() / 60;
  const keys = [
    [0, 'night'], [rise - 0.8, 'night'], [rise, 'dawn'], [rise + 1.3, 'day'],
    [set - 1.4, 'day'], [set, 'dusk'], [set + 0.8, 'night'], [24, 'night']
  ];
  const next = keys.findIndex(([at]) => hour < at);
  const [t0, from] = keys[next - 1];
  const [t1, to] = keys[next];
  const look = blend(LOOKS[from], LOOKS[to], (hour - t0) / (t1 - t0));
  if (winter) {
    // Wintertage sind blasser als Sommertage.
    look.skyA = mix(look.skyA, '#dfeaf4', 0.4 * (1 - look.night));
    look.skyB = mix(look.skyB, '#eef4f9', 0.3 * (1 - look.night));
    // Schnee reflektiert: nachts heller und weniger blau, damit kahle Bäume sichtbar bleiben.
    look.light = look.light.map((v, i) => v + ([0.5, 0.58, 0.72][i] - v) * look.night);
  }
  let phase = 'night';
  if (hour >= rise - 0.5 && hour < rise + 1) phase = 'dawn';
  else if (hour >= rise + 1 && hour < set - 1) phase = 'day';
  else if (hour >= set - 1 && hour < set + 0.5) phase = 'dusk';
  const dark = 24 - (set - rise);
  const sinceSet = (hour - set + 24) % 24;
  return {
    ...look,
    phase,
    sun: hour > rise - 0.3 && hour < set + 0.3 ? (hour - rise) / (set - rise) : null,
    moon: look.night > 0.3 ? sinceSet / dark : null,
    height: 0.45 + (set - rise - 8) * 0.06 // Sommersonne steht höher.
  };
}

// Nachts werden dunkle Töne leicht aufgehellt, sonst versinken Stämme im Himmel.
const LIFT = [0.07, 0.09, 0.14];

/** Färbt eine Farbe so ein, wie es der Lichtfilter mit dem Wald macht. */
export function litColor(color, light) {
  const value = parseInt(color.slice(1), 16);
  return '#' + [16, 8, 0].map((shift, i) => (
    Math.round(Math.min(255, ((value >> shift) & 255) * light.light[i] + 255 * LIFT[i] * light.night)).toString(16).padStart(2, '0')
  )).join('');
}

/** Inhalt des Filters, der Wiese und Bäume einfärbt. */
export function lightMatrix({ light, night }) {
  const [r, g, b] = light.map((v) => v.toFixed(3));
  const [lr, lg, lb] = LIFT.map((v) => (v * night).toFixed(3));
  return `<feColorMatrix type="matrix" values="${r} 0 0 0 ${lr} 0 ${g} 0 0 ${lg} 0 0 ${b} 0 ${lb} 0 0 0 1 0"/>`;
}

/** Himmel im Ausschnitt { x, y, w, h, horizon }. */
export function skySVG(light, { x, y, w, h, horizon }) {
  const zoom = Math.max(1, w / 900);
  const space = horizon - y;
  const arc = (t, height) => [
    (x + w * (0.08 + 0.84 * t)).toFixed(1),
    (horizon - Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * space * height + 8).toFixed(1)
  ];
  let out = `<defs><linearGradient id="forestSky" x1="0" y1="0" x2="0" y2="1">`
    + `<stop offset="0%" stop-color="${light.skyA}"/><stop offset="${Math.round((space / h) * 100)}%" stop-color="${light.skyB}"/></linearGradient></defs>`
    + `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#forestSky)"/>`;

  if (light.night > 0.05) {
    const rnd = mulberry32(4711);
    let stars = '';
    for (let i = 0; i < 70; i += 1) {
      const sx = (x + rnd() * w).toFixed(1);
      const sy = (y + Math.pow(rnd(), 1.4) * space * 0.95).toFixed(1);
      stars += `<circle cx="${sx}" cy="${sy}" r="${((0.5 + rnd() * 0.9) * zoom).toFixed(2)}" opacity="${(0.45 + rnd() * 0.55).toFixed(2)}"/>`;
    }
    out += `<g class="bz-stars" fill="#f4f1de" opacity="${light.night.toFixed(2)}">${stars}</g>`;
  }
  if (light.sun !== null) {
    const [sx, sy] = arc(light.sun, Math.min(0.86, light.height));
    const low = light.phase === 'day' ? 0 : 1;
    const color = low ? '#ffd08a' : '#fff3c4';
    const disc = (r, opacity) => `<circle cx="${sx}" cy="${sy}" r="${(r * zoom).toFixed(1)}" fill="${color}" opacity="${opacity}"/>`;
    out += `<g class="bz-sun">${disc(46, 0.12)}${disc(31, 0.2)}${disc(17, 1)}</g>`;
  }
  if (light.moon !== null) {
    const [mx, my] = arc(light.moon, 0.8);
    const r = 14 * zoom;
    out += `<g class="bz-moon" opacity="${light.night.toFixed(2)}" transform="translate(${mx} ${my})">`
      + `<circle r="${(r * 2.1).toFixed(1)}" fill="#dfe8ff" opacity=".1"/>`
      + `<path d="M${(r * 0.35).toFixed(1)} ${(-r * 0.94).toFixed(1)}A${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(r * 0.94).toFixed(1)} ${(r * 0.35).toFixed(1)}`
      + `A${(r * 0.82).toFixed(1)} ${(r * 0.82).toFixed(1)} 0 0 1 ${(r * 0.35).toFixed(1)} ${(-r * 0.94).toFixed(1)}Z" fill="#f6f2dc"/></g>`;
  }
  return out;
}
