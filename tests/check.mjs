// Prüfskript für die reine Logik (läuft ohne Tauri und ohne DOM).
import assert from 'node:assert/strict';
import {
  computeStats, computeStreak, groupSessionsByDay, formatMinutes, formatHours,
  dayKey, formatDayHeading
} from '../src/stats.js';
import {
  treeSVG, stageForMinutes, meadowStageForMinutes, heightForMinutes, stageForProgress, SPECIES_LIST
} from '../src/trees.js';
import { normalizeState } from '../src/app.js';
import { christmasState, christmasTreeSVG, ornamentSlots, ORNAMENT_SLOTS } from '../src/christmas.js';
import { seasonAt, treeSeason } from '../src/season.js';
import { lightAt, sunTimes, litColor } from '../src/daylight.js';
import { animalsFor, openSpot } from '../src/wildlife.js';
import { layoutForest, moveTree, nearestSpot, spotCenter, resolveSpots, gridRange } from '../src/forest-layout.js';
import { forestSceneHTML, WINTER_PALETTE, birdCountForStreak } from '../src/forest.js';

const now = new Date(2026, 10, 22, 12, 0, 0); // So 22. Nov 2026
const at = (daysAgo, hour = 10) => {
  const d = new Date(now);
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};
const session = (daysAgo, minutes, species = 'eiche') => ({
  id: 'x' + daysAgo + minutes,
  startedAt: at(daysAgo, 9),
  endedAt: at(daysAgo),
  minutes,
  species,
  seed: 42,
  completed: true
});

// --- Statistik ---
const sessions = [
  session(0, 25),
  session(0, 5, 'birke'),
  session(1, 50),
  session(3, 25)
];
const stats = computeStats(sessions, now);
assert.equal(stats.todayMinutes, 30, 'Heute summiert');
assert.equal(stats.totalMinutes, 105, 'Gesamt summiert');
assert.equal(stats.totalTrees, 4, 'Baumzahl');
assert.equal(stats.streak, 2, 'Streak heute + gestern');
assert.equal(stats.last7.length, 7, '7 Tage');
assert.equal(stats.last7[6].minutes, 30, 'Heute ist der letzte Balken');
assert.equal(stats.last7[5].minutes, 50, 'Gestern');
assert.equal(stats.last7[3].minutes, 25, 'Vor drei Tagen');
assert.equal(formatMinutes(50), '50 Min');
assert.equal(formatMinutes(75), '1 Std 15');
assert.equal(formatHours(0), '0 Std');
assert.equal(formatHours(90), '1,5 Std');
assert.equal(dayKey(now), '2026-11-22');
assert.equal(formatDayHeading(now, now), 'Heute');

// Wochensumme: Montag der aktuellen Woche (16.11.) bis heute
assert.equal(stats.weekMinutes, 105, 'Alle Sessions liegen in dieser Woche');
assert.equal(stats.learnedToday, true, 'Heute wurde gelernt');
assert.equal(stats.last7LearningDays, 3, 'Drei Lerntage in den letzten 7 Tagen');
assert.equal(stats.streakAtRisk, false, 'Mit Session heute kein Risiko');

// --- Streak mit 5-von-7-Toleranz ---
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const dayMap = (offsets) => {
  const map = new Map();
  for (const off of offsets) {
    const d = new Date(now);
    d.setDate(d.getDate() - off);
    map.set(dayKey(d), 25);
  }
  return map;
};
const sessionsOn = (offsets, minutes = 25) => offsets.map((off) => session(off, minutes));

assert.equal(computeStreak(dayMap([0, 1]), now), 2, 'Streak heute + gestern');
assert.equal(computeStreak(dayMap([0, 3, 4, 5, 6, 7]), now), 6, '5 Lerntage + 2 Pausen + heute');
assert.equal(computeStreak(dayMap([4, 5, 6, 7, 8]), now), 0, '5 Lerntage + 3 Pausen (danach)');
assert.equal(computeStreak(dayMap(range(3, 12)), now), 10, '10 Lerntage + 2 Pausen, heute offen');
assert.equal(computeStreak(dayMap(range(4, 13)), now), 0, '10 Lerntage + 3 Pausen (danach)');
assert.equal(computeStreak(dayMap([2, 3, 4]), now), 0, '3 Lerntage + 1 Pause');
assert.equal(computeStreak(dayMap(range(1, 20)), now), 20, 'Lückenlose alte Serie bleibt');

