# Belohnungen im Wald (v0.8.0)

Status: freigegeben und umgesetzt am 22.12.2026

## Ziel
Lernzeit verändert nicht nur die Zahl der Bäume, sondern auch die Landschaft, und besondere Sessions bleiben im Wald erkennbar. Nach der letzten Baumart (Ulme, 80 Std) gibt es weiter ein Ziel.

**Nicht dabei:** Punkte, Münzen, Käufe, Ranglisten, tägliche Aufgaben, Verlust von Belohnungen. **Darf nicht passieren:** Ein gepflanzter Baum wird verschoben oder verdeckt, die Landschaft lenkt vom Wald ab, oder der Wald ruckelt.

## Landschaft
| Ab | Belohnung | Aussehen | Platz |
|---|---|---|---|
| 10 Std | Bach | fließt quer durch die Wiese, mit Steinen und Schilf | fest am vorderen Rand |
| 30 Std | Bank | schlichte Holzbank | ein Feld, umsetzbar |
| 50 Std | Teich | kleiner Teich mit Seerosen | zwei Felder nebeneinander, umsetzbar |
| 100 Std | Reh | steht am Bach, hebt ab und zu den Kopf | täglich wechselnd |

- Es zählt die gesamte Lernzeit. Die Stufen liegen möglichst zwischen denen der Baumarten (10, 25, 40, 60, 80 Std); nur der Bach fällt mit der Birke zusammen.
- **Bach:** liegt immer vor dem vordersten Baum und belegt kein Feld. Wächst der Wald nach vorn, rückt er mit.
- **Bank und Teich:** erscheinen beim Freischalten vorn auf freien Feldern. Beim Umpflanzen lassen sie sich wie Bäume bewegen, aber nur auf freie Felder (kein Tausch). Neue Bäume wachsen nie darauf oder direkt davor.
- **Reh:** morgens und abends immer, tagsüber an jedem zweiten Tag, nachts nie. Es ersetzt dann das Bodentier. Gehört zum Schalter „Tiere und Wind“.
- **Jahreszeiten:** Seerosen im Sommer, Laub auf dem Wasser im Herbst; im Winter Eis auf dem Teich, Eisränder am Bach und Schnee auf der Bank. Bei Nacht gilt das vorhandene Licht.

## Besondere Bäume
| Baum | Zeichen | Kärtchen |
|---|---|---|
| Längste Session | kleine Laterne neben dem Stamm, leuchtet abends und nachts | „Deine längste Session“ |
| 1., 10., 50., 100. und jeder weitere 100. Baum | Holzschild mit der Zahl | „Dein 10. Baum“ |

- Die Laterne gibt es ab zwei Bäumen. Sie wandert, sobald eine Session länger ist; bei Gleichstand bleibt sie beim älteren Baum.
- Gezählt wird nach dem Ende der Session, nicht nach der Reihenfolge in der Datei. Ein Baum kann beides tragen.
- Zeichen stehen neben dem Stamm, weil das bei allen Wuchsformen passt, und ziehen beim Umpflanzen mit.

## Freischalten und Übersicht
- Nach der Session meldet der vorhandene Hinweis die Belohnung, z. B. „Neu im Wald: ein Teich“. Fallen mehrere Anlässe zusammen, stehen sie in einem gemeinsamen Hinweis.
- Beim ersten Start mit 0.8.0 nennt ein einziger Hinweis alles, was schon erreicht ist.
- Bei der Baumarten-Übersicht kommt eine Gruppe „Belohnungen“ dazu: erreichte normal, die übrigen mit Schloss und Stunden. Darüber steht das nächste Ziel samt fehlender Zeit, Baumarten eingeschlossen.
- Neuer Schalter „Belohnungen im Wald“, Standard an. Aus blendet Landschaft, Reh, Laterne und Schilder aus; Fortschritt und Plätze bleiben erhalten.
- Timer, Mini-Fenster und Verlauf bleiben unverändert.

## Ansätze
1. **Bach fest am Rand, Bank und Teich auf dem Raster (vorgeschlagen):** passt zum Umpflanzen, und Kollisionen mit Bäumen sind durch die Felder ausgeschlossen. Der Editor muss dafür auch Gegenstände bewegen können.
2. **Alles fest am Rand:** weniger Aufwand, aber du kannst nichts selbst gestalten, und neben dem Christbaum wird es im Dezember eng.
3. **Alles frei auf dem Raster, auch der Bach:** am meisten Freiheit, aber der Bach müsste Feld für Feld gelegt und um Bäume geführt werden.

## Technik
- Neu: `src/rewards.js` (reine Funktionen: erreichte Belohnungen, nächstes Ziel, besondere Bäume) und `src/landscape.js` (Zeichnungen von Bach, Bank, Teich, Laterne, Schild). Das Reh kommt in `wildlife.js`.
- `forest-layout.js`: `resolveSpots` und `moveTree` berücksichtigen belegte Felder der Landschaft. Vorhandene Baumplätze haben Vorrang; steht nach dem Laden etwas doppelt, weicht der Gegenstand aus.
- `forestSceneHTML()` erhält `rewards` als Option; ohne sie bleibt die Szene unverändert. Bank und Teich werden nach Tiefe zwischen die Bäume einsortiert.
- Nur das Glitzern des Bachs und das Reh bewegen sich, beides in der Ebene `.bz-air`. Der Teich steht still. Der Schein der Laterne liegt außerhalb des Lichtfilters.
- Neues Top-Level-Feld `landscape` (`spots` für Bank und Teich, `announced` für gemeldete Belohnungen) und `settings.rewards`, beide in `normalizeState()` vorbelegt. Schema-Version bleibt 1. Was erreicht ist, wird immer aus den Sessions berechnet. Öffnet eine ältere Version die Datei, gehen nur Plätze und Meldestand verloren.
- Rückgängig und „Automatisch anordnen“ gelten auch für Bank und Teich.

## Prüfung
- Tests: Stufengrenzen genau erreicht und knapp verfehlt, mehrere Stufen in einer Session, Jubiläen bei unsortierten Sessions, Gleichstand der längsten Session, alte `wald.json` ohne neue Felder, ungültige und doppelte Plätze, kein Baum wird verschoben, Schalter aus gleich Look von 0.7.0.
- Vorschauseite mit allen Stufen, in vier Jahreszeiten sowie bei Tag und Nacht, einmal mit Christbaum.
- Im Browser: Bank und Teich ziehen, belegtes Feld, Rückgängig, Neustart, Kärtchen an besonderen Bäumen; Bildrate mit 26, 59 und 200 Bäumen im Vergleich zu 0.7.0.
- Die gebaute Desktop-App einmal starten.
