// Zeichnungen der Belohnungen: Bach, Bank, Teich, Laterne und Holzschild.
// Nullpunkt der Gegenstände ist die Mitte am Boden.

import { mulberry32, Pen, blade } from './draw.js';

const WATER = {
  open: { light: '#a5d3e0', deep: '#5f9fb9', rim: '#8a8a5e', shine: '#e9f7fa' },
  autumn: { light: '#9fc3cb', deep: '#5c8b9c', rim: '#8f7a4c', shine: '#e3eff0' },
  winter: { light: '#dbeaf3', deep: '#a9c8da', rim: '#f4f9fc', shine: '#ffffff' }
};
const waterFor = (season) => WATER[season] || WATER.open;
const LEAVES = ['#d9822b', '#c4532a', '#e0b23c'];

const stone = (x, y, r, snow) => `<ellipse cx="${x.toFixed(1)}" cy="${(y + r * 0.18).toFixed(1)}" rx="${(r * 1.12).toFixed(1)}" ry="${(r * 0.62).toFixed(1)}" fill="#7f857f"/>`
  + `<ellipse cx="${(x - r * 0.12).toFixed(1)}" cy="${(y - r * 0.08).toFixed(1)}" rx="${(r * 0.92).toFixed(1)}" ry="${(r * 0.46).toFixed(1)}" fill="${snow ? '#f6fafd' : '#a9aea6'}"/>`;

// Schilf mit Kolben; im Herbst und Winter strohgelb.
function reeds(rnd, x, y, count, size, season) {
  const dry = season === 'autumn' || season === 'winter';
  const leaves = new Pen();
  const heads = new Pen();
  for (let i = 0; i < count; i += 1) {
    const px = x + (i - (count - 1) / 2) * 3.2 * size + (rnd() - 0.5) * 2;
    const height = (15 + rnd() * 9) * size;
    const lean = (rnd() - 0.5) * 0.3;
    blade(leaves, px, y, -Math.PI / 2 + lean, height, 1.1 * size, (rnd() - 0.5) * 4);
    if (i % 2 === 0) {
      const tx = px + Math.sin(lean) * height;
      const ty = y - Math.cos(lean) * height;
      blade(heads, tx, ty + 3 * size, -Math.PI / 2 + lean, 7 * size, 1.9 * size);
    }
  }
  return leaves.fill(dry ? '#b59d5c' : '#5d8f4a') + heads.fill('#6d4a2c');
}

/** Mittellinie des Bachs an der Stelle x. */
const streamLine = (x, { y, size }) => y + (Math.sin(x / (74 * size)) * 4 + Math.sin(x / (31 * size) + 1.3) * 1.4) * size;

function streamBand(area, half) {
  const { x, w, size } = area;
  const step = Math.max(12, w / 60);
  const top = [];
  const low = [];
  for (let px = x - 10; px <= x + w + 10 + step; px += step) {
    const mid = streamLine(px, area);
    const width = half * (1 + 0.16 * Math.sin(px / (53 * size) + 2));
    top.push(`${px.toFixed(1)} ${(mid - width).toFixed(1)}`);
    low.unshift(`${px.toFixed(1)} ${(mid + width).toFixed(1)}`);
  }
  return `M${top.join('L')}L${low.join('L')}Z`;
}

function streamThread(area, offset) {
  const step = Math.max(12, area.w / 60);
  const points = [];
  for (let px = area.x; px <= area.x + area.w + step; px += step) {
    points.push(`${px.toFixed(1)} ${(streamLine(px, area) + offset * area.size).toFixed(1)}`);
  }
  return `M${points.join('L')}`;
}