const restAvailable = computeStats(sessionsOn([1, 2, 3, 4, 5]), now);
assert.equal(restAvailable.streak, 5, 'Fünf Lerntage ohne heute');
assert.equal(restAvailable.restDayAvailable, true, 'Heute ist ein freier Pausentag');
assert.equal(restAvailable.streakAtRisk, false, 'Freier Pausentag: kein Risiko');

const atRisk = computeStats(sessionsOn([1, 2, 3, 5]), now);
assert.equal(atRisk.restDayAvailable, false, 'Zu wenige Lerntage für einen Pausentag');
assert.equal(atRisk.streakAtRisk, true, 'Ohne Lernen heute bricht der Streak');

const noStreak = computeStats([], now);
assert.equal(noStreak.streakAtRisk, false, 'Ohne Streak kein Hinweis');
assert.equal(noStreak.restDayAvailable, false);

const learned = computeStats(sessionsOn([0, 1]), now);
assert.equal(learned.learnedToday, true);
assert.equal(learned.restDayAvailable, false, 'Nach dem Lernen ist heute kein Pausentag mehr');
assert.equal(learned.streakAtRisk, false);

const grouped = groupSessionsByDay(sessions, 30);
assert.equal(grouped.length, 3, 'Drei Tagesgruppen');
assert.equal(grouped[0].minutes, 30, 'Neuester Tag zuerst');
assert.equal(grouped[0].trees.length, 2, 'Zwei Bäume heute');

// --- Bäume ---
assert.equal(stageForMinutes(1), 1);
assert.equal(stageForMinutes(14), 1);
assert.equal(stageForMinutes(15), 2);
assert.equal(stageForMinutes(30), 3);
assert.equal(stageForMinutes(59), 3);
assert.equal(stageForMinutes(60), 4);
assert.equal(stageForMinutes(120), 4);
assert.ok(heightForMinutes(5) < heightForMinutes(25), 'Länger = größer');
assert.ok(heightForMinutes(25) < heightForMinutes(60), 'Bis 60 Min weiter größer');
assert.equal(heightForMinutes(60), heightForMinutes(120), 'Baumgröße ab 60 Min gedeckelt');
assert.equal(stageForProgress(0), 1);
assert.equal(stageForProgress(0.24), 1);
assert.equal(stageForProgress(0.25), 2);
assert.equal(stageForProgress(0.5), 3);
assert.equal(stageForProgress(0.75), 4);
assert.equal(stageForProgress(0.9), 4);

assert.equal(meadowStageForMinutes(60), 0);
assert.equal(meadowStageForMinutes(74), 0);
assert.equal(meadowStageForMinutes(75), 1);
assert.equal(meadowStageForMinutes(90), 2);
assert.equal(meadowStageForMinutes(105), 3);
assert.equal(meadowStageForMinutes(120), 4);

const svg = treeSVG('tanne', 4, 123);
assert.match(svg, /^<svg class="" viewBox="0 0 100 140"/);
assert.ok(svg.length > 200, 'Baum hat Inhalt');
const meadow2 = treeSVG('eiche', 4, 42, '', false, 2);
const meadow4 = treeSVG('eiche', 4, 42, '', false, 4);
assert.ok(meadow2.includes('<g'), 'Wiese Stufe 2 hat Elemente');
assert.ok(meadow4.includes('<g'), 'Wiese Stufe 4 hat Elemente');
assert.ok(meadow4.length > meadow2.length, 'Wiese Stufe 4 ist voller als Stufe 2');
assert.ok(!svg.includes('circle cx="24"'), 'Ohne Wiese keine Wiesenblüten');
assert.equal(SPECIES_LIST.length, 6, 'Sechs Baumarten');

