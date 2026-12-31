# Bauen und prüfen

[Zurück zur Übersicht](../README.md)

## Spiel starten

`npm start` stellt ausschließlich den Inhalt von `web/` auf Port 3000 bereit. Der Entwicklungsserver bindet alle Netzwerkschnittstellen. Mit `PORT=8080 npm start` wählst du einen anderen Port. Für den Betrieb genügt Node.js ab 20. Die fertigen Webdateien benötigen weder den Compiler noch einen Buildschritt.

Alle Pfade funktionieren relativ zur Startseite, auch unter einem Unterverzeichnis. Der Server muss `.js` als JavaScript, `.wasm` als `application/wasm` und `.webmanifest` als `application/manifest+json` ausliefern. Die beiden `.gz`-Dateien im Modellordner sind bereits komprimiert. Der Lader erkennt auch Dateien, die der Browser anhand eines Content-Encoding-Headers schon entpackt hat.

## Upload zu STRATO

Das Repository [enzocage/Nullgrad](https://github.com/enzocage/Nullgrad) enthält unter [dist](../dist/) den vollständigen Stand für statisches Webhosting. Auf dem Server sind weder Node.js noch ein Build erforderlich.

1. Wähle im STRATO-Kundenbereich das Zielverzeichnis der Domain. Für eine vorhandene Website empfiehlt sich ein eigener leerer Unterordner wie `nullgrad/`. So bleiben deren Startseite und Weiterleitungen erhalten.
2. Öffne mit einem [SFTP-Client](https://www.strato.de/faq/hosting/dateien-per-sftp-hochladen-welche-einstellungen-sind-noetig/) das gewählte Ziel. Übertrage den **Inhalt** von `dist/` vollständig und mit unveränderten Dateinamen. In der Upload-ZIP liegt die Startseite direkt oben. Entpacke sie vor der Übertragung. Aktiviere bei Bedarf die Anzeige versteckter Dateien für `.htaccess`. Verwende für die Übertragung den Binärmodus.
3. Rufe die Domain per HTTPS auf, etwa `https://example.org/nullgrad/` bei einem Unterordner. Die Adresszeile muss das Verzeichnis mit der `index.html` treffen. Starte eine Mission und prüfe Musik, Funk und 3D-Darstellung.
4. Übertrage bei Updates zuerst die Unterordner und Spieldaten, danach die Startdateien und zum Schluss `sw.js`. Schließe bei einer früheren Offline-Installation alle Spieltabs und öffne das Spiel erneut.

Die optionale `.htaccess` enthält Typzuordnungen und Cache-Hinweise. Sichere eine vorhandene Serverkonfiguration, bevor du diese Angaben übernimmst. Meldet der Server HTTP 500 wegen gesperrter Direktiven, teste im eigenen Spielverzeichnis ohne die mitgelieferte `.htaccess`. Für JavaScript-Module muss der Server einen JavaScript-Medientyp liefern. Wenn eine bestehende Website unbekannte Pfade auf ihre eigene Startseite umleitet, prüfe, ob etwa `main.js` tatsächlich JavaScript liefert. [STRATO-Hilfe zur Startdatei](https://www.strato.de/faq/domains/warum-erhalte-ich-bei-der-eingabe-meines-domainnamens-eine-fehlermeldung-oder-die-strato-defaultseite/)

**Erneut erstellen** · `npm run dist` aktualisiert die Offline-Liste, kopiert die Spieldateien und ergänzt `tools/strato.htaccess`. `node tools/dist.mjs --check` prüft die Kopie byteweise. Unbekannte Dateien führen zu einem Hinweis, damit sie vor dem Upload geprüft werden. Keine Zugangsdaten ins Spielverzeichnis legen.

## Portable Version

`npm run portable` fasst das Spiel unter `target/Nullgrad.html` in einer einzelnen Datei zusammen. Öffne sie mit einem aktuellen Desktopbrowser mit WebGL 2 und Unterstützung für Import Maps. Die Datei enthält die Daten aus `web/`, die Schriften, deren Lizenztexte und die Hinweise zu Blood und Bloodshot. Ein lokaler Server ist für diese Ausgabe entbehrlich. Der Spielstand ist an den Browser und den jeweiligen Speicherort gebunden. Bei deaktiviertem Dateispeicher funktioniert er für die aktuelle Sitzung.

`node tools/portable-test.mjs` startet die lokale Datei und prüft das Spiel mit gesperrten Netzwerkanfragen. Falls der verwaltete Testbrowser lokale Dateien grundsätzlich blockiert, testet `node tools/portable-test.mjs --memory` das vollständige Dokument im Speicher. `WEBKIT` wählt alternativ eine WebKit-Installation. Die Playwright-Voraussetzungen stehen unten bei den Browsertests.

## Blood und Bloodshot

Die Referenzumgebung ist Linux x86-64 mit Node.js 24, Clang und LLD 19, Git, curl und FFmpeg mit libmp3lame. Der Build braucht den Blood-Compiler 0.0.23 und den zu Bloodshot gehörenden [Paketstand](https://github.com/anomalyco/blood/tree/f3fc22cb0beab5bef698feaf274a7d472deb61af/pkg). Im folgenden Beispiel liegen beide Repositories nebeneinander. Starte im Nullgrad-Verzeichnis.

```sh
git clone https://github.com/anomalyco/bloodshot.git ../bloodshot
git -C ../bloodshot checkout --detach a252171c624867c5071230551127cd12f63331c1
../bloodshot/scripts/install-toolchain.sh

export BLOODSHOT_DIR="$(cd ../bloodshot && pwd)"
export TOOLCHAIN="$BLOODSHOT_DIR/.toolchain/blood-0.0.23-f3fc22cb0"
export PATH="$TOOLCHAIN/bin:$PATH"
export BLOOD_STD_STORE="$TOOLCHAIN/bin/std-store"
export BLOOD_CC="$(command -v clang-19)"
export BLOOD_WASM_LD="$(command -v wasm-ld-19)"

blood check
blood test
npm run assets
npm run build
npm run dist
npm test
```

Bei unversionierten Programmnamen entsprechend `clang` und `wasm-ld` einsetzen. Bloodshots Installationsskript prüft die offiziellen Compiler- und Paketarchive anhand der hinterlegten Prüfsummen.

- `npm run assets` kompiliert `bloodshot.arctic.main` aus [Bloodshot](https://github.com/anomalyco/bloodshot/tree/a252171c624867c5071230551127cd12f63331c1) und `models/*.blood`. `tools/studio.mjs` legt eine isolierte Kopie der Blood-Quellen unter `target/studio/` an. Nur in dieser Kopie ersetzt es die Beispiel- und Kommandozeilenmodule durch den Generator und lässt die nativen Film-Backends aus. Das Original bleibt unverändert.
- `npm run build` übersetzt `engine/` zu `wasm32-unknown-unknown`. Anschließend generiert `tools/layout.mjs` aus den 32-Bit-Datenstrukturen der Simulation die schreibgeschützten Sichten für JavaScript. Der Lader prüft die Strukturgröße beim Start.
- `npm run cache` und `npm run dist` aktualisieren das versionierte Offline-Verzeichnis `web/sw.js` und den Upload-Ordner `dist/`. Beide Builds erledigen dies am Ende. Nach direkten Änderungen unter `web/` und vor dem Paketieren erneut ausführen. Alte Tabs können bis zum Schließen noch den vorherigen Stand halten.
- `npm test` verwendet das ausgelieferte WebAssembly-Modul. Die Routen in `tests/pilot.mjs` und `tests/expedition.mjs` leiten normale Steuerbefehle an das Spiel weiter. Die ersten fünf Missionen und der Übungsplatz werden mit drei verschiedenen Kombinationen aus Waffe und Schwierigkeitsstufe durchgespielt. Weitere Routen prüfen die Einsätze 06–11 und alle vier T3-Gebiete bis zur Abholung. Weitere Tests prüfen Fehlschläge, Dateiformate, Gesten, Speicher und Wiedergabe.

### Was wo berechnet wird

| Bereich | Quelle |
| --- | --- |
| Gelände, Objekte und Missionen | `engine/island.blood`, `engine/coast.blood`, `engine/sectors.blood`, `engine/installations.blood` |
| Wegpunkte, begehbare Routen und nächste Kurve | `engine/navigation.blood` |
| Flugbahn, Kollisionsprüfung, Systeme und Abschaltung | `engine/armory.blood`, `engine/combat.blood`, `engine/collision.blood` |
| Sicht, Schall, Verfolgung und Gegenfeuer | `engine/patrol.blood`, `engine/network.blood`, `engine/formations.blood` |
| Ausrüstung, Munition und Aufklärung | `engine/gear.blood`, `engine/payloads.blood`, `engine/optical.blood`, `engine/aviation.blood` |
| Hafen, Dächer, Sicherung und Verstärkung | `engine/low_tide.blood`, `engine/vertical.blood`, `engine/dispatch.blood`, `engine/response.blood` |
| Funk und Zustände | `engine/story.blood`, `engine/types.blood`, `engine/bridge.blood` |
| Geometrie, Material und Geräuschbank | `models/` |
| Beleuchtung, Wetter, Schatten und Instanzen | `web/view/` und `web/view/glsl/` |
| Spielstand, Touch, Ton und Untertitel | `web/host/` |
| Menüs, Karte, Anzeigen | `web/ui/` |

## Android

`npm run android` baut eine lokal signierte APK unter `target/android/Nullgrad.apk`. Die Anwendung enthält das vollständige Webspiel. Sie lädt ausschließlich eingebettete Dateien über eine appinterne HTTPS-Adresse, ohne externen Server oder JavaScript-Brücke. Erforderlich sind Android ab API 26, eine aktuelle Version von Android System WebView und WebGL 2. Die Mindestversion des Betriebssystems allein garantiert diese Browserfunktionen nicht.

Für den Build werden unter Linux x86-64 zusätzlich Bash, JDK 21, Python 3, OpenSSL, unzip und sha256sum benötigt. `android/build.sh` bezieht beim ersten Durchlauf die mit SHA-256 festgelegten AAPT2-, R8/D8- und apksig-Archive aus Google Maven sowie die öffentliche Android-15-API aus AOSP. Der Build prüft die beiden APK-Signaturen, die 4-Byte-Ausrichtung und den Inhalt jeder eingebetteten Spieldatei. Das Manifest enthält nur die Berechtigung für Vibration.

Der erste Build legt ein lokales Testzertifikat samt privatem Schlüssel und Kennwort in `target/android/` an. Halte diese Dateien privat. Für Updates derselben Installation muss der Schlüssel gleich bleiben. Ein anderer Schlüssel erfordert eine getrennte Installation oder das Entfernen der alten Testversion, wobei lokale Spielstände verloren gehen können. Für eine Veröffentlichung brauchst du einen eigenen, langfristig gesicherten Release-Schlüssel.

## Optionale Browsertests

Die Testwerkzeuge verwenden Playwright mit Chromium und optional WebKit. Der normale Build importiert diese Abhängigkeit nicht. `CHROME` kann den Pfad zur Chromium-Datei setzen. `QA_HOST` ist die komplette Startadresse inklusive abschließendem Schrägstrich, standardmäßig `http://127.0.0.1:3000/`. Starte zunächst `npm start` in einem zweiten Terminal.

```sh
npm install --no-save --no-package-lock playwright
node tools/audit.mjs 1366x768 844x390 390x844 568x320 320x568 allrobots
node tools/maps.mjs
node tools/browser.mjs
node tools/campaign.mjs 844x390 motion finish reserve
node tools/title-test.mjs 1366x768 844x390 390x844
node tools/title-test.mjs 844x390 320x568 controls
node tools/mouse.mjs
node tools/sights.mjs 320x568 844x390
node tools/aircheck.mjs 844x390 320x568 detail cameras
node tools/tidecheck.mjs 844x390 320x568 eco
node tools/tidecheck.mjs 844x390 320x568 eco finale
node tools/flight.mjs 1:0.5:3.14:3.75
node tools/frames.mjs 0 8
npx playwright install webkit
node tools/webkit.mjs
node tools/endings.mjs 844x390 390x844
node tools/endings.mjs 568x320 motion finish
node tools/fieldcheck.mjs 844x390 390x844 1280x720
node tools/apk-test.mjs
```

- `audit.mjs` prüft die sichtbaren Bedienelemente und legt Screenshots unter `target/qa/` ab.
- `title-test.mjs` prüft Musikwechsel, Pausieren, Fortsetzen und die Reaktion des Frequenzbilds auf tatsächliche Audiodaten. `controls` prüft gezielt die beiden Steuerungsansichten und die Rückkehr aus den Einstellungen. `cancel` simuliert einen abgebrochenen ersten Tipp. `layouts` prüft alle 15 Namen mit gespeicherter Einsatzzeit in beiden Menüsprachen.
- `mouse.mjs` prüft, dass beim Aktivieren der Maus kein Schuss ausgelöst wird.
- `tidecheck.mjs` prüft die T3-Oberfläche, den Kartenzoom und die Wiederaufnahme des Einsatzes in Mission 12 oder mit `finale` in 15.
- `aircheck.mjs` prüft den Flug mit Touch und Tasten, Kamerazoom, Höhenregelung, Ton, Pausen und die Fernglasmaske. Mit `detail` fliegt die Drohne hinter die Geländekante und prüft das schwächere Signal. Mit `cameras` lädt der Test einen regulär erspielten Stand am Wartungspult und schwenkt zwei übernommene Kameras.
- `sights.mjs` prüft Entfernung, Wind, Visier und Zweibein bei laufenden Funksprüchen auf Englisch und Deutsch.
- `maps.mjs` prüft auf zwölf Bildschirmgrößen, ob die Karte, die Legende und die Tasten in der Pause genug Platz haben.
- `browser.mjs` lädt das Offline-Paket, schaltet die Netzwerkverbindung im Testbrowser ab, dekodiert die MP3-Dateien und öffnet einen Einsatz.
- `frames.mjs` vergleicht bei gleicher Auflösung Zeiten für Tageslicht, Visier, Nacht und Heimkehr. Die Argumente bestimmen Grafikstufe (0 bis 2) und Zahl der Messungen. `W` und `H` wählen die Bildgröße. Das Zurücklesen eines Pixels wartet auf die GPU. Die Messzeiten beschreiben nur die Testumgebung.
- `webkit.mjs` prüft mit WebKit die mobile Darstellung, das Dekodieren der Stimme, Visier, Schuss und Pause. `WEBKIT` setzt bei Bedarf den Browserpfad. Unter Linux läuft die WPE-Portierung. Für die Abnahme auf iOS ist ein echtes Gerät erforderlich.
- `campaign.mjs` leitet Steuereingaben aus den Testläufen durch die komplette Anwendung. Es prüft fünf Siegbildschirme, Zeitlupe und Ton und lädt den Spielstand neu. `reserve` erweitert den Durchlauf auf alle elf Einsätze der ersten drei Kampagnen. `motion` startet mit bewegter Kamera und `finish` spielt den Epilog bis zum Ende.
- `flight.mjs` rendert eine Aufnahme aus einem Testlauf. Auf die Auftragsnummer folgen Zeitpunkte in Sekunden, jeweils durch Doppelpunkt getrennt. `W`, `H`, `LEVEL` und `PREFIX` bestimmen Breite, Höhe, Grafikstufe und Dateinamen.
- `fieldcheck.mjs` löst echte Zeigerereignisse, Multitouch oder Tastatureingaben im Testbrowser aus. `eco` wählt die niedrigste Grafikstufe. `short` lässt den zweiten Teil aus. `restore` lädt die Seite in der Pause neu und prüft, ob Fortsetzen, Funk und Wegpunkt erhalten bleiben.
- `endings.mjs` erzeugt einen lokalen Testspielstand durch fünf erfolgreiche Einsätze. Es prüft die Abschlussseiten und die Wiedergabe der Heimkehr im Funkarchiv. `motion finish` spielt die bewegte Szene bis zum Ende.
- `apk-test.mjs` lädt die Dateien aus der zuvor gebauten APK in eine isolierte mobile Chromium-Ansicht und prüft das Pfadmuster der Android-App. Dies ersetzt keinen Installations- oder WebView-Test auf realer Hardware.
- `node tools/stills.mjs --chapters` rendert alle 16 Briefingbilder aus der 3D-Welt neu. Danach `npm run cache` ausführen. Dieser Schritt benötigt FFmpeg mit libwebp.