/** Bach quer durchs Bild. area: { x, w, y (Mitte), size } */
export function streamSVG(area, season) {
  const { x, w, size } = area;
  const c = waterFor(season);
  const winter = season === 'winter';
  const rnd = mulberry32(4711);
  let back = '';
  let front = '';
  const count = Math.max(5, Math.round(w / (95 * size)));
  for (let i = 0; i < count; i += 1) {
    const px = x + w * ((i + 0.2 + rnd() * 0.6) / count);
    const mid = streamLine(px, area);
    const kind = rnd();
    if (kind < 0.42) back += reeds(rnd, px, mid - 8 * size, 4 + Math.floor(rnd() * 3), size, season);
    else if (kind < 0.8) back += stone(px, mid - 9 * size, (3.4 + rnd() * 2.6) * size, winter);
    else back += stone(px, mid + (rnd() - 0.5) * 5 * size, (3 + rnd() * 2) * size, winter);
    if (rnd() < 0.5) front += stone(px + 30 * size, streamLine(px + 30 * size, area) + 10 * size, (3 + rnd() * 3) * size, winter);
  }
  let leaves = '';
  if (season === 'autumn') {
    for (let i = 0; i < count * 2; i += 1) {
      const px = x + rnd() * w;
      leaves += `<ellipse cx="${px.toFixed(1)}" cy="${(streamLine(px, area) + (rnd() - 0.5) * 9 * size).toFixed(1)}" rx="${(2.2 * size).toFixed(1)}" ry="${(1.1 * size).toFixed(1)}" fill="${LEAVES[i % 3]}"/>`;
    }
  }
  // Im Winter friert der Rand zu, in der Mitte fließt noch ein schmaler Streifen.
  return '<g class="bz-stream">'
    + `<path d="${streamBand(area, 11.5 * size)}" fill="${c.rim}"/>`
    + `<path d="${streamBand(area, 9.4 * size)}" fill="${c.light}"/>`
    + `<path d="${streamBand(area, (winter ? 4 : 6.4) * size)}" fill="${winter ? '#6f9db6' : c.deep}" opacity="${winter ? 0.9 : 0.62}"/>`
    + `<path d="${streamThread(area, -3.2)}" fill="none" stroke="${c.shine}" stroke-width="${(1.1 * size).toFixed(1)}" stroke-dasharray="${26 * size} ${58 * size}" stroke-linecap="round" opacity=".6"/>`
    + `${leaves}${back}${front}</g>`;
}

/** Bewegtes Glitzern auf dem Bach, für die Ebene über dem Wald. */
export function streamGlitter(area, dim) {
  const gap = (area.size * 84).toFixed(0);
  const dash = (area.size * 13).toFixed(0);
  const line = (offset, seconds) => `<path class="bz-flow" style="animation-duration:${seconds}s;--bz-flow:-${(Number(gap) + Number(dash)) * 2}px" d="${streamThread(area, offset)}" stroke-dasharray="${dash} ${gap}"/>`;
  return `<g fill="none" stroke="#ffffff" stroke-width="${(1.3 * area.size).toFixed(1)}" stroke-linecap="round" opacity="${dim ? 0.22 : 0.6}">${line(-1, 9)}${line(2.6, 12)}</g>`;
}

