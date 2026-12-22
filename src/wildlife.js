// Tiere, treibende Blätter und Wind. Alles liegt in einer eigenen SVG-Ebene über dem Wald,
// damit die Bäume nicht für jede Bewegung neu gezeichnet werden.

import { mulberry32 } from './draw.js';
import { DRIFT_COLORS } from './season.js';
import { streamGlitter } from './landscape.js';

const hare = `<g>
  <ellipse cx="-11" cy="-5" rx="2.8" ry="2.6" fill="#f6efe4"/>
  <path d="M-10 0C-14-5-11-13-3-13C3-13 8-10 8-4L8 0Z" fill="#a98763"/>
  <path d="M-9 0C-10-6-6-9-2-8C1-7 2-3 0 0Z" fill="#94734f"/>
  <path d="M4 0L5-6L8-6L8.5 0Z" fill="#b8966f"/>
  <path d="M5-17C2-22 1-28 3-31C6-29 7-23 7-18Z" fill="#94734f"/>
  <g class="bz-ear"><path d="M8-18C7-24 8-29 10-31C12-28 12-22 10-17Z" fill="#a98763"/><path d="M8.8-19C8.4-24 9-27 10-29C11-26 11-22 9.8-18.5Z" fill="#dcb09c"/></g>
  <ellipse cx="9" cy="-14.5" rx="5.4" ry="4.6" fill="#b08d68"/>
  <ellipse cx="12.4" cy="-13" rx="2.2" ry="1.9" fill="#e6d3bb"/>
  <circle cx="10" cy="-15.6" r=".95" fill="#2a211b"/><circle cx="14.3" cy="-13.8" r=".7" fill="#6b4a42"/>
</g>`;

const squirrel = `<g>
  <g class="bz-tail"><path d="M-4-1C-14-1-17-11-13-19C-10-25-2-25-1-20C-1-16-6-17-6-12C-6-8-3-6-2-3Z" fill="#b9602a"/><path d="M-6-3C-12-5-14-11-11-17C-9-21-5-22-3-20C-7-19-9-15-8-11C-8-7-6-5-4-3Z" fill="#d6834a"/></g>
  <path d="M-4 0C-7-7-3-14 3-14C7-13 8-6 6 0Z" fill="#b05a27"/>
  <path d="M2 0C1-6 3-11 6-11C8-8 8-3 6 0Z" fill="#f2e2cd"/>
  <path d="M3-19L3.4-24L6-20Z" fill="#8d431b"/><circle cx="6" cy="-16.5" r="4.3" fill="#b9602a"/>
  <circle cx="7.4" cy="-17.3" r=".9" fill="#24190f"/><circle cx="10.1" cy="-16" r=".6" fill="#4b2a1c"/>
  <path d="M4-10L9.4-9" stroke="#8d431b" stroke-width="1.6" stroke-linecap="round"/>
  <ellipse cx="10.4" cy="-9" rx="1.7" ry="2.1" fill="#8a6a32"/><path d="M8.7-10.2h3.4" stroke="#5e4520" stroke-width="1.1"/>
</g>`;

const hedgehog = `<g>
  <path d="M5 0C5-7 10-8 17-2C17 0 15 0 14 0Z" fill="#d2ab83"/>
  <path d="M-11 0L-13.5-2L-12-3.4L-14-5.4L-11.4-6L-12.4-9L-9.2-8.6L-9-11.6L-6-10.4L-4.6-13.4L-2-11.4L.6-13.6L2.6-11L5.6-12L6.4-9L9.4-8.6L9-6L11-4.4L9.4-2.6L10 0Z" fill="#6a5442"/>
  <path d="M-7-3l-1.6-2.6M-3-3.4l-1.4-3M1-3.6l-.8-3M5-3l-.4-3M-5-7l-1.2-2.4M-1-7.6l-.8-2.6M3-7l-.4-2.4" stroke="#a78c70" stroke-width=".8" stroke-linecap="round"/>
  <circle cx="17" cy="-2.2" r="1.1" fill="#2b2019"/><circle cx="12" cy="-4.2" r=".85" fill="#2b2019"/>
  <path d="M-6 0v1.2M-1 0v1.2M7 0v1.2M11 0v1.2" stroke="#8a6b50" stroke-width="1.6" stroke-linecap="round"/>
</g>`;

