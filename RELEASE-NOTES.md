# Release Notes – Baumzeit

## v0.9.0 (22.12.2026) – Längere Statistik, Export und Import

### Neu
- **Statistik für Monat und Jahr:** Balken für jeden Tag des Monats, das Jahr als Kalender mit eingefärbten Lerntagen. Mit den Pfeilen blätterst du zurück bis zur ersten Session.
- **Exportieren:** speichert den ganzen Wald samt Einstellungen in eine Datei, zum Sichern oder für einen anderen PC.
- **Importieren:** ersetzt den Wald durch den aus einer Datei. Vorher siehst du beide Stände im Vergleich, und der bisherige wird gesichert.

### Hinweis
- Die Knöpfe findest du in den Einstellungen beim Speicherort.
- Während ein Timer läuft, ist kein Import möglich. „Mit Windows starten“ bleibt so, wie es auf dem jeweiligen PC eingestellt ist.
- Die letzten 3 Sicherungen vor einem Import liegen im Ordner `backups` als `vor-import-….json`. Zurück geht es, indem du eine davon importierst.

### Intern
- Tests und Build laufen auf GitHub bei jedem Push.
- `app.js` ist auf mehrere Dateien aufgeteilt, ohne Änderung am Verhalten.

### Artefakte
- Installer: `Baumzeit_0.9.0_x64-setup.exe`
- Portable: `Baumzeit-portable-0.9.0.exe`

## v0.8.1 (22.12.2026) – Schönere Vögel

### Geändert
- **Vögel passend zur Jahreszeit:** Rauchschwalben im Frühling und Sommer, Wildgänse in V-Formation im Herbst, Blaumeisen im Winter. Sind die Jahreszeiten ausgeschaltet, fliegen immer Schwalben.
- Die Flügel schlagen sichtbar auf und ab, je nach Art schnell mit Gleitpausen oder ruhig und gleichmäßig.
- Die Vögel nehmen das Morgen- und Abendlicht an.

### Hinweis
- Die Stufen bleiben: 3 Vögel ab 5, 4 ab 10 und 5 ab 15 Lerntagen. Nachts schlafen sie.

### Artefakte
- Installer: `Baumzeit_0.8.1_x64-setup.exe`
- Portable: `Baumzeit-portable-0.8.1.exe`

## v0.8.0 (22.12.2026) – Belohnungen

### Neu
- **Landschaft wächst mit:** Bach ab 10, Bank ab 30, Teich ab 50 und Reh ab 100 Stunden gesamter Lernzeit, passend zu Jahres- und Tageszeit.
- **Bank und Teich umsetzen:** Beide lassen sich beim Umpflanzen auf freie Felder ziehen.
- **Besondere Bäume:** Eine Laterne steht bei deiner längsten Session und leuchtet abends. Holzschilder zeigen den 1., 10., 50., 100. und jeden weiteren 100. Baum. Das Kärtchen nennt den Anlass.
- **Nächstes Ziel** und eine Übersicht der Belohnungen bei den Baumarten.
- **Schalter** „Belohnungen im Wald“ in den Einstellungen.

### Hinweis
- Was du schon erreicht hast, erscheint nach dem Update sofort. Deine Bäume bleiben an ihrem Platz.
- Das Reh kommt morgens und abends, tagsüber an jedem zweiten Tag. Es gehört zu „Tiere und Wind“.

### Artefakte
- Installer: `Baumzeit_0.8.0_x64-setup.exe`
- Portable: `Baumzeit-portable-0.8.0.exe`

## v0.7.0 (22.12.2026) – Tageszeit, Jahreszeiten, Tiere und Wind

### Neu
- **Tageszeit:** Himmel und Licht im Wald folgen der Uhr, mit Morgenrot, wandernder Sonne, Abendlicht, Mond und Sternen. Die Tage sind im Winter kurz und im Sommer lang.
- **Jahreszeiten:** Kirschblüte im Frühling, Kirschen im Sommer, buntes Laub im Herbst, kahle Laubbäume und Schnee von Dezember bis Februar. Die Bäume wechseln gestaffelt über drei Wochen.
- **Tiere:** Schmetterlinge, Hase, Glühwürmchen, Eichhörnchen, Igel, Rotkehlchen und Eule, passend zu Jahres- und Tageszeit.
- **Wind:** Gras und Baumkronen wiegen sich leicht, Blütenblätter und Laub treiben vorbei.
- **Drei Schalter** in den Einstellungen: Tageszeit, Jahreszeiten sowie Tiere und Wind.

### Geändert
- Mit eingeschalteter Tageszeit richtet sich die Waldszene nach der Uhr statt nach dem Hell/Dunkel-Thema.
- Die Vögel des Streak-Bonus schlafen nachts.

### Hinweis
- Timer, Mini-Fenster, Verlauf und Baumarten-Auswahl behalten den bisherigen Look.
- Ab 60 Bäumen stehen die Baumkronen still. Bei ausgeschalteten Windows-Animationen bewegt sich nichts.
- Sonnenzeiten sind feste Werte für Mitteleuropa; es wird kein Standort abgefragt.

