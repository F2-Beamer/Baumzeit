# AGENTS.md

## Commands
- `npm install` – Voraussetzungen: Node.js, Rust (MSVC-Toolchain), WebView2.
- `npm run dev` – nur Frontend im Browser (Vite, Port **1420**, `strictPort: true`).
- `npm run tauri dev` – komplette Desktop-App; startet Vite selbst über `beforeDevCommand` (nicht zusätzlich `npm run dev` starten).
- `npm run check` – einzige Testsuite (`tests/check.mjs`, Node, ohne DOM/Tauri). Es gibt keinen Linter, Formatter und Typecheck. GitHub führt bei jedem Push auf `master` Tests und Build ohne Installer aus (`.github/workflows/pruefung.yml`).
- `npm run build` – Vite-Build nach `dist/`; `npm run tauri build` ruft ihn über `beforeBuildCommand` selbst auf.
- `cd src-tauri; cargo check` – Rust prüfen. PowerShell wertet Cargo-Stderr teils als Fehler; Exitcode (`$LASTEXITCODE`) prüfen.
- `node scripts/christmas-preview.mjs` – erzeugt `design/preview/*` aus `christmas.js`/`forest.js` neu.
- `node scripts/tree-preview.mjs` – erzeugt `design/baumarten-preview.html` (alle Arten, Stufen, Wald, Winter) neu.
- `node scripts/rewards-preview.mjs` – erzeugt `design/belohnungen-preview.html` (alle Stufen, Jahreszeiten, Tag und Nacht) neu.
- `node scripts/season-preview.mjs` – erzeugt `design/jahreszeiten-preview.html` (alle Jahres- und Tageszeiten) neu.

## Architektur
- **Tauri 2 + Vanilla JS/Vite**, kein Framework/TypeScript. UI, Doku und Commit-Texte auf Deutsch.
- **Einstieg:** `index.html` → `src/main.js` → `src/app.js` (`App`). Hauptfenster und Mini (`index.html?view=mini`) sind getrennte Webviews, beide in `src-tauri/tauri.conf.json` definiert.
- **Frontend-Module:** `app.js` (Timer, Ablauf der Sessions, Speichern), `view-forest.js`/`view-stats.js`/`view-settings.js`/`view-transfer.js`/`view-mini.js` (je eine Ansicht, ergänzen die Klasse `App` um Methoden), `state.js` (Standardwerte, `normalizeState`, Export/Import-Aufbereitung), `ui-helpers.js` (Symbole, Texte, Escaping), `trees.js` (Schnittstelle für Baum-SVGs, Wachstumsstufen), `tree-shapes.js` (Wuchsformen je Art), `meadow.js` (Gras und Blumen), `draw.js` (Zufall, Pfade, Farben), `forest.js` (Wald-Szene), `forest-layout.js` (Raster, Baumplätze `session.spot`), `forest-editor.js` (Umpflanzen per Maus), `season.js` (Jahreszeit, Baum- und Bodenfarben), `daylight.js` (Licht nach Uhrzeit, Himmel), `birds.js` (Vogelschwarm des Streak-Bonus je Jahreszeit), `wildlife.js` (Tiere und Wind in eigener SVG-Ebene), `christmas.js` (Weihnachtszeit), `rewards.js` (Belohnungsstufen, nächstes Ziel, besondere Bäume), `landscape.js` (Zeichnungen von Bach, Bank, Teich, Laterne, Schild), `stats.js` (reine Statistik), `storage.js` (Tauri invoke bzw. `localStorage`-Fallback `baumzeit-state`), `sound.js` (Audio).
- **Mini-Fenster** speichert nie selbst: Es erhält Snapshots per Tauri-Event `timer:snapshot` vom Hauptfenster und sendet `mini:action`/`mini:request` zurück.
- **Rust-Backend:** `src-tauri/src/main.rs` → `baumzeit_lib::run()` in `src-tauri/src/lib.rs` (Persistenz, Tray, Fenster, Single-Instance, Autostart/Notification).
- **v0.4.0:** `PLAN-V0.4.0.md` – Streak-Toleranz (5 von 7 Lerntagen), Lernzeit auf der Timer-Seite, Vogel-Bonus; umgesetzt in `stats.js`, `forest.js`, `app.js`.

