// Einstellungen: Anzeige, Schalter, Design, Autostart, Speicherort und Version.

import { SPECIES_LIST } from './trees.js';
import * as storage from './storage.js';
import { playBell } from './sound.js';
import { assignSpots } from './state.js';
import { SUN_ICON, MOON_ICON, escapeHTML, escapeAttr } from './ui-helpers.js';

const { hasTauri } = storage;

export const withSettingsView = (Base) => class extends Base {
  renderSettings() {
    const s = this.state.settings;

    const work = this.$('workInput');
    if (work && document.activeElement !== work) work.value = String(s.workMinutes);
    const timerWork = this.$('timerWorkInput');
    if (timerWork && document.activeElement !== timerWork) timerWork.value = String(s.workMinutes);
    const brk = this.$('breakInput');
    if (brk && document.activeElement !== brk) brk.value = String(s.breakMinutes);

    const closeTray = this.$('closeTrayToggle');
    if (closeTray) closeTray.checked = s.closeToTray;
    const autostart = this.$('autostartToggle');
    if (autostart) autostart.checked = s.autostart;
    const miniTop = this.$('miniTopToggle');
    if (miniTop) miniTop.checked = s.miniAlwaysOnTop;
    const sound = this.$('soundToggle');
    if (sound) sound.checked = s.sound;
    const christmas = this.$('christmasToggle');
    if (christmas) christmas.checked = s.christmas;
    for (const name of ['daylight', 'seasons', 'wildlife', 'rewards']) {
      const toggle = this.$(name + 'Toggle');
      if (toggle) toggle.checked = s[name];
    }

    document.querySelectorAll('#themeSeg .seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.set === s.theme);
    });

    const speciesSelect = this.$('speciesSelect');
    if (speciesSelect) {
      const totalMinutes = this.state.sessions.reduce((sum, x) => sum + x.minutes, 0);
      speciesSelect.innerHTML = SPECIES_LIST.map((sp) => {
        const unlocked = totalMinutes >= sp.need * 60;
        return `<option value="${escapeAttr(sp.id)}"${unlocked ? '' : ' disabled'}>${escapeHTML(sp.name)}${unlocked ? '' : ` · ab ${sp.need} Std`}</option>`;
      }).join('');
      speciesSelect.value = this.currentSpecies();
      speciesSelect.disabled = !!this.state.active;
    }
  }

  afterSettingsChange() {
    this.lastTreeKey = null;
    this.save();
    this.renderAll();
    this.broadcast();
  }

  setMode(mode) {
    if (this.state.active) {
      this.showToast('Der Modus lässt sich während einer Session nicht ändern.');
      return;
    }
    this.state.settings.mode = mode === 'frei' ? 'frei' : 'pomodoro';
    this.afterSettingsChange();
  }

  setTheme(theme) {
    this.state.settings.theme = ['light', 'dark', 'system'].includes(theme) ? theme : 'system';
    this.applyTheme();
    this.save();
  }

  applyTheme() {
    const setting = this.state.settings.theme;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const dark = setting === 'dark' || (setting === 'system' && mq.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const btn = this.$('themeBtn');
    if (btn) btn.innerHTML = dark ? MOON_ICON : SUN_ICON;
    document.querySelectorAll('#themeSeg .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.set === setting);
    });
    if (!this.mqBound) {
      this.mqBound = true;
      mq.addEventListener('change', () => {
        if (this.state.settings.theme === 'system') this.applyTheme();
      });
    }
  }

  async syncAutostart() {
    if (!hasTauri) return;
    try {
      const mod = await import('@tauri-apps/plugin-autostart');
      const enabled = await mod.isEnabled();
      if (enabled !== this.state.settings.autostart) {
        this.state.settings.autostart = enabled;
        this.renderSettings();
        this.save();
      }
    } catch { /* optional */ }
  }

  async applyAutostart(enabled) {
    if (!hasTauri) {
      this.showToast('Autostart ist nur in der Desktop-App verfügbar.');
      return;
    }
    try {
      const mod = await import('@tauri-apps/plugin-autostart');
      if (enabled) await mod.enable();
      else await mod.disable();
    } catch (err) {
      console.error('Autostart konnte nicht geändert werden', err);
      this.state.settings.autostart = !enabled;
      this.renderSettings();
      this.save();
      this.showToast('Autostart konnte nicht geändert werden.');
    }
  }

  async loadDataPath() {
    const path = await storage.getDataPath();
    for (const id of ['dataPath', 'helpDataPath']) {
      const el = this.$(id);
      if (el) el.textContent = path;
    }
  }

  async loadVersion() {
    let version = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '';
    if (hasTauri) {
      try {
        const mod = await import('@tauri-apps/api/app');
        version = await mod.getVersion();
      } catch { /* Build-Version als Rückfall */ }
    }
    if (!version) return;
    const label = `Version ${version}`;
    for (const id of ['appVersion', 'appVersionChip']) {
      const el = this.$(id);
      if (el) el.textContent = label;
    }
  }

  bindSettings() {
    const closeTray = this.$('closeTrayToggle');
    if (closeTray) closeTray.addEventListener('change', () => {
      this.state.settings.closeToTray = closeTray.checked;
      this.call('set_close_to_tray', { enabled: closeTray.checked });
      this.save();
    });

    const autostart = this.$('autostartToggle');
    if (autostart) autostart.addEventListener('change', () => {
      this.state.settings.autostart = autostart.checked;
      this.save();
      this.applyAutostart(autostart.checked);
    });

    const miniTop = this.$('miniTopToggle');
    if (miniTop) miniTop.addEventListener('change', () => {
      this.state.settings.miniAlwaysOnTop = miniTop.checked;
      this.call('set_mini_always_on_top', { enabled: miniTop.checked });
      this.save();
    });

    const sound = this.$('soundToggle');
    if (sound) sound.addEventListener('change', () => {
      this.state.settings.sound = sound.checked;
      this.save();
      if (sound.checked) playBell();
    });

    for (const name of ['daylight', 'seasons', 'wildlife', 'rewards']) {
      const toggle = this.$(name + 'Toggle');
      if (toggle) toggle.addEventListener('change', () => {
        this.state.settings[name] = toggle.checked;
        const news = this.takeRewardNews();
        assignSpots(this.state); // Bank und Teich brauchen wieder ein freies Feld.
        this.save();
        this.renderWald();
        if (news) this.showToast(news);
      });
    }

    const christmas = this.$('christmasToggle');
    if (christmas) christmas.addEventListener('change', () => {
      this.state.settings.christmas = christmas.checked;
      this.save();
      this.renderWald();
      this.showToast(christmas.checked
        ? 'Weihnachtszeit ist an – sichtbar vom 1. bis 26. Dezember.'
        : 'Weihnachtszeit ist aus.');
    });

    document.querySelectorAll('[data-open-folder]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const opened = await storage.openDataFolder();
          this.showToast(opened ? 'Speicherordner geöffnet.' : 'Speicherordner ist nur in der Desktop-App verfügbar.');
        } catch {
          this.showToast('Speicherordner konnte nicht geöffnet werden.');
        }
      });
    });
  }
};
