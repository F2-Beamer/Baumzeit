// Die App: Timer, Ablauf der Sessions und Verbindung zu den Ansichten (view-*.js).

import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { SPECIES, SPECIES_LIST, treeSVG, stageForMinutes, meadowStageForMinutes } from './trees.js';
import { earnedRewards, rewardNews } from './rewards.js';
import { computeStats, formatDateShort, formatMinutes } from './stats.js';
import * as storage from './storage.js';
import { playBell, initAudio } from './sound.js';
import { uid, clampInt, defaultState, sumMinutes, assignSpots, normalizeState } from './state.js';
import {
  PLAY_ICON, PAUSE_ICON, fmtClock, treeHTML, historyTreeHeight, localDayKey
} from './ui-helpers.js';
import { withForestView } from './view-forest.js';
import { withStatsView } from './view-stats.js';
import { withSettingsView } from './view-settings.js';
import { withTransferView } from './view-transfer.js';
import { withMiniView } from './view-mini.js';

export { normalizeState };

const { hasTauri } = storage;

const LIGHT_INTERVAL = 5 * 60 * 1000;

// Jede Ansicht ergänzt die Klasse um ihre Methoden; alle teilen sich denselben Zustand.
const Views = [withForestView, withStatsView, withSettingsView, withTransferView, withMiniView]
  .reduce((Base, extend) => extend(Base), class {});

export class App extends Views {
  constructor({ mini = false } = {}) {
    super();
    this.mini = mini;
    this.state = defaultState();
    this.els = new Map();
    this.lastTreeKey = null;
    this.lastBroadcastAt = 0;
    this.snapshot = null;
    this.snapshotAt = 0;
    this.miniTreeKey = null;
    this.miniIconKey = null;
    this.pauseIconKey = null;
    this.confirmEnd = false;
    this.confirmTimer = null;
    this.toastTimer = null;
    this.saveChain = Promise.resolve();
    this.mqBound = false;
    this.lastWaldDay = null;
    this.period = { range: 'week' }; // Zeitraum der Statistik
    this.transferring = false;
  }

  $(id) {
    if (!this.els.has(id)) this.els.set(id, document.getElementById(id));
    return this.els.get(id);
  }