### Artefakte
- Installer: `Baumzeit_0.7.0_x64-setup.exe`
- Portable: `Baumzeit-portable-0.7.0.exe`

## v0.6.1 (22.12.2026) – Bäume selbst platzieren

### Neu
- **Umpflanzen:** Über der Wald-Ansicht blendet „Umpflanzen“ ein Raster ein. Bäume lassen sich auf ein Feld ziehen oder erst anklicken und dann setzen; auf einem belegten Feld tauschen beide den Platz.
- **Rückgängig und automatisch anordnen:** Jeder Schritt lässt sich zurücknehmen, solange das Raster offen ist.

### Geändert
- Neue Bäume kommen automatisch auf ein freies Feld nahe der Mitte.

### Hinweis
- Bestehende Bäume rücken beim Umstieg einmalig auf ein Feld im Raster.
- `wald.json` speichert je Session zusätzlich `spot`. Ältere Versionen können die Datei weiter lesen, verwerfen beim Speichern aber die Plätze.

### Artefakte
- Installer: `Baumzeit_0.6.1_x64-setup.exe`
- Portable: `Baumzeit-portable-0.6.1.exe`

## v0.6.0 (22.12.2026) – Dein Wald als Tagebuch

### Neu
- **Feste Plätze:** Jeder Baum behält seinen Platz. Der Wald wächst nach außen, die Ansicht zoomt passend heraus.
- **Info je Baum:** Beim Überfahren zeigt ein Kärtchen Art, Datum, Uhrzeit und Lernzeit. Ein Klick heftet es an, Esc oder ein Klick daneben schließt es.
- **Neuer Baum:** Nach einer Session wächst der neue Baum sichtbar aus dem Boden.

### Hinweis
- Bestehende Bäume ordnen sich beim Umstieg einmalig neu an. Gespeicherte Daten bleiben unverändert.
- Bei ausgeschalteten Windows-Animationen erscheint der neue Baum sofort.

### Artefakte
- Installer: `Baumzeit_0.6.0_x64-setup.exe`
- Portable: `Baumzeit-portable-0.6.0.exe`

## v0.5.1 (22.12.2026) – Vögel schon ab 5 Lerntagen

### Geändert
- **Vogel-Bonus:** 3 Vögel ab 5 Lerntagen, 4 ab 10 und 5 ab 15 (bisher 10, 20 und 30). Fällt der Streak unter 5, verschwinden sie wieder.
- **Meldungen, Hilfe und README** nennen die neuen Stufen.

### Artefakte
- Installer: `Baumzeit_0.5.1_x64-setup.exe`
- Portable: `Baumzeit-portable-0.5.1.exe`

## v0.5.0 (22.12.2026) – Neue Optik für Bäume, Blumen und Wiese

### Neu
- **Eigene Wuchsform je Baumart:** Eiche, Birke, Tanne, Ahorn, Kirsche und Ulme unterscheiden sich in Krone, Stamm, Ästen und Laub – auch als Setzling.
- **Jeder Baum ein Einzelstück:** Äste, Neigung, Umriss und Farbton variieren und bleiben für jeden Baum dauerhaft gleich.
- **Echte Wiesenblumen:** Margerite, Mohn, Kornblume und Butterblume mit Blütenblättern, Stiel und Blatt.

### Geändert
- **Waldwiese:** Grüne Wiese mit Grasbüscheln und Blumen statt braunem Boden, in Hell- und Dunkelmodus.
- **Winter:** Im Schnee stehen nur noch einzelne Halme, keine Blumen mehr.

### Hinweis
- Wachstumsstufen und gespeicherte Daten sind unverändert; bestehende Bäume erscheinen automatisch im neuen Look.

### Artefakte
- Installer: `Baumzeit_0.5.0_x64-setup.exe`
- Portable: `Baumzeit-portable-0.5.0.exe`

## v0.4.0 (25.11.2026) – Streak-Toleranz, Lernzeit am Timer und Vögel

### Neu
- **Streak mit Pausentagen:** Der Streak zählt Lerntage. Mindestens 5 Lerntage in einem rollierenden 7-Tage-Fenster halten ihn am Leben – so sind bis zu 2 Pausentage möglich.
- **Vogel-Bonus:** Ab 10 Lerntagen fliegen 3 Vögel durch die Wald-Ansicht, ab 20 Lerntagen 4 und ab 30 Lerntagen 5. Fällt der Streak unter 10, verschwinden sie wieder.
- **Lernzeit auf der Timer-Seite:** Zahlenfeld mit −/+ direkt unter der Baumart. Änderungen gelten für die nächste Session.

### Geändert
- **Statistik:** Der Streak wird als „X Lerntage“ angezeigt; darunter steht, wie viele Lerntage die letzten 7 Tage haben und ob der Streak sicher ist, ein Pausentag möglich ist oder heute gelernt werden sollte.
- **Timer:** Ein dezenter Hinweis erscheint nur, wenn der Streak ohne Session heute brechen würde.
- **Wald-Verlauf:** Zeigt nur noch die letzten 4 Lerntage als kompakte Karten; die Tage stehen nebeneinander statt jeweils über die volle Breite.
- **Hilfe und README:** 5-von-7-Regel, Timer-Lernzeit und Vogel-Stufen dokumentiert.