const robin = `<g>
  <path d="M0-2V1M3-2V1" stroke="#6b4b34" stroke-width=".7"/>
  <path d="M-6-6L-13-4L-12-7L-5-9Z" fill="#6a5946"/>
  <path d="M-7-6C-6-12 0-14 4-13C8-11 8-4 3-2C-2-1-6-2-7-6Z" fill="#85715a"/>
  <path d="M2-2C7-2 9-7 7.6-12C4-13 2-9 1-6Z" fill="#f3ede1"/>
  <path d="M3-6C2-11 4-16 8-16C10-14 9-7 6-5.4Z" fill="#e4692c"/>
  <circle cx="5.6" cy="-14.6" r="3.7" fill="#85715a"/><path d="M5.4-11C5-15 7-17 9-15.6C9.6-13 8-11 5.4-11Z" fill="#e4692c"/>
  <path d="M9-15.4L11.8-14.6L9-13.8Z" fill="#40352a"/><circle cx="6.9" cy="-15.4" r=".75" fill="#1f1914"/>
  <path d="M-6-7C-3-10 1-9 2-6C-1-4-4-4-6-7Z" fill="#6a5946"/>
</g>`;

const owl = `<g>
  <path d="M-3 0L-2.6-26H2.8L3.2 0Z" fill="#75583f"/><path d="M.8 0L1-26H2.8L3.2 0Z" fill="#573f2c"/><ellipse cx=".1" cy="-26" rx="3.4" ry="1.1" fill="#9a7a5b"/>
  <path d="M-7-37C-7-44-4-47 0-47C4-47 7-44 7-37C7-30 4-26 0-26C-4-26-7-30-7-37Z" fill="#8a6c4e"/>
  <path d="M-6-45L-6.6-50L-2-46.6ZM6-45L6.6-50L2-46.6Z" fill="#6d5239"/>
  <path d="M-4-35C-4-30-2-27.4 0-27.4C2-27.4 4-30 4-35Z" fill="#dcc7a6"/>
  <path d="M-2.4-33l1 1.2 1-1.2M.6-33l1 1.2 1-1.2M-1-30.4l1 1.2 1-1.2" stroke="#8a6c4e" stroke-width=".6" fill="none"/>
  <circle cx="-2.9" cy="-41" r="3.3" fill="#e6d6b9"/><circle cx="2.9" cy="-41" r="3.3" fill="#e6d6b9"/>
  <path d="M-.9-39.4L0-37L.9-39.4Z" fill="#c98a2f"/>
</g>`;
// Die Augen bleiben im Dunkeln hell und liegen deshalb außerhalb des Lichtfilters.
const owlEyes = '<g class="bz-blink"><circle cx="-2.9" cy="-41" r="2" fill="#ffc93d"/><circle cx="2.9" cy="-41" r="2" fill="#ffc93d"/>'
  + '<circle cx="-2.9" cy="-41" r="1" fill="#1c1510"/><circle cx="2.9" cy="-41" r="1" fill="#1c1510"/></g>';

