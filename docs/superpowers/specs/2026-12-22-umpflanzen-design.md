# Bäume umpflanzen (v0.6.1)

Status: freigegeben und umgesetzt am 22.12.2026

**Anlass:** Der Nutzer möchte selbst bestimmen, wo ein Baum steht.

- **Raster:** nur im Modus „Umpflanzen“ sichtbar, versetzte Reihen (56 × 30), rundum zwei freie Feldreihen.
- **Bewegen:** Ziehen oder Baum und dann Feld anklicken; belegtes Feld tauscht. Rückgängig, automatisch anordnen, Esc, Fertig.
- **Neue Bäume:** automatisch auf ein freies Feld nahe der Mitte. Bestehende rücken einmalig auf das nächste Feld.
- **Speichern:** `session.spot = { c, r }` in `wald.json`; Schema-Version bleibt 1, fehlende oder doppelte Felder vergibt `resolveSpots()` neu.

**Ansatz:** Raster statt freier Positionen, weil Bäume so nie ineinander stehen und Bach oder Teich später Felder belegen können. Ersetzt die rein berechneten Plätze aus 0.6.0.
