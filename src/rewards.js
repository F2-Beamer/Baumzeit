// Belohnungen: was die Lernzeit freischaltet und welche Bäume besonders sind.
// Reine Funktionen; was erreicht ist, ergibt sich immer aus den Sessions.

import { SPECIES_LIST } from './trees.js';

export const REWARDS = [
  { id: 'bach', name: 'Bach', need: 10, news: 'ein Bach' },
  { id: 'bank', name: 'Bank', need: 30, news: 'eine Bank' },
  { id: 'teich', name: 'Teich', need: 50, news: 'ein Teich' },
  { id: 'reh', name: 'Reh', need: 100, news: 'ein Reh' }
];

/** Kennungen aller erreichten Belohnungen. */
export function earnedRewards(totalMinutes) {
  return REWARDS.filter((r) => totalMinutes >= r.need * 60).map((r) => r.id);
}

/** Aufzählung: „a“, „a und b“, „a, b und c“. */
export function joinNames(names) {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} und ${names[names.length - 1]}`;
}

/** Nächstes Ziel aus Baumarten und Belohnungen; null, wenn alles erreicht ist. */
export function nextGoal(totalMinutes, withRewards = true) {
  const goals = [...SPECIES_LIST, ...(withRewards ? REWARDS : [])].filter((g) => totalMinutes < g.need * 60);
  if (!goals.length) return null;
  const need = Math.min(...goals.map((g) => g.need));
  return {
    name: joinNames(goals.filter((g) => g.need === need).map((g) => g.name)),
    missing: need * 60 - totalMinutes
  };
}

/** „Neu im Wald: …“ für die genannten Belohnungen; leer, wenn es keine gibt. */
export function rewardNews(ids) {
  const news = REWARDS.filter((r) => ids.includes(r.id)).map((r) => r.news);
  return news.length ? `Neu im Wald: ${joinNames(news)}.` : '';
}

const isJubilee = (n) => n === 1 || n === 10 || n === 50 || n % 100 === 0;

/**
 * Längste Session und Jubiläumsbäume. Gezählt wird nach dem Ende der Session,
 * denn die Datei muss nicht zeitlich sortiert sein.
 * @returns {{longest: string|null, jubilees: Map<string, number>}}
 */
export function specialTrees(sessions) {
  const ordered = sessions
    .map((s) => ({ s, at: new Date(s.endedAt).getTime() || 0 }))
    .sort((a, b) => a.at - b.at)
    .map(({ s }) => s);
  const jubilees = new Map();
  let longest = null;
  ordered.forEach((s, i) => {
    if (isJubilee(i + 1)) jubilees.set(s.id, i + 1);
    if (!longest || s.minutes > longest.minutes) longest = s; // Gleichstand: der ältere bleibt
  });
  return { longest: ordered.length > 1 ? longest.id : null, jubilees };
}