// Fell im Winter graubraun, sonst rotbraun. Der Kopf dreht sich um den Halsansatz.
const deer = (winter) => {
  const [coat, dark, pale] = winter ? ['#8d7a66', '#6f5e4e', '#b7a690'] : ['#b0743f', '#8b5830', '#d6a878'];
  return `<g>
  <path d="M-12-20L-14-10L-12.5 0M12-20L11-10L12.5 0" fill="none" stroke="${dark}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M-19-29C-21-36-14-39-7-38C0-37 6-39 13-38C19-37 20-30 17-25C14-20 8-20 1-19.500C-5-19-9-19-13-18C-18-19-18-24-19-29Z" fill="${coat}"/>
  <path d="M-12-20C-5-22 8-22 16-25C13-20 8-19.5 1-19C-5-18.5-9-18.5-12-20Z" fill="${pale}"/>
  <path d="M-17-24L-18.5-11L-17.5 0M8-22L8.5-10L7.5 0" fill="none" stroke="${coat}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M-19.5-33C-22-30-21-24-18-23C-16-26-16.5-31-19.5-33Z" fill="#fff6e6"/>
  <g transform="translate(13 -32)"><g class="bz-graze">
    <path d="M-5-4C0-8 3-14 4-21L10-20C10-12 8-3 4 5C0 6-5 2-5-4Z" fill="${coat}"/>
    <path d="M5-24L3-31L4.5-34M4-30L6.5-32.500M8-24.500L8.5-31.500L10.5-34M8.6-29.500L6.6-32" fill="none" stroke="#6d5138" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M3-22C-1-27-5-28-6-27C-5-23-1-20 3-19.500Z" fill="${dark}"/>
    <path d="M3-22C4-26 9-27 12-24L20-19.500C21-17.5 19-16 16.5-16C12-15.5 8-15 5-17C3-18 2.5-20 3-22Z" fill="${coat}"/>
    <path d="M15.5-16.200C18-15.8 20.5-17 20-19.300L17.5-20.800Z" fill="${pale}"/>
    <circle cx="20" cy="-18.8" r="1.2" fill="#2a1f18"/><circle cx="10.5" cy="-21.5" r="1.1" fill="#21180f"/>
  </g></g>
</g>`;
};

/** Das Reh kommt morgens und abends, tagsüber an jedem zweiten Tag, nachts nie. */
export function deerVisits(date, phase) {
  if (phase === 'dawn' || phase === 'dusk') return true;
  return phase === 'day' && Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000) % 2 === 0;
}

// Am Ufer steht das Reh vor allen Bäumen, deshalb dort, wo es am wenigsten verdeckt.
function deerSpot(rnd, trees, things, { x, w, bank, bottom }, size, keepRightFree) {
  const y = (bank < bottom ? bank : bottom - 14 * size) + size;
  let best = null;
  for (let i = 0; i < 40; i += 1) {
    const px = x + w * (0.07 + rnd() * (keepRightFree ? 0.55 : 0.86));
    const near = (list, reach) => list.reduce((sum, t) => sum + Math.max(0, reach(t) + 24 * size - Math.abs(t.x - px)) * (y - t.y < 70 * size ? 1 : 0), 0);
    const cost = near(trees, (t) => 14 * t.scale) + 2 * near(things, (t) => t.half);
    if (!best || cost < best.cost) best = { cost, x: px, y };
  }
  return best;
}

const GROUND_ANIMALS = { hare, squirrel, hedgehog, robin };

/** Welche Tiere zu Jahreszeit und Tagesphase gehören. */
export function animalsFor(season, phase) {
  const awake = phase === 'day' || phase === 'dawn';
  const ground = {
    spring: awake ? 'hare' : null,
    autumn: awake ? 'squirrel' : 'hedgehog',
    winter: awake ? 'robin' : null
  }[season] || null;
  return {
    ground,
    butterflies: awake && (season === 'spring' || season === 'summer'),
    fireflies: !awake && season === 'summer',
    owl: phase === 'night'
  };
}

/** Freie Stelle, die kein Baum verdeckt; null, wenn keine zu finden ist. */
export function openSpot(rnd, trees, { x, w, bottom }, reach = 16, things = []) {
  const front = trees.reduce((max, t) => Math.max(max, t.y), bottom - 60);
  for (let i = 0; i < 80; i += 1) {
    const px = x + w * (0.08 + rnd() * 0.84);
    const py = Math.min(bottom - 10, front - 70 + rnd() * (bottom - front + 60));
    const blocked = trees.some((t) => {
      const crown = Math.abs(t.x - px) < 46 * t.scale + reach && py > t.y - 136 * t.scale && py - 30 < t.y - 24 * t.scale;
      const trunk = Math.abs(t.x - px) < 12 * t.scale + reach && Math.abs(t.y - py) < 26;
      return (crown && t.y > py - 4) || trunk;
    });
    const onThing = things.some((t) => Math.abs(t.x - px) < t.half + reach && Math.abs(t.y - py) < 34);
    if (!blocked && !onThing) return { x: px, y: py };
  }
  return null;
}

