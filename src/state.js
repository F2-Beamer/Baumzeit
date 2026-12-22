// Der gespeicherte Zustand: Standardwerte, Prüfung beim Laden und Plätze im Wald.

import { SPECIES, SPECIES_LIST, stageForMinutes, meadowStageForMinutes } from './trees.js';
import { normalizeSpot, resolveForest, thingsOnGrid } from './forest-layout.js';
import { REWARDS, earnedRewards } from './rewards.js';
import { dayKey } from './stats.js';

export function uid() {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  } catch { /* ignorieren */ }
  return 's-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
}

export function clampInt(value, min, max, fallback) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function defaultState() {
  return {
    version: 1,
    settings: {
      mode: 'pomodoro',
      workMinutes: 25,
      breakMinutes: 5,
      theme: 'system',
      sound: true,
      autostart: false,
      closeToTray: true,
      miniAlwaysOnTop: true,
      species: 'eiche',
      christmas: true,
      daylight: true,
      seasons: true,
      wildlife: true,
      rewards: true
    },
    sessions: [],
    unlockedSpecies: ['eiche'],
    landscape: { spots: {}, announced: [] },
    active: null
  };
}

function normalizeSession(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const minutes = Math.round(Number(raw.minutes));
  if (!Number.isFinite(minutes) || minutes <= 0) return null;
  const endedAt = new Date(raw.endedAt);
  if (!Number.isFinite(endedAt.getTime())) return null;
  const startedRaw = new Date(raw.startedAt || raw.endedAt);
  const startedAt = Number.isFinite(startedRaw.getTime()) ? startedRaw : endedAt;
  return {
    id: String(raw.id || uid()),
    startedAt: startedAt.toISOString(),
    endedAt: endedAt.toISOString(),
    minutes,
    species: SPECIES[raw.species] ? raw.species : 'eiche',
    seed: Number(raw.seed) || 1,
    stage: stageForMinutes(minutes),
    meadowStage: meadowStageForMinutes(minutes),
    completed: raw.completed === true,
    spot: normalizeSpot(raw.spot)
  };
}

export const sumMinutes = (sessions) => sessions.reduce((sum, s) => sum + s.minutes, 0);

// Bank und Teich mit ihren Feldern; ausgeschaltete Belohnungen belegen keinen Platz.
export function gridThings({ settings, sessions, landscape }) {
  return settings.rewards ? thingsOnGrid(earnedRewards(sumMinutes(sessions)), landscape.spots) : [];
}

// Gibt allem ohne gültiges Feld einen Platz; vorhandene bleiben stehen.
export function assignSpots(state) {
  const { spots, things } = resolveForest(state.sessions, gridThings(state));
  state.sessions.forEach((session, i) => { session.spot = spots[i]; });
  things.forEach((thing) => { state.landscape.spots[thing.id] = thing.spot; });
}

function normalizeLandscape(raw) {
  const { spots, announced } = raw && typeof raw === 'object' ? raw : {};
  const known = REWARDS.map((r) => r.id);
  const landscape = { spots: {}, announced: Array.isArray(announced) ? known.filter((id) => announced.includes(id)) : [] };
  for (const id of known) {
    const spot = normalizeSpot(spots && spots[id]);
    if (spot) landscape.spots[id] = spot;
  }
  return landscape;
}

export function normalizeState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object') return base;

  const s = Object.assign({}, base.settings, (raw.settings && typeof raw.settings === 'object') ? raw.settings : {});
  s.mode = s.mode === 'frei' ? 'frei' : 'pomodoro';
  s.workMinutes = clampInt(s.workMinutes, 1, 180, 25);
  s.breakMinutes = clampInt(s.breakMinutes, 1, 60, 5);
  s.theme = ['light', 'dark', 'system'].includes(s.theme) ? s.theme : 'system';
  s.sound = s.sound !== false;
  s.autostart = s.autostart === true;
  s.closeToTray = s.closeToTray !== false;
  s.miniAlwaysOnTop = s.miniAlwaysOnTop !== false;
  s.species = SPECIES[s.species] ? s.species : 'eiche';
  s.christmas = s.christmas !== false;
  s.daylight = s.daylight !== false;
  s.seasons = s.seasons !== false;
  s.wildlife = s.wildlife !== false;
  s.rewards = s.rewards !== false;

  const sessions = Array.isArray(raw.sessions)
    ? raw.sessions.map(normalizeSession).filter(Boolean)
    : [];
  const landscape = normalizeLandscape(raw.landscape);
  assignSpots({ settings: s, sessions, landscape });
  const totalMinutes = sessions.reduce((sum, x) => sum + x.minutes, 0);
  const unlocked = SPECIES_LIST.filter((sp) => totalMinutes >= sp.need * 60).map((sp) => sp.id);
  if (!unlocked.includes(s.species)) s.species = unlocked[0] || 'eiche';

  let active = null;
  const a = raw.active;
  if (a && typeof a === 'object' && a.phase && a.startedAt != null && a.targetMs != null) {
    const startedAt = Number(a.startedAt);
    const targetMs = Number(a.targetMs);
    if (Number.isFinite(startedAt) && Number.isFinite(targetMs) && targetMs > 0 && (a.phase === 'focus' || a.phase === 'break')) {
      active = {
        id: String(a.id || uid()),
        startedAt,
        targetMs,
        phase: a.phase,
        mode: a.mode === 'frei' ? 'frei' : 'pomodoro',
        pausedAt: (a.pausedAt != null && Number.isFinite(Number(a.pausedAt))) ? Number(a.pausedAt) : null,
        pausedTotalMs: Math.max(0, Number(a.pausedTotalMs) || 0),
        species: SPECIES[a.species] ? a.species : 'eiche',
        seed: Number(a.seed) || 1
      };
    }
  }

  return { version: 1, settings: s, sessions, unlockedSpecies: unlocked, landscape, active };
}

/** Inhalt der Exportdatei: der ganze Zustand, aber ohne laufenden Timer. */
export function exportPayload(state) {
  return JSON.stringify({ ...state, active: null }, null, 2);
}

/** Vorgeschlagener Dateiname, z. B. baumzeit-wald-2026-12-22.json. */
export function exportName(date = new Date()) {
  return `baumzeit-wald-${dayKey(date)}.json`;
}

/**
 * Bereitet einen importierten Zustand vor. Der Autostart gehört zum PC und bleibt.
 * @returns {{state: object, skipped: number}} skipped: unlesbare Sessions in der Datei
 */
export function prepareImport(raw, current) {
  const state = normalizeState({ ...raw, active: null });
  state.settings.autostart = current.settings.autostart;
  return { state, skipped: raw.sessions.length - state.sessions.length };
}
