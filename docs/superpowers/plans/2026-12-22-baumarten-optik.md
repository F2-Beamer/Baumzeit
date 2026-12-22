# Baumarten-Optik: Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (Umsetzung direkt in der Sitzung, vom Nutzer freigegeben).

**Goal:** Sechs am Umriss erkennbare Baumarten, echte Blüten und eine grüne Wiese (v0.5.0).

**Architecture:** `trees.js` bleibt öffentliche Schnittstelle. Gezeichnet wird in `tree-shapes.js` (Arten) und `meadow.js` (Gras, Blüten), beide auf Basis von `draw.js` (Zufall, Pfad-Stift, Farbmischung). `forest.js` bekommt die Wiesenfläche.

**Tech Stack:** Vanilla JS, SVG-Strings, Node-Assertions.

**Spec:** `docs/superpowers/specs/2026-12-22-baumarten-optik-design.md`

## Global Constraints
- `treeSVG(speciesId, stage, seed, cls, snow, meadowStage)`, viewBox `0 0 100 140`, Bodenlinie 132.
- Keine IDs, Filter oder Verläufe im Einzelbaum; höchstens 40 Elemente und 16 KB inklusive Wiese.
- Wachstumsgrenzen und Speicherdaten unverändert. Commits nur auf Wunsch des Nutzers.

## Review Focus
- Unbekannte Art: fällt auf Eiche zurück. Fehlender Seed: gültiges, stabiles Bild.
- Großer Wald (200 Bäume): kein `NaN`, flüssig.
- Nur ein Baum im Wald (starker Zoom): Baum steht auf der Wiese.
- Dunkelmodus: Gras und Stämme bleiben erkennbar.

### Task 1: Bäume und Blumen
**Files:** Create `src/draw.js`, `src/tree-shapes.js`, `src/meadow.js`; Modify `src/trees.js`; Test `tests/check.mjs`
**Interfaces:** `drawTree(speciesId, pal, stage, rnd, snow): string`, `meadowSVG(stage, rnd, winter): string`, `groundCover({x,y,w,h,winter,palette}): string`
- [ ] Tests: Determinismus, Variation, Formunterschiede, Obergrenzen, Winter ohne Blüten; Fehlschlag prüfen
- [ ] Umsetzen, `npm run check` grün
### Task 2: Waldwiese
**Files:** Modify `src/forest.js`, `src/styles.css`; Test `tests/check.mjs`
- [ ] Tests: `bz-meadow` und `bz-wildflowers` im Sommer, keine `bz-wildflowers` im Winter; Fehlschlag prüfen
- [ ] Umsetzen, `npm run check` grün
### Task 3: Vorschau und Release
**Files:** Create `scripts/tree-preview.mjs`, `design/baumarten-preview.html`; Modify Versionsdateien, `AGENTS.md`, `RELEASE-NOTES.md`
- [ ] Vorschau hell, dunkel, Winter ansehen und nachbessern; 200 Bäume messen
- [ ] Version 0.5.0, `npm run check`, `npm run tauri build`, Artefakte nach `release/`
