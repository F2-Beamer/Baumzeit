// Der Vogelschwarm des Streak-Bonus: im Frühling und Sommer Rauchschwalben,
// im Herbst Wildgänse in V-Formation, im Winter Blaumeisen. Alle fliegen nach rechts.

import { litColor } from './daylight.js';

// Die Flügel schlagen um den Schulterpunkt (Nullpunkt der Gruppe), siehe birdStyle().
const wing = (x, y, side, shapes) => `<g transform="translate(${x} ${y})"><g class="bz-wing bz-wing-${side}">${shapes}</g></g>`;

const BIRDS = {
  schwalbe: wing(3, -2, 'far', '<path d="M-4 1C-7-8-15-19-27-25C-17-23-3-16 5 0Z" fill="#1b2c50"/>')
    + '<path d="M-9-1C-16-3-24-3-34-7C-27-1-20 1-14 2C-20 3-27 6-33 10C-24 8-15 6-8 3Z" fill="#22365f"/>'
    + '<path d="M-12 1C-8-5 2-7 10-6C16-6 19-3 19-1C17 3 8 6 0 5C-6 5-10 3-12 1Z" fill="#2b4478"/>'
    + '<path d="M-11 2C-4 2 6 2 14 1C10 5 4 6.5 0 6C-5 6-9 4-11 2Z" fill="#f6ead8"/>'
    + '<path d="M12 1.500C15 2 18 1 19-1L17-3.500C14-3 12-1 12 1.500Z" fill="#b4472d"/>'
    + '<path d="M18.5-2.800L23-1.300L18.7-.4Z" fill="#20242c"/><circle cx="15.3" cy="-3.6" r=".9" fill="#0d1220"/><circle cx="15.6" cy="-3.9" r=".3" fill="#fff"/>'
    + wing(2, -1, 'near', '<path d="M-6 1C-9-9-15-22-29-31C-14-27 3-17 8 0C4 2-2 2-6 1Z" fill="#22365f"/><path d="M-4 0C-6-8-10-16-18-23C-8-18 3-11 6 0C3 1.5-1 1.5-4 0Z" fill="#3a5a98"/>'),
  gans: wing(2, -3, 'far', '<path d="M-7 1C-10-8-16-20-20-29C-9-25 5-14 7 0Z" fill="#6b5d50"/>')
    + '<path d="M-15 0L-27-3L-26 3L-15 4Z" fill="#4e443b"/><path d="M-17 4L-27 3L-20 6L-11 6Z" fill="#fbf7ef"/>'
    + '<path d="M-18 1C-13-6 0-8 10-5C15-4 18-3 22-4L31-7C34-8 36-4 33-2.500L24 1C18 4 8 8-2 7.500C-10 7-16 4-18 1Z" fill="#9c8a76"/>'
    + '<path d="M-15 3C-6 5 8 4 17 2C10 7 2 8-3 7.500C-9 7-13 5-15 3Z" fill="#d9ccb8"/>'
    + '<path d="M21-3.500C25-6 29-7 32-7.500C35-7.5 36-4 33-2.500L25 .5C22 0 21-2 21-3.500Z" fill="#7a6959"/>'
    + '<path d="M34.5-6.800L41-4L34-2.800Z" fill="#e58a35"/><circle cx="32.3" cy="-5.6" r=".9" fill="#1d1712"/>'
    + wing(1, -2, 'near', '<path d="M-10 2C-14-8-20-23-24-33C-9-29 8-17 10 1C4 3-5 3-10 2Z" fill="#5b4e43"/><path d="M-8 1C-11-6-14-15-17-22C-6-18 6-10 8 1C3 2.5-4 2.5-8 1Z" fill="#8b7a68"/><path d="M-7 1C-8-3-10-8-11-12C-3-9 4-5 6 1C2 2-3 2-7 1Z" fill="#b3a28e"/>'),
  meise: wing(2, -4, 'far', '<path d="M-5 1C-10-6-14-13-15-20C-6-19 4-11 6 0Z" fill="#3f6ea8"/>')
    + '<path d="M-9 0L-24-4L-25 0L-22 3L-9 4Z" fill="#4a7fc0"/>'
    + '<path d="M-12 1C-9-7 1-9 8-8C14-7 14 2 8 6C2 9-8 8-12 1Z" fill="#7d9a63"/>'
    + '<path d="M-11 2C-4 3 6 2 12-1C12 4 8 7 3 8C-3 8.5-9 6-11 2Z" fill="#f2cf4a"/>'
    + '<circle cx="11.5" cy="-5" r="6.2" fill="#fbfaf4"/><path d="M5.8-7.500C7-12 15-13 17.2-7.800C13-9.2 9-9 5.8-7.500Z" fill="#4a7fc0"/>'
    + '<path d="M5.3-5.200C9-6 13-6 17.6-4.8" stroke="#22304a" stroke-width="1.3" fill="none"/><path d="M12.5 1C15 .5 17-1 17.4-3C15.5-2 13.5-1 12.5 1Z" fill="#22304a"/>'
    + '<path d="M17.3-5.600L21-4.200L17.3-3.200Z" fill="#2a2d33"/><circle cx="13.8" cy="-5.8" r="1.1" fill="#10141c"/><circle cx="14.2" cy="-6.2" r=".35" fill="#fff"/>'
    + wing(0, -3, 'near', '<path d="M-7 2C-13-7-18-16-19-24C-7-22 6-12 8 1C3 3-3 3-7 2Z" fill="#3f6ea8"/><path d="M-5.5 1C-9-5-12-11-13-16C-4-14 4-8 6 1C2 2.5-2 2.5-5.5 1Z" fill="#6c9fd8"/><path d="M-9.5-5C-5-6 1-5 5-3" stroke="#f7fafc" stroke-width="1.7" fill="none"/>')
};