// --- Baumarten-Optik ---
const withoutColors = (s) => s.replace(/#[0-9a-f]{6}/gi, '');
for (const { id } of SPECIES_LIST) {
  assert.equal(treeSVG(id, 4, 7), treeSVG(id, 4, 7), id + ': gleicher Seed, gleiches Bild');
  assert.notEqual(withoutColors(treeSVG(id, 4, 7)), withoutColors(treeSVG(id, 4, 8)), id + ': anderer Seed, andere Form');
  for (let stage = 0; stage <= 4; stage += 1) {
    for (const snow of [false, true]) {
      for (let seed = 1; seed <= 25; seed += 1) {
        const out = treeSVG(id, stage, seed, '', snow, 4);
        const tag = `${id} Stufe ${stage} Seed ${seed}`;
        assert.ok(!/NaN|undefined|Infinity/.test(out), tag + ': gültige Werte');
        assert.ok(!/ id=|url\(|<filter/.test(out), tag + ': keine IDs, Verläufe oder Filter');
        assert.ok(out.length <= 16 * 1024, tag + ': höchstens 16 KB, ist ' + out.length);
        assert.ok((out.match(/<(path|ellipse|circle|g)\b/g) || []).length <= 40, tag + ': höchstens 40 Elemente');
      }
    }
  }
}
assert.equal(new Set(SPECIES_LIST.map((s) => withoutColors(treeSVG(s.id, 4, 7)))).size, 6, 'Alle Arten haben eigene Formen');
assert.equal(treeSVG('unbekannt', 4, 7), treeSVG('eiche', 4, 7), 'Unbekannte Art fällt auf Eiche zurück');
assert.equal(treeSVG('ulme', 4, undefined), treeSVG('ulme', 4, undefined), 'Fehlender Seed bleibt stabil');
assert.ok(treeSVG('eiche', 4, 7, '', false, 4).includes('bz-bloom'), 'Sommer: Blüten am Baum');
assert.ok(!treeSVG('eiche', 4, 7, '', false, 1).includes('bz-bloom'), 'Wiese Stufe 1: nur Gras');
assert.ok(!treeSVG('eiche', 4, 7, '', true, 4).includes('bz-bloom'), 'Winter: keine Blüten am Baum');
const bigForest = Array.from({ length: 200 }, (_, i) => ({ ...session(0, 20 + i), species: SPECIES_LIST[i % 6].id, seed: i + 1 }));
const summerScene = forestSceneHTML(bigForest, { date: new Date(2026, 5, 1) });
const winterScene = forestSceneHTML(bigForest, { date: new Date(2026, 11, 24) });
assert.ok(!/NaN|undefined/.test(summerScene + winterScene), 'Großer Wald: gültige Werte');
assert.ok(summerScene.includes('bz-meadow') && summerScene.includes('bz-wildflowers'), 'Sommer: Wiese mit Blumen');
assert.ok(winterScene.includes('bz-meadow') && !winterScene.includes('bz-wildflowers'), 'Winter: verschneite Wiese ohne Blumen');

// --- Feste Plätze im Wald ---
const fullLayout = layoutForest(bigForest);
assert.equal(fullLayout.length, 200);
for (const count of [1, 2, 26, 199]) {
  assert.deepEqual(layoutForest(bigForest.slice(0, count)), fullLayout.slice(0, count), `Plätze bleiben fest (${count} Bäume)`);
}
layoutForest(bigForest.slice(0, 50));
assert.deepEqual(layoutForest(bigForest), fullLayout, 'Schrittweises Wachsen ergibt dieselben Plätze');
assert.equal(new Set(fullLayout.map((p) => `${p.x}|${p.y}`)).size, 200, 'Kein Platz doppelt');
const twins = layoutForest(Array.from({ length: 30 }, () => ({ seed: 1, minutes: 60 })));
assert.ok(twins.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)), 'Gleiche Seeds finden eigene Plätze');
const treeTransforms = (scene) => scene.match(/data-tree="[^"]*" transform="[^"]*"/g).sort();
assert.deepEqual(treeTransforms(summerScene), treeTransforms(winterScene), 'Winter verschiebt keine Bäume');
for (let r = -4; r <= 4; r += 1) {
  for (let c = -4; c <= 4; c += 1) {
    const { x, y } = spotCenter({ c, r });
    assert.deepEqual(nearestSpot(x + 9, y - 6), { c, r }, 'Nächstes Feld wird getroffen');
  }
}
assert.deepEqual(nearestSpot(99999, -99999, { cols: [-3, 3], rows: [-2, 2] }), { c: 3, r: -2 }, 'Raster begrenzt das Ziel');
const planted = [{ id: 'a', spot: { c: 0, r: 0 } }, { id: 'b', spot: { c: 2, r: 1 } }];
assert.equal(moveTree(planted, 'a', { c: -5, r: 3 }), true, 'Freies Feld');
assert.deepEqual(planted.map((s) => s.spot), [{ c: -5, r: 3 }, { c: 2, r: 1 }]);
assert.equal(moveTree(planted, 'a', { c: 2, r: 1 }), true, 'Belegtes Feld tauscht');
assert.deepEqual(planted.map((s) => s.spot), [{ c: 2, r: 1 }, { c: -5, r: 3 }]);
assert.equal(moveTree(planted, 'a', { c: 2, r: 1 }), false, 'Gleiches Feld ändert nichts');
assert.equal(moveTree(planted, 'fehlt', { c: 0, r: 0 }), false, 'Unbekannter Baum ändert nichts');
const spotted = normalizeState({ sessions: [
  { ...session(0, 25), spot: { c: 7, r: -3 } }, { ...session(0, 30), spot: { c: 7, r: -3 } },
  { ...session(0, 35), spot: { c: 1.5, r: 'x' } }, session(0, 40), { ...session(0, 45), spot: { c: 99999, r: 0 } }
] }).sessions;
assert.deepEqual(spotted[0].spot, { c: 7, r: -3 }, 'Gespeichertes Feld bleibt');
assert.equal(new Set(spotted.map((s) => `${s.spot.c},${s.spot.r}`)).size, 5, 'Doppelte und kaputte Felder werden ersetzt');
assert.deepEqual(normalizeState({ sessions: spotted }).sessions.map((s) => s.spot), spotted.map((s) => s.spot), 'Felder überstehen Speichern und Laden');
const nextSpot = resolveSpots([...spotted, session(0, 50)]);
assert.deepEqual(nextSpot.slice(0, 5), spotted.map((s) => s.spot), 'Neuer Baum verschiebt keinen anderen');
assert.deepEqual(gridRange([{ c: 7, r: -3 }]), { cols: [-2, 9], rows: [-5, 2] }, 'Rand mit freien Feldern');
const editScene = forestSceneHTML(spotted, { date: new Date(2026, 5, 1), edit: { selected: null } });
assert.ok(editScene.includes('class="bz-grid"') && editScene.includes('forest-scene editing'), 'Umpflanzen zeigt das Raster');
assert.ok(!summerScene.includes('class="bz-grid"'), 'Sonst kein Raster');
const growScene = forestSceneHTML([{ ...session(0, 25), id: 'neu"<x>' }], { date: new Date(2026, 5, 1), grow: { id: 'neu"<x>', elapsed: 200 } });
assert.ok(growScene.includes('class="bz-grow"><animateTransform'), 'Neuer Baum wächst');
assert.ok(growScene.includes('data-tree="neu&quot;&lt;x&gt;"'), 'IDs werden maskiert');
assert.ok(!summerScene.includes('class="bz-grow"'), 'Ohne neuen Baum keine Wachstumsanimation');