  async init() {
    const loaded = await storage.loadState();
    this.state = normalizeState(loaded);
    if (this.mini) {
      this.initMini();
      return;
    }
    this.applyTheme();
    this.bindUI();
    this.bindTauriEvents();
    this.requestNotificationPermission();
    this.loadDataPath();
    this.loadVersion();
    this.call('set_close_to_tray', { enabled: this.state.settings.closeToTray });
    this.call('set_mini_always_on_top', { enabled: this.state.settings.miniAlwaysOnTop });
    this.syncAutostart();
    this.restoreActive();
    this.renderAll();
    this.startTicker();
    this.broadcast();
    const news = this.takeRewardNews(); // Nach einem Update ist oft schon etwas erreicht.
    if (news) {
      this.save();
      this.showToast(news);
    }

    document.addEventListener('pointerdown', () => initAudio(), { once: true });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) this.broadcast();
    });
  }

  // ---------- Timer-Logik ----------

  plannedMs(phase = 'focus') {
    const s = this.state.settings;
    return (phase === 'break' ? s.breakMinutes : s.workMinutes) * 60000;
  }

  elapsedMs(active, now = Date.now()) {
    const end = active.pausedAt != null ? active.pausedAt : now;
    return Math.max(0, end - active.startedAt - (active.pausedTotalMs || 0));
  }

  currentSpecies() {
    const unlocked = this.state.unlockedSpecies || [];
    return unlocked.includes(this.state.settings.species) ? this.state.settings.species : (unlocked[0] || 'eiche');
  }

  startFocus() {
    if (this.state.active) return;
    const now = Date.now();
    this.state.active = {
      id: uid(),
      startedAt: now,
      targetMs: this.plannedMs('focus'),
      phase: 'focus',
      mode: this.state.settings.mode,
      pausedAt: null,
      pausedTotalMs: 0,
      species: this.currentSpecies(),
      seed: Math.floor(Math.random() * 1000000) + 1
    };
    this.confirmEnd = false;
    this.lastTreeKey = null;
    this.save();
    this.renderAll();
    this.broadcast();
  }

  startBreak(species, seed) {
    this.state.active = {
      id: uid(),
      startedAt: Date.now(),
      targetMs: this.plannedMs('break'),
      phase: 'break',
      mode: 'pomodoro',
      pausedAt: null,
      pausedTotalMs: 0,
      species: species || this.currentSpecies(),
      seed: seed || 1
    };
    this.confirmEnd = false;
    this.lastTreeKey = null;
  }

  togglePauseOrStart() {
    const a = this.state.active;
    if (!a) {
      this.startFocus();
      return;
    }
    const now = Date.now();
    if (a.pausedAt != null) {
      a.pausedTotalMs += now - a.pausedAt;
      a.pausedAt = null;
    } else {
      a.pausedAt = now;
    }
    this.save();
    this.renderAll();
    this.broadcast();
  }

  handleEndClick() {
    const a = this.state.active;
    if (!a) return;
    if (!this.confirmEnd) {
      this.confirmEnd = true;
      this.renderTimer();
      clearTimeout(this.confirmTimer);
      this.confirmTimer = setTimeout(() => {
        this.confirmEnd = false;
        this.renderTimer();
      }, 4000);
      return;
    }
    this.confirmEnd = false;
    clearTimeout(this.confirmTimer);
    this.completeSession({ auto: false });
  }

  completeSession({ auto = false, restore = false } = {}) {
    const a = this.state.active;
    if (!a) return;
    const now = Date.now();
    const elapsed = this.elapsedMs(a, now);

    // Sehr kurze, manuell beendete Sessions pflanzen nichts.
    if (!auto && a.phase === 'focus' && elapsed < 5000) {
      this.state.active = null;
      this.confirmEnd = false;
      this.lastTreeKey = null;
      this.save();
      this.renderAll();
      this.broadcast();
      this.showToast('Session beendet – kein Baum gepflanzt.');
      return;
    }

    if (a.phase === 'focus') {
      const minutes = auto ? Math.max(1, Math.round(a.targetMs / 60000)) : Math.max(1, Math.round(elapsed / 60000));
      const completed = auto || elapsed >= a.targetMs - 1000;
      const streakBefore = computeStats(this.state.sessions).streak;
      this.plantTree({
        minutes,
        species: a.species,
        seed: a.seed,
        completed,
        startedAt: a.startedAt,
        endedAt: now
      });
      const streakAfter = computeStats(this.state.sessions).streak;
      this.state.active = null;
      this.confirmEnd = false;

      const pomodoro = this.state.settings.mode === 'pomodoro' && a.mode === 'pomodoro';
      const news = this.takeRewardNews();
      const withNews = (text) => (news ? `${text} ${news}` : text);
      const milestone = restore ? '' : this.streakMilestoneToast(streakBefore, streakAfter);
      if (pomodoro && !restore) {
        this.startBreak(a.species, a.seed);
        this.showToast(withNews(milestone || `Baum gepflanzt · ${formatMinutes(minutes)}. Pause startet.`), true);
        this.notify('Baum gepflanzt', `${formatMinutes(minutes)} gelernt. Zeit für eine Pause.`);
      } else {
        this.showToast(withNews(milestone || `Baum gepflanzt · ${formatMinutes(minutes)}.`), true);
        this.notify('Baum gepflanzt', `Du hast ${formatMinutes(minutes)} gelernt.`);
      }
    } else {
      this.state.active = null;
      this.confirmEnd = false;
      this.showToast('Pause vorbei – bereit für die nächste Session.', true);
      this.notify('Pause vorbei', 'Bereit für die nächste Lern-Session.');
    }

    this.lastTreeKey = null;
    this.save();
    this.renderAll();
    this.broadcast();
  }

  // Text zu noch nicht gemeldeten Belohnungen; jede wird nur einmal genannt.
  takeRewardNews() {
    const { settings, sessions, landscape } = this.state;
    if (!settings.rewards) return '';
    const fresh = earnedRewards(sumMinutes(sessions)).filter((id) => (
      !landscape.announced.includes(id) && (id !== 'reh' || settings.wildlife)
    ));
    landscape.announced.push(...fresh);
    return rewardNews(fresh);
  }

  streakMilestoneToast(before, after) {
    const steps = [
      { at: 15, text: 'Streak 15 – der ganze Schwarm ist da' },
      { at: 10, text: 'Streak 10 – mehr Vögel im Wald' },
      { at: 5, text: 'Streak 5 – Vögel im Wald' }
    ];
    const hit = steps.find((step) => before < step.at && after >= step.at);
    return hit ? `${hit.text}.` : '';
  }

  plantTree({ minutes, species, seed, completed, startedAt, endedAt }) {
    this.state.sessions.push({
      id: uid(),
      startedAt: new Date(startedAt).toISOString(),
      endedAt: new Date(endedAt).toISOString(),
      minutes,
      species: SPECIES[species] ? species : 'eiche',
      seed: Number(seed) || 1,
      stage: stageForMinutes(minutes),
      meadowStage: meadowStageForMinutes(minutes),
      completed
    });
    assignSpots(this.state);
    this.freshTree = { id: this.state.sessions[this.state.sessions.length - 1].id, shownAt: null };
    this.syncUnlocks();
  }

  syncUnlocks() {
    const totalMinutes = this.state.sessions.reduce((sum, s) => sum + s.minutes, 0);
    const unlocked = SPECIES_LIST.filter((sp) => totalMinutes >= sp.need * 60).map((sp) => sp.id);
    this.state.unlockedSpecies = unlocked;
    if (!unlocked.includes(this.state.settings.species)) {
      this.state.settings.species = unlocked[0] || 'eiche';
    }
  }

  restoreActive() {
    const a = this.state.active;
    if (!a || a.pausedAt != null) return;
    if (this.elapsedMs(a) >= a.targetMs) {
      this.completeSession({ auto: true, restore: true });
    }
  }

  startTicker() {
    setInterval(() => this.tick(), 250);
  }

  tick() {
    const now = Date.now();
    // Mitternacht: Weihnachtszeit kann beginnen, weiterlaufen oder enden.
    const dayKey = localDayKey();
    if (dayKey !== this.lastWaldDay) {
      this.lastWaldDay = dayKey;
      if (this.$('waldDays')) this.renderWald();
    }
    if (this.state.settings.daylight && now - this.lastLightAt >= LIGHT_INTERVAL) this.refreshLight(now);
    const a = this.state.active;
    if (a) {
      if (a.pausedAt == null && this.elapsedMs(a, now) >= a.targetMs) {
        this.completeSession({ auto: true });
        return;
      }
      this.renderTimer(now);
    }
    if (now - this.lastBroadcastAt >= 1000) {
      this.lastBroadcastAt = now;
      this.broadcast();
    }
  }

  // ---------- Hauptfenster-Rendering ----------

  renderAll() {
    this.renderTimer();
    this.renderToday();
    this.renderRecent();
    this.renderWald();
    this.renderStats();
    this.renderSettings();
  }

  renderTimer(now = Date.now()) {
    const a = this.state.active;
    const s = this.state.settings;
    const target = a ? a.targetMs : this.plannedMs('focus');
    const elapsed = a ? this.elapsedMs(a, now) : 0;
    const remaining = Math.max(0, target - elapsed);
    const progress = a ? Math.min(elapsed / target, 1) : 0;

    const time = this.$('mainTime');
    if (time) time.textContent = fmtClock(remaining);

    const bar = this.$('mainBar');
    if (bar) bar.style.width = (progress * 100).toFixed(1) + '%';
    const pct = this.$('mainPct');
    if (pct) pct.textContent = Math.round(progress * 100) + ' %';

    const totalMin = Math.max(1, Math.round(target / 60000));
    const elapsedMin = Math.min(totalMin, Math.floor(elapsed / 60000));
    const elapsedEl = this.$('mainElapsed');
    if (elapsedEl) elapsedEl.textContent = `${elapsedMin} von ${totalMin} Min`;

    let label;
    if (!a) {
      label = s.mode === 'pomodoro' ? 'bereit · Pomodoro' : 'bereit · Freier Timer';
    } else if (a.phase === 'break') {
      label = a.pausedAt != null ? 'pausiert · Pause' : 'Pause';
    } else {
      label = (a.pausedAt != null ? 'pausiert' : 'verbleibend') + (a.mode === 'pomodoro' ? ' · Fokus' : ' · Freie Session');
    }
    const labelEl = this.$('mainTimeLabel');
    if (labelEl) labelEl.textContent = label;

    // Baum
    const species = a ? a.species : this.currentSpecies();
    const seed = a ? a.seed : 7;
    const stage = a ? (a.phase === 'break' ? 4 : stageForMinutes(elapsedMin)) : 3;
    const meadow = a && a.phase === 'focus' ? meadowStageForMinutes(elapsedMin) : 0;
    const key = `${species}|${stage}|${meadow}|${seed}`;
    if (key !== this.lastTreeKey) {
      this.lastTreeKey = key;
      const host = this.$('bigTree');
      if (host) {
        host.innerHTML = treeSVG(species, stage, seed, 'sway', false, meadow);
        const svg = host.querySelector('svg');
        if (svg) {
          svg.style.height = '224px';
          svg.style.width = 'auto';
        }
        host.classList.remove('grow-in');
        void host.offsetWidth;
        host.classList.add('grow-in');
      }
    }

    // Buttons
    let pauseLabel = 'Session starten';
    let icon = PLAY_ICON;
    if (a) {
      if (a.pausedAt != null) {
        pauseLabel = 'Weiter';
      } else {
        pauseLabel = 'Pause';
        icon = PAUSE_ICON;
      }
    }
    const iconKey = icon === PLAY_ICON ? 'play' : 'pause';
    if (iconKey !== this.pauseIconKey) {
      this.pauseIconKey = iconKey;
      const iconEl = this.$('pauseIcon');
      if (iconEl) iconEl.innerHTML = icon;
    }
    const pauseLabelEl = this.$('pauseLabel');
    if (pauseLabelEl) pauseLabelEl.textContent = pauseLabel;

    const endBtn = this.$('endBtn');
    if (endBtn) {
      if (!a) {
        this.confirmEnd = false;
        endBtn.classList.add('hidden');
      } else {
        endBtn.classList.remove('hidden');
        endBtn.textContent = this.confirmEnd
          ? 'Wirklich beenden?'
          : (a.phase === 'break' ? 'Pause beenden' : 'Session beenden');
      }
    }

    // Modus & Baumart
    document.querySelectorAll('.seg-btn[data-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === s.mode);
      btn.disabled = !!a;
    });

    const note = this.$('modeNote');
    if (note) {
      if (a && a.phase === 'break') {
        note.textContent = 'Pause läuft · danach neue Session';
      } else if (s.mode === 'pomodoro') {
        note.textContent = `${s.workMinutes} Min lernen · ${s.breakMinutes} Min Pause`;
      } else {
        note.textContent = `Freier Timer · ${s.workMinutes} Min ohne Pause`;
      }
    }

    const speciesSelect = this.$('speciesSelect');
    if (speciesSelect) speciesSelect.disabled = !!a;

    // Lernzeit direkt am Timer: während einer Session gesperrt.
    const timerWork = this.$('timerWorkInput');
    if (timerWork) {
      if (document.activeElement !== timerWork) timerWork.value = String(s.workMinutes);
      timerWork.disabled = !!a;
    }
    const workMinus = this.$('timerWorkMinus');
    if (workMinus) workMinus.disabled = !!a;
    const workPlus = this.$('timerWorkPlus');
    if (workPlus) workPlus.disabled = !!a;

    const hint = this.$('timerHint');
    if (hint) {
      if (a && a.phase === 'break') hint.textContent = 'Pause läuft – neue Session danach per Klick';
      else if (a) hint.textContent = 'Der Baum wächst mit jeder Minute';
      else if (s.mode === 'pomodoro') hint.textContent = 'Nach der Session startet die Pause automatisch';
      else hint.textContent = 'Am Ende wird der Baum direkt gepflanzt';
    }

    // Streak-Hinweis nur im Hauptfenster und nur bei Gefahr.
    const streakHint = this.$('streakHint');
    if (streakHint) {
      const atRisk = !a && computeStats(this.state.sessions).streakAtRisk;
      streakHint.classList.toggle('hidden', !atRisk);
      if (atRisk) streakHint.textContent = 'Heute lernen hält deinen Streak';
    }
  }

  renderToday() {
    const stats = computeStats(this.state.sessions);
    const mins = this.$('todayMinutes');
    if (mins) mins.innerHTML = `${stats.todayMinutes}<span style="font-size:12px;font-weight:500"> Min</span>`;
    const trees = this.$('todayTrees');
    if (trees) trees.textContent = String(this.countTodayTrees());
    const streak = this.$('todayStreak');
    if (streak) streak.textContent = String(stats.streak);
    const date = this.$('todayDate');
    if (date) date.textContent = formatDateShort(new Date());
  }

  countTodayTrees() {
    const today = new Date();
    return this.state.sessions.filter((s) => {
      const d = new Date(s.endedAt);
      return d.getFullYear() === today.getFullYear()
        && d.getMonth() === today.getMonth()
        && d.getDate() === today.getDate();
    }).length;
  }

  renderRecent() {
    const host = this.$('recentTrees');
    if (!host) return;
    const recent = this.state.sessions.slice()
      .sort((a, b) => new Date(b.endedAt) - new Date(a.endedAt))
      .slice(0, 6);
    if (!recent.length) {
      host.innerHTML = '<span class="empty">Noch kein Baum gepflanzt</span>';
      const label = this.$('recentLabel');
      if (label) label.textContent = '–';
      return;
    }
    host.innerHTML = recent.map((s) => (
      `<span class="slot">${treeHTML(s.species, stageForMinutes(s.minutes), s.seed, historyTreeHeight(s.minutes), '', meadowStageForMinutes(s.minutes))}</span>`
    )).join('');
    const latest = new Date(recent[0].endedAt);
    const now = new Date();
    const sameDay = latest.getFullYear() === now.getFullYear()
      && latest.getMonth() === now.getMonth()
      && latest.getDate() === now.getDate();
    const label = this.$('recentLabel');
    if (label) label.textContent = sameDay ? 'heute' : formatDateShort(latest);
  }

  // ---------- Fenster, Hinweise und Speichern ----------

  async openMini() {
    if (!hasTauri) {
      this.showToast('Der Mini-Modus ist nur in der Desktop-App verfügbar.');
      return;
    }
    await this.call('toggle_mini', { alwaysOnTop: this.state.settings.miniAlwaysOnTop });
    setTimeout(() => this.broadcast(), 400);
  }

  async quitApp() {
    if (!hasTauri) {
      this.showToast('Beenden ist nur in der Desktop-App verfügbar.');
      return;
    }
    await this.call('quit_app');
  }

  async requestNotificationPermission() {
    if (!hasTauri) return;
    try {
      const mod = await import('@tauri-apps/plugin-notification');
      if (!(await mod.isPermissionGranted())) await mod.requestPermission();
    } catch { /* Benachrichtigungen sind optional */ }
  }

  async notify(title, body) {
    if (!hasTauri) return;
    try {
      const mod = await import('@tauri-apps/plugin-notification');
      let granted = await mod.isPermissionGranted();
      if (!granted) granted = (await mod.requestPermission()) === 'granted';
      if (granted) mod.sendNotification({ title, body });
    } catch { /* optional */ }
  }

  showToast(message, ring = false) {
    const toast = this.$('toast');
    if (toast) {
      toast.textContent = message;
      toast.classList.add('show');
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => toast.classList.remove('show'), 5500);
    }
    if (ring && this.state.settings.sound) playBell();
  }

  async call(command, args) {
    if (!hasTauri) return null;
    try {
      return await invoke(command, args);
    } catch (err) {
      console.error(`Command ${command} fehlgeschlagen`, err);
      return null;
    }
  }

  save() {
    const snapshot = JSON.parse(JSON.stringify(this.state));
    this.saveChain = this.saveChain
      .then(() => storage.saveState(snapshot))
      .catch((err) => {
        console.error('Speichern fehlgeschlagen', err);
        this.showToast('Speichern fehlgeschlagen – der Wald konnte nicht gesichert werden.');
      });
  }

  // ---------- Ereignisse ----------

  bindUI() {
    this.bindTreeCard();
    this.bindForestEditor();
    document.querySelectorAll('.tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
        document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
        tab.classList.add('active');
        const panel = this.$('panel-' + tab.dataset.tab);
        if (panel) panel.classList.add('active');
        if (tab.dataset.tab === 'wald') this.renderWald();
        else this.editor?.stop();
        if (tab.dataset.tab === 'stats') this.renderStats();
        if (tab.dataset.tab === 'settings') this.renderSettings();
      });
    });

    const themeBtn = this.$('themeBtn');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const dark = document.documentElement.dataset.theme === 'dark';
        this.setTheme(dark ? 'light' : 'dark');
      });
    }

    const winMin = this.$('winMin');
    if (winMin) winMin.addEventListener('click', () => this.call('minimize_main'));
    const winMax = this.$('winMax');
    if (winMax) winMax.addEventListener('click', () => this.call('toggle_maximize'));
    const winClose = this.$('winClose');
    if (winClose) winClose.addEventListener('click', () => this.call('close_main'));
    const winQuit = this.$('winQuit');
    if (winQuit) winQuit.addEventListener('click', () => this.quitApp());
    const miniModeBtn = this.$('miniModeBtn');
    if (miniModeBtn) miniModeBtn.addEventListener('click', () => this.openMini());

    const pauseBtn = this.$('pauseBtn');
    if (pauseBtn) pauseBtn.addEventListener('click', () => this.togglePauseOrStart());
    const endBtn = this.$('endBtn');
    if (endBtn) endBtn.addEventListener('click', () => this.handleEndClick());

    document.querySelectorAll('.seg-btn[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => this.setMode(btn.dataset.mode));
    });
    document.querySelectorAll('#themeSeg .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => this.setTheme(btn.dataset.set));
    });

    const speciesSelect = this.$('speciesSelect');
    if (speciesSelect) {
      speciesSelect.addEventListener('change', () => {
        if (this.state.active) return;
        if (!SPECIES[speciesSelect.value]) return;
        if (!this.state.unlockedSpecies.includes(speciesSelect.value)) return;
        this.state.settings.species = speciesSelect.value;
        this.lastTreeKey = null;
        this.save();
        this.renderTimer();
      });
    }

    const bindMinutes = (ids, key, min, max) => {
      for (const id of ids) {
        const input = this.$(id);
        if (!input) continue;
        input.addEventListener('change', () => {
          const fallback = this.state.settings[key];
          const raw = input.value.trim();
          const next = raw === '' ? fallback : clampInt(raw, min, max, fallback);
          input.value = String(next);
          if (next === this.state.settings[key]) return;
          this.state.settings[key] = next;
          this.afterSettingsChange();
        });
      }
    };
    bindMinutes(['workInput', 'timerWorkInput'], 'workMinutes', 1, 180);
    bindMinutes(['breakInput'], 'breakMinutes', 1, 60);

    const stepWork = (delta) => {
      if (this.state.active) return;
      const current = this.state.settings.workMinutes;
      const next = clampInt(current + delta, 1, 180, current);
      if (next === current) return;
      this.state.settings.workMinutes = next;
      this.afterSettingsChange();
    };
    const workMinus = this.$('timerWorkMinus');
    if (workMinus) workMinus.addEventListener('click', () => stepWork(-5));
    const workPlus = this.$('timerWorkPlus');
    if (workPlus) workPlus.addEventListener('click', () => stepWork(5));

    this.bindSettings();
    this.bindStats();
    this.bindTransfer();

    const openMiniBtn = this.$('openMiniBtn');
    if (openMiniBtn) openMiniBtn.addEventListener('click', () => this.openMini());

    const feedbackSendBtn = this.$('feedbackSendBtn');
    if (feedbackSendBtn) feedbackSendBtn.addEventListener('click', () => {
      const subject = (this.$('feedbackSubject')?.value || '').trim() || 'Baumzeit Feedback';
      const message = (this.$('feedbackMessage')?.value || '').trim();
      if (!message) {
        this.showToast('Bitte schreibe zuerst eine Nachricht.');
        this.$('feedbackMessage')?.focus();
        return;
      }
      const version = this.$('appVersion')?.textContent || '';
      const body = version ? `${message}\n\n---\n${version}` : message;
      const mailto = `mailto:baumzeit@schneemann.org?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.location.href = mailto;
    });

    document.addEventListener('keydown', (event) => {
      if (event.target instanceof Element && event.target.closest('input, select, textarea, button')) return;
      if (event.code === 'Space') {
        event.preventDefault();
        this.togglePauseOrStart();
      } else if (event.key.toLowerCase() === 'm' && event.ctrlKey) {
        event.preventDefault();
        this.openMini();
      }
    });
  }

  bindTauriEvents() {
    if (!hasTauri) return;
    listen('mini:action', (event) => {
      const action = event.payload && event.payload.action;
      if (action === 'toggle-pause') this.togglePauseOrStart();
      else if (action === 'open-main') this.call('show_main');
      else if (action === 'close') this.call('hide_mini');
    });
    listen('mini:request', () => this.broadcast());
    listen('tray:show', () => this.call('show_main'));
    listen('tray:toggle-pause', () => this.togglePauseOrStart());
    listen('tray:toggle-mini', () => this.openMini());
  }
}
