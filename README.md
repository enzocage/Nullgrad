# NULLGRAD

![Startbild von Nullgrad](docs/images/home.webp)

**Ein arktisches 3D-Taktikspiel für einen Spieler.** Seit dem Sonnensturm legen die Wartungsroboter von Svaløy die Insel lahm. Im Dorf wird es kalt. Jonas steigt zum Funkmast auf, während Mara in der Zentrale versucht, die Heizung wieder in Gang zu bringen. Im Rauschen hören beide ein vertrautes Zeichen. Zweimal kurz, einmal lang.

[Spielanleitung](docs/spiel.md) · [Blood, Bloodshot und Android bauen](docs/build.md) · [Ton und Bild](docs/medien.md)

## Sofort spielen

**Als einzelne Datei** kannst du `Nullgrad.html` direkt mit einem aktuellen Desktopbrowser öffnen. Mit `npm run portable` erstellst du sie unter `target/`. Sie enthält auch die Stimmen, Musik und 3D-Modelle. Manche Geräte sperren lokale HTML-Dateien oder verwerfen deren Spielstand. Für Mobilgeräte eignen sich die Webversion oder die Android-App.

**Für die Webversion** genügt Node.js ab Version 20 im Projektordner.

```sh
npm start
```

Öffne anschließend **[http://localhost:3000](http://localhost:3000)**. Alle Laufzeitdateien inklusive WebAssembly, Musik und 3D-Modellen liegen in `web/`. Es gibt keine npm-Abhängigkeiten für das Spiel und keinen externen Sprachanbieter zur Laufzeit.

- **Mobil** läuft das Spiel in einem aktuellen Browser mit WebGL 2, WebAssembly, Web Audio und Gzip-Dekompression. Im Querformat hast du mehr Platz für die Sicht durchs Zielfernrohr.
- **Offline** kannst du auf HTTPS oder localhost unter *Einstellungen → Speicher → Offline speichern* die gesamte Kampagne laden. Der Download ist optional. Nach dem Hinweis *Offline spielbar* kannst du die Seite wieder öffnen. Browser dürfen den lokalen Speicher bei Platzmangel löschen.
- **Android** enthält in der [lokal gebauten Test-APK](docs/build.md#android) dieselben Daten. Die App hat keine Internetberechtigung. Sie benötigt ein aktuelles Android System WebView mit WebGL 2.
- **Hosting** funktioniert mit einem statischen HTTPS-Server, der den Inhalt von `web/` mitsamt Unterverzeichnissen ausliefert. Die `index.html` im Webordner benötigt den Webserver für Modul- und Dateizugriffe.

## Der erste Einsatz

Links ziehen bewegt Jonas. Rechts ziehen ändert die Blickrichtung. Tippe rechts einmal zum Anvisieren und ein zweites Mal für einen Impuls. Zieh zwei Finger im Visier auseinander, um zu vergrößern. Links tippen schließt das Visier. Ein Tipp auf den Auftragsnamen öffnet Pause und Karte. Tippe auf die Karte, um einen Wegpunkt zu setzen. Der Pfeil unter dem Kompass weist dir den Weg.

![Erster Blick über Kaldvik mit laufendem Funk](docs/images/play.webp)

Die orangefarbene Raute zeigt ein Ziel. Richte den kleinen orangefarbenen Punkt im Visier auf den leuchtenden Sensor. Bei beweglichen Zielen musst du etwas vorhalten. Auf dem Übungsplatz kannst du das gefahrlos ausprobieren.

![Zielfernrohr mit Entfernung, Wind und Zoom](docs/images/scope.webp)

## Fünf Aufträge und ein Übungsplatz

| Auftrag | Einsatzort | Aufgabe |
| --- | --- | --- |
| 01 · Funkstille | Kaldvik | Den Leitroboter und das Relais abschalten und die Polarstation erreichen. |
| 02 · Treibgut | Hafen Varg | Ein unbemanntes Frachtschiff mit den letzten Akkus des Dorfs aufhalten. |
| 03 · Spiegelbruch | Observatorium | Den Störsender und die Sensordrohne stilllegen und den Hilferuf entschlüsseln. |
| 04 · Nachtwache | Pass Helle | Die Türme abschalten und Lumo mit seinem Startcode retten. |
| 05 · Letztes Licht | Kraftwerk Eira | Das Netz neu starten und vor Schließung der Schleusen den Ostpass erreichen. |

Alle Aufträge sind frei anwählbar. Jede erfolgreiche Abholung gibt einen Stern. Die Blackbox und ein Einsatz ohne Alarm bringen je einen weiteren. Bestzeiten, Sterne, Einstellungen und entdeckte Funksprüche werden lokal gespeichert. Wenn das System einen pausierten Tab schließt, kannst du den zuletzt gesicherten Auftrag über *Fortsetzen* wieder aufnehmen.

## Maschinen und Funk

![Drehbares Robotermodell im Feldhandbuch](docs/images/robots.webp)

Die vier humanoiden Maschinen und die Sensordrohne sind die einzigen Gegner. Lumo ist ein verbündeter Reparaturroboter. Elektrische Entladungen, Lichtbögen und einknickende Gelenke zeigen, wenn ein System ausfällt. Jonas kann durch Impulse und Überlastungen sterben. Es gibt keine Blutdarstellung, menschlichen Ziele oder grafischen Verletzungen. Das Spiel hat keine offizielle Altersfreigabe.

Über *Zeitlupe* in der Pause oder der Auswertung kannst du die längste direkte Abschaltung des Einsatzes ansehen und selbst durch den Flug spulen.

![Impulskapsel im Flug über Kaldvik](docs/images/replay.webp)

![Funkarchiv mit Maras Porträt und synchronem Text](docs/images/archive.webp)

Im Funkarchiv lassen sich Maras und Jonas’ deutsche Dialoge erneut anhören. Ein Tipp auf eine Zeile springt direkt zu ihr. Suche die fünf Blackboxen, um die persönlichen Aufnahmen zu finden. Die Musik wechselt mit Einsatz, Alarm, Countdown und Heimkehr. Für Musik, Stimmen und Untertitel gibt es getrennte Einstellungen.

## Technik

- [Blood](https://github.com/anomalyco/blood) berechnet die Spielwelt, Aufträge, Treffer, Flugbahnen, Sicht, Patrouillen und Funkereignisse. Das WebAssembly-Modul liegt in `web/engine.wasm`.
- [Bloodshot](https://github.com/anomalyco/bloodshot) erzeugt aus den Blood-Quellen in `models/` die Geometrie, Materialdaten und eine Bank mit 20 Geräuschen.
- `web/view/` rendert die Welt mit WebGL 2 und GLSL. `web/host/` verbindet Eingabe, Spielstände und Audio mit Blood. `web/ui/` enthält die deutsche Oberfläche.
- `npm test` prüft die ausgelieferte Version. Die Tests spielen unter anderem jeden Auftrag mit drei Ausrüstungen durch. `blood test` prüft die Spielregeln direkt im Quellcode.

Schau für die Versionen der Werkzeuge, den Build und die optionalen Browsertests in [docs/build.md](docs/build.md).