// Plätze im Schwarm, der Reihe nach vergeben. Die Gänse folgen der vordersten als V.
const LOOSE = [
  { x: 0, y: 0, scale: 0.8 }, { x: 40, y: -24, scale: 0.66 }, { x: 70, y: 12, scale: 0.56 },
  { x: 102, y: -13, scale: 0.62 }, { x: 134, y: -34, scale: 0.52 }
];
const WEDGE = [
  { x: 132, y: 0, scale: 0.66 }, { x: 86, y: -18, scale: 0.6 }, { x: 82, y: 20, scale: 0.62 },
  { x: 40, y: -36, scale: 0.55 }, { x: 34, y: 40, scale: 0.58 }
];

// flight: Sekunden quer durchs Bild; flap: Dauer eines Flügelzyklus; bob: Auf und Ab in Sekunden
const FLOCKS = {
  schwalbe: { layout: LOOSE, flight: 26, flap: 1.7, bob: 3.4 },
  gans: { layout: WEDGE, flight: 46, flap: 1.15, bob: 5.2 },
  meise: { layout: LOOSE, flight: 36, flap: 1.1, bob: 1.9 }
};

// Schwalben und Meisen schlagen mehrmals und gleiten dann kurz, Gänse schlagen gleichmäßig.
const BEATS = {
  schwalbe: '0%,16%,32%{transform:scaleY(1)}8%,24%,40%{transform:scaleY(-.65)}52%,86%{transform:scaleY(.42)}100%{transform:scaleY(1)}',
  gans: '0%,100%{transform:scaleY(1)}50%{transform:scaleY(-.62)}',
  meise: '0%,18%,36%,54%{transform:scaleY(1)}9%,27%,45%,63%{transform:scaleY(-.65)}74%,88%{transform:scaleY(.2)}100%{transform:scaleY(1)}'
};

/** Vogelart zur Jahreszeit; ohne Jahreszeiten fliegen immer Schwalben. */
export function birdSpecies(season) {
  return { autumn: 'gans', winter: 'meise' }[season] || 'schwalbe';
}

const HEX = /#[0-9a-f]{6}/g;
const colorsOf = (species) => [...new Set(BIRDS[species].match(HEX))];

/** Farben als CSS-Variablen, damit das Licht sie ohne Neuzeichnen nachführen kann. */
export function birdVars(species, light) {
  return colorsOf(species).map((c) => `--b${c.slice(1)}:${light ? litColor(c, light) : c}`).join(';');
}

/** Der Schwarm auf Höhe y; zoom gleicht den Ausschnitt großer Wälder aus. */
export function birdFlockSVG({ species, count, y, zoom, light }) {
  const { layout, flap, bob } = FLOCKS[species];
  const shapes = BIRDS[species].replace(HEX, (c) => `var(--b${c.slice(1)})`);
  const birds = layout.slice(0, count).map((at, i) => {
    const beat = (-i * flap * 0.37).toFixed(2);
    return `<g class="bz-bird" transform="translate(${at.x} ${at.y}) scale(${at.scale})" style="--beat:${beat}s">`
      + `<g class="bz-bird-bob" style="animation-delay:${(-i * bob * 0.31).toFixed(2)}s">${shapes}</g></g>`;
  }).join('');
  return `<g class="bz-birds" data-birds="${species}" style="${birdVars(species, light)}" transform="translate(0 ${y.toFixed(1)})">`
    + `<g class="bz-bird-flock"><g transform="scale(${zoom.toFixed(2)})">${birds}</g></g></g>`;
}

/** Bewegung des Schwarms von from nach to; still ist der Platz bei ausgeschalteten Animationen. */
export function birdStyle({ species, from, to, still }) {
  const { flight, flap, bob } = FLOCKS[species];
  return `
        .bz-bird-flock{animation:bzBirdsFly ${flight}s linear infinite;animation-delay:-${(flight * 0.24).toFixed(1)}s;opacity:0}
        @keyframes bzBirdsFly{0%{transform:translateX(${from}px);opacity:0}8%,90%{opacity:1}100%{transform:translateX(${to}px);opacity:0}}
        .bz-bird-bob{animation:bzBirdBob ${bob}s ease-in-out infinite alternate}
        @keyframes bzBirdBob{from{transform:translateY(-4px)}to{transform:translateY(5px)}}
        .bz-wing{animation:bzWing ${flap}s ease-in-out infinite;animation-delay:var(--beat)}
        @keyframes bzWing{${BEATS[species]}}
        @media (prefers-reduced-motion: reduce){
          .bz-bird-flock{animation:none;opacity:1;transform:translateX(${still}px)}
          .bz-bird-bob,.bz-wing{animation:none}
          .bz-wing{transform:scaleY(.8)}
        }`;
}
