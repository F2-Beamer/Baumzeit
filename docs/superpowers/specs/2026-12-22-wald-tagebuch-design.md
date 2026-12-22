# Wald als Tagebuch (v0.6.0)

Status: freigegeben am 22.12.2026 (ohne Zeitraum-Auswahl)

**Anlass:** Bisher verteilt sich der Wald bei jedem neuen Baum neu, alte Bäume wandern. Jeder Baum soll seinen Platz und seine Geschichte haben.

- **Feste Plätze:** Bäume belegen der Reihe nach die nächste freie Stelle rund um die Mitte und bleiben dort, auch in der Weihnachtszeit. Der Wald wächst nach außen, die Ansicht zoomt heraus.
- **Info je Baum:** Hervorhebung und Kärtchen (Art, Datum, Uhrzeit, Lernzeit) beim Überfahren; Klick heftet es an, Klick daneben oder Esc schließt.
- **Neuer Baum:** wächst einmalig in 1,5 s, sobald der Wald nach dem Pflanzen sichtbar ist; bei reduzierter Bewegung sofort da.

**Ansätze:** Plätze aus der Reihenfolge berechnen (gewählt, keine Änderung an `wald.json`, Sessions werden nur angehängt) oder speichern (nur nötig, falls Bäume verschiebbar werden).

**Nicht dabei:** Zeitraum-Auswahl. **Später:** 0.7.0 Tageszeit, Jahreszeiten, Tiere und Wind; 0.8.0 Bach, Bank, Teich, Reh und besondere Bäume.

**Umsetzung:** `src/forest-layout.js` (Plätze), `forest.js` (Szene), `meadow.js` (Wiese in Kacheln), `app.js` (Kärtchen, Wachstum). Prüfung in `tests/check.mjs` und Vorschau mit 1, 26 und 200 Bäumen.