### Hinweis
- Die Vogel-Animation respektiert `prefers-reduced-motion`; bei aktivierter Einstellung bleiben die Vögel statisch.
- Keine Schema-Änderung: Der Streak wird weiterhin aus den Sessions berechnet.

### Artefakte
- Installer: `Baumzeit_0.4.0_x64-setup.exe`
- Portable: `Baumzeit-portable-0.4.0.exe`

## v0.3.3 (25.11.2026) – Automatische Backups

### Neu
- **Automatische Backups:** Vor jedem Schreiben wird der bisherige Stand von `wald.json` gesichert – ohne Zutun, ohne Cloud.
- **Immer die letzten 7:** Es werden maximal 7 Backups aufbewahrt; ältere werden automatisch entfernt.
- **Sinnvoller Abstand:** Höchstens ein Backup pro Stunde. Bei täglicher Nutzung ergibt das rund 7 Tage Historie, bei intensiver Nutzung die letzten 7 Stunden.
- **Automatische Rettung:** Fehlt `wald.json` oder ist sie beschädigt, wird beim Start das neueste gültige Backup geladen und zurückgeschrieben.

### Dokumentation
- Neues Dokument `BACKUP-KONZEPT.md` mit Ablauf, Rotation, manueller Wiederherstellung und Grenzen.
- Der Hilfe-Tab erklärt Speicherort und automatische Sicherung.
- README beschreibt Backup-Ordner und Wiederherstellung.

### Hinweis
- Backups liegen unter `%APPDATA%\Baumzeit\backups\` auf derselben Festplatte und schützen nicht vor einem Hardwaredefekt. Für eine externe Sicherung den Ordner `%APPDATA%\Baumzeit\` mitsichern.

### Artefakte
- Installer: `Baumzeit_0.3.3_x64-setup.exe`
- Portable: `Baumzeit-portable-0.3.3.exe`

## v0.3.2 (24.11.2026) – 60-Minuten-Baum und Blumenwiese

- **Baumwachstum angepasst:** Ein Baum ist jetzt nach 60 Minuten voll ausgewachsen (Stufen bei 15/30/60 Minuten).
- **Blumenwiese:** Nach dem ausgewachsenen Baum wächst bis 120 Minuten eine Blumenwiese in 4 Stufen um den Baum (75/90/105/120 Minuten).
- **Hilfe:** Die Wachstumsstufen für Baum und Blumenwiese sind im Hilfe-Tab übersichtlich beschrieben.
- **Hinweis:** Bestehende Sessions werden beim Laden neu eingestuft; dadurch können frühere Bäume je nach Lernzeit eine andere Wachstumsstufe anzeigen.

## v0.3.1 (24.11.2026) – Waldabstände feiner

### Geändert
- **Waldansicht:** Mindestabstand zwischen Bäumen halbiert, damit der Wald dichter wirkt. Der horizontale Mindestversatz bleibt bestehen, sodass keine Bäume direkt hintereinander stehen.

### Artefakte
- Installer: `Baumzeit_0.3.1_x64-setup.exe`
- Portable: `Baumzeit-portable-0.3.1.exe`

## v0.3.0 (24.11.2026) – Weihnachtszeit im Wald

### Neu
- **Weihnachtszeit im Wald (1.–26. Dezember):** Rechts neben dem Hain steht ein geschmückter Christbaum.
- **Tägliche Deko:** Jeden Tag kommt abwechselnd eine Kerze oder eine Kugel dazu – am 1. Dezember eine Kerze, am 2. eine Kugel, am 3. wieder eine Kerze usw.
- **Am 24. Dezember:** 12 Kerzen, 12 Kugeln und ein Stern an der Spitze (bleibt bis 26. Dezember).
- **Winterlook:** Leicht verschneiter Boden, Schneehauben auf den Baumkronen, kühlerer Himmel und langsam fallende Schneeflocken.
- **Einstellung:** „Weihnachtszeit im Wald“ unter *Einstellungen → Darstellung* (Standard: an). Ausgeschaltet bleibt der normale Wald – auch im Dezember.
- **Hinweis:** Der Effekt gilt nur in der Wald-Ansicht; Timer, Mini-Modus, Verlauf und Statistik bleiben unverändert.

### Verbesserungen
- Wald-Szene als eigenes Modul (`src/forest.js`) aufgebaut; Weihnachtslogik separat in `src/christmas.js`.
- Logiktests für Zeitfenster, Deko-Reihenfolge, Stern, leeren Wald und Einstellungs-Migration ergänzt.

### Behoben
- Mojibake/kaputte Sonderzeichen in Countdown, Verlauf und README korrigiert.

### Artefakte
- Installer: `Baumzeit_0.3.0_x64-setup.exe`
- Portable: `Baumzeit-portable-0.3.0.exe`
