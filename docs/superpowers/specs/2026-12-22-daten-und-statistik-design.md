# Prüfung, Aufräumen, Export/Import und längere Statistik (v0.9.0)

Status: freigegeben und umgesetzt am 22.12.2026; die Prüfung auf GitHub läuft erst nach dem Push

## Ziel
Die gesammelten Stunden lassen sich sichern und mitnehmen, die Statistik reicht über 7 Tage hinaus, und Änderungen werden automatisch geprüft.

**Nicht dabei:** Fächer, Wochenziel, Sessions bearbeiten, Cloud-Sync, Zusammenführen zweier Wälder. **Darf nicht passieren:** Ein Import vernichtet den bisherigen Wald ohne Rückweg, das Aufräumen ändert das Verhalten, oder die Oberfläche bekommt neue Rechte.

## Reihenfolge
Jeder Schritt wird einzeln geprüft, bevor der nächste beginnt. Am Ende steht eine gemeinsame Version 0.9.0.

## 1. Prüfung auf GitHub
- `.github/workflows/pruefung.yml`, bei jedem Push auf `master` und bei Pull Requests, auf einem Windows-Rechner.
- `npm ci`, `npm run check`, `npm run tauri build -- --no-bundle` (Frontend und Rust). Kein Installer, keine Veröffentlichung.
- Zeitzone für die Tests auf Europe/Berlin festgelegt. Nur Leserechte auf das Repository.

## 2. `app.js` aufteilen
- Neu: `src/state.js` (Standardwerte, `normalizeState` und Helfer), dazu je eine Datei für Waldansicht, Statistik, Einstellungen, Datenübernahme und Mini-Fenster.
- Reines Verschieben: keine neuen Funktionen, keine Umbenennung von Zustandsfeldern. `app.js` behält Timer und Start und exportiert `normalizeState` weiter.
- Prüfung: vorhandene Tests unverändert grün, die bisherigen Browser-Durchläufe (Timer, Wald, Umpflanzen, Einstellungen, Mini) mit gleichem Ergebnis.

## 3. Exportieren und Importieren
Zwei Knöpfe in den Einstellungen beim Datenpfad, mit Windows-Dialog über `tauri-plugin-dialog`. Der Dialog wird nur aus Rust geöffnet, `capabilities/default.json` bleibt unverändert.

**Export:** gesamter Zustand im Format von `wald.json`, Vorschlag `baumzeit-wald-JJJJ-MM-TT.json`. Ein laufender Timer wird nicht mitgenommen.

**Import:**
1. Nicht möglich, solange eine Session oder Pause läuft.
2. Datei wählen. Rust prüft Größe (höchstens 2 MB) und Aufbau wie beim Speichern. Ungültige Dateien ändern nichts und melden das.
3. Rückfrage mit Gegenüberstellung: Bäume, Stunden und letzte Session heute und in der Datei.
4. Den bisherigen Stand als `backups/vor-import-<Zeit>.json` sichern (höchstens 3, unabhängig von der stündlichen Sicherung). Schlägt das fehl, wird nicht importiert.
5. Ersetzen, durch `normalizeState` führen, speichern, neu zeichnen. Alle Einstellungen kommen aus der Datei, nur „Mit Windows starten“ bleibt die des PCs.

Eine Meldung nennt den Namen der Sicherung. Zurück geht es, indem man diese Datei importiert. Im Browser (ohne Tauri) sind beide Knöpfe ausgeblendet.

## 4. Längere Statistik
Die vier Zahlen oben bleiben. Darunter ein Umschalter **7 Tage · Monat · Jahr** (Start: 7 Tage).
- **Monat:** ein Balken je Tag, Summe und Zahl der Lerntage.
- **Jahr:** Kalender mit Wochen als Spalten (Montag oben), Summe und Lerntage. Vier Farbstufen: unter 30 Min, ab 30, ab 60, ab 120. Überfahren zeigt Datum und Zeit. Hell und dunkel.
- Pfeile blättern zurück bis zur ersten Session, nicht in die Zukunft.
- Zählung wie bisher nach dem Ende der Session in Ortszeit, als reine Funktionen in `stats.js`.

## Ansätze zur Dateiauswahl
1. **Windows-Dialog (gewählt):** gewohnte Bedienung, jeder Ordner und USB-Stick, eine offizielle Erweiterung mehr.
2. **Fester Ordner „Dokumente“:** keine Erweiterung, aber Dateien müssen von Hand dorthin.

## Prüfung
- Tests: Monats- und Jahressummen, Schaltjahr, Jahreswechsel, Zeitumstellung, Farbstufen an den Grenzen, leerer Wald; Export ohne laufenden Timer, Import alter Dateien, ungültiger Dateien und Erhalt der Autostart-Einstellung.
- Die gebaute Desktop-App mit einem Testordner als Datenpfad starten: exportieren, importieren, Sicherung zurückspielen, abgebrochener Dialog. Die echte `wald.json` bleibt unberührt.
- Nach dem Push nachsehen, ob die Prüfung auf GitHub grün ist.

## Offen für die Umsetzung
Genaue Dateinamen und Schnitte beim Aufräumen, Aussehen der Diagramme im Rahmen des vorhandenen Stils.