export function pondSVG(season) {
  const c = waterFor(season);
  const winter = season === 'winter';
  const rnd = mulberry32(815);
  const lily = (x, y, r, flower) => `<path d="M${x} ${y}L${x + r} ${y - r * 0.22}A${r} ${r * 0.42} 0 1 1 ${x + r * 0.8} ${y - r * 0.3}Z" fill="#5f9a4c"/>`
    + (flower ? `<g transform="translate(${x - r * 0.2} ${y - 1})"><path d="M0 0C-5-1-5-4-4-5C-2-4-1-3 0 0C-2-4-1-7 0-7.6C1-7 2-4 0 0C1-3 2-4 4-5C5-4 5-1 0 0Z" fill="#fbe9f1"/><path d="M-1.6-.4C-1-3 1-3 1.6-.4Z" fill="#f2c14e"/></g>` : '');
  let surface = '';
  if (winter) {
    surface = '<path d="M-26-2L-12 1L-4-3L9 0L20-4M-12 1L-8 5M9 0L14 5" fill="none" stroke="#ffffff" stroke-width=".9" opacity=".85"/>'
      + '<path d="M-34-3C-24-8-12-8-6-6C-14-5-24-3-34-3Z" fill="#ffffff" opacity=".6"/>';
  } else {
    surface = `<path d="M-31-3H-16M-6-6H8M16 4H29M-20 5H-9" stroke="${c.shine}" stroke-width="1.1" stroke-linecap="round" opacity=".75"/>`;
    if (season === 'autumn') {
      for (let i = 0; i < 9; i += 1) surface += `<ellipse cx="${(-32 + rnd() * 62).toFixed(1)}" cy="${(-5 + rnd() * 10).toFixed(1)}" rx="2.4" ry="1.1" fill="${LEAVES[i % 3]}"/>`;
    } else {
      const bloom = season !== 'spring';
      surface += lily(-19, 1, 6.5, bloom) + lily(3, 4.5, 7, false) + lily(17, -1.5, 6, bloom);
    }
  }
  return `<ellipse cy=".5" rx="49" ry="13.6" fill="${c.rim}"/>`
    + `<ellipse rx="45.5" ry="11.4" fill="${c.light}"/>`
    + `<ellipse cx="2" cy="1.2" rx="36" ry="8" fill="${c.deep}" opacity="${winter ? 0.45 : 0.6}"/>`
    + surface
    + reeds(rnd, -36, -7, 6, 1, season) + reeds(rnd, 33, -8.5, 4, 0.85, season)
    + stone(-14, 12, 4.4, winter) + stone(-6, 13.2, 3, winter) + stone(38, 8, 4, winter);
}

export function benchSVG(season) {
  const plank = (y, x = 21) => `<rect x="${-x}" y="${y}" width="${x * 2}" height="3.6" rx="1" fill="#a8743f"/><rect x="${-x}" y="${y}" width="${x * 2}" height="1.2" rx=".6" fill="#c79255"/>`;
  const snow = (y, x) => `<path d="M${-x} ${y + 0.8}C${-x} ${y - 2.6} ${-x + 6} ${y - 2.4} ${-x + 10} ${y - 2}S${x - 8} ${y - 3} ${x} ${y + 0.8}Z" fill="#ffffff"/>`;
  return '<ellipse cx="1" cy=".6" rx="26" ry="3.4" fill="#1d2b20" opacity=".2"/>'
    + '<path d="M-16-3V-25M16-3V-25" stroke="#5c4028" stroke-width="2.6" stroke-linecap="round"/>'
    + plank(-25) + plank(-19.6)
    + '<path d="M-22-11H22L24-7.6H-24Z" fill="#b98148"/><path d="M-24-7.6H24V-5.6H-24Z" fill="#855a31"/><path d="M-23-9.4H23" stroke="#94652f" stroke-width=".7"/>'
    + '<path d="M-20-5.6V0M20-5.6V0" stroke="#5c4028" stroke-width="3" stroke-linecap="round"/>'
    + (season === 'winter' ? snow(-25, 21) + snow(-10.4, 22) : '');
}

export const LANTERN_HEIGHT = 25; // Höhe der Flamme über dem Boden

export function lanternSVG(snow) {
  return '<ellipse cy=".4" rx="5" ry="1.6" fill="#1d2b20" opacity=".22"/>'
    + '<path d="M0 0V-17" stroke="#4d3a2a" stroke-width="2.4" stroke-linecap="round"/>'
    + '<path d="M-5-18H5L4-32H-4Z" fill="#39424a"/><path d="M-3.4-19.4H3.4L2.7-30.6H-2.7Z" fill="#f7d98a"/>'
    + '<path d="M0-21.4C-2.4-22.6-1.4-25 0-28.4C1.4-25 2.4-22.6 0-21.4Z" fill="#f29a38"/>'
    + '<path d="M-6-32H6L0-37.4Z" fill="#2c343b"/><circle cy="-38.4" r="1.3" fill="none" stroke="#2c343b" stroke-width="1"/>'
    + (snow ? '<path d="M-6-32C-4-35-1-38 0-38C1-38 4-35 6-32C3-33-3-33-6-32Z" fill="#ffffff"/>' : '');
}

