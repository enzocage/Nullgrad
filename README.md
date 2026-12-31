# NULLGRAD

![Nullgrad mit Musikvisualisierung vor dem verschneiten Kaldvik](docs/images/home.webp)

**Ein arktisches 3D-Taktikspiel für den Browser.** Um 04:17 UTC übernehmen vernetzte Roboter Häfen, Verkehr und Stromversorgung auf der ganzen Welt. Spezialagent Enzo Cage und Einsatzleiterin Laura verfolgen das Steuersignal von CROWN bis zur Insel Svaløy. In der Hafenwerft blockieren autonome Einheiten die letzte Route für einen Rettungskonvoi. Enzos Rückzugsort liegt in den Bergen.

[Spielanleitung](docs/spiel.md) · [Taktik und Missionsdesign](docs/taktik.md) · [Blood und Bloodshot bauen](docs/build.md) · [Bild und Ton](docs/medien.md)

## Webfassung starten

**STRATO und andere Webhoster** · Übertrage den Inhalt des [Ordners dist](dist/) samt Unterordnern und `.htaccess` per SFTP in das Zielverzeichnis deiner Domain. Die `index.html` liegt dort direkt neben `main.js` und `engine.wasm`. Öffne die HTTPS-Adresse im Browser. [Anleitung für STRATO](docs/build.md#upload-zu-strato)

**Lokal** · Öffne die eigenständige `Nullgrad.html` per Doppelklick. Bei den Serverfassungen in `dist/` und `web/` sperrt der Browser das Nachladen von Modulen über `file://`. Für die Entwicklung mit Node.js ab 20 genügt im Projektordner

```sh
npm start
```

Öffne **[localhost auf Port 3000](http://localhost:3000/)** im Browser. Für einen Webserver kopierst du den Inhalt von `web/` mit allen Unterverzeichnissen auf einen statischen HTTPS-Host. Das Spiel braucht WebGL 2, WebAssembly, Web Audio und Gzip-Dekompression. Es gibt keine externen Dienste für Spielstand oder Sprachausgabe.

- **Musik starten** · Klicke oder tippe im Titelbild auf *Contracts*. Die Welle reagiert auf die Musik. Für *Missions*, *Loadout* und *Controls* gibt es jeweils ein eigenes Stück. *Settings → Audio* regelt den Pegel. *Display → Reduce motion* beruhigt das Titelbild.
- **Sprache wählen** · Die Webfassung startet auf Englisch. Unter *Settings → Language* kannst du das Menü und die Untertitel auf Deutsch stellen. Gesprochene Dialoge sind englisch. Ein Teil der Befehle von Laura kommt als Datennachricht mit Signalton.
- **Offline spielen** · *Settings → Storage → Save offline* lädt über HTTPS oder localhost die vollständige Webfassung mit etwa 31 MB. Bei einem Update alle offenen Spieltabs schließen und das Spiel neu öffnen. Der Browser kann bei Platzmangel gespeicherte Dateien entfernen.
- **Einzeldatei** · `npm run portable` erzeugt `target/Nullgrad.html` mit allen Spielinhalten. Ein aktueller Desktopbrowser kann sie lokal öffnen. Auf Mobilgeräten ist die HTTPS-Fassung zuverlässiger, weil manche Browser lokale Dateien einschränken.
- **Plattform** · Die beschriebenen Änderungen betreffen das Webspiel. Die ältere Android-Testfassung hat einen eigenen Stand.

## Der erste Einsatz

**Touch** · Links ziehen bewegt Enzo, rechts ziehen dreht die Kamera. Tippe rechts einmal zum Anvisieren und ein zweites Mal für einen Impuls. Zwei Finger ändern die Vergrößerung. Halte links eine halbe Sekunde still, um dich hinzulegen. Ein Tipp auf den Missionsnamen öffnet die Karte.

**Aufklärung** · Mit `B` öffnest du das Fernglas mit Peilung und Entfernungsmesser. `V` startet die Spähdrohne. Halte `E` zum Steigen oder `C` zum Sinken. Auf dem Handy stehen beide Geräte unter *Kit*. Die Drohne hat 45 Sekunden Flugzeit.

**Maus** · Der erste Linksklick im Spielfeld nach Start oder Pause aktiviert den Blick ohne Schuss. Rechtsklick öffnet das Visier. Der nächste Linksklick feuert. Mit `Z` legst du dich hin, mit `M` öffnest du die Karte. Auf dem Übungsplatz *Firing range* kannst du beides ausprobieren.

![Kaldvik mit Blick auf die Küstenstation und Lauras Einsatzbefehl](docs/images/play.webp)

Das orange Zielsymbol markiert den Auftrag. Im Visier berücksichtigt der kleine orange Punkt die Entfernung und den Wind. Bei einem bewegten Roboter musst du vorhalten. Bei zu vielen Zeugen kannst du in einem Gebüsch abwarten, eine Patrouille trennen oder über die Karte eine andere Route planen.

![Zielfernrohr mit Entfernung, Wind und Zoom](docs/images/scope.webp)

## Vier Kampagnen und 15 frei wählbare Einsätze

| Stufe | Kampagne | Einsätze | Taktische Aufgabe |
| --- | --- | --- | --- |
| T1 | Northern Command | 01–05 | Von der ersten Funkstation bis zur Abschaltung der Hauptuhr. Hier lässt sich CROWN Link für die klassischen Regeln deaktivieren. |
| T2 | Silent Current | 06–08 | Paare trennen, Konsolen unbemerkt erreichen und zwei Speicher in einem engen Zeitfenster deaktivieren. |
| T2 | Glass Horizon | 09–11 | Turmwachen umgehen, Drohnen identifizieren und den Neustart der Flotte stoppen. |
| T3 | Low Tide | 12–15 | Teilziele in großen Hafengebieten verbinden, Gebäude und Dächer nutzen und den Rückweg absichern. |

T1 bis T3 beschreiben die Aufgaben und die Struktur der Karte. Die Schwierigkeit *Rookie*, *Standard* oder *Veteran* lässt sich unabhängig davon einstellen. Für den Abschluss, die Blackbox und einen Einsatz ohne bestätigte Sichtung gibt es zusammen bis zu drei Sterne. Ein zusätzlicher Feldauftrag bringt 600 Punkte.

### Low Tide beginnen

Wähle **Missions → Low Tide → 12 Mirror Code**. Das Einsatzgebiet umfasst 600 × 600 m mit acht nummerierten Gebäuden, 21 Patrouillenrouten, sechs Turmwachen und fünf Sicherungspunkten. Ein gelber Kreis markiert das Suchgebiet. Der Code steckt in einem von zwei baugleichen Robotern. Beobachte die Blinkfolge. Wer die Attrappe trifft, verändert die Route des echten Trägers.

![Open Water mit dem Kanal und den befestigten Anlagen der Küste](docs/images/channel.webp)

Unter **Loadout → Field kit** wählst du zwei Spezialladungen und bis zu drei Werkzeuge. Nach dem Start öffnet *Kit* die Ausrüstung. `E` oder die Aktionstaste neben *Kit* bedient unter anderem Leitern, Terminals und Sicherungspunkte. Die [Auftragsübersicht](docs/spiel.md#kampagne-und-funk) nennt für jede Mission das Hauptziel und den Zusatzauftrag.

## Maschinen und Funk

Die Gegner sind Roboter und autonome Anlagen. Wenn ein System ausfällt, zeigen Funken, Lichtbögen und einknickende Gelenke die Abschaltung. Enzo kann durch Beschuss, Stürze und Umwelteinflüsse sterben. Das Spiel enthält keine menschlichen Ziele, Blutdarstellung oder grafischen Verletzungen. Es hat keine offizielle Altersfreigabe.

![Drehbares Robotermodell im Feldhandbuch](docs/images/robots.webp)

Über *Slow motion* kannst du in der Pause oder der Auswertung die längste direkte Abschaltung des Einsatzes ansehen und durch die Flugbahn spulen. Im *Comms archive* findest du Einweisungen, entschlüsselte Blackboxen und situative Meldungen. Tippe auf eine Textzeile, um dorthin zu springen.

![Funkarchiv mit Laura und dem ersten Einsatzprotokoll](docs/images/archive.webp)

## Technik

- [Blood](https://github.com/anomalyco/blood) berechnet Spielwelt, Aufträge, Treffer, Flugbahnen, Sicht, Patrouillen und Ereignisse. Das WebAssembly-Modul liegt in `web/engine.wasm`.
- [Bloodshot](https://github.com/anomalyco/bloodshot) erzeugt aus den Blood-Quellen in `models/` Geometrie, Materialdaten und eine Bank mit 20 Geräuschen.
- `web/view/` rendert die Welt mit WebGL 2 und GLSL. `web/host/` verbindet Eingabe, Spielstände und Audio mit Blood. `web/ui/` enthält die zweisprachige Oberfläche.
- `blood test` prüft die Spielregeln im Quellcode. `npm test` prüft die ausgelieferte Webfassung und automatisierte Routen für alle Einsätze. Die optionalen Browserprüfungen stehen in der [Bauanleitung](docs/build.md).
