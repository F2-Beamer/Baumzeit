// Mini-Fenster: Das Hauptfenster sendet Momentaufnahmen, das Mini zeigt sie an.

import { emit, listen } from '@tauri-apps/api/event';
import { treeSVG, stageForMinutes, meadowStageForMinutes } from './trees.js';
import { hasTauri } from './storage.js';
import { PLAY_ICON, PAUSE_ICON, fmtClock } from './ui-helpers.js';

export const withMiniView = (Base) => class extends Base {
  broadcast() {
    if (!hasTauri) return;
    const a = this.state.active;
    const now = Date.now();
    const target = a ? a.targetMs : this.plannedMs('focus');
    const elapsed = a ? this.elapsedMs(a, now) : 0;
    const remaining = Math.max(0, target - elapsed);
    const progress = a ? Math.min(elapsed / target, 1) : 0;
    const elapsedMin = a ? Math.floor(elapsed / 60000) : 0;
    const stage = a ? (a.phase === 'break' ? 4 : stageForMinutes(elapsedMin)) : 3;
    const meadowStage = a && a.phase === 'focus' ? meadowStageForMinutes(elapsedMin) : 0;
    const targetMin = Math.max(1, Math.round(target / 60000));
    let sub;
    if (!a) sub = `Bereit · ${targetMin} Min`;
    else if (a.phase === 'break') sub = a.pausedAt != null ? 'Pausiert · Pause' : `Pause · ${targetMin} Min`;
    else sub = a.pausedAt != null ? 'Pausiert · Fokus' : `Fokus · ${targetMin} Min`;

    emit('timer:snapshot', {
      source: 'main',
      idle: !a,
      running: !!(a && a.pausedAt == null),
      paused: !!(a && a.pausedAt != null),
      phase: a ? a.phase : 'idle',
      remainingMs: remaining,
      targetMs: target,
      progress,
      species: a ? a.species : this.currentSpecies(),
      seed: a ? a.seed : 7,
      stage,
      meadowStage,
      sub
    }).catch(() => {});
  }

  initMini() {
    this.miniTreeKey = null;
    this.miniIconKey = null;

    const pause = this.$('miniPause');
    if (pause) pause.addEventListener('click', (event) => {
      event.stopPropagation();
      this.miniAction('toggle-pause');
    });
    const close = this.$('miniClose');
    if (close) close.addEventListener('click', (event) => {
      event.stopPropagation();
      this.miniAction('close');
    });
    const win = this.$('miniWindow');
    if (win) win.addEventListener('click', (event) => {
      if (event.target.closest('button')) return;
      this.miniAction('open-main');
    });

    if (hasTauri) {
      listen('timer:snapshot', (event) => {
        this.snapshot = event.payload;
        this.snapshotAt = performance.now();
        this.renderMini();
      });
      emit('mini:request', {}).catch(() => {});
    }

    setInterval(() => this.renderMini(), 250);
    this.renderMini();
  }

  miniAction(action) {
    if (!hasTauri) {
      if (action === 'close') {
        const view = this.$('view-mini');
        if (view) view.classList.add('hidden');
      }
      return;
    }
    emit('mini:action', { action }).catch(() => {});
  }

  renderMini() {
    const snap = this.snapshot;
    const now = performance.now();
    let remaining = 25 * 60000;
    let idle = true;
    let paused = false;
    let species = 'eiche';
    let seed = 7;
    let stage = 3;
    let meadowStage = 0;
    let sub = 'Bereit';

    if (snap) {
      idle = !!snap.idle;
      paused = !!snap.paused;
      species = snap.species || 'eiche';
      seed = snap.seed || 7;
      stage = snap.stage || 3;
      meadowStage = Number(snap.meadowStage) || 0;
      sub = snap.sub || 'Bereit';
      const drift = snap.running ? Math.max(0, now - this.snapshotAt) : 0;
      remaining = Math.max(0, snap.remainingMs - drift);
    }

    const time = this.$('miniTime');
    if (time) time.textContent = fmtClock(remaining);
    const subEl = this.$('miniSub');
    if (subEl) subEl.textContent = sub;

    const treeKey = `${species}|${stage}|${meadowStage}|${seed}`;
    if (treeKey !== this.miniTreeKey) {
      this.miniTreeKey = treeKey;
      const host = this.$('miniTree');
      if (host) {
        host.innerHTML = treeSVG(species, stage, seed, '', false, meadowStage);
        const svg = host.querySelector('svg');
        if (svg) {
          svg.style.height = '42px';
          svg.style.width = 'auto';
        }
      }
    }

    const icon = (idle || paused) ? PLAY_ICON : PAUSE_ICON;
    const iconKey = (idle || paused) ? 'play' : 'pause';
    if (iconKey !== this.miniIconKey) {
      this.miniIconKey = iconKey;
      const btn = this.$('miniPause');
      if (btn) btn.innerHTML = icon;
    }
  }
};
