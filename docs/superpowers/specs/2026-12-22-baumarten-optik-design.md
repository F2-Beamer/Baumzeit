# Baumarten, Blumen und Wiese: neue Optik (v0.5.0)

Status: freigegeben und umgesetzt

## Anlass und Ziel
Die Bäume sehen fast alle gleich aus. Eiche, Ahorn, Kirsche und Ulme teilen sich heute dieselbe Zeichnung und unterscheiden sich nur in der Farbe. Künftig ist jede Art an Wuchs, Stamm und Laub erkennbar und wirkt natürlicher. Blumen und Wiese werden passend dazu verbessert.

**Erfolg:** Ab Stufe 3 erkennt man alle sechs Arten auch ohne Farbe am Umriss. Zwei Bäume derselben Art sehen verwandt, aber nicht gleich aus.

**Nicht-Ziele:** Fotorealismus, Jahreszeiten, neue Arten, geänderte Wachstumsgrenzen, geänderte Speicherdaten, neuer Weihnachtsbaum.

**Darf nicht passieren:** Ein großer Wald ruckelt oder Bäume sehen bei jedem Öffnen anders aus.

## Ansätze
1. **Gezeichnete Wuchsform je Art (gewählt):** scharf, passt zu Schnee und Dunkelmodus, überschaubare Zahl an Formen; illustriert statt fotorealistisch.
2. **Algorithmisches Astwachstum bis zum Blatt:** am natürlichsten, aber zu viele Formen je Baum für einen großen Wald.
3. **Fertige Bilder:** am ehesten fotorealistisch, aber Wiederholungen, größere App, eigene Schneebilder nötig.

## Bäume
| Art | Krone | Stamm und Laub |
|---|---|---|
| Eiche | breit, knorrig, unregelmäßig | dicker, kurzer Stamm, kräftige Äste, gebuchtete Büschel |
| Birke | schmal, locker, durchscheinend | weißer Stamm mit schwarzen Rissen, hängende Zweige |
| Tanne | schlanker Kegel, viele Astetagen | gezackte Nadelzweige, Blaugrün |
| Ahorn | dicht, eiförmig | gerader Stamm, gezackte Blätter, warmes Grün |
| Kirsche | niedrig, breit ausladend | rotbrauner Stamm mit Querstreifen, Blütenwolken |
| Ulme | Vasenform, oben breit | früh gegabelter Stamm, überhängende Spitzen |

- Laub besteht aus unregelmäßigen Büscheln in drei Ebenen: Schatten, Grundton, Licht von links oben. Dazu kommen einzelne Blätter am Rand.
- Der Seed variiert Äste, leichte Neigung, Umriss und Farbton. Gleicher Seed ergibt immer dasselbe Bild.
- Stufen 0 und 1 bleiben Keimling und Setzling, aber mit arttypischer Blattform. Ab Stufe 2 ist die Wuchsform angelegt, bis Stufe 4 wird sie voller.
- Schnee liegt auf den oberen Büscheln und Astetagen der jeweiligen Form.

## Blumen und Wiese
- Blumen am Baum erscheinen weiter ab denselben Minuten (Gras ab 75, Blüten ab 90): Margerite, Mohn, Kornblume und Butterblume mit Blütenblättern, Stiel und Blatt. Arten und Plätze variieren mit dem Seed.
- Der heute braune Waldboden wird zur grünen Wiese mit Grasbüscheln und vereinzelten kleinen Blumen, in Hell- und Dunkelmodus.
- Im Winter bleibt der Boden verschneit, ohne Wiesenblumen. Auch die Blumen am Baum entfallen dort, einzelne Halme schauen aus dem Schnee.

## Rahmenbedingungen
- `treeSVG(...)` behält Signatur, viewBox `0 0 100 140` und Bodenlinie 132. Dadurch übernehmen Timer, Mini-Fenster, Verlauf, Artenauswahl und Wald den Look ohne eigene Änderungen.
- Keine SVG-IDs, Filter oder Verläufe im einzelnen Baum, weil viele Bäume auf einer Seite stehen und IDs kollidieren würden.
- Büschel und Blätter einer Farbe werden zu einem Pfad zusammengefasst. Richtwert: höchstens 40 SVG-Elemente und 16 KB je Baum inklusive Wiese (ursprünglich 12 KB; angehoben, weil 200 Bäume in der Messung ebenso flüssig liefen wie zuvor).
- `forest.js` entfernt den Bodenschatten des Einzelbaums per Suchmuster; diese Ellipse bleibt kompatibel.

## Prüfung
- `tests/check.mjs`: gleicher Seed gleich, anderer Seed anders; alle Arten in allen Stufen ohne `NaN`/`undefined`; Arten unterscheiden sich in der Form; Obergrenzen für Elemente und Größe; Winter ohne Blumen.
- Vorschauseite `design/baumarten-preview.html`: alle Arten und Stufen, mehrere Seeds, hell, dunkel und Winter.
- Wald mit 200 Bäumen auf flüssige Darstellung prüfen.
- Version 0.5.0 in allen Dateien laut `AGENTS.md`, danach `npm run check` und `npm run tauri build`; Artefakte nach `release/`.

## Dem Umsetzenden überlassen
Genaue Kurven, Farbwerte, Zahl der Büschel und Aufteilung in Hilfsfunktionen.