function butterflies(rnd, count, { x, w, horizon, bottom }, size) {
  const colors = [['#f2a33a', '#c96f1c'], ['#f7e27a', '#d6b43c'], ['#8fb7ea', '#5b82c4'], ['#ffffff', '#d9d4c4']];
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const [wing, edge] = colors[Math.floor(rnd() * colors.length)];
    const px = (x + w * (0.12 + rnd() * 0.72)).toFixed(1);
    const py = (horizon + (bottom - horizon) * (0.35 + rnd() * 0.5)).toFixed(1);
    const side = (dir) => `<g transform="scale(${dir} 1)"><g class="bz-flap"><path d="M0 0C2-6 8-7 8-3C8 0 4 1 0 0Z" fill="${wing}" stroke="${edge}" stroke-width=".7"/><path d="M0 0C4 0 7 2 5 5C3 6 1 3 0 0Z" fill="${edge}"/></g></g>`;
    out += `<g transform="translate(${px} ${py}) scale(${size.toFixed(2)})"><g class="bz-roam" style="animation-duration:${(11 + rnd() * 7).toFixed(1)}s;animation-delay:${(-rnd() * 12).toFixed(1)}s">`
      + `<g class="bz-bob" style="animation-duration:${(2.6 + rnd() * 1.6).toFixed(1)}s">${side(1)}${side(-1)}<path d="M0-2V3" stroke="#3b2f28" stroke-width="1" stroke-linecap="round"/></g></g></g>`;
  }
  return out;
}

function fireflies(rnd, count, { x, w, horizon, bottom }, size) {
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const px = (x + w * (0.05 + rnd() * 0.9)).toFixed(1);
    const py = (horizon + (bottom - horizon) * (rnd() * 0.85) - 14).toFixed(1);
    const delay = (-rnd() * 9).toFixed(1);
    out += `<g transform="translate(${px} ${py}) scale(${size.toFixed(2)})"><g class="bz-roam" style="animation-duration:${(14 + rnd() * 9).toFixed(1)}s;animation-delay:${delay}s">`
      + `<g class="bz-glow" style="animation-duration:${(2.8 + rnd() * 2.4).toFixed(1)}s;animation-delay:${delay}s"><circle r="6" fill="#e9ff7a" opacity=".18"/><circle r="3" fill="#efff8f" opacity=".4"/><circle r="1.4" fill="#fbffd2"/></g></g></g>`;
  }
  return out;
}

function driftingLeaves(rnd, season, { x, y, w }, size) {
  const colors = DRIFT_COLORS[season];
  let out = '';
  for (let i = 0; i < 12; i += 1) {
    const duration = (11 + rnd() * 9).toFixed(1);
    const px = (x + w * (rnd() * 1.1 - 0.25)).toFixed(1);
    const shape = season === 'spring' ? 'M0 0Q2-2.4 4.6 0Q2 2 0 0Z' : 'M0 0Q3-3.4 7.4 0Q3 3.2 0 0Z';
    out += `<g transform="translate(${px} ${y})"><g class="bz-drift" style="animation-duration:${duration}s;animation-delay:${(-rnd() * duration).toFixed(1)}s">`
      + `<g transform="scale(${size.toFixed(2)})"><path class="bz-tumble" style="animation-duration:${(2.4 + rnd() * 2).toFixed(1)}s" d="${shape}" fill="${colors[i % colors.length]}"/></g></g></g>`;
  }
  return out;
}

