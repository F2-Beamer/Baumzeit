// Waldansicht: Szene, Verlauf, Kärtchen, Umpflanzen und Belohnungen.

import { SPECIES_LIST, treeSVG, stageForMinutes, meadowStageForMinutes } from './trees.js';
import { forestSceneHTML, updateLight } from './forest.js';
import { lightAt } from './daylight.js';
import { ForestEditor } from './forest-editor.js';
import { REWARDS, earnedRewards, nextGoal, specialTrees } from './rewards.js';
import { rewardIcon } from './landscape.js';
import {
  computeStats, groupSessionsByDay, formatDayHeading, formatDateShort, formatMinutes, formatHours
} from './stats.js';
import { assignSpots, gridThings } from './state.js';
import {
  LOCK_ICON, treeHTML, historyTreeHeight, stageLabel, formatDurationDE, formatDateTimeDE,
  escapeHTML, escapeAttr, localDayKey
} from './ui-helpers.js';

export const withForestView = (Base) => class extends Base {
  // Der neueste Baum wächst einmal, sobald der Wald sichtbar ist.
  growingTree() {
    const fresh = this.freshTree;
    if (!fresh || !this.$('panel-wald')?.classList.contains('active')) return null;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.freshTree = null;
      return null;
    }
    if (fresh.shownAt === null) fresh.shownAt = Date.now();
    const elapsed = Date.now() - fresh.shownAt;
    if (elapsed < 1500) return { id: fresh.id, elapsed };
    this.freshTree = null;
    return null;
  }

  // Kärtchen am Baum: Überfahren zeigt es, ein Klick heftet es an.
  bindTreeCard() {
    const host = this.$('waldDays');
    if (!host) return;
    const treeAt = (event) => event.target.closest?.('.bz-tree') || null;
    host.addEventListener('pointerover', (event) => {
      if (!this.treeCardPinned && !this.editor?.active) this.showTreeCard(treeAt(event));
    });
    host.addEventListener('pointerleave', () => {
      if (!this.treeCardPinned) this.showTreeCard(null);
    });
    document.addEventListener('click', (event) => {
      if (this.editor?.active) return;
      const tree = treeAt(event);
      const same = tree && this.treeCardPinned === tree.dataset.tree;
      this.treeCardPinned = tree && !same ? tree.dataset.tree : null;
      this.showTreeCard(tree);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      this.editor?.escape();
      this.treeCardPinned = null;
      this.showTreeCard(null);
    });
  }

  bindForestEditor() {
    const host = this.$('waldDays');
    if (!host) return;
    this.editor = new ForestEditor({
      host,
      sessions: () => this.state.sessions,
      things: () => gridThings(this.state),
      landscape: () => this.state.landscape,
      settle: () => assignSpots(this.state),
      render: () => this.renderWald(),
      save: () => this.save()
    });
    const on = (id, action) => this.$(id)?.addEventListener('click', action);
    on('waldEditBtn', () => this.editor.start());
    on('waldArrangeBtn', () => this.editor.arrange());
    on('waldUndoBtn', () => this.editor.undo());
    on('waldDoneBtn', () => this.editor.stop());
  }

  // Alle 5 Minuten wandert die Sonne weiter. Nur wenn eine neue Tagesphase beginnt
  // (andere Tiere, Vögel schlafen), wird die Szene neu aufgebaut.
  refreshLight(now) {
    this.lastLightAt = now;
    const date = new Date(now);
    const busy = this.editor?.active || this.treeCardPinned;
    if (lightAt(date).phase !== this.lastPhase && !busy) {
      this.renderWald();
      return;
    }
    const scene = this.$('waldDays')?.querySelector('.forest-scene');
    if (scene) updateLight(scene, date);
  }

  renderEditBar() {
    const editing = !!this.editor?.active;
    const editBtn = this.$('waldEditBtn');
    if (editBtn) {
      editBtn.classList.toggle('hidden', editing);
      editBtn.disabled = !this.state.sessions.length;
    }
    this.$('waldEditBar')?.classList.toggle('hidden', !editing);
    const hint = this.$('waldEditHint');
    if (hint) {
      const selected = this.editor?.selected;
      const things = gridThings(this.state).map((t) => REWARDS.find((r) => r.id === t.id).name);
      if (this.editor?.refused) hint.textContent = 'Dort ist kein Platz. Bank und Teich brauchen freie Felder.';
      else if (selected && selected[0] === '@') hint.textContent = 'Wähle ein freies Feld.';
      else if (selected) hint.textContent = 'Wähle ein Feld. Ist es belegt, tauschen die Bäume den Platz.';
      else hint.textContent = `Ziehe einen Baum${things.length ? ` (oder ${things.join(' und ')})` : ''} auf ein Feld oder klicke ihn an.`;
    }
    const undo = this.$('waldUndoBtn');
    if (undo) undo.disabled = !this.editor?.history.length;
  }

  showTreeCard(tree) {
    const host = this.$('waldDays');
    if (!host) return;
    host.querySelector('.tree-card')?.remove();
    host.querySelector('.bz-tree.is-active')?.classList.remove('is-active');
    const session = tree && this.state.sessions.find((s) => s.id === tree.dataset.tree);
    const scene = tree && tree.closest('.forest-scene');
    if (!session || !scene) return;

    tree.classList.add('is-active');
    const card = document.createElement('div');
    card.className = 'tree-card';
    const line = (tag, text) => {
      const el = document.createElement(tag);
      el.textContent = text;
      card.append(el);
    };
    line('strong', SPECIES_LIST.find((sp) => sp.id === session.species)?.name || 'Baum');
    line('span', formatDateTimeDE(session.endedAt));
    line('span', `${formatDurationDE(session.minutes)} gelernt`);
    line('small', stageLabel(session.minutes));
    if (this.state.settings.rewards) {
      const { longest, jubilees } = specialTrees(this.state.sessions);
      if (longest === session.id) line('em', 'Deine längste Session');
      if (jubilees.has(session.id)) line('em', `Dein ${jubilees.get(session.id)}. Baum`);
    }
    scene.append(card);

    // Über dem Baum; ist dort kein Platz, daneben. Immer innerhalb der Szene.
    const box = scene.getBoundingClientRect();
    const target = tree.getBoundingClientRect();
    const gap = 8;
    let left = target.left - box.left + (target.width - card.offsetWidth) / 2;
    let top = target.top - box.top - card.offsetHeight - gap;
    if (top < gap) {
      const rightSide = target.right - box.left + gap;
      const fits = rightSide + card.offsetWidth + gap <= box.width;
      left = fits ? rightSide : target.left - box.left - card.offsetWidth - gap;
      top = gap;
    }
    card.style.left = `${Math.max(gap, Math.min(box.width - card.offsetWidth - gap, left))}px`;
    card.style.top = `${top}px`;
  }

  renderWald() {
    // Nicht unter der Hand neu zeichnen; nach dem Loslassen wird ohnehin gerendert.
    if (this.editor?.dragging) return;
    this.renderEditBar();
    const summary = this.$('waldSummary');
    const stats = computeStats(this.state.sessions);
    if (summary) summary.textContent = `${formatHours(stats.totalMinutes)} · ${stats.totalTrees} ${stats.totalTrees === 1 ? 'Baum' : 'Bäume'}`;

    const host = this.$('waldDays');
    if (host) {
      const groups = groupSessionsByDay(this.state.sessions, 4);
      const forest = forestSceneHTML(this.state.sessions, {
        date: new Date(),
        christmas: this.state.settings.christmas,
        daylight: this.state.settings.daylight,
        seasons: this.state.settings.seasons,
        wildlife: this.state.settings.wildlife,
        still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        streak: stats.streak,
        rewards: this.state.settings.rewards
          ? { earned: earnedRewards(stats.totalMinutes), spots: this.state.landscape.spots }
          : null,
        grow: this.growingTree(),
        edit: this.editor?.active ? { selected: this.editor.selected } : null
      });
      this.treeCardPinned = null; // Das Kärtchen verschwindet mit der alten Szene.
      this.lastWaldDay = localDayKey();
      this.lastLightAt = Date.now();
      this.lastPhase = lightAt(new Date()).phase;
      if (!groups.length) {
        host.innerHTML = forest;
      } else {
        const days = groups.map((g) => {
          const heading = formatDayHeading(g.date);
          const dateText = formatDateShort(g.date);
          const meta = `${formatMinutes(g.minutes)} · ${g.trees.length} ${g.trees.length === 1 ? 'Baum' : 'Bäume'}`;
          const trees = g.trees.map((t) => {
            const speciesName = SPECIES_LIST.find((sp) => sp.id === t.species)?.name || 'Baum';
            const tip = `Wann: ${formatDateTimeDE(t.endedAt)}\nLernzeit: ${formatDurationDE(t.minutes)}\nBaum: ${speciesName} – ${stageLabel(t.minutes)}`;
            return `<span class="slot" title="${escapeAttr(tip)}">${treeHTML(t.species, stageForMinutes(t.minutes), t.seed, historyTreeHeight(t.minutes), '', meadowStageForMinutes(t.minutes))}</span>`;
          }).join('');
          return `<div class="day">
            <div class="day-head"><span class="day-name">${escapeHTML(heading)} <span class="day-date">${escapeHTML(dateText)}</span></span><span class="day-meta">${escapeHTML(meta)}</span></div>
            <div class="day-strip">${trees}</div>
          </div>`;
        }).join('');
        host.innerHTML = `${forest}<div class="wald-history"><div class="section-head" style="margin:14px 2px 10px"><span class="section-title" style="font-size:13px">Verlauf</span><span class="card-sub">letzte 4 Lerntage</span></div><div class="wald-history-days">${days}</div></div>`;
      }
    }

    const grid = this.$('speciesGrid');
    if (grid) {
      grid.innerHTML = SPECIES_LIST.map((sp, i) => {
        const unlocked = stats.totalMinutes >= sp.need * 60;
        const metaText = unlocked ? 'freigeschaltet' : `${sp.need} Std`;
        return `<div class="sp${unlocked ? '' : ' locked'}">
          ${treeSVG(sp.id, unlocked ? 4 : 2, 50 + i)}
          <div><div class="sp-name">${escapeHTML(sp.name)}</div><div class="sp-meta">${escapeHTML(metaText)}${unlocked ? '' : ` ${LOCK_ICON}`}</div></div>
        </div>`;
      }).join('');
    }
    this.renderRewards(stats.totalMinutes);
  }

  renderRewards(totalMinutes) {
    const enabled = this.state.settings.rewards;
    const goal = this.$('nextGoal');
    if (goal) {
      const next = nextGoal(totalMinutes, enabled);
      goal.textContent = next ? `Nächstes Ziel: ${next.name} · noch ${formatMinutes(next.missing)}` : 'Alles freigeschaltet';
    }
    const note = this.$('rewardsNote');
    if (note) note.textContent = enabled ? 'wachsen mit deiner Lernzeit' : 'in den Einstellungen ausgeschaltet';
    const grid = this.$('rewardsGrid');
    if (!grid) return;
    const earned = earnedRewards(totalMinutes);
    grid.innerHTML = REWARDS.map((r) => {
      const has = earned.includes(r.id);
      return `<div class="sp${has ? '' : ' locked'}">
          ${rewardIcon(r.id)}
          <div><div class="sp-name">${escapeHTML(r.name)}</div><div class="sp-meta">${has ? 'freigeschaltet' : `${r.need} Std ${LOCK_ICON}`}</div></div>
        </div>`;
    }).join('');
  }
};
