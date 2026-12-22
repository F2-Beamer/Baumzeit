// Statistik: Kennzahlen und Diagramm für 7 Tage, einen Monat oder ein Jahr.

import {
  computeStats, monthDays, yearDays, sumDays, heatLevel, shiftPeriod, monthName, monthShort,
  weekdayShort, formatDateShort, formatMinutes, formatHours
} from './stats.js';
import { escapeAttr } from './ui-helpers.js';

const dayTip = (d) => `${weekdayShort(d.date)}, ${formatDateShort(d.date)} · ${d.minutes ? formatMinutes(d.minutes) : 'keine Lernzeit'}`;

export const withStatsView = (Base) => class extends Base {
  bindStats() {
    document.querySelectorAll('#statsRange .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const now = new Date();
        this.period = { range: btn.dataset.range, year: now.getFullYear(), month: now.getMonth() };
        this.renderStats();
      });
    });
    const page = (id, step) => this.$(id)?.addEventListener('click', () => {
      const { byDay } = computeStats(this.state.sessions);
      const next = shiftPeriod(byDay, this.period.range, this.period, step);
      if (!next) return;
      Object.assign(this.period, next);
      this.renderStats();
    });
    page('statsPrev', -1);
    page('statsNext', 1);
  }

  renderStats() {
    const stats = computeStats(this.state.sessions);
    const today = this.$('statsToday');
    if (today) today.textContent = formatMinutes(stats.todayMinutes);
    const week = this.$('statsWeek');
    if (week) week.textContent = formatMinutes(stats.weekMinutes);
    const total = this.$('statsTotal');
    if (total) total.textContent = formatHours(stats.totalMinutes);
    const streak = this.$('statsStreak');
    if (streak) streak.textContent = `${stats.streak} ${stats.streak === 1 ? 'Lerntag' : 'Lerntage'}`;

    const { range } = this.period;
    document.querySelectorAll('#statsRange .seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.range === range);
      btn.setAttribute('aria-pressed', String(btn.dataset.range === range));
    });
    this.$('statsPager')?.classList.toggle('hidden', range === 'week');
    const prev = this.$('statsPrev');
    if (prev) prev.disabled = !shiftPeriod(stats.byDay, range, this.period, -1);
    const next = this.$('statsNext');
    if (next) next.disabled = !shiftPeriod(stats.byDay, range, this.period, 1);
    this.$('chart')?.classList.toggle('hidden', range === 'year');
    this.$('chartLabels')?.classList.toggle('hidden', range === 'year');
    this.$('chart')?.classList.toggle('dense', range === 'month');
    this.$('chartLabels')?.classList.toggle('dense', range === 'month');
    this.$('yearChart')?.classList.toggle('hidden', range !== 'year');
    const title = this.$('statsTitle');
    if (title) {
      title.textContent = { week: 'Letzte 7 Tage', month: `${monthName(this.period.month)} ${this.period.year}`, year: String(this.period.year) }[range];
    }
    if (range === 'month') return this.renderMonth(stats.byDay);
    if (range === 'year') return this.renderYear(stats.byDay);

    const streakNote = this.$('statsStreakNote');
    if (streakNote) {
      const days = stats.last7LearningDays;
      let text = `Letzte 7 Tage: ${days} ${days === 1 ? 'Lerntag' : 'Lerntage'}`;
      if (stats.streak > 0) {
        if (stats.learnedToday) text += ' · Streak sicher';
        else if (stats.restDayAvailable) text += ' · Pausentag möglich';
        else if (stats.streakAtRisk) text += ' · heute lernen hält den Streak';
      }
      streakNote.textContent = text;
    }

    const chart = this.$('chart');
    const labels = this.$('chartLabels');
    if (chart) {
      const max = Math.max(30, ...stats.last7.map((d) => d.minutes));
      chart.innerHTML = stats.last7.map((d) => {
        const h = Math.max(2, Math.round((d.minutes / max) * 118));
        return `<div class="col${d.today ? ' today' : ''}">
          <span class="val">${d.minutes ? formatMinutes(d.minutes) : ''}</span>
          <div class="bar" style="height:${h}px"></div>
        </div>`;
      }).join('');
    }
    if (labels) {
      labels.innerHTML = stats.last7.map((d) => (
        `<span class="${d.today ? 'today' : ''}">${weekdayShort(d.date)}</span>`
      )).join('');
    }
  }

  // Summe und Lerntage unter dem Diagramm; dient zugleich als Beschreibung für Vorleseprogramme.
  renderPeriodNote(days, host) {
    const { minutes, learningDays } = sumDays(days);
    const text = learningDays
      ? `${formatHours(minutes)} an ${learningDays} ${learningDays === 1 ? 'Lerntag' : 'Lerntagen'} · längster Tag ${formatMinutes(Math.max(...days.map((d) => d.minutes)))}`
      : 'Keine Lernzeit in diesem Zeitraum';
    const note = this.$('statsStreakNote');
    if (note) note.textContent = text;
    host?.setAttribute('aria-label', `Lernzeit: ${text}`);
  }

  renderMonth(byDay) {
    const days = monthDays(byDay, this.period.year, this.period.month);
    const max = Math.max(30, ...days.map((d) => d.minutes));
    const chart = this.$('chart');
    if (chart) {
      chart.innerHTML = days.map((d) => (
        `<div class="col${d.today ? ' today' : ''}" title="${escapeAttr(dayTip(d))}"><div class="bar${d.minutes ? '' : ' empty'}" style="height:${Math.max(2, Math.round((d.minutes / max) * 132))}px"></div></div>`
      )).join('');
    }
    const labels = this.$('chartLabels');
    if (labels) {
      labels.innerHTML = days.map((d) => {
        const day = d.date.getDate();
        return `<span class="${d.today ? 'today' : ''}">${day === 1 || day % 5 === 0 ? day : ''}</span>`;
      }).join('');
    }
    this.renderPeriodNote(days, chart);
  }

  // Kalender: jede Spalte eine Woche, Montag oben.
  renderYear(byDay) {
    const host = this.$('yearChart');
    if (!host) return;
    const days = yearDays(byDay, this.period.year);
    const offset = (days[0].date.getDay() + 6) % 7;
    const column = (i) => Math.floor((i + offset) / 7) + 2; // Spalte 1 gehört den Wochentagen
    const months = days.map((d, i) => (d.date.getDate() === 1
      ? `<span class="heat-month" style="grid-column:${column(i)} / span 4">${monthShort(d.date.getMonth())}</span>` : '')).join('');
    const weekdays = [['Mo', 2], ['Mi', 4], ['Fr', 6]].map(([name, row]) => `<span class="heat-weekday" style="grid-row:${row}">${name}</span>`).join('');
    const cells = days.map((d, i) => (
      `<i class="heat${d.today ? ' today' : ''}${d.future ? ' future' : ''}" data-level="${heatLevel(d.minutes)}" style="grid-area:${(i + offset) % 7 + 2} / ${column(i)}"${d.future ? '' : ` title="${escapeAttr(dayTip(d))}"`}></i>`
    )).join('');
    const legend = ['keine', 'unter 30 Min', 'ab 30 Min', 'ab 1 Std', 'ab 2 Std']
      .map((text, level) => `<span><i class="heat" data-level="${level}"></i>${text}</span>`).join('');
    host.innerHTML = `<div class="heat-grid">${months}${weekdays}${cells}</div><div class="heat-legend">${legend}</div>`;
    this.renderPeriodNote(days, host);
  }
};
