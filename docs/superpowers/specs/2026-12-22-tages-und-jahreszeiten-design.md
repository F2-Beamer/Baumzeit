# Tageszeit, Jahreszeiten, Tiere und Wind im Wald (v0.7.0)

Status: freigegeben und umgesetzt am 22.12.2026

## Ziel
Der Wald zeigt, wann du ihn öffnest: Licht nach Uhrzeit, Bäume und Wiese nach Jahreszeit, dazu passende Tiere und leichter Wind.

**Nicht dabei:** Reh (Belohnung in 0.8.0), Tiergeräusche, Wetter, Standortabfrage, Internet. **Darf nicht passieren:** Bäume sind nachts schlecht zu erkennen, der Wald ruckelt oder das Bild springt beim Umpflanzen.

## Tageszeit
| Phase | Himmel | Wald |
|---|---|---|
| Morgen | Rosa zu Hellblau, tiefe Sonne | warmes, weiches Licht |
| Tag | Blau, Sonne wandert von links nach rechts | Farben wie heute |
| Abend | Orange zu Violett, tiefe Sonne | goldenes Licht |
| Nacht | Dunkelblau, Mond und Sterne | bläulich gedämpft, Bäume bleiben gut lesbar |

- Uhrzeit aus Windows. Auf- und Untergang aus einer festen Monatstabelle für Mitteleuropa (etwa 8:15–16:15 im Dezember, 5:15–21:30 im Juni), dazwischen fließend.
- Die Wald-Szene richtet sich nach der Uhr, das Hell/Dunkel-Thema gilt weiter für die übrige App.
- Aktualisierung alle 5 Minuten nur über Farben und Sonnenstand, ohne die Bäume neu zu zeichnen. Vögel fliegen nur, wenn es hell ist.

## Jahreszeiten
| | Frühling (Mär–Mai) | Sommer (Jun–Aug) | Herbst (Sep–Nov) | Winter (Dez–Feb) |
|---|---|---|---|---|
| Eiche | helles Grün | sattes Grün | Rostbraun | kahl |
| Birke | helles Grün | Grün | Goldgelb | kahl |
| Ahorn | helles Grün | Grün | Orange bis Rot | kahl |
| Kirsche | rosa Blüte | grün mit Kirschen | Orangerot | kahl |
| Ulme | helles Grün | sattes Grün | Gelb | kahl |
| Tanne | grün mit hellen Trieben | grün | grün | grün mit Schnee |
| Boden | frisches Grün, viele Blumen | heutige Wiese | gelbliches Gras, Laub, kaum Blumen | Schnee |

- Bäume wechseln über etwa drei Wochen gestaffelt, jeder an seinem eigenen Tag (aus dem Seed).
- Kahle Bäume bekommen feine Zweige, damit die Art am Wuchs erkennbar bleibt; auf den Ästen liegt Schnee.
- Die Weihnachtszeit (1.–26. Dezember) bleibt: Christbaum und Flocken kommen zum Winter dazu.
- Timer, Mini-Fenster, Verlauf und Baumarten-Auswahl behalten den heutigen Sommer-Look mit rosa Kirsche.

## Tiere
| Tier | Wann | Verhalten |
|---|---|---|
| Schmetterlinge (2–4) | Frühling und Sommer, tagsüber | flattern über der Wiese |
| Glühwürmchen (8–12) | Sommer, abends und nachts | schweben und glimmen zwischen den Bäumen |
| Hase | Frühling, tagsüber | sitzt, bewegt ab und zu die Ohren |
| Eichhörnchen | Herbst, tagsüber | sitzt am Stamm, zuckt mit dem Schwanz |
| Igel | Herbst, abends und nachts | läuft langsam ein kurzes Stück |
| Rotkehlchen | Winter, tagsüber | hüpft im Schnee |
| Eule | nachts, ganzjährig | sitzt am Rand auf einem Pfosten und blinzelt |

- Höchstens ein Bodentier und die Eule gleichzeitig; Platz und Auftritt wechseln täglich (aus dem Datum).
- Tiere stehen nur auf freien Stellen vor oder neben Bäumen, belegen kein Feld und fangen keine Klicks ab. Beim Umpflanzen sind sie ausgeblendet.
- Die Vögel des Streak-Bonus bleiben unabhängig davon.

## Wind
- Gras wiegt sich in vier Gruppen leicht versetzt, mit gelegentlichen Böen.
- Baumkronen schwingen sehr leicht mit, der Stamm bleibt stehen. Ab 60 Bäumen bewegen sich nur noch Gras und Blätter, damit nichts ruckelt.
- Im Frühling treiben Blütenblätter, im Herbst Laub. Im Winter nur Schneeflocken wie bisher in der Weihnachtszeit.
- Bewegungen laufen nur, solange der Wald sichtbar ist. Bei ausgeschalteten Windows-Animationen steht alles still.

## Einstellungen
Drei Schalter, alle an: „Tageszeit im Wald“, „Jahreszeiten im Wald“ und „Tiere und Wind“. Aus ergibt den heutigen Look (Himmel nach Thema, Sommerwald). Der Schalter für die Weihnachtszeit bleibt unabhängig.

## Ansätze
1. **Licht als Farbschicht über der Szene, Jahreszeit als Farb- und Formvariante je Baum (gewählt):** wenig zusätzlicher Zeichenaufwand, die Tageszeit kostet kein Neuzeichnen.
2. **Jeden Baum für jede Tageszeit eigens einfärben:** feineres Licht, aber alle Bäume müssten laufend neu gezeichnet werden.
3. **Nur den Himmel ändern:** am einfachsten, wirkt aber nachts wie ausgeschnitten.

## Technik
- Neu: `src/daylight.js` (Phase, Sonnenstand, Farben zu einem Datum) und `src/season.js` (Jahreszeit je Datum und Seed), beide reine Funktionen; `src/wildlife.js` (Tiere, treibende Blätter).
- Bewegungen so umsetzen, dass die Reihenfolge der Bäume stimmt: CSS-Animationen einzelner Bäume legen sie vor andere (siehe `growAnimation` in `forest.js`).
- `treeSVG` erhält die Jahreszeit als zusätzlichen Wert mit Standard Sommer; Baum-Cache um die Jahreszeit erweitert.
- `settings.daylight`, `settings.seasons` und `settings.wildlife`, Standard `true`, in `normalizeState()`.
- Grenzen je Baum bleiben: 40 Elemente, 16 KB.

## Prüfung
- Tests: Phasen und Übergänge, Monats- und Jahreswechsel, Zeitumstellung, gestaffelter Wechsel, Schalter aus gleich heutiger Look, Grenzen je Baum in allen Jahreszeiten.
- Welche Tiere wann erscheinen, nie auf einem Baumplatz, keine beim Umpflanzen; Schalter aus ergibt keine Tiere und keinen Wind.
- Vorschauseite mit allen 16 Kombinationen aus Jahres- und Tageszeit samt Tieren.
- Umpflanzen und Info-Kärtchen bei Nacht und im Winter; Bildrate mit 26, 59 und 200 Bäumen im Vergleich zu 0.6.1; die Grenze von 60 Bäumen wird bei Bedarf gesenkt.