/** Lichtschein der Laterne; liegt außerhalb des Lichtfilters, damit er nachts hell bleibt. */
export function lanternGlow(x, y, covered) {
  return `<g class="bz-lantern-glow" transform="translate(${x.toFixed(1)} ${(y - LANTERN_HEIGHT).toFixed(1)})">`
    + '<circle r="46" fill="url(#bzLantern)"/>'
    + (covered ? '' : '<path d="M-3.4 5.6H3.4L2.7-5.6H-2.7Z" fill="#ffe9a8"/><path d="M0 3.6C-2.4 2.4-1.4 0 0-3.4C1.4 0 2.4 2.4 0 3.6Z" fill="#ff9d2e"/>') + '</g>';
}

export const LANTERN_GRADIENT = '<radialGradient id="bzLantern"><stop offset="0" stop-color="#ffd67a" stop-opacity=".75"/><stop offset=".35" stop-color="#ffc35a" stop-opacity=".28"/><stop offset="1" stop-color="#ffb84a" stop-opacity="0"/></radialGradient>';

export function signSVG(number, snow) {
  const half = 6.5 + String(number).length * 3;
  return '<ellipse cy=".4" rx="5" ry="1.6" fill="#1d2b20" opacity=".22"/>'
    + '<path d="M0 0V-14" stroke="#6b4a2c" stroke-width="2.6" stroke-linecap="round"/>'
    + `<rect x="${-half}" y="-25" width="${half * 2}" height="13" rx="1.8" fill="#8d6237"/><rect x="${-half + 1}" y="-24" width="${half * 2 - 2}" height="11" rx="1.2" fill="#dcb47c"/>`
    + `<text y="-15.2" text-anchor="middle" font-size="9.6" font-weight="700" font-family="Segoe UI, sans-serif" fill="#4a3018">${Number(number)}</text>`
    + (snow ? `<path d="M${-half} -24.4C${-half + 1}-28 ${half - 1}-27.4 ${half}-24.4Z" fill="#ffffff"/>` : '');
}

const deerIcon = '<path d="M9 27L10 18M13 27V18M24 27V18M27.5 27L26 18" stroke="#8a5a34" stroke-width="1.7" stroke-linecap="round"/><path d="M8 13C12 11 20 12 25 12L28 5L32 6C31 10 30 17 26 19C20 20 13 20 9 19C7 17 7 15 8 13Z" fill="#a9703f"/><path d="M27 6C28 3 31 2 33 4L37 7C36 8.5 33 9 31 8.500Z" fill="#a9703f"/><path d="M28 4L26 0L30 2.600Z" fill="#8a5a34"/><path d="M8 13C6.5 15 7 18 9 18C10 16 9.5 14 8 13Z" fill="#fff6e6"/>';

/** Kleines Bild für die Übersicht. */
export function rewardIcon(id) {
  const wrap = (box, inner) => `<svg viewBox="${box}" aria-hidden="true">${inner}</svg>`;
  if (id === 'bach') return wrap('0 0 40 30', '<path d="M0 6C14 2 26 4 40 1V29H0Z" fill="#9cc57c"/><path d="M22 3C10 9 32 13 20 19C12 23 10 26 8 29H28C29 25 40 21 36 14C33 9 24 8 27 3Z" fill="#6fafc8"/><path d="M24 6C18 9 33 13 27 18C22 21 19 24 18 28" fill="none" stroke="#e3f4f8" stroke-width="1.4" stroke-linecap="round"/>');
  if (id === 'bank') return wrap('-27 -30 54 34', benchSVG('summer'));
  if (id === 'teich') return wrap('-50 -34 100 50', pondSVG('summer'));
  return wrap('4 -2 36 31', deerIcon);
}
