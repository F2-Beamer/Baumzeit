// Wald exportieren und importieren. Ein Import ersetzt alles, deshalb wird vorher
// nachgefragt und der bisherige Stand gesichert.

import * as storage from './storage.js';
import { computeStats, formatDateShort, formatHours } from './stats.js';
import { exportName, exportPayload, prepareImport } from './state.js';

function describe(sessions) {
  const { totalTrees, totalMinutes } = computeStats(sessions);
  if (!totalTrees) return 'noch kein Baum';
  const last = new Date(Math.max(...sessions.map((s) => new Date(s.endedAt).getTime())));
  return `${totalTrees} ${totalTrees === 1 ? 'Baum' : 'Bäume'} · ${formatHours(totalMinutes)} · zuletzt ${formatDateShort(last)} ${last.getFullYear()}`;
}

const reason = (err) => (typeof err === 'string' ? err : err?.message || 'unbekannter Fehler');

export const withTransferView = (Base) => class extends Base {
  bindTransfer() {
    this.$('transferRow')?.classList.toggle('hidden', !storage.hasTauri);
    const on = (id, action) => this.$(id)?.addEventListener('click', async () => {
      if (this.transferring) return; // Es ist schon ein Dialog offen.
      this.transferring = true;
      try {
        await action();
      } finally {
        this.transferring = false;
      }
    });
    on('exportBtn', () => this.exportForest());
    on('importBtn', () => this.importForest());
  }

  async exportForest() {
    try {
      const path = await storage.exportState(exportPayload(this.state), exportName());
      if (path) this.showToast(`Wald exportiert: ${path}`);
    } catch (err) {
      this.showToast(`Export fehlgeschlagen: ${reason(err)}.`);
    }
  }

  // Meldet und liefert true, wenn gerade ein Timer läuft.
  importBlocked() {
    if (!this.state.active) return false;
    this.showToast('Beende zuerst die laufende Session oder Pause, dann kannst du importieren.');
    return true;
  }

  async importForest() {
    if (this.importBlocked()) return;
    let next;
    try {
      const raw = await storage.pickImport();
      if (!raw) return;
      next = prepareImport(raw, this.state);
    } catch (err) {
      this.showToast(`Import nicht möglich: ${reason(err)}. Dein Wald bleibt unverändert.`);
      return;
    }
    if (!(await this.confirmImport(next))) return;
    // Während der Dialoge kann ein Timer gestartet worden sein, z. B. über das Tray.
    if (this.importBlocked()) return;
    try {
      const backup = await this.replaceState(next.state);
      this.showToast(`Wald importiert.${backup ? ` Der bisherige Stand liegt unter backups\\${backup}.` : ''}`);
    } catch (err) {
      this.showToast(`Import fehlgeschlagen: ${reason(err)}. Dein Wald bleibt unverändert.`);
    }
  }

  confirmImport({ state, skipped }) {
    const dialog = this.$('importDialog');
    this.$('importNow').textContent = describe(this.state.sessions);
    this.$('importFile').textContent = describe(state.sessions);
    const note = this.$('importSkipped');
    note.classList.toggle('hidden', !skipped);
    note.textContent = `${skipped} ${skipped === 1 ? 'Eintrag ist' : 'Einträge sind'} unlesbar und ${skipped === 1 ? 'wird' : 'werden'} nicht übernommen.`;
    dialog.returnValue = '';
    dialog.showModal();
    return new Promise((resolve) => {
      dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok'), { once: true });
    });
  }

  // Sichert, schreibt und übernimmt den neuen Zustand. Schlägt etwas fehl, bleibt der alte.
  async replaceState(next) {
    await this.saveChain; // Die Sicherung soll den letzten Stand enthalten.
    const backup = await storage.backupBeforeImport();
    await storage.saveState(next);
    this.editor?.stop();
    this.state = next;
    this.freshTree = null;
    this.lastTreeKey = null;
    this.applyTheme();
    this.call('set_close_to_tray', { enabled: next.settings.closeToTray });
    this.call('set_mini_always_on_top', { enabled: next.settings.miniAlwaysOnTop });
    this.renderAll();
    this.broadcast();
    return backup;
  }
};