function windGrass(groups, palette, still) {
  return groups.map(({ light, shapes: [calm, breeze, gust] }, i) => {
    const wind = still ? '' : `<animate attributeName="d" dur="${(7.4 + i * 1.3).toFixed(1)}s" begin="-${i * 1.7}s" repeatCount="indefinite" calcMode="spline"`
      + ` values="${calm};${breeze};${calm};${breeze};${gust};${breeze};${calm}" keyTimes="0;.16;.32;.48;.62;.78;1"`
      + ` keySplines="${Array(6).fill('.4 0 .6 1').join(';')}"/>`;
    return `<path d="${calm}" fill="${light ? palette.grassLight : palette.grass}">${wind}</path>`;
  }).join('');
}

const STYLE = (w, h) => `<style>
  .bz-roam{animation:bzRoam 14s ease-in-out infinite alternate}
  @keyframes bzRoam{0%{transform:translate(-46px,8px)}25%{transform:translate(-12px,-14px)}50%{transform:translate(14px,6px)}75%{transform:translate(34px,-18px)}100%{transform:translate(58px,2px)}}
  .bz-bob{animation:bzBob 3s ease-in-out infinite alternate}
  @keyframes bzBob{from{transform:translateY(-5px)}to{transform:translateY(6px)}}
  .bz-flap{animation:bzFlap .34s ease-in-out infinite alternate}
  @keyframes bzFlap{from{transform:scaleX(1)}to{transform:scaleX(.25)}}
  .bz-glow{animation:bzGlow 4s ease-in-out infinite}
  @keyframes bzGlow{0%,100%{opacity:.08}45%,60%{opacity:1}}
  .bz-drift{animation:bzDrift 14s linear infinite}
  @keyframes bzDrift{0%{transform:translate(0,-20px);opacity:0}8%{opacity:.95}88%{opacity:.95}100%{transform:translate(${Math.round(w * 0.3)}px,${h}px);opacity:0}}
  .bz-tumble{animation:bzTumble 3s ease-in-out infinite alternate}
  @keyframes bzTumble{from{transform:rotate(-50deg)}to{transform:rotate(140deg)}}
  .bz-ear{transform-box:fill-box;transform-origin:50% 100%;animation:bzEar 5.5s ease-in-out infinite}
  @keyframes bzEar{0%,86%,100%{transform:rotate(0)}90%{transform:rotate(16deg)}94%{transform:rotate(-4deg)}}
  .bz-tail{transform-box:fill-box;transform-origin:90% 100%;animation:bzTail 4.6s ease-in-out infinite}
  @keyframes bzTail{0%,70%,100%{transform:rotate(0)}76%{transform:rotate(-8deg)}82%{transform:rotate(4deg)}88%{transform:rotate(-5deg)}}
  .bz-walk{animation:bzWalk 26s ease-in-out infinite}
  @keyframes bzWalk{0%,12%{transform:translateX(-16px)}46%,60%{transform:translateX(18px)}61%{transform:translateX(18px) scaleX(-1)}94%{transform:translateX(-16px) scaleX(-1)}100%{transform:translateX(-16px) scaleX(-1)}}
  .bz-hop{animation:bzHop 6s ease-in-out infinite}
  @keyframes bzHop{0%,52%,100%{transform:translate(0,0)}56%{transform:translate(5px,-6px)}60%,72%{transform:translate(10px,0)}76%{transform:translate(5px,-6px)}80%{transform:translate(0,0)}}
  .bz-graze{animation:bzGraze 17s ease-in-out infinite}
  @keyframes bzGraze{0%,44%{transform:rotate(0)}52%,86%{transform:rotate(98deg)}94%,100%{transform:rotate(0)}}
  .bz-flow{animation:bzFlow 9s linear infinite}
  @keyframes bzFlow{to{stroke-dashoffset:var(--bz-flow)}}
  .bz-blink{transform-box:fill-box;transform-origin:50% 50%;animation:bzBlink 5s linear infinite}
  @keyframes bzBlink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.08)}}
  @media (prefers-reduced-motion: reduce){
    .bz-roam,.bz-bob,.bz-flap,.bz-glow,.bz-tumble,.bz-ear,.bz-tail,.bz-walk,.bz-hop,.bz-blink,.bz-graze,.bz-flow{animation:none}
    .bz-drift{display:none}
  }
</style>`;

