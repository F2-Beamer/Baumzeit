// Symbole, Texte und Formate, die mehrere Ansichten brauchen.

import { treeSVG, stageForMinutes, meadowStageForMinutes } from './trees.js';

export const PLAY_ICON = '<svg viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M4 2.2v9.6c0 .6.7 1 1.2.7l7-4.8c.4-.3.4-.9 0-1.2l-7-4.8c-.5-.3-1.2.1-1.2.7Z"/></svg>';
export const PAUSE_ICON = '<svg viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><rect x="3" y="2" width="3" height="10" rx="1"/><rect x="8" y="2" width="3" height="10" rx="1"/></svg>';
export const SUN_ICON = '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="3.1"/><path d="M8 1.4v1.6M8 13v1.6M1.4 8h1.6M13 8h1.6M3.3 3.3l1.1 1.1M11.6 11.6l1.1 1.1M12.7 3.3l-1.1 1.1M4.4 11.6l-1.1 1.1"/></svg>';
export const MOON_ICON = '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 9.6A5.8 5.8 0 0 1 6.4 2.5 5.8 5.8 0 1 0 13.5 9.6Z"/></svg>';
export const LOCK_ICON = '<svg class="lock" viewBox="0 0 10 12" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><rect x="1.6" y="5" width="6.8" height="5.6" rx="1.4"/><path d="M3.2 5V3.4a1.8 1.8 0 0 1 3.6 0V5"/></svg>';

export function fmtClock(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

export function treeHTML(species, stage, seed, height, cls = '', meadowStage = 0) {
  return treeSVG(species, stage, seed, cls, false, meadowStage)
    .replace('<svg', `<svg style="height:${Math.round(height)}px;width:auto"`);
}

// Voll ausgewachsener Baum (60 Min) füllt die Verlaufshöhe; andere proportional.
export function historyTreeHeight(minutes) {
  const clamped = Math.max(1, Math.min(60, Number(minutes) || 1));
  return Math.round(28 + (clamped / 60) * 76);
}

export function stageLabel(minutes) {
  const stage = stageForMinutes(minutes);
  const tree = ['Setzling', 'Kleiner Baum', 'Wachsender Baum', 'Voll ausgewachsen'][stage - 1] || 'Setzling';
  const meadow = meadowStageForMinutes(minutes);
  if (meadow <= 0) return tree;
  const meadowLabel = ['Kleine Wiese', 'Wiese mit ersten Blüten', 'Bunte Wiese', 'Volle Blumenwiese'][meadow - 1] || 'Blumenwiese';
  return `${tree} · ${meadowLabel}`;
}

export function formatDurationDE(minutes) {
  const total = Math.max(0, Math.round(Number(minutes) || 0));
  const h = Math.floor(total / 60);
  const m = total % 60;
  const parts = [];
  if (h > 0) parts.push(`${h} ${h === 1 ? 'Stunde' : 'Stunden'}`);
  if (m > 0) parts.push(`${m} ${m === 1 ? 'Minute' : 'Minuten'}`);
  return parts.join(' ') || '0 Minuten';
}

export function formatDateTimeDE(value) {
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) return '–';
  const date = d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const time = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  return `${date}, ${time} Uhr`;
}

export function escapeHTML(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeAttr(value) {
  return escapeHTML(value);
}

// Lokaler Kalendertag als Schlüssel – für den Wechsel der Weihnachtszeit um Mitternacht.
export function localDayKey(d = new Date()) {
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}
