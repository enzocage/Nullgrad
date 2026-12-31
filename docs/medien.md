# Bild und Ton

[Zurück zur Übersicht](../README.md)

## Spielfiguren und Umgebung

Die 3D-Bibliothek entsteht aus den Blood-Quellen unter `models/`. Der Generator verwendet die Mesh-, Transformations-, Rausch- und Audiofunktionen von [Bloodshot](https://github.com/anomalyco/bloodshot). Die mobilen Daten enthalten indizierte Dreiecke, normalisierte 16-Bit-Positionen, Normalen, Oberflächenfarben und Materialkennungen. Das Höhenfeld wird zur Laufzeit aus derselben Blood-Funktion erstellt, die Bewegung und Flugbahnen prüfen.

Die Roboter der K-Serie, Lumo, Impulsgeräte, Stationen und Landschaft sind für Nullgrad entworfen. Die 16 Bilder zu Übungsplatz und Einsätzen stammen aus dem Spielrenderer. Die beiden Illustrationen für das Hauptmenü und Lauras Funkarchiv wurden mit OpenAI-Bildgenerierung erstellt. Im Einsatz und beim Abschluss der ersten Kampagne berechnet WebGL die Perspektive und die Bewegungen aus der 3D-Geometrie. Enzos geheimes Versteck in den Bergen stammt aus `models/cottage.blood`.

Jedes Einsatzgebiet hat eine eigene Silhouette. In Kaldvik steht der Leuchtturm vor dem Dorf, in Varg überspannt die Hängebrücke die Ausfahrt. Hinter den Antennen des Observatoriums bricht ein Gletscher ins Meer ab. Am Pass laufen zwei Gondeln vor dem Nordlicht. Die Lichter an der Staumauer von Eira reagieren auf den Neustart des Netzes. Geometrie und Platzierung liegen in `models/fjord.blood` und `engine/coast.blood`.

Für *Low Tide* erzeugen `models/expeditions.blood` und `engine/low_tide.blood` acht nummerierte Hallen pro Gebiet mit zugänglichen Räumen, Dachaufbauten und Leitern. `models/horizon.blood` vereinfacht die Geometrie in der Ferne. Die vier verschneiten Tannen in `models/winter.blood` haben je nach Art 264 bis 344 Dreiecke aus der Nähe und 52 bis 92 in der weitesten Stufe. Unter *Settings → Display → Winter trees* kannst du eine einzelne Art oder den Mischwald wählen.

![Vier verschneite Tannenarten in der Spielwelt](images/winter.webp)

![Pass Helle und die Seilbahn unter dem Nordlicht](../web/assets/scenes/4.webp)

Das WebAssembly-Modul hält Start, Beschleunigung, Dauer und Kontaktpunkt einer Impulskapsel fest. Für die Zeitlupe speichert `web/view/flight.js` zusätzlich die Bewegungen der Maschinen während des Flugs. Der Renderer berechnet daraus eine eigene Kamerafahrt, einschließlich Drehung des Kapselmodells, Lichtbögen und Abschaltbewegung. Die Aufnahme bleibt im Arbeitsspeicher. Es wird kein Bildschirmvideo aufgezeichnet.

## Fernglas und Drohnen

Das Fernglas legt eine Doppelmaske mit umlaufenden Fassungen über die Szene. Die Peilung und die Entfernung folgen dem Strahl des Entfernungsmessers. Die D1-Drohne in `models/devices.blood` hat eigene Rotoren und einen beweglichen Sensorkopf. In der Ferne verwendet sie ein vereinfachtes Modell. Beim Heranzoomen wechselt der Renderer zur detaillierten Geometrie.

![D1 mit vier geschützten Rotoren und schwenkbarer Kamera im Maschinenkatalog](images/d1.webp)

Die Übertragung von Drohnen und Überwachungskameras verwendet einen zusätzlichen WebGL-Durchgang. Die Signalstärke beeinflusst Bildfehler und kurze Tonstörungen. Das HUD bleibt scharf. Bei *Reduce motion* entfallen Bildversatz und Kamerarollen. Die Drehzahl der eigenen Drohne folgt dem Flugzustand. Für die nächstgelegene hörbare Maschine berechnet das Spiel Lautstärke und Stereoposition sowie die Tonhöhenänderung beim Vorbeiflug.

## Animiertes Titelbild

`web/ui/title.js` zeichnet drei Tiefenebenen Schnee und eine Frequenzkurve. Die Bewegung der Kurve kommt aus den Audiodaten des laufenden Stücks. Eine zweite, kleinere Anzeige sitzt direkt in der Wiedergabetaste. Licht am Sendemast, der Schnitt durch den Schriftzug und die Pfeile der Starttaste bewegen sich in unterschiedlichen Abständen. Bei *Reduce motion* bleiben die Flächen ruhig. Mit dem Wechsel ins Spiel wird der Effekt gestoppt.

## Musik in den Menüs

Die vier bereitgestellten Stereoaufnahmen sind in der Webfassung mit ihren ursprünglichen MP3-Audiodaten enthalten. Eingebettete Bilder und beschreibende Metadaten entfallen. Der Pegelabgleich und die Übergänge passieren bei der Wiedergabe. Die Dateien werden erst bei Bedarf dekodiert.

| Ansicht | Bereitgestellte Aufnahme | Datei im Ordner `web/assets/audio/music/` |
| --- | --- | --- |
| Hauptmenü | Contracts.mp3 | `contracts.mp3` |
| Loadout und Field kit | Frigid Scope.mp3 | `frigid-scope.mp3` |
| Missions | Frigid Scope (1).mp3 | `frigid-scope-1.mp3` |
| Controls | Frigid Scope (2).mp3 | `frigid-scope-2.mp3` |

`web/host/menu.js` ordnet die Aufnahmen zu. `web/host/audio.js` blendet sie beim Wechsel über und merkt sich die Abspielpositionen für die Sitzung. Der Browser gibt den Ton nach einer Eingabe frei. Der erste Klick auf die Wiedergabetaste im Titelbild startet *Contracts*. Öffnest du die Steuerung aus der Einsatzpause, bleibt die Mission pausiert und die Menümusik aus.

## Einsatzmusik und Funk

Die Musik für Einsätze, Alarm, Countdown, Übungsplatz und Heimkehr wurde mit Sound erzeugt. Die ersten fünf Einsätze haben Einzelstücke. *Silent Current*, *Glass Horizon* und *Low Tide* verwenden je ein Kampagnenthema. Das Spiel reagiert auf die aktuelle Lage und senkt den Musikpegel während des Funkverkehrs ab.

Die fiktiven englischen Stimmen von Enzo Cage und Laura wurden synthetisch erzeugt. Die 72 Funksequenzen enthalten 37 gesprochene Zeilen von Enzo, sieben von Laura, 70 schriftliche Befehle von Laura mit einem Übertragungston und drei Signale. Schriftliche Befehle sind mit *Data* gekennzeichnet und auch ohne Untertitel lesbar. Die englische und die deutsche Textfassung teilen sich die Zeitmarken.

| Datei oder Ordner | Inhalt |
| --- | --- |
| `web/assets/audio/radio/` | Gespräche, Blackboxen und Meldungen |
| `web/host/story.js` und `web/host/dialogue.js` | Ereignisse, Prioritäten, Zeitmarken, Sprecher und Übersetzungen |
| `web/assets/audio/foley.mp3` | 20 in Bloodshot erzeugte Geräusche in festen Zeitfenstern |
| `web/assets/audio/*.mp3` | Weitere Geräusche für Impulse, Schritte, Mechanik, elektrische Entladungen, Wind, Hafen und Rotoren |
| `web/assets/audio/link.mp3` und `tools/encode-air.sh` | Vier mit Sound erzeugte und geschnittene Start- und Funkgeräusche. `fan.mp3` liefert den Rotor. |
| `tools/reels.mjs` und `tools/mix.mjs` | Dialogschnitt, Funkrauschen, Pegel und Zeitmarken |
| `tools/score.mjs` und `tools/encode-field.sh` | Lautstärke, Übergänge, Loops und Kompression |

Für die Webfassung und den regulären Build genügen die fertigen Dateien im Repository. Die privaten Aufnahmen und Stimmprofile sind für das Spiel entbehrlich. Ein Neuschnitt mit `tools/mix.mjs` setzt die Originalaufnahmen voraus.

## Hinweise zu Drittsoftware

- Blood und Bloodshot, Copyright 2026 Anomaly, [MIT-Lizenz](../web/assets/ANOMALY.LICENSE).
- Barlow und Barlow Condensed, [Barlow-Lizenz](../web/assets/fonts/barlow.LICENSE) und [Barlow-Condensed-Lizenz](../web/assets/fonts/barlow-condensed.LICENSE).
- IBM Plex Mono, [OFL-Lizenz](../web/assets/fonts/ibm-plex-mono.LICENSE).

Die Lizenzen der eingebundenen Komponenten beziehen sich jeweils auf diese Komponenten.