// --- Jahreszeiten ---
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
assert.deepEqual([1, 2, 4, 5, 7, 8, 10, 11].map((m) => seasonAt(new Date(2026, m, 15))),
  ['winter', 'spring', 'spring', 'summer', 'summer', 'autumn', 'autumn', 'winter']);
const wechsel = (month, day) => new Set(Array.from({ length: 80 }, (_, i) => treeSeason(new Date(2026, month, day, 12), i + 1)));
assert.deepEqual([...wechsel(8, 10)].sort(), ['autumn', 'summer'], 'Bäume wechseln gestaffelt');
assert.deepEqual([...wechsel(8, 22)], ['autumn'], 'Nach drei Wochen haben alle gewechselt');
assert.deepEqual([...wechsel(0, 3)], ['winter'], 'Jahreswechsel bleibt Winter');
for (const { id } of SPECIES_LIST) {
  for (const season of SEASONS) {
    for (let stage = 0; stage <= 4; stage += 1) {
      for (let seed = 1; seed <= 12; seed += 1) {
        for (const snow of [false, true]) {
          const out = treeSVG(id, stage, seed, '', snow, 4, season);
          assert.ok(!/NaN|undefined/.test(out), `${id} ${season} ${stage}: gültige Werte`);
          assert.ok(out.length <= 16 * 1024, `${id} ${season} ${stage}: höchstens 16 KB, ist ${out.length}`);
          assert.ok((out.match(/<(path|ellipse|circle|g)\b/g) || []).length <= 40, `${id} ${season}: höchstens 40 Elemente`);
        }
      }
    }
  }
}
assert.ok(treeSVG('eiche', 4, 7, '', true, 0, 'winter').length < treeSVG('eiche', 4, 7, '', true, 0, 'autumn').length, 'Kahle Eiche hat kein Laub');
assert.equal(treeSVG('kirsche', 4, 7), treeSVG('kirsche', 4, 7, '', false, 0, 'classic'), 'Ohne Jahreszeit bleibt der zeitlose Look');