/**
 * Ebene über dem Wald.
 * @param {{frame: object, trees: Array, season: string, phase: string, date: Date, grass: Array, palette: object,
 *   still: boolean, lit: boolean, keepRightFree: boolean, things?: Array, stream?: object|null, deer?: boolean}} options
 *   things: Bank und Teich mit { x, y, half }; stream: Bach; deer: Reh ist freigeschaltet
 */
export function wildlifeSVG({ frame, trees, season, phase, date, grass, palette, still, lit, keepRightFree, things = [], stream = null, deer: deerEarned = false }) {
  // Platz und Zahl der Tiere wechseln täglich, bleiben aber über den Tag gleich.
  const rnd = mulberry32(date.getFullYear() * 372 + date.getMonth() * 31 + date.getDate());
  const { x, y, w, h, bank = frame.bottom } = frame;
  const size = Math.pow(Math.max(1, w / 900), 0.7);
  const present = animalsFor(season, phase);
  const filter = lit ? ' filter="url(#bzLight)"' : '';
  let animals = '';

  if (deerEarned && deerVisits(date, phase)) {
    present.ground = null; // höchstens ein Bodentier
    // Eigener Zufall, damit die übrigen Tiere ihren Platz behalten.
    const own = mulberry32(date.getFullYear() * 372 + date.getMonth() * 31 + date.getDate() + 5000);
    const tall = Math.min(size, 1.2); // Neben der Bank darf es nicht riesig wirken.
    const at = deerSpot(own, trees, things, frame, tall, keepRightFree);
    const turn = own() < 0.5 ? -1 : 1;
    animals += `<g class="bz-animal" data-animal="deer" transform="translate(${at.x.toFixed(1)} ${at.y.toFixed(1)}) scale(${(tall * turn).toFixed(2)} ${tall.toFixed(2)})"${filter}>`
      + `<ellipse cx="-2" cy=".6" rx="22" ry="2.8" fill="#1d2b20" opacity=".18"/>${deer(season === 'winter')}</g>`;
  }
  const spot = present.ground && openSpot(rnd, trees, { x, w, bottom: bank }, 16 * size, things);
  if (spot) {
    const motion = { hedgehog: 'bz-walk', robin: 'bz-hop' }[present.ground];
    const turn = rnd() < 0.5 && !motion ? -1 : 1;
    animals += `<g class="bz-animal" data-animal="${present.ground}" transform="translate(${spot.x.toFixed(1)} ${spot.y.toFixed(1)}) scale(${(size * turn).toFixed(2)} ${size.toFixed(2)})"${filter}>`
      + '<ellipse cy=".6" rx="13" ry="2.4" fill="#1d2b20" opacity=".18"/>'
      + (motion ? `<g class="${motion}">` : '') + GROUND_ANIMALS[present.ground] + (motion ? '</g>' : '') + '</g>';
  }
  if (present.owl) {
    const left = keepRightFree || rnd() < 0.5;
    const place = `translate(${(left ? x + 26 * size : x + w - 26 * size).toFixed(1)} ${(bank < frame.bottom ? bank - 2 : bank - 16).toFixed(1)}) scale(${size.toFixed(2)})`;
    animals += `<g class="bz-animal" data-animal="owl" transform="${place}"><g${filter}>${owl}</g>${owlEyes}</g>`;
  }
  if (present.butterflies) animals += butterflies(rnd, 2 + Math.floor(rnd() * 3), frame, size);
  if (present.fireflies) animals += fireflies(rnd, 8 + Math.floor(rnd() * 5), frame, size);
  const leaves = DRIFT_COLORS[season] ? `<g${filter}>${driftingLeaves(rnd, season, frame, size)}</g>` : '';

  return `<svg class="bz-air" viewBox="${x} ${y} ${w} ${h}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">`
    + STYLE(w, h) + `<g class="bz-windgrass">${windGrass(grass, palette, still)}</g>${stream ? streamGlitter(stream, phase === 'night') : ''}${animals}${leaves}</svg>`;
}
