// Erzeugt design/jahreszeiten-preview.html: Wald zu allen Jahres- und Tageszeiten.
// Aufruf: node scripts/season-preview.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { SPECIES_LIST } from '../src/trees.js';
import { forestSceneHTML } from '../src/forest.js';
import { sunTimes } from '../src/daylight.js';

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
const sessions = Array.from({ length: 22 }, (_, i) => ({
  id: 'b' + i, species: SPECIES_LIST[(i * 5) % 6].id, seed: 137 * (i + 3), minutes: [25, 60, 12, 120, 45, 90, 30][i % 7]
}));

let scenes = 0;
function scene(month, day, hourOf) {
  const date = new Date(2026, month, day, 12);
  const { rise, set } = sunTimes(date);
  const hour = hourOf(rise, set);
  date.setHours(Math.floor(hour), Math.round((hour % 1) * 60));
  scenes += 1;
  // Mehrere Szenen auf einer Seite brauchen eigene IDs.
  const html = forestSceneHTML(sessions, { date, streak: 10, daylight: true, seasons: true, wildlife: true })
    .replace(/\b(forestSky|forestGround|bzLight)\b/g, `$1${scenes}`);
  return `<figure>${html}<figcaption>${date.toLocaleString('de-DE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })} Uhr</figcaption></figure>`;
}

const times = [['Morgen', (rise) => rise + 0.1], ['Tag', () => 12.5], ['Abend', (rise, set) => set - 0.1], ['Nacht', () => 23]];
const seasons = [['Frühling', 3, 20], ['Sommer', 6, 10], ['Herbst', 9, 20], ['Winter', 0, 20]];
const body = seasons.map(([name, month, day]) => (
  `<h2>${name}</h2><div class="grid">${times.map(([, hourOf]) => scene(month, day, hourOf)).join('')}</div>`
)).join('') + `<h2>Übergang und Weihnachtszeit</h2><div class="grid">${scene(8, 10, () => 13)}${scene(11, 22, () => 17.5)}</div>`;

writeFileSync(new URL('../design/jahreszeiten-preview.html', import.meta.url), `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><title>Jahreszeiten-Vorschau</title>
<style>${css}</style>
<style>
  html, body { height: auto; overflow: auto; }
  body { display: block; padding: 20px; }
  .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
  figure { margin: 0; font-size: 12px; }
</style></head><body>${body}</body></html>
`.replace(/[ \t]+$/gm, ''), 'utf8');
console.log('geschrieben: design/jahreszeiten-preview.html');