// --- Tageszeit ---
const clock = (month, day, hour, minute = 0) => new Date(2026, month, day, hour, minute);
assert.deepEqual([3, 8, 12, 16, 22].map((h) => lightAt(clock(11, 22, h)).phase), ['night', 'dawn', 'day', 'dusk', 'night'], 'Dezembertag');
assert.deepEqual([3, 12, 19, 23].map((h) => lightAt(clock(5, 21, h)).phase), ['night', 'day', 'day', 'night'], 'Junitag');
for (let d = 0; d < 365; d += 1) {
  const { rise, set } = sunTimes(new Date(2026, 0, 1 + d, 12));
  assert.ok(rise > 4 && rise < 9 && set > 16 && set < 22, 'Sonnenzeiten plausibel');
  for (let h = 0; h < 24; h += 1) {
    const light = lightAt(new Date(2026, 0, 1 + d, h, 59), d % 2 === 0);
    assert.match(light.skyA + light.skyB + litColor('#ffffff', light), /^(#[0-9a-f]{6}){3}$/, 'Gültige Farben zu jeder Stunde');
    if (light.phase === 'day') assert.ok(light.night === 0 && light.sun !== null, 'Tagsüber scheint die Sonne');
  }
}

// --- Tiere und Wind ---
assert.equal(animalsFor('spring', 'day').ground, 'hare');
assert.equal(animalsFor('autumn', 'day').ground, 'squirrel');
assert.equal(animalsFor('autumn', 'night').ground, 'hedgehog');
assert.equal(animalsFor('winter', 'dawn').ground, 'robin');
assert.deepEqual(animalsFor('summer', 'night'), { ground: null, butterflies: false, fireflies: true, owl: true });
assert.equal(animalsFor('winter', 'day').butterflies, false);
const lively = { daylight: true, seasons: true, wildlife: true };
const grove = bigForest.slice(0, 26);
const autumnDay = forestSceneHTML(grove, { ...lively, date: clock(9, 20, 12), streak: 10 });
assert.ok(autumnDay.includes('data-animal="squirrel"') && autumnDay.includes('bz-drift') && autumnDay.includes('type="skewX"'), 'Herbsttag mit Tier, Laub und Wind');
const summerNight = forestSceneHTML(grove, { ...lively, date: clock(6, 10, 23, 30), streak: 10 });
assert.ok(summerNight.includes('data-animal="owl"') && summerNight.includes('bz-glow') && summerNight.includes('bz-moon'), 'Sommernacht mit Eule, Glühwürmchen und Mond');
assert.ok(!summerNight.includes('class="bz-bird"'), 'Nachts schlafen die Vögel');
const januaryDay = forestSceneHTML(grove, { ...lively, date: clock(0, 20, 12) });
assert.ok(januaryDay.includes('forest-scene winter') && !januaryDay.includes('christmas-tree') && !januaryDay.includes('class="bz-flake"'), 'Januar: Schnee ohne Christbaum');
const christmasEve = forestSceneHTML(grove, { ...lively, date: clock(11, 24, 18) });
assert.ok(christmasEve.includes('christmas-tree') && christmasEve.includes('class="bz-flake"'), 'Heiligabend: Christbaum und Flocken bleiben');
assert.ok(!/NaN|undefined/.test(autumnDay + summerNight + januaryDay + christmasEve), 'Gültige Werte in allen Szenen');
const editing = forestSceneHTML(grove, { ...lively, date: clock(9, 20, 12), edit: { selected: null } });
assert.ok(!editing.includes('bz-air') && !editing.includes('type="skewX"'), 'Beim Umpflanzen keine Tiere und kein Wind');
assert.ok(!forestSceneHTML(bigForest, { ...lively, date: clock(9, 20, 12) }).includes('type="skewX"'), 'Große Wälder: Baumkronen stehen still');
const calm = forestSceneHTML(grove, { ...lively, still: true, date: clock(9, 20, 12) });
assert.ok(!calm.includes('<animate'), 'Ohne Animationen bewegt sich nichts');
const allOff = forestSceneHTML(grove, { date: clock(9, 20, 12), daylight: false, seasons: false, wildlife: false });
assert.ok(allOff.includes('var(--forest-sky-a)') && !allOff.includes('bzLight') && !allOff.includes('bz-air'), 'Alles aus: bisheriger Look');
const openRnd = (() => { let i = 0; return () => ((i += 0.37) % 1); })();
for (let i = 0; i < 50; i += 1) {
  const area = { x: 0, w: 900, bottom: 400 };
  const found = openSpot(openRnd, layoutForest(grove), area);
  if (found) assert.ok(layoutForest(grove).every((t) => Math.hypot(t.x - found.x, t.y - found.y) > 12), 'Tiere stehen nie auf einem Baum');
}
const switches = normalizeState({ settings: { daylight: false, seasons: 'x' } }).settings;
assert.deepEqual([switches.daylight, switches.seasons, switches.wildlife], [false, true, true], 'Schalter bleiben erhalten, Standard ist an');

// --- Zustands-Normalisierung ---
const normalized = normalizeState({
  version: 1,
  settings: { mode: 'quatsch', workMinutes: 999, breakMinutes: 0, theme: 'blau', species: 'tanne' },
  sessions: [session(0, 25), { minutes: -3 }, null],
  active: null
});
assert.equal(normalized.settings.mode, 'pomodoro');
assert.equal(normalized.settings.workMinutes, 180);
assert.equal(normalized.settings.breakMinutes, 1);
assert.equal(normalized.settings.theme, 'system');
assert.equal(normalized.sessions.length, 1);
assert.equal(normalized.settings.species, 'eiche', 'Gesperrte Art fällt auf Eiche zurück');

const custom = normalizeState({ settings: { workMinutes: 7, breakMinutes: 3 } });
assert.equal(custom.settings.workMinutes, 7, 'Freie Lernzeit bleibt erhalten');
assert.equal(custom.settings.breakMinutes, 3, 'Freie Pause bleibt erhalten');

const active = normalizeState({
  settings: {},
  sessions: [],
  active: {
    id: 'a', startedAt: Date.now() - 10000, targetMs: 1500000,
    phase: 'focus', mode: 'pomodoro', pausedAt: null, pausedTotalMs: 0,
    species: 'eiche', seed: 9
  }
}).active;
assert.ok(active, 'Aktive Session wird übernommen');
assert.equal(active.pausedAt, null, 'pausedAt bleibt null');

const paused = normalizeState({
  settings: {}, sessions: [],
  active: {
    id: 'b', startedAt: Date.now() - 10000, targetMs: 1500000,
    phase: 'focus', pausedAt: 123456789, pausedTotalMs: 1000
  }
}).active;
assert.equal(paused.pausedAt, 123456789, 'Pausenzeit wird übernommen');

assert.deepEqual(normalizeState(null).sessions, []);
assert.equal(normalizeState(null).settings.workMinutes, 25);
assert.equal(normalizeState(null).settings.christmas, true, 'Weihnachtszeit ist standardmäßig an');
assert.equal(normalizeState({ settings: { christmas: false } }).settings.christmas, false, 'Aus bleibt aus');
assert.equal(normalizeState({ settings: { christmas: 'quatsch' } }).settings.christmas, true, 'Ungültiger Wert fällt auf an zurück');

// --- Weihnachtszeit ---
const xmasAt = (month, day) => christmasState(new Date(2026, month, day));

assert.equal(xmasAt(10, 30).active, false, '30. November: keine Weihnachtszeit');
assert.equal(xmasAt(10, 30).ornaments, 0);
assert.equal(xmasAt(10, 30).star, false);
assert.equal(xmasAt(11, 1).active, true, '1. Dezember: aktiv');
assert.equal(xmasAt(11, 1).candles, 1, '1. Dezember: eine Kerze');
assert.equal(xmasAt(11, 1).balls, 0, '1. Dezember: noch keine Kugel');
assert.equal(xmasAt(11, 1).star, false);
assert.equal(xmasAt(11, 2).candles, 1, '2. Dezember: Kerze bleibt');
assert.equal(xmasAt(11, 2).balls, 1, '2. Dezember: Kugel kommt dazu');
assert.equal(xmasAt(11, 3).candles, 2, '3. Dezember: zweite Kerze');
assert.equal(xmasAt(11, 3).balls, 1);
assert.equal(xmasAt(11, 12).candles, 6, '12. Dezember: 6 Kerzen');
assert.equal(xmasAt(11, 12).balls, 6, '12. Dezember: 6 Kugeln');
assert.equal(xmasAt(11, 23).candles, 12, '23. Dezember: 12 Kerzen');
assert.equal(xmasAt(11, 23).balls, 11, '23. Dezember: 11 Kugeln');
assert.equal(xmasAt(11, 24).candles, 12, '24. Dezember: 12 Kerzen');
assert.equal(xmasAt(11, 24).balls, 12, '24. Dezember: 12 Kugeln');
assert.equal(xmasAt(11, 24).star, true, '24. Dezember: Stern');
assert.equal(xmasAt(11, 25).active, true, '25. Dezember: noch aktiv');
assert.equal(xmasAt(11, 26).active, true, '26. Dezember: noch aktiv');
assert.equal(xmasAt(11, 26).star, true);
assert.equal(xmasAt(11, 27).active, false, '27. Dezember: vorbei');
assert.equal(christmasState(new Date('kaputt')).active, false, 'Ungültiges Datum bleibt inaktiv');

const slots = ornamentSlots();
assert.equal(slots.length, ORNAMENT_SLOTS, '24 feste Plätze');
assert.equal(slots[0].type, 'candle', 'Erster Platz ist eine Kerze');
assert.equal(slots.filter((s) => s.type === 'candle').length, 12, '12 Kerzen');
assert.equal(slots.filter((s) => s.type === 'ball').length, 12, '12 Kugeln');
assert.ok(slots.every((s, i) => s.type === (i % 2 === 0 ? 'candle' : 'ball')), 'Strikt abwechselnd');

const tree24 = christmasTreeSVG({ ornaments: 24, star: true });
assert.equal((tree24.match(/class="bz-ball"/g) || []).length, 12, 'Baum am 24.: 12 Kugeln');
assert.equal((tree24.match(/class="bz-candle"/g) || []).length, 12, 'Baum am 24.: 12 Kerzen');
assert.ok(tree24.includes('bz-star'), 'Baum am 24.: Stern');
const tree1 = christmasTreeSVG({ ornaments: 1 });
assert.equal((tree1.match(/class="bz-ball"/g) || []).length, 0, 'Baum am 1.: keine Kugel');
assert.equal((tree1.match(/class="bz-candle"/g) || []).length, 1, 'Baum am 1.: eine Kerze');
assert.ok(!tree1.includes('bz-star'), 'Baum am 1.: kein Stern');

const sceneXmas = forestSceneHTML([], { date: new Date(2026, 11, 24), palette: WINTER_PALETTE });
assert.ok(sceneXmas.includes('christmas-tree'), 'Leerer Wald zeigt den Christbaum');
assert.ok(sceneXmas.includes('forest-scene winter'), 'Winterklasse gesetzt');
assert.ok(sceneXmas.includes('Noch kein Baum gepflanzt'), 'Hinweis bleibt erhalten');

const sceneNormal = forestSceneHTML([], { date: new Date(2026, 10, 24) });
assert.ok(!sceneNormal.includes('forest-scene'), 'Im November keine Szene');
assert.ok(sceneNormal.includes('Noch kein Baum gepflanzt'));

const sceneOff = forestSceneHTML([session(0, 25)], { date: new Date(2026, 11, 24), christmas: false });
assert.ok(sceneOff.includes('forest-scene'), 'Ausgeschaltet: normaler Wald');
assert.ok(!sceneOff.includes('christmas-tree'), 'Ausgeschaltet: kein Christbaum');
assert.ok(!sceneOff.includes('winter'), 'Ausgeschaltet: kein Winter');

const sceneOn = forestSceneHTML([session(0, 25)], { date: new Date(2026, 11, 24) });
assert.ok(sceneOn.includes('christmas-tree'), 'Dezember: Christbaum im Wald');
assert.ok(sceneOn.includes('Weihnachtsbaum · 24. Dezember'), 'Tooltip nennt Datum und Deko');

// --- Vogel-Bonus ---
assert.equal(birdCountForStreak(0), 0, 'Kein Streak: keine Vögel');
assert.equal(birdCountForStreak(4), 0, 'Unter 5: keine Vögel');
assert.equal(birdCountForStreak(5), 3, 'Ab 5: drei Vögel');
assert.equal(birdCountForStreak(9), 3);
assert.equal(birdCountForStreak(10), 4, 'Ab 10: vier Vögel');
assert.equal(birdCountForStreak(14), 4);
assert.equal(birdCountForStreak(15), 5, 'Ab 15: fünf Vögel');
assert.equal(birdCountForStreak(100), 5);
assert.equal(birdCountForStreak(undefined), 0, 'Ohne Streak keine Vögel');

const birdsFor = (scene) => (scene.match(/class="bz-bird"/g) || []).length;
const sceneNoBirds = forestSceneHTML([session(0, 25)], { date: new Date(2026, 10, 24), streak: 4 });
assert.equal(birdsFor(sceneNoBirds), 0, 'Streak 4: keine Vögel');
const sceneBirds3 = forestSceneHTML([session(0, 25)], { date: new Date(2026, 10, 24), streak: 5 });
assert.equal(birdsFor(sceneBirds3), 3, 'Streak 5: drei Vögel');
assert.ok(sceneBirds3.includes('bz-bird-flock'), 'Vogelschwarm ist enthalten');
const sceneBirds4 = forestSceneHTML([session(0, 25)], { date: new Date(2026, 10, 24), streak: 10 });
assert.equal(birdsFor(sceneBirds4), 4, 'Streak 10: vier Vögel');
const sceneBirds5 = forestSceneHTML([session(0, 25)], { date: new Date(2026, 10, 24), streak: 15 });
assert.equal(birdsFor(sceneBirds5), 5, 'Streak 15: fünf Vögel');
const sceneWithoutStreak = forestSceneHTML([session(0, 25)], { date: new Date(2026, 10, 24) });
assert.equal(birdsFor(sceneWithoutStreak), 0, 'Ohne Streak-Option keine Vögel');
const winterBirds = forestSceneHTML([session(0, 25)], {
  date: new Date(2026, 11, 24), palette: WINTER_PALETTE, streak: 5
});
assert.equal(birdsFor(winterBirds), 3, 'Winter: Vögel sichtbar');
assert.ok(winterBirds.includes('christmas-tree'), 'Winter: Christbaum bleibt erhalten');

console.log('Alle Logikprüfungen bestanden.');