## Persistenz
- Datei: `%APPDATA%\Baumzeit\wald.json`, Schema-Version `1`; Schreiben atomar über `wald.json.tmp`.
- Backups: `%APPDATA%\Baumzeit\backups\wald-<Datum>_<Zeit>.json`, maximal 7, höchstens eines pro Stunde (`BACKUP_KEEP`, `BACKUP_MIN_INTERVAL_SECS` in `lib.rs`). Fehlt oder beschädigt `wald.json`, stellt `load_state` das neueste gültige Backup wieder her und schreibt es zurück.
- `save_state` prüft Größe (2 MB) und Top-Level-Typen (`version`, `settings`, `sessions`, `active`, `unlockedSpecies`). Neue Top-Level-Felder sind unkritisch; bestehende nicht umbenennen oder entfernen.
- Export/Import: `export_state`, `pick_import`, `backup_before_import` in `lib.rs`; die Windows-Dialoge öffnet nur Rust, deshalb keine `dialog`-Capability ergänzen. Vor jedem Import entsteht `backups\vor-import-<Zeit>.json` (maximal 3, `IMPORT_BACKUP_KEEP`); diese Dateien werden nie automatisch wiederhergestellt.
- Alle Zustandsänderungen außer dem Import (`replaceState`) laufen über `App.save()` (serialisierte Promise-Kette). Beim Laden normalisiert `normalizeState()` den Zustand; neue Felder dort defaulten und in `tests/check.mjs` abdecken.

## Konventionen / Gotchas
- `npm run check` importiert `src/app.js`: Dort nichts DOM- oder Tauri-abhängiges auf Modulebene ausführen, sonst bricht die Testsuite.
- Baumwachstum kommt ausschließlich aus `trees.js` (`stageForMinutes`, `meadowStageForMinutes`, `heightForMinutes`). `normalizeSession()` leitet `stage`/`meadowStage` aus den Minuten ab – geänderte Grenzen stufen bestehende Sessions beim nächsten Laden neu ein. Baumgröße ist ab 60 Minuten gedeckelt.
- Bewegungen im Wald: CSS-Animationen innerhalb der Haupt-SVG legen Elemente vor alle anderen. Bäume daher nur per SMIL bewegen, alles andere gehört in die Ebene `.bz-air`. `forestSceneHTML()` ohne `daylight`/`seasons`/`wildlife`/`rewards` liefert den zeitlosen Look.
- Raster: `resolveForest()` vergibt Felder für Bäume sowie Bank und Teich (`state.landscape.spots`); gespeicherte Baumplätze haben immer Vorrang. Was freigeschaltet ist, wird nie gespeichert, sondern aus den Sessions berechnet; `landscape.announced` merkt sich nur gezeigte Hinweise.
- Versionsanzeige im Hilfe-Tab: `__APP_VERSION__` kommt per Vite-`define` aus `package.json`; in Tauri wird zusätzlich `getVersion()` (aus `tauri.conf.json`) verwendet.
- Bei jeder inhaltlichen Änderung Version anheben in: `package.json`, `package-lock.json`, `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`, `src-tauri/tauri.conf.json`, `README.md` (Installer-Dateiname), `RELEASE-NOTES.md`. Danach `npm run check` und `npm run tauri build` (enthält den Vite-Build).
- Sicherheit: CSP in `src-tauri/tauri.conf.json` nicht aufweichen (erlaubt u. a. `asset:`/`blob:` für Medien); Capabilities in `src-tauri/capabilities/default.json` minimal halten. HTML nur mit `escapeHTML`/`escapeAttr` ausgeben; `innerHTML` nur mit bewusst sicheren/statischen Daten.
- Windows/Encoding: JSON/TOML/MD per Shell als UTF-8 **ohne BOM** schreiben; BOM bricht Vite/Tooling.

## Release
- Nach **jedem** `npm run tauri build`: portable EXE als `release/Baumzeit-portable-<version>.exe` und NSIS-Installer aus `src-tauri/target/release/bundle/nsis/` als `release/Baumzeit_<version>_x64-setup.exe` ablegen.
- `dist/`, `release/`, `src-tauri/target/`, `src-tauri/gen/` sind gitignored.
- Veröffentlichung als GitHub-Release mit Tag `v<version>` und beiden Artefakten; Commit-Stil: `v0.3.3: Kurzbeschreibung`.
