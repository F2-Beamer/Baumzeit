// Erzeugt design/belohnungen-preview.html: Belohnungsstufen, Jahreszeiten, Tag und Nacht.
// Aufruf: node scripts/rewards-preview.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { SPECIES_LIST } from '../src/trees.js';
import { forestSceneHTML } from '../src/forest.js';
import { sunTimes } from '../src/daylight.js';
import { REWARDS } from '../src/rewards.js';
import { rewardIcon } from '../src/landscape.js';

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
const sessions = Array.from({ length: 14 }, (_, i) => ({
  id: 'b' + i, species: SPECIES_LIST[(i * 5) % 6].id, seed: 137 * (i + 3), minutes: [25, 60, 12, 120, 45, 90, 30][i % 7],
  endedAt: new Date(2026, 0, i + 1, 12).toISOString()
}));
const ids = REWARDS.map((r) => r.id);

let scenes = 0;
function scene(label, count, month, day, hourOf) {
  const date = new Date(2026, month, day, 12);
  const { rise, set } = sunTimes(date);
  const hour = hourOf(rise, set);
  date.setHours(Math.floor(hour), Math.round((hour % 1) * 60));
  scenes += 1;
  // Mehrere Szenen auf einer Seite brauchen eigene IDs.
  const html = forestSceneHTML(sessions, { date, daylight: true, seasons: true, wildlife: true, rewards: { earned: ids.slice(0, count) } })
    .replace(/\b(forestSky|forestGround|bzLight|bzLantern)\b/g, `$1${scenes}`);
  return `<figure>${html}<figcaption>${label}</figcaption></figure>`;
}
const noon = () => 12.5;
const dusk = (rise, set) => set - 0.1;
const night = () => 23;
const grid = (title, list) => `<h2>${title}</h2><div class="grid">${list.join('')}</div>`;
const body = `<div class="species" id="rewardsGrid">${REWARDS.map((r) => `<div class="sp">${rewardIcon(r.id)}<div class="sp-name">${r.name}</div></div>`).join('')}</div>`
  + grid('Stufen', REWARDS.map((r, i) => scene(`Ab ${r.need} Std: ${r.name}`, i + 1, 6, 10, i === 3 ? dusk : noon)))
  + [['Frühling', 3], ['Sommer', 6], ['Herbst', 9], ['Winter', 0]].map(([name, month]) => (
    grid(name, [scene('Abend', 4, month, 20, dusk), scene('Nacht', 4, month, 20, night)])
  )).join('')
  + grid('Weihnachtszeit', [scene('22. Dezember, Abend', 4, 11, 22, dusk), scene('22. Dezember, Mittag', 3, 11, 22, noon)]);

writeFileSync(new URL('../design/belohnungen-preview.html', import.meta.url), `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><title>Belohnungen-Vorschau</title>
<style>${css}</style>
<style>
  html, body { height: auto; overflow: auto; }
  body { display: block; padding: 20px; }
  .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
  figure { margin: 0; font-size: 12px; }
</style></head><body>${body}</body></html>
`.replace(/[ \t]+$/gm, ''), 'utf8');
console.log('geschrieben: design/belohnungen-preview.html');
