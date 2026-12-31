# Bild und Ton

[Zurück zur Übersicht](../README.md)

## Spielfiguren und Umgebung

Die 3D-Bibliothek entsteht aus den Blood-Quellen unter `models/`. Der Generator verwendet die Mesh-, Transformations-, Rausch- und Audiofunktionen von [Bloodshot](https://github.com/anomalyco/bloodshot). Die mobilen Daten enthalten indizierte Dreiecke, normalisierte 16-Bit-Positionen, Normalen, Oberflächenfarben und Materialkennungen. Das Höhenfeld wird zur Laufzeit aus derselben Blood-Funktion erstellt, die Bewegung und Flugbahnen prüfen.

K-Serie, Lumo, Impulsgeräte, Stationen und Landschaft sind für Nullgrad entworfen. Die sechs Ansichten der Einsatzgebiete stammen aus dem Spielrenderer. Die beiden statischen Illustrationen für das Hauptmenü und Maras Funkarchiv wurden mit OpenAI-Bildgenerierung erstellt. Im Einsatz und im Epilog berechnet WebGL die Perspektive und die Bewegungen aus der 3D-Geometrie. Das Haus, die Tassen und die Lampen stammen aus `models/cottage.blood`. Die Laternen antworten im Rhythmus des Erkennungszeichens.

Jedes Einsatzgebiet hat eine eigene Silhouette. In Kaldvik steht der Leuchtturm vor dem Dorf, in Varg überspannt die Hängebrücke die Ausfahrt. Hinter den Antennen des Observatoriums bricht ein Gletscher ins Meer ab. Am Pass laufen zwei Gondeln vor dem Nordlicht. Die Lichter an der Staumauer von Eira reagieren auf den Neustart des Netzes. Geometrie und Platzierung liegen in `models/fjord.blood` und `engine/coast.blood`.

![Pass Helle und die Seilbahn unter dem Nordlicht](../web/assets/scenes/4.webp)

Das WebAssembly-Modul hält Start, Beschleunigung, Dauer und Kontaktpunkt einer Impulskapsel fest. Für die Zeitlupe speichert `web/view/flight.js` zusätzlich die Bewegungen der Maschinen während des Flugs. Der Renderer berechnet daraus eine eigene Kamerafahrt, einschließlich Drehung des Kapselmodells, Lichtbögen und Abschaltbewegung. Die Aufnahme bleibt im Arbeitsspeicher. Es wird kein Bildschirmvideo aufgezeichnet.

## Aufnahmen und Musik

Die deutschen Stimmen von Mara und Jonas sind zwei fiktive, synthetisch erzeugte Rollen. Die Rollenprofile verbleiben in der privaten Sound-Bibliothek. Die 30 fertigen Aufnahmen im Spiel enthalten 62 gesprochene Einsätze und drei untertitelte Signale. `web/host/dialogue.js` ordnet jeder Zeile Sprecher, Anfang und Ende zu.

Die Instrumentalmusik wurde eigens mit Sound erzeugt. Unter `web/assets/audio/music/` liegen die Titelmusik, fünf Einsatzstücke, Verfolgung, Countdown und Heimkehr. Dazu kommt `theme.mp3` für das Training. Das Spiel überblendet die Stücke und senkt die Musik bei Funkverkehr ab. Das persönliche Erkennungszeichen der beiden Figuren, zwei kurze und ein langer Ton, ist Teil der mit Bloodshot synthetisierten Geräuschbank.

| Datei oder Ordner | Inhalt |
| --- | --- |
| `web/assets/audio/radio/` | Gespräche, Blackbox-Funde und situationsabhängige Meldungen |
| `web/assets/audio/foley.mp3` | 20 in Bloodshot erzeugte Geräusche in festen Zeitfenstern |
| `web/assets/audio/*.mp3` | Zusätzliches Sound-Design von Sound für Impulse, Schritte, Mechanik, elektrische Entladungen, Wind, Hafen und Rotoren |
| `tools/reels.mjs` und `tools/mix.mjs` | Dialogschnitt, Funkrauschen, Pegel und Zeitmarken |
| `tools/score.mjs` und `tools/encode-field.sh` | Lautstärke, Übergänge, Loops und Kompression |
| `tools/radioplay.mjs` und `tools/captions.mjs` | Eine gesonderte Stereo-Hörfassung mit synchronen SRT-Untertiteln |

Die Einzelspuren und privaten Rohaufnahmen der Produktion gehören nicht zum Spielpaket. Die Laufzeit und der reguläre Build verwenden die fertigen Audiodateien. Der redaktionelle Neuschnitt der Stimmen mit `tools/mix.mjs` benötigt die Originaltakes. `tools/intonation.py` dokumentiert eine zusätzliche Studiobearbeitung mit Praat/Parselmouth 0.4.7.

Mit `node tools/radioplay.mjs --export` und FFmpeg kannst du eine Hörfassung unter `target/post/` montieren. Ohne lokale WAV-Master greift der Schnitt auf die komprimierten Aufnahmen im Spiel zurück. Die Klangqualität kann sich durch erneutes Kodieren geringfügig unterscheiden.

## Audiopaket

`npm run audio` legt `target/Nullgrad-Audio.zip` mit allen gesprochenen Szenen, deutschen SRT-Dateien, Musik und Geräuschen an. Das Dialogbuch enthält die Zeitmarken jeder Aufnahme. Die drei M3U8-Listen verwenden relative Dateinamen. Du kannst sie nach dem Entpacken in einem Audioplayer öffnen. Die zwanzig Kurzgeräusche stammen aus der gemeinsamen Geräuschbank. Der Export benötigt FFmpeg, zip und unzip. Mit lokal vorhandenen, fertig geschnittenen WAV-Mastern, der originalen Geräuschbank und FFprobe fügt `npm run audio -- --masters` zusätzlich die Funkdialoge vor der MP3-Kompression hinzu.

## Trailer

Der 56 Sekunden lange Kurzfilm zeigt die tatsächlichen 3D-Modelle, Optik und Abschaltanimationen. Für den Flug der Impulskapsel zeichnet das Werkzeug den Treffer des Testspielers auf. Die Abfahrt in Varg und die Rückkehr der Beleuchtung in Eira werden durch reguläre Spieleingaben ausgelöst. Die Außenansichten verwenden eigene Kamerafahrten.

Starte den Entwicklungsserver mit `npm start`. Für die Aufnahme brauchst du [Playwright und einen Browser](build.md), FFmpeg mit libx264 und FFprobe. Führe in einem zweiten Terminal die folgenden Befehle im Projektordner aus.

```sh
node tools/teaser-score.mjs
node tools/teaser.mjs --proof
node tools/teaser.mjs
node tools/teaser-encode.mjs
```

Der Probelauf legt zwei Bilder pro Einstellung unter `target/qa/` ab. Der Hauptlauf schreibt 1.344 Bilder mit 1280 × 720 Pixeln unter `target/cut/`. Er setzt einen unterbrochenen Export fort. Nutze `--replace`, um vorhandene Bilder zu ersetzen. Die MP4-Datei in `target/post/` enthält die deutsche Tonspur und zuschaltbare Untertitel.

## Hinweise zu Drittsoftware

- Blood und Bloodshot, Copyright 2026 Anomaly, [MIT-Lizenz](../web/assets/ANOMALY.LICENSE).
- Barlow und Barlow Condensed, [Barlow-Lizenz](../web/assets/fonts/barlow.LICENSE) und [Barlow-Condensed-Lizenz](../web/assets/fonts/barlow-condensed.LICENSE).
- IBM Plex Mono, [OFL-Lizenz](../web/assets/fonts/ibm-plex-mono.LICENSE).

Die Lizenzen der eingebundenen Komponenten beziehen sich jeweils auf diese Komponenten.
