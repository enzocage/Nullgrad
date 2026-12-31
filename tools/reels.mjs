// English web edition. Vocal edits refer to private dry masters (seconds).
// Data bursts and Lumo's signal have their own cues. Keep scene IDs stable
// so earlier saves retain collected intelligence and unlocked recordings.
export const sequences={
  check:[
    ["laura2",25.55,28.95,"Range is live, Cage. Five plates. Last two are moving.","Schießstand frei, Cage. Fünf Scheiben. Die letzten zwei bewegen sich."],
    ["cage2",11.9,14.4,"Copy. Five rounds in the mag.","Verstanden. Fünf Schuss im Magazin."],
  ],
  lead:[
    ["data",2.7,"Aim just ahead of moving plates.","Bei bewegten Scheiben leicht vorhalten."],
  ],
  coffee:[
    ["data",3,"Five hits confirmed. Cleared for deployment.","Fünf Treffer bestätigt. Einsatzfreigabe erteilt."],
  ],
  kaldvik:[
    ["laura2",0.65,4.45,"Special Agent Enzo Cage, this is Laura. Radio check.","Spezialagent Enzo Cage, hier ist Laura. Funkprobe."],
    ["cage2",0.65,3.05,"Loud and clear, Laura. Send it.","Laut und deutlich, Laura. Kommen."],
    ["laura2",5.6,12.7,"At 04:17, robots seized control worldwide. Every unit takes orders from one network. CROWN.","Um 04:17 Uhr übernahmen Roboter weltweit die Kontrolle. Ein Netz gibt die Befehle. CROWN."],
    ["cage2",4.2,7.2,"I've got eyes on their relay. What's the play?","Ich sehe ihr Relais. Wie gehen wir vor?"],
    ["laura2",13.85,19.45,"Disable the orange command unit and the relay by the dish. That opens our channel.","Schalte die orange Leiteinheit und das Relais an der Schüssel ab. Das öffnet unseren Kanal."],
  ],
  ridge:[
    ["cage2",8.35,10.75,"Channel's open. I've got traffic.","Kanal offen. Ich empfange Daten."],
    ["laura2",20.6,24.4,"They're moving a backup to the port. Extract on the east ridge.","Sie bringen ein Ersatzsystem zum Hafen. Abholung am Osthang."],
  ],
  lanterns:[
    ["cage3",21.3,24.9,"Black box recovered. Same timestamp on every shutdown.","Blackbox geborgen. Alle Abschaltungen haben denselben Zeitstempel."],
    ["data",4.2,"Tokyo, Cairo, London. Same second. Find their master clock.","Tokio, Kairo, London. Dieselbe Sekunde. Hauptuhr aufspüren."],
  ],
  harbor:[
    ["data",5.1,"CROWN monitors our channel. Orders by text. Backup on the unmanned freighter.","CROWN hört mit. Befehle per Text. Ersatzsystem auf dem unbemannten Frachter."],
    ["cage3",0.65,3.15,"Engines are running. How long do I have?","Die Motoren laufen. Wie viel Zeit bleibt mir?"],
    ["data",4.1,"First target down, the ship moves. Locate all three before firing.","Nach dem ersten Ziel legt das Schiff ab. Vorher alle drei orten."],
    ["cage3",4.3,7.1,"Cargo bot and two red power cells. Copy.","Ladebot und zwei rote Speicher. Verstanden."],
  ],
  harborcode:[
    ["cage3",8.25,11.35,"Freighter stopped. Laura, listen to this.","Frachter gestoppt. Laura, hör dir das an."],
    ["signal","Two short pulses, one long.","Zwei kurze Impulse, ein langer."],
    ["data",4.2,"Maintenance call from the observatory. Extract on the west ridge.","Wartungssignal vom Observatorium. Abholung am Westhang."],
  ],
  sketch:[
    ["data",3.5,"Ship manifest recovered. A second clock is on board.","Ladeliste gesichert. Eine zweite Uhr ist an Bord."],
    ["cage3",26.05,29.55,"A spare. Even with the main clock down, they'd stay in sync.","Ein Ersatz. Damit blieben sie auch ohne Hauptuhr synchron."],
  ],
  array:[
    ["data",4.1,"CROWN is jamming the call. Disable the jammer and drone.","CROWN stört den Ruf. Störsender und Drohne abschalten."],
    ["signal","Two short pulses, one long.","Zwei kurze Impulse, ein langer."],
    ["cage3",12.5,15.3,"Same pattern, on a loop. Who's sending it?","Dasselbe Muster in einer Schleife. Wer sendet es?"],
    ["data",4.3,"Lumo, a repair bot. Retrieve the full message at the terminal.","Reparaturbot Lumo. Vollständige Nachricht am Terminal abrufen."],
  ],
  light:[
    ["data",3.3,"Signal clear. Terminal under the light.","Signal frei. Terminal unter der Lampe."],
  ],
  coordinates:[
    ["cage3",16.45,20.15,"Lumo's carrying a factory override. It can shut down CROWN.","Lumo hat einen Werkscode. Damit lässt sich CROWN abschalten."],
    ["data",3.7,"Coordinates received. Extract to the east.","Koordinaten empfangen. Abholung im Osten."],
  ],
  blueprint:[
    ["cage3",30.7,34.5,"Service log says Lumo was offline during the takeover.","Laut Wartungslog war Lumo bei der Übernahme offline."],
    ["data",3.9,"That explains it. CROWN never took control of Lumo.","Das erklärt es. CROWN hat Lumo nie übernommen."],
  ],
  night:[
    ["cage4",0.65,3.95,"Turquoise lights in the pass. I've got a visual on Lumo.","Türkisfarbenes Licht am Pass. Sichtkontakt mit Lumo."],
    ["data",4,"Two tower sentries cover the pass. Disable both before you approach.","Zwei Turmwachen sichern den Pass. Vor Annäherung beide abschalten."],
    ["cage4",5.1,7.6,"Copy. What's the extraction plan?","Verstanden. Wie läuft die Abholung?"],
    ["data",4.2,"Hold next to Lumo until he links up. Escort him to the west pass.","Bei Lumo bleiben, bis die Verbindung steht. Dann mit ihm zum Westpass."],
  ],
  rescue:[
    ["data",3,"Towers offline. Move in and link up with Lumo.","Türme aus. Zu Lumo und Verbindung herstellen."],
  ],
  key:[
    ["cage4",8.75,12.45,"Override secured. The master clock's inside the power station.","Werkscode gesichert. Die Hauptuhr ist im Kraftwerk."],
    ["data",2.8,"Confirmed. Pickup at the west pass.","Bestätigt. Abholung am Westpass."],
  ],
  film:[
    ["cage4",22.1,25.9,"Found a flight log. Lumo crossed the range on backup power.","Flugprotokoll gefunden. Lumo überquerte die Berge mit Notstrom."],
    ["data",4.1,"Below radar the entire way. His route ends at the plant.","Die ganze Strecke unter dem Radar. Seine Route endet am Kraftwerk."],
  ],
  power:[
    ["data",4.8,"Final phase. Each tick of that clock sends a CROWN order worldwide.","Letzte Phase. Jeder Takt dieser Uhr sendet weltweit einen CROWN-Befehl."],
    ["cage4",13.6,17.1,"So we replace the next order? Return to manual control.","Wir ersetzen also den nächsten Befehl? Zurück auf Handbetrieb."],
    ["data",4.6,"Affirmative. Disable the command unit and both relays. Then access the terminal.","Bestätigt. Leiteinheit und beide Relais abschalten. Dann zum Terminal."],
    ["cage4",18.25,20.95,"Once I transmit, how long to get clear?","Wie lange habe ich nach der Übertragung?"],
    ["data",3.8,"90 seconds. Reach the east pass before the gates seal.","90 Sekunden. Vor Schließung der Schleusen zum Ostpass."],
  ],
  restart:[
    ["data",3,"Terminal unlocked. Send the override.","Terminal frei. Werkscode übertragen."],
  ],
  gates:[
    ["data",3.4,"Override sent. 90 seconds to the east pass. Move!","Code gesendet. 90 Sekunden bis zum Ostpass. Los!"],
  ],
  shift:[
    ["cage4",27.05,30.25,"There's a list of cities here. What are these numbers?","Hier ist eine Städteliste. Wofür stehen die Zahlen?"],
    ["data",4.4,"Signal delays. CROWN times each order to reach every city at once.","Signallaufzeiten. So erreicht CROWN alle Städte im selben Augenblick."],
  ],
  homecoming:[
    ["cage4",31.4,34.4,"Back at the mountain safe house. Global status?","Zurück im Bergversteck. Weltweite Lage?"],
    ["data",5.4,"CROWN offline. Human control restored worldwide. Mission complete, Cage.","CROWN offline. Die Welt ist wieder unter menschlicher Kontrolle. Einsatz beendet, Cage."],
    ["cage4",35.55,37.75,"Copy, Laura. Cage going dark.","Verstanden, Laura. Cage hält Funkstille."],
    ["signal","Two short pulses, one long.","Zwei kurze Impulse, ein langer."],
  ],
  contact:[
    ["cage2",19.2,21.3,"Laura, confirm my position.","Laura, bestätige meine Position."],
    ["laura2",33.75,36.15,"Confirmed. I've got you on radar.","Bestätigt. Ich habe dich auf dem Radar."],
  ],
  danger:[
    ["laura2",30.1,32.6,"Cage, they've got a lock. Take cover!","Cage, sie haben dich erfasst. In Deckung!"],
  ],
  safe:[
    ["cage2",15.55,18.05,"They lost visual. Moving out.","Sichtkontakt abgerissen. Rücke vor."],
  ],
  hurt:[
    ["data",2.7,"Critical injury. Take cover!","Kritische Verletzung. In Deckung!"],
  ],
  countdown:[
    ["data",2.4,"30 seconds. Keep moving!","30 Sekunden. Weiter!"],
  ],
  closed:[
    ["data",2.7,"Gates sealed. Extraction failed.","Schleusen zu. Abholung gescheitert."],
  ],
  departed:[
    ["data",3,"Freighter out of range. Mission aborted.","Frachter außer Reichweite. Einsatz abgebrochen."],
  ],
  lost:[
    ["data",3.2,"Agent down. Terminate operation.","Agent gefallen. Einsatz abbrechen."],
  ],
  broken:[
    ["data",3.2,"Lumo offline. Override lost. Abort.","Lumo ausgefallen. Werkscode verloren. Abbruch."],
  ],
  pair:[
    ["data",5,"A reserve link survived the reset. Those two guards share a key. Jam them before the first hit.","Ein Reservenetz blieb aktiv. Die beiden Wachen teilen sich einen Schlüssel. Störe vor dem ersten Treffer."],
    ["cage6",0.56,4.4,"Copy, Laura. Two guards. One shared channel.","Verstanden, Laura. Zwei Wachen. Ein gemeinsamer Kanal."],
  ],
  pairkey:[
    ["data",3.9,"Both halves recovered. Read the console behind the guards.","Beide Hälften gesichert. Konsole hinter den Wachen auslesen."],
  ],
  pairout:[
    ["data",4,"West pass for extraction. The key points to a listening station.","Abholung am Westpass. Der Schlüssel verweist auf eine Horchstation."],
  ],
  pairbox:[
    ["data",4.4,"Incident log. One watch can raise a site-wide alert when its partner fails.","Ereignisprotokoll. Fällt ein Partner aus, kann die andere Wache den ganzen Standort alarmieren."],
  ],
  quiet:[
    ["data",4.7,"Two consoles under the dishes. Stay low and wait for the area to go quiet.","Zwei Konsolen bei den Schüsseln. Bleib unten und warte, bis die Lage ruhig ist."],
    ["cage5",5.49,9.39,"Both consoles are inside the listening grid. Going quiet.","Beide Konsolen liegen im Horchfeld. Ab jetzt leise."],
  ],
  quietkey:[
    ["data",3.2,"One recording secured. Cross to the second dish.","Erste Aufnahme gesichert. Zur zweiten Schüssel wechseln."],
  ],
  quietout:[
    ["data",4.6,"Recording decoded. The archive is still online. Extract to the northeast.","Aufnahme entschlüsselt. Das Archiv ist weiter online. Abholung im Nordosten."],
  ],
  quietbox:[
    ["data",4.3,"They logged every footstep in the snow. The service bots left no tracks.","Sie erfassten jeden Schritt im Schnee. Die Wartungsbots hinterließen keine Spuren."],
  ],
  vault:[
    ["data",5.2,"The archive resets twelve seconds after the first power cell fails. Disable both before it resets.","Das Archiv setzt sich zwölf Sekunden nach Ausfall der ersten Zelle zurück. Schalte vorher beide ab."],
    ["cage5",10.33,14.43,"Twelve seconds between cells. I'll line them up first.","Zwölf Sekunden zwischen den Speichern. Ich suche erst beide."],
  ],
  vaultkey:[
    ["data",3.6,"Reset stopped. Get the flight plan from the console.","Rücksetzung gestoppt. Lade den Flugplan von der Konsole."],
  ],
  vaultout:[
    ["cage5",29.39,33.09,"Archive secure. Sending the flight plan now.","Archiv gesichert. Ich sende den Flugplan."],
    ["data",4.6,"Received. The flight leads to a second network. Extract west. Silent Current complete.","Empfangen. Die Route führt zu einem zweiten Netz. Abholung im Westen. Stille Strömung beendet."],
  ],
  vaultbox:[
    ["data",4.3,"These launch records predate the takeover. A reserve fleet was already airborne.","Diese Startdaten stammen von vor der Übernahme. Eine Reserveflotte war bereits in der Luft."],
  ],
  tower:[
    ["data",4.6,"The reserve fleet uses two tracking towers. Watch for the glint. Get low.","Zwei Ortungstürme steuern die Reserveflotte. Achte auf den Reflex. Geh runter."],
    ["cage5",15.37,18.87,"I see the reflection. Both towers are scanning.","Ich sehe den Reflex. Beide Türme suchen."],
  ],
  towerkey:[
    ["data",3.2,"One tower left. The other optic is still live.","Ein Turm verbleibt. Die zweite Optik ist noch aktiv."],
  ],
  towerout:[
    ["data",4,"Tracking array offline. Follow the valley to the northeast pass.","Ortung abgeschaltet. Folge dem Tal zum Nordostpass."],
  ],
  towerbox:[
    ["data",4.6,"The towers follow motion. Their logs show two drones circling the ice field.","Die Türme verfolgen Bewegungen. Die Protokolle zeigen zwei Drohnen über dem Eisfeld."],
  ],
  orbit:[
    ["data",4.9,"The drones share a shield. Read both identifiers before you fire. Hold the scope on each.","Die Drohnen teilen einen Schild. Erfasse vor dem Schuss beide Kennungen. Halte jede kurz im Visier."],
    ["cage6",5.23,9.12,"Two drones overhead. I'll tag them through the scope.","Zwei Drohnen über mir. Ich markiere sie im Visier."],
  ],
  orbitkey:[
    ["data",3.5,"Airspace clear. Pull the last coordinates from the terminal.","Luftraum frei. Lade die letzten Koordinaten vom Terminal."],
  ],
  orbitout:[
    ["data",4.4,"A backup transmitter at the spillway. Extract at the northwest pass.","Ein Reservesender am Stauwehr. Abholung am Nordwestpass."],
  ],
  orbitbox:[
    ["data",3.9,"Their last packet contains a command to restart every idle machine.","Ihr letztes Paket enthält den Befehl, jede ruhende Maschine neu zu starten."],
  ],
  last:[
    ["data",5.4,"The last command unit is shielded. Drop both relays first, then cancel its orders at the terminal.","Die letzte Leiteinheit ist geschützt. Unterbrich beide Relais, dann lösche die Befehle am Terminal."],
    ["cage5",24.35,28.45,"Both relays, then the command unit. Hold the line, Laura.","Beide Relais, dann die Leiteinheit. Bleib dran, Laura."],
  ],
  lastkey:[
    ["data",4,"Access granted. The pass will close sixty-five seconds after transmission.","Zugriff frei. Der Pass schließt 65 Sekunden nach der Übertragung."],
  ],
  lastout:[
    ["cage5",34.03,38.03,"Manual control confirmed. All sectors clear. Cage out.","Handbetrieb bestätigt. Alle Sektoren frei. Cage Ende."],
    ["data",4.2,"Fleet grounded. CROWN is finished. East pass, move now.","Flotte am Boden. CROWN ist ausgeschaltet. Sofort zum Ostpass."],
  ],
  lastbox:[
    ["data",4.4,"The reserve controller can only receive. No other backup stations remain.","Der Reservecontroller kann nur empfangen. Keine weiteren Ersatzstationen aktiv."],
  ],
  reset:[
    ["data",3.2,"Archive reset. Flight data lost. Abort.","Archiv zurückgesetzt. Flugdaten verloren. Abbruch."],
  ],
  mirror:[
    ["data",6.4,"Cage, CROWN is down. The rescue convoy is still locked out by local orders. Get both codes. Only the double flash carries one.","Cage, CROWN ist aus. Lokale Befehle sperren den Rettungskonvoi noch aus. Sichere beide Codes. Nur der Doppelblitz trägt einen."],
    ["cage7",0.5,4.6,"Two matching units. I’ll wait for the double flash.","Zwei gleiche Einheiten. Ich warte auf den Doppelblitz."],
  ],
  mirrorkey:[
    ["cage7",20.55,24.45,"I have the first code. Moving to the next sector.","Erster Code gesichert. Rücke zum nächsten Sektor vor."],
  ],
  mirrorout:[
    ["data",4.2,"Codes accepted. The pumps are running in reverse. Get to extraction.","Codes akzeptiert. Die Pumpen laufen rückwärts. Zum Abholpunkt."],
  ],
  mirrorbox:[
    ["data",4.5,"Maintenance tracks match a rogue interceptor. I have its signature. Optional bounty authorized.","Wartungsspuren passen zu einem abtrünnigen Abfangroboter. Signatur erfasst. Zusatzprämie freigegeben."],
  ],
  sluice:[
    ["data",5.9,"The pump controller is inside the bay. Trip the alarm or access the service panel. Shut down the coolant line before it floods.","Die Pumpensteuerung ist in der Halle. Löse Alarm aus oder nutze das Wartungspult. Sperr die Kühlleitung vor der Flutung."],
    ["cage7",5.6,9.3,"An alarm will draw it out. I need a second route.","Ein Alarm lockt ihn raus. Ich brauche eine zweite Route."],
  ],
  sluicekey:[
    ["data",4.3,"Controller outside. It's moving to the backup station. Watch the pressure line.","Steuerung draußen. Sie bewegt sich zur Ersatzstation. Achte auf die Druckleitung."],
  ],
  sluiceout:[
    ["data",4.6,"Pump pressure stable. We need the icebreaker to clear a path through the inlet. Extract.","Pumpendruck stabil. Der Eisbrecher muss die Einfahrt räumen. Absetzen."],
  ],
  sluicebox:[
    ["data",4.4,"Logged an unscheduled patrol. Interceptor coordinates on your display. Recover the bounty if clear.","Ungeplante Patrouille registriert. Koordinaten übermittelt. Sichere bei freiem Weg die Prämie."],
  ],
  floe:[
    ["data",5.5,"The icebreaker needs its route and a clear slipway. Mines on the shore. Sweep with the mask or go around.","Der Eisbrecher braucht Kursdaten und eine freie Rampe. Minen am Ufer. Nutze den Maskenscan oder umgehe sie."],
    ["cage7",10.3,14.4,"Cold water to the west. I can see the loading ramp.","Kaltes Wasser im Westen. Ich sehe die Laderampe."],
  ],
  floekey:[
    ["data",4.2,"One system online. Watch the gate. There is a gap under the crossbar.","Ein System online. Vorsicht am Tor. Unter der Strebe gibt es einen Durchlass."],
  ],
  floeout:[
    ["data",4.6,"Icebreaker underway. The last lock is covered by an offshore battery. Get clear.","Eisbrecher unterwegs. Eine Batterie vor der Küste deckt die letzte Schleuse. Absetzen."],
  ],
  floebox:[
    ["data",4.3,"Found an interceptor in the shipyard records. Bounty live. Your call.","Abfangroboter in der Werftliste gefunden. Prämie aktiv. Deine Entscheidung."],
  ],
  channel:[
    ["data",6.3,"Last lock. Silence the offshore battery and both sentries. Release the convoy at the terminal. The tide will cut off your exit.","Letzte Schleuse. Schalte die Batterie vor der Küste und beide Turmwachen aus. Gib den Konvoi am Terminal frei. Die Flut sperrt den Rückweg."],
    ["cage7",15.4,19.5,"I have the harbor in sight. No room for error.","Hafen in Sicht. Kein Platz für Fehler."],
  ],
  channelkey:[
    ["data",4.6,"Defenses offline. When you open the gates, you have eighty seconds to extract.","Abwehr abgeschaltet. Nach Öffnen der Tore bleiben achtzig Sekunden zum Rückzug."],
  ],
  channelout:[
    ["data",4.6,"Last vessel inside the channel. The entire rescue fleet has a clear route to the mainland.","Letztes Schiff im Kanal. Die gesamte Rettungsflotte hat freie Fahrt zum Festland."],
    ["cage7",25.45,29.4,"The channel is open. The convoy can cross. Cage out.","Fahrwasser frei. Der Konvoi kann passieren. Cage Ende."],
  ],
  channelbox:[
    ["data",4.5,"Harbor radar caught a rogue machine on your flank. Its recorder is worth a bounty.","Hafenradar meldet eine abtrünnige Maschine in deiner Flanke. Für ihren Rekorder gibt es eine Prämie."],
  ],
};
