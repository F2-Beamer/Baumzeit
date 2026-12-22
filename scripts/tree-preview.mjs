// Erzeugt design/baumarten-preview.html aus demselben Code wie die App.
// Aufruf: node scripts/tree-preview.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { SPECIES_LIST, treeSVG } from '../src/trees.js';
import { forestSceneHTML } from '../src/forest.js';

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
const row = (cells) => '<div class="row">' + cells.join('') + '</div>';
const cell = (svg, label) => `<figure>${svg}<figcaption>${label}</figcaption></figure>`;

const adults = row(SPECIES_LIST.map((s) => cell(treeSVG(s.id, 4, 11), s.name)));
const outlines = '<div class="outline">' + row(SPECIES_LIST.map((s) => cell(treeSVG(s.id, 4, 11), s.name))) + '</div>';
const growth = SPECIES_LIST.map((s) => row([
  ...[0, 1, 2, 3].map((stage) => cell(treeSVG(s.id, stage, 23), `${s.name}, Stufe ${stage}`)),
  ...[5, 77].map((seed) => cell(treeSVG(s.id, 4, seed), `Stufe 4, Seed ${seed}`))
])).join('');
const meadow = row([1, 2, 3, 4].map((m) => cell(treeSVG('eiche', 4, 31 + m, '', false, m), `Wiese Stufe ${m}`)));
const snow = row(SPECIES_LIST.map((s) => cell(treeSVG(s.id, 4, 11, '', true, 4), s.name + ' im Schnee')));

const sessions = Array.from({ length: 26 }, (_, i) => ({
  species: SPECIES_LIST[(i * 5) % 6].id, seed: 137 * (i + 3), minutes: [25, 60, 12, 120, 45, 90, 30][i % 7]
}));
let scenes = 0;
// Mehrere Szenen auf einer Seite brauchen eigene Verlaufs-IDs.
const forest = (date, list = sessions) => {
  scenes += 1;
  return forestSceneHTML(list, { date, streak: 10 }).replace(/forest(Sky|Ground)\b/g, `forest$1${scenes}`);
};
const summer = new Date(2026, 5, 1);

const page = `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><title>Baumarten-Vorschau</title>
<style>${css}</style>
<style>
  html, body { height: auto; overflow: auto; }
  body { display: block; padding: 24px; max-width: 1180px; margin: auto; }
  h2 { margin: 26px 0 10px; }
  .row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; }
  figure { margin: 0; text-align: center; font-size: 12px; }
  figure svg { width: 100%; display: block; }
  .outline svg { filter: brightness(0) opacity(.75); }
</style></head><body>
<button onclick="document.documentElement.dataset.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'">Hell/Dunkel</button>
<h2>Arten</h2>${adults}
<h2>Umrisse ohne Farbe</h2>${outlines}
<h2>Wald</h2>${forest(summer)}
<h2>Wald mit einem Baum</h2>${forest(summer, sessions.slice(3, 4))}
<h2>Wald mit 200 Bäumen</h2>${forest(summer, Array.from({ length: 200 }, (_, i) => ({ species: SPECIES_LIST[(i * 5) % 6].id, seed: 91 * (i + 3), minutes: 15 + (i * 37) % 60 })))}
<h2>Wald im Winter</h2>${forest(new Date(2026, 11, 24))}
<h2>Schnee</h2>${snow}
<h2>Wiese</h2>${meadow}
<h2>Wachstum und Variation</h2>${growth}
</body></html>
`;
writeFileSync(new URL('../design/baumarten-preview.html', import.meta.url), page.replace(/[ \t]+$/gm, ''), 'utf8');
console.log('geschrieben: design/baumarten-preview.html');
