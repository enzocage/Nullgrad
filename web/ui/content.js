import { K } from '../host/layout.js';
import { t, german, setLanguage } from '../host/language.js';

// The tier describes how the mission was designed, independent of AI tuning.
export const tacticalTier=m=>m===0?0:m<=5?1:m<=11?2:3;
export const tierName=m=>t(['Range','Fundamentals','Coordinated threats','Combined operations'],
  ['Übung','Grundlagen','Vernetzte Gegner','Kombinierte Einsätze'])[tacticalTier(m)];
export const tierDetail=m=>t(['','Original mission with optional networked patrols, sound and concealment.',
  'Built around connected patrols, timed objectives or strict stealth. The network stays on.',
  'Independent contracts, scarce tools, changing defenses and a return route to secure your gains.'],
  ['','Ursprünglicher Auftrag mit optional vernetzten Patrouillen, Geräuschen und Tarnung.',
  'Für vernetzte Wachen, Zeitfenster oder strenge Tarnung entwickelt. Das Netz bleibt aktiv.',
  'Freie Teilaufträge, knappe Ausrüstung, wechselnde Abwehr und ein Rückweg zur Sicherung der Erfolge.'])[tacticalTier(m)];

const locations=[
  ['11:05','−08°'],['06:12','−17°'],['16:48','−11°'],
  ['10:23','−24°'],['23:31','−28°'],['07:42','−20°'],
  ['17:19','−19°'],['01:43','−31°'],['09:52','−23°'],
  ['06:26','−16°'],['22:54','−25°'],['17:31','−12°'],
  ['18:24','−16°'],['00:49','−21°'],['10:08','−14°'],['16:32','−10°']
];
// The node descriptions and optional orders correspond to engine/network.blood.
export function fieldOrder(m){
  return t(['','Relay before command unit','All three targets within 25 s of the first','Reach the terminal without a sweep or alarm',
    'Only disable the two sentries','Extract with the black box and 30 s to spare',
    'No sweep or sighting','No shots, heard steps, sweeps or sightings','Disable the cells within 6 s',
    'Two shots for both towers','Extract undetected','Extract with the black box and 20 s to spare',
    'Leave the decoy active and stay unseen','Use a panel and stay unseen','Finish without taking damage','Disable the battery from 400 m or more'],
    ['','Relais vor dem Leitroboter','Alle drei Ziele in 25 s ab dem ersten Ausfall','Ohne Suchtrupp oder Alarm zum Terminal',
    'Nur die beiden Turmbots ausschalten','Mit Blackbox und 30 s Restzeit abziehen',
    'Keine Suche oder Entdeckung','Keine Schüsse, hörbaren Schritte, Suche oder Entdeckung','Beide Speicher in 6 s',
    'Zwei Schüsse für beide Türme','Unentdeckt abziehen','Mit Blackbox und 20 s Restzeit abziehen',
    'Attrappe verschonen und unentdeckt bleiben','Konsole nutzen und unentdeckt bleiben','Ohne Schaden abziehen','Batterie aus mindestens 400 m abschalten'])[m];
}
export function nodeName(m){
  if(m>=K.T3)return t('Gatehouse jammer. Block the backup at a panel, the east Aegis or the fuse.','Störsender am Tor. Ersatzfunk per Konsole, Aegis im Osten oder Sicherung stoppen.');
  return t(['','dish relay','cargo bot','jammer','both sentries','both relays',
    'west relay','jammer by the dome','jammer by the archive','both sentries','both drones','both relays'],
    ['','Relais an der Schüssel','Ladebot','Störsender','beide Turmbots','beide Relais',
    'Westrelais','Störsender bei der Kuppel','Störsender am Archiv','beide Turmbots','beide Drohnen','beide Relais'])[m];
}
export function isNode(m,k){
  if(m>=K.T3)return k===K.JAMMER||k===K.FUSE;
  return [0,K.RELAY,K.DIRECTOR,K.JAMMER,K.SENTRY,K.RELAY,K.RELAY,K.JAMMER,K.JAMMER,K.SENTRY,K.DRONE,K.RELAY][m]===k;
}
const operations=[
  {name:'Firing Range',area:'North Station',weather:'Clear',
   story:'Zero your pulse rifle on five plates. The last two move on rails. Keep the orange impact dot just ahead of a moving plate.',
   goals:['Hit all five plates','Use five shots for three stars'],cue:'Hit five plates'},
  {name:'Dead Air',area:'Kaldvik',weather:'Dawn',
   story:'At 04:17, robots took control of ports, power grids and satellites across the world. You are Special Agent Enzo Cage. Laura, your controller at Northern Command, traced their orders to a single network called CROWN. Open a channel to its Arctic relay.',
   goals:['Disable the orange command unit','Disable the relay by the dish','Extract on the east ridge'],cue:'Disable command unit and relay'},
  {name:'Breakwater',area:'Port Varg',weather:'Dusk',
   story:'CROWN keeps its robots in sync with a master clock. A freighter is about to carry a backup clock out to sea. Laura has switched to encrypted orders. Locate all three targets before firing. The ship gets underway as soon as the first goes down.',
   goals:['Disable the cargo bot on the quay','Drain both red power cells before the ship leaves','Extract on the west ridge'],cue:'Cargo bot and two power cells'},
  {name:'Double Pulse',area:'Observatory',weather:'Snow',
   story:'Two short pulses, one long. A service unit at the observatory is transmitting on an emergency frequency. CROWN is trying to jam it. Clear the signal and recover the original message from the terminal.',
   goals:['Disable the jammer','Disable the sensor drone','Hold by the terminal for 2.3 seconds','Extract to the east'],cue:'Jammer, drone and terminal'},
  {name:'Night Watch',area:'Helle Pass',weather:'Aurora',
   story:'Lumo was offline when CROWN took over. The repair bot still carries a factory override that can return every robot to human control. Two sentries guard the pass. Get Lumo out intact.',
   goals:['Disable both tower sentries','Stay beside the turquoise bot until it links up','Escort Lumo to the west pass'],cue:'Disable sentries and protect Lumo'},
  {name:'Zero Hour',area:'Eira Power Plant',weather:'Blizzard',
   story:'The clock at Eira sends a command to every robot on Earth with each tick. Use Lumo’s override to replace the next order with a global return to manual control. Once you transmit, the floodgates start to close.',
   goals:['Disable the central command unit','Disable both relays','Access the terminal between the generators','Reach the east pass within 90 seconds'],cue:'Command unit, relays and terminal'},
  {name:'Twin Keys',area:'Rime Station',weather:'Twilight',
   story:'After the reset, Laura picks up a second clock tick. Two guards at Rime share the key to a reserve network. If one goes down, the other can alert the entire station. Jam their channel or take out the western relay before you strike.',
   goals:['Disable the command unit and the Warden','Read the console behind the pair','Extract at the west pass'],cue:'Two guards, one console'},
  {name:'Hush',area:'Skar Listening Post',weather:'Aurora',
   story:'The key opens two recorders under Skar’s dishes. Each holds half a transmission. The consoles will lock if you stand up, draw a search party or make too much noise. Take the long way around the fence and crawl through the reeds.',
   goals:['Read both consoles in either order','Hold low and stay quiet for 2.3 seconds at each','Extract to the northeast'],cue:'Stay low at both consoles'},
  {name:'Cold Vault',area:'Tor Archive',weather:'Ice fog',
   story:'A pilotless fleet took off before CROWN went silent. Its flight plan is stored at Tor. Both red cells feed the archive. Once the first fails, the other starts erasing the files. Locate both before firing.',
   goals:['Disable both cells within 12 seconds of each other','Download the flight plan from the console','Extract to the west'],cue:'Two cells in 12 s, then console'},
  {name:'Long Watch',area:'Vega Valley',weather:'Sunrise',
   story:'The reserve fleet flies by signals from the valley. Two tower sentries can spot you from twice the range of a patrol. Watch for the flash of their optics. Drop prone before you cross the ridgeline.',
   goals:['Disable the west and east tower sentries','Follow the valley to the northeast pass'],cue:'Disable both tower sentries'},
  {name:'Parallax',area:'Var Ice Field',weather:'Moonlight',
   story:'Two drones orbit the last ground receiver. They share a shield that reads their own identifiers. Hold each drone in your scope to capture both codes. Laura will use them to drop the shield.',
   goals:['Tag both drones through your scope','Disable both drones','Read the receiver terminal','Extract to the northwest'],cue:'Tag both drones before firing'},
  {name:'Last Light',area:'Sund Spillway',weather:'Sunset',
   story:'The last CROWN transmitter has queued a command to restart every idle machine on Earth. Two relays shield its controller. Break the link and cancel the order before the fleet comes back online. Transmission seals the spillway.',
   goals:['Disable both relays first','Disable the command unit','Cancel the order at the console','Reach the east pass within 65 seconds'],cue:'Relays first, then command unit'},
  {name:'Mirror Code',area:'Kvitnes Switchyard',weather:'Last sun',
   story:'CROWN is down. Its last local orders still bar the rescue fleet from the coast. Laura has traced two halves of the harbor code. One is moving. Both directors look identical, but only the carrier flashes twice. The other will trigger a lockdown.',
   goals:['Jam the gatehouse mast or cut the west fuse to restore tags','Watch both twins in the west yard and disable the double flash','Get the other code inside the east lab, in either order','Climb the north roof, upload both codes and extract northeast'],cue:'Trace the two codes'},
  {name:'Pressure Drop',area:'Rauk Pump Works',weather:'Polar night',
   story:'The locks have reversed the coolant pumps. Their controller is sealed in the west bay. A service panel will call it out quietly. An alarm forces it out too, but floods the east hall with coolant. Closing the valve first buys a safer approach.',
   goals:['Close the valve inside the east hall','Use a service panel or trigger a search','Intercept the controller in the west yard','Upload on the north roof, then extract northwest'],cue:'Valve or service panel'},
  {name:'Ice Run',area:'Selvik Slipway',weather:'Sea ice',
   story:'An icebreaker is ready to cut the first passage. The yard has mined the slipway. Use the mask to check the ground, go prone under the striped barriers or risk the freezing shallows along the west edge.',
   goals:['Recover the route inside the west depot','Disable the east slipway relay','Scan the mine belt below the north gate','Release the ship from the roof and extract northeast'],cue:'Route chart and relay'},
  {name:'Open Water',area:'North Channel',weather:'Copper sky',
   story:'The rescue convoy is at the last lock. Two sentries cover the shore. Beyond them a battery on a ship controls the channel. The eastern ridge offers a long shot. Opening the lock starts the flood warning. Plan the return before you climb.',
   goals:['Silence the west and east sentries','Disable the offshore battery','Climb to the lock controls on the north roof','Reach the northwest sled within 80 seconds'],cue:'Sentries and offshore battery'}
];
const einsaetze=[
  {name:'Übungsplatz',area:'Station Nord',weather:'Klar',
   story:'Teste das Impulsgewehr an fünf Scheiben. Die letzten zwei laufen auf Schienen. Halte den orangefarbenen Punkt bei einem bewegten Ziel ein Stück voraus.',
   goals:['Fünf Scheiben treffen','Fünf Schüsse für drei Sterne'],cue:'Triff alle fünf Scheiben'},
  {name:'Funkstille',area:'Kaldvik',weather:'Morgenrot',
   story:'Um 04:17 Uhr übernahmen Roboter weltweit Häfen, Stromnetze und Satelliten. Du bist Spezialagent Enzo Cage. Laura vom Nordkommando hat die Befehle zu einem einzigen Netz zurückverfolgt. Es heißt CROWN. Öffne einen Kanal zum arktischen Relais.',
   goals:['Den orangefarbenen Leitroboter abschalten','Das Relais an der Schüssel deaktivieren','Den Abholpunkt am Osthang erreichen'],cue:'Leitroboter und Relais abschalten'},
  {name:'Wellenbrecher',area:'Hafen Varg',weather:'Abendrot',
   story:'CROWN synchronisiert alle Roboter über eine Hauptuhr. Ein Frachter soll eine Ersatzuhr aufs offene Meer bringen. Laura sendet ihre Befehle verschlüsselt. Orte alle drei Ziele vor dem ersten Schuss. Sobald eines ausfällt, legt das Schiff ab.',
   goals:['Den Ladebot am Kai abschalten','Vor der Ausfahrt beide roten Speicher entladen','Zum Abholpunkt am Westhang gehen'],cue:'Ladebot und zwei Speicher abschalten'},
  {name:'Doppelimpuls',area:'Observatorium',weather:'Schneefall',
   story:'Zwei kurze Impulse, ein langer. Eine Wartungseinheit am Observatorium sendet auf der Notfrequenz. CROWN stört den Empfang. Räume die Störquelle aus und sichere die Nachricht am Terminal.',
   goals:['Den Störsender abschalten','Die Sensordrohne deaktivieren','Am Terminal 2,3 Sekunden warten','Den Abholpunkt im Osten erreichen'],cue:'Störsender, Drohne und Terminal'},
  {name:'Nachtwache',area:'Pass Helle',weather:'Polarlicht',
   story:'Lumo war bei der Übernahme durch CROWN offline. Der Reparaturroboter trägt einen Werkscode, mit dem sich alle Roboter wieder unter menschliche Kontrolle bringen lassen. Zwei Wachen sichern den Pass. Bring Lumo unbeschädigt heraus.',
   goals:['Beide Turmroboter abschalten','Beim türkisfarbenen Lumo auf die Verbindung warten','Mit Lumo zum Westpass'],cue:'Turmroboter abschalten, Lumo schützen'},
  {name:'Stunde Null',area:'Kraftwerk Eira',weather:'Schneetreiben',
   story:'Mit jedem Takt der Uhr in Eira geht ein Befehl an alle Roboter der Welt. Ersetze den nächsten mit Lumos Werkscode und schalte alle Einheiten auf Handbetrieb. Nach der Übertragung schließen die Schleusen.',
   goals:['Den Hauptroboter abschalten','Beide Relais deaktivieren','Das Terminal zwischen den Generatoren erreichen','In 90 Sekunden zum Ostpass'],cue:'Hauptroboter, Relais und Terminal'},
  {name:'Doppelschlüssel',area:'Station Rime',weather:'Dämmerung',
   story:'Nach der Rücksetzung hört Laura einen zweiten Takt. Zwei Wachen in Rime teilen sich den Schlüssel zum Reservenetz. Fällt eine aus, kann die andere sofort die ganze Station alarmieren. Störe ihren Funk oder schalte zuerst das westliche Relais aus.',
   goals:['Leitroboter und Panzerbot abschalten','Konsole hinter den Wachen auslesen','Am Westpass abziehen'],cue:'Zwei Wachen, eine Konsole'},
  {name:'Lautlos',area:'Horchposten Skar',weather:'Polarlicht',
   story:'Der Schlüssel öffnet zwei Rekorder unter den Schüsseln von Skar. Jeder enthält die Hälfte einer Übertragung. Die Konsolen sperren, wenn du stehst, Lärm machst oder ein Suchtrupp unterwegs ist. Umgehe den Zaun und krieche durchs Schilf.',
   goals:['Beide Konsolen in beliebiger Reihenfolge auslesen','Je 2,3 Sekunden leise hocken oder liegen','Im Nordosten abziehen'],cue:'An beiden Konsolen unten bleiben'},
  {name:'Eisarchiv',area:'Archiv Tor',weather:'Eisnebel',
   story:'Kurz vor der Abschaltung von CROWN hob eine unbemannte Flotte ab. Ihr Flugplan liegt in Tor. Zwei rote Speicher versorgen das Archiv. Fällt der erste aus, beginnt der zweite die Daten zu löschen. Orte beide vor dem ersten Schuss.',
   goals:['Beide Speicher binnen 12 Sekunden deaktivieren','Den Flugplan von der Konsole laden','Im Westen abziehen'],cue:'Zwei Speicher in 12 s, dann Konsole'},
  {name:'Weitblick',area:'Tal von Vega',weather:'Sonnenaufgang',
   story:'Die Reserveflotte folgt Signalen aus dem Tal. Die Wachen auf den Türmen sehen doppelt so weit wie Patrouillen. Achte auf den Reflex ihrer Optik. Leg dich hin, bevor du den Grat überquerst.',
   goals:['Beide Turmroboter abschalten','Durch das Tal zum Nordostpass'],cue:'Beide Turmroboter ausschalten'},
  {name:'Parallaxe',area:'Eisfeld Var',weather:'Mondlicht',
   story:'Zwei Drohnen kreisen über dem letzten Bodenempfänger. Ihr gemeinsamer Schild prüft beide Kennungen. Halte jede Drohne kurz im Visier, damit Laura die Codes auslesen und den Schild deaktivieren kann.',
   goals:['Beide Drohnen im Visier markieren','Beide Drohnen deaktivieren','Terminal am Empfänger auslesen','Im Nordwesten abziehen'],cue:'Erst beide Drohnen markieren'},
  {name:'Letztes Licht',area:'Stauwehr Sund',weather:'Abendrot',
   story:'Der letzte CROWN-Sender soll alle ruhenden Maschinen weltweit reaktivieren. Zwei Relais schützen die Leiteinheit. Trenne die Verbindung und lösche den Befehl, bevor die Flotte wieder online geht. Danach schließt sich das Wehr.',
   goals:['Zuerst beide Relais abschalten','Leitroboter deaktivieren','Den Befehl am Terminal löschen','In 65 Sekunden zum Ostpass'],cue:'Relais vor dem Leitroboter'},
  {name:'Spiegelcode',area:'Umschlagplatz Kvitnes',weather:'Abendsonne',
   story:'CROWN ist aus. Der letzte lokale Befehl sperrt der Rettungsflotte den Zugang zur Küste. Laura hat zwei Hälften des Hafencodes geortet. Eine ist in Bewegung. Nur der Leitroboter mit dem Doppelblitz trägt den Code. Die Attrappe löst eine Abriegelung aus.',
   goals:['Für Markierungen den Störmast oder die Sicherung im Westen abschalten','Im Westhof den Zwilling mit Doppelblitz ausschalten','Den zweiten Code im Ostlabor holen, Reihenfolge frei','Beide Codes am Norddach hochladen und im Nordosten abziehen'],cue:'Beide Codes orten'},
  {name:'Druckabfall',area:'Pumpwerk Rauk',weather:'Polarnacht',
   story:'Die Schleusen pumpen Kühlmittel zurück ins Werk. Der Leitroboter ist im Westen eingeschlossen. Eine Wartungskonsole lockt ihn leise heraus. Auch ein Alarm öffnet die Halle, flutet aber den Osten. Schließe zuerst das Ventil für einen sichereren Rückweg.',
   goals:['Ventil in der Osthalle schließen','Wartungskonsole nutzen oder Suche auslösen','Roboter im Westhof abfangen','Am Norddach bestätigen und im Nordwesten abziehen'],cue:'Ventil oder Wartungskonsole'},
  {name:'Eispassage',area:'Werft Selvik',weather:'Packeis',
   story:'Der Eisbrecher wartet auf die Freigabe. Die Werft hat die Rampe vermint. Scanne den Boden, krieche unter den gestreiften Sperren hindurch oder wage dich am Westrand ins eiskalte Wasser.',
   goals:['Kurskarte im Westlager bergen','Rampenrelais im Osten deaktivieren','Minengürtel am Nordtor scannen','Schiff am Norddach freigeben und im Nordosten abziehen'],cue:'Kurskarte und Relais'},
  {name:'Offene See',area:'Nordkanal',weather:'Kupferhimmel',
   story:'Der Rettungskonvoi wartet an der letzten Schleuse. Zwei Turmwachen sichern das Ufer. Eine Schiffsbatterie bewacht die Fahrrinne. Vom Ostkamm bietet sich ein Fernschuss an. Beim Öffnen des Tors läuft die Flutwarnung an. Plane vor dem Aufstieg den Rückweg.',
   goals:['Turmwachen im Osten und Westen ausschalten','Batterie vor der Küste deaktivieren','Am Norddach die Schleuse öffnen','In 80 Sekunden zum Schlitten im Nordwesten'],cue:'Wachen und Schiffsbatterie'}
];

export const guns=[
  {name:'Ravn M5',capacity:5,speed:318,power:142,cycle:1.24,noise:89},
  {name:'Lynx SD',capacity:7,speed:250,power:101,cycle:.87,noise:19},
  {name:'Storm K10',capacity:10,speed:350,power:88,cycle:.32,noise:104},
  {name:'Kite P12',capacity:12,speed:185,power:51,cycle:.24,noise:13},
];
const equipment=[
  ['Pulse rifle','Precision','A single heavy pulse disables most robots. Allow the coils to recharge between shots.'],
  ['Suppressed','Stealth','The quiet discharge rarely gives your position away. Allow more lead for the slower pulse in a crosswind.'],
  ['Semi-automatic','Speed','Fast coils keep the shots coming. Their loud hum can alert sensors across the station.'],
  ['Pulse pistol']
];
const ausruestung=[
  ['Impulsgewehr','Präzision','Ein starker Impuls legt die meisten Roboter sofort still. Die Spulen brauchen danach eine kurze Ladepause.'],
  ['Schallgedämpft','Tarnung','Ein leiser Impuls verrät selten deinen Standort. Bei Seitenwind braucht die langsamere Ladung mehr Vorhalt.'],
  ['Halbautomatik','Tempo','Die Spulen laden schnell nach. Das starke Summen der Impulse weckt die Sensoren der ganzen Station.'],
  ['Impulspistole']
];
export let chapters,targets,keyNames,grades,helpTouch,helpPC;
export const targetName=(m,k)=>m===12&&k===K.DIRECTOR?t('Twin unit','Zwilling'):m===13&&k===K.DIRECTOR?t('Pump controller','Pumpensteuerung'):k===K.DIRECTOR&&m===2?t('Cargo bot','Ladebot'):k===K.DIRECTOR&&m===5?t('Central unit','Hauptroboter'):targets[k]||t('Target','Ziel');
export const isUse=k=>k>=K.TERMINAL && k<=K.SUPPLY||k>=K.PAD&&k<=K.CHART;
export const isWalker=k=>k===K.PATROL||k===K.SENTRY||k===K.WARDEN||k===K.DIRECTOR;
export const sensor=k=>k===K.MINE?.32:k===K.CAMERA?3.7:k===K.BATTERY?3.2:k===K.PAD?.65:isWalker(k)?2.44:k===K.GUIDE_BOT?1.69:k===K.DRONE?.41:k===K.DISK?2.16:k===K.SUPPLY||k===K.INTEL?.75:k===K.CELL?1.14:2.06;
export const pad=n=>String(n).padStart(2,'0');
export const clock=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60));
export const decimal=n=>german?n.toFixed(1).replace('.',','):n.toFixed(1);
export const points=n=>Math.floor(n).toLocaleString(t('en-US','de-DE'));

// Daytime ranges at standard difficulty before discovery, while standing.
export const robots=[
  {kind:K.DIRECTOR,code:'K2',color:'#ff6a36',integrity:105,sight:51},
  {kind:K.PATROL,code:'K1',color:'#ff914f',integrity:85,sight:51},
  {kind:K.SENTRY,code:'K3',color:'#f9a89a',integrity:85,sight:K.TOWER_RANGE},
  {kind:K.WARDEN,code:'K4',color:'#ffcc61',integrity:166,sight:51},
  {kind:K.DRONE,code:'D1',color:'#ff8c56',integrity:85,sight:68},
  {kind:K.GUIDE_BOT,code:'L1',color:'#77ebd1',integrity:36,sight:0},
];
const intel=[
  ['Coordination','Look for orange armor and a luminous sensor above the chest core. This unit runs the freighter at Varg and locks down the plant at Eira.'],
  ['Patrol','Sprinting draws its attention. Use an Echo to lead it away, then slip past. Sound alone cannot pinpoint your position.'],
  ['Surveillance','Twin antennas and white armor. The sentry has the longest visual range but cannot leave its tower. Use thermal vision to pick it out against the snow.'],
  ['Site security','The gold frame can absorb a heavy pulse. Wait for it to turn. The violet camera lens is its weak point.'],
  ['Reconnaissance','A full circle of sensors. The drone is unarmed, but it can alert the entire station. Watch the flight path before you move.'],
  ['Field repair','Look for two turquoise optics. Lumo carries the override. Keep the bot clear of your fire and hold beside it once both sentries are down.']
];
const daten=[
  ['Koordination','Die orange Panzerung erkennst du selbst im Schneetreiben. Am Hafen steuert er den Frachter, in Eira verriegelt er das Kraftwerk. Der helle Sensor sitzt über dem Brustkern.'],
  ['Patrouille','Er hört deine Schritte, wenn du sprintest. Lenke ihn mit einem Echo ab und schleich an ihm vorbei. Solange er dich nur hört, kennt er deine genaue Position nicht.'],
  ['Fernüberwachung','Die beiden Antennen verraten ihn. Er hat die größte Sichtweite und bleibt auf seinem Turm. Die weißen Platten verschwinden fast im Schnee. Das Wärmebild hilft dir.'],
  ['Anlagenschutz','Der goldene Rahmen hält selbst einem starken Impuls stand. Warte, bis er sich zu dir dreht. Seine violette Kameralinse ist seine Schwachstelle.'],
  ['Luftaufklärung','Ihr Sensor sieht in alle Richtungen. Sie kann selbst keine Impulse abfeuern, warnt aber die ganze Station. Beobachte ihre Flugkurve, bevor du das Gelände betrittst.'],
  ['Reparatur','Zwei türkisfarbene Sensoren kennzeichnen Lumo. Er trägt den Werkscode. Halte ihn aus der Schusslinie. Bleib kurz neben ihm, sobald die Türme aus sind.']
];
const touch=[
  ['Kit','Tap the pack for special ammo, field tools and optics. Use two fingers to zoom.'],
  ['Scout drone','Drag left to fly and right to pan. Hold the up or down arrow to adjust altitude. Tap Recall to return.'],
  ['Action button','Use ladders, move wrecks, disarm mines or access a machine. Tap again to let go.'],
  ['Drag left','Move. Drag farther to sprint.'],
  ['Tap left','Crouch or stand. When scoped, lower the rifle.'],
  ['Hold left','Hold still for half a second to go prone. Repeat to stand. Drag to crawl.'],
  ['Drag right','Look around and aim.'],
  ['Tap right','Raise the scope. Tap again to fire.'],
  ['Hold right','Hold your breath. Release after a steady hold to fire. Drag away to cancel.'],
  ['Two fingers','Pinch or spread to adjust the scope zoom.'],
  ['Tap ammo','Reload. Tap the weapon name to switch to your pistol.'],
  ['Thermal and Echo','Toggle thermal vision or place a sound decoy at your aim point.'],
  ['Jam','Cut CROWN Link for 6 s. Costs 60% thermal power.'],
  ['Mission name','Map and pause. On T3, pinch to zoom, drag to pan, tap to plot a route.'],
];
const keyboard=[
  ['E · N','Use the nearest object, climb, drag or hack. N transfers between safe pads.'],
  ['B · V · J','Binoculars, pilot drone or cycle hacked cameras. Fire or aim to exit.'],
  ['E · C','In flight, climb or descend. Steer with W A S D, rotate the camera with the mouse.'],
  ['H · Y','Scan for 6 s or cycle scope zeroing up to 400 m.'],
  ['3 · 4','Select payload A or B. Repeat for standard ammo.'],
  ['5 · 6','Patch or set up an emitter. Tag a unit, aim at it and press 6 to link. Fire both or press 6 again.'],
  ['7 · 8 · 9','Trip sensor, arc grenade or single-target lure.'],
  ['W A S D','Move. Hold Shift to sprint.'],
  ['Mouse','First left click activates mouse look without firing. Drag to aim if the pointer stays free.'],
  ['Right click · Space','Raise or lower the scope.'],
  ['Left click · F','Fire.'],
  ['Shift · Ctrl','Hold your breath while scoped.'],
  ['Wheel · + / −','Adjust zoom.'],
  ['Z','Go prone or stand up.'],
  ['C · R · Q','Crouch, reload or switch weapons.'],
  ['T · G','Toggle thermal vision or deploy an Echo.'],
  ['X','Jam CROWN Link for 6 s. Costs 60% thermal power.'],
  ['M · Esc','Map and pause. On T3, scroll to zoom, drag to pan. C on the map locates Enzo.'],
];
const beruehrung=[
  ['Kit','Spezialmunition, Ausrüstung und Optik im Rucksack. Mit zwei Fingern zoomen.'],
  ['Spähdrohne','Links ziehen zum Fliegen, rechts zum Schwenken. Pfeil halten für die Höhe. Mit Einholen zurück.'],
  ['Aktion','Leiter nutzen, Wracks ziehen, Minen entschärfen oder Maschinen hacken. Erneut tippen zum Loslassen.'],
  ['Links ziehen','Gehen. Weiter ziehen zum Sprinten.'],
  ['Links tippen','In die Hocke gehen oder aufstehen. Im Visier zurück zur Übersicht.'],
  ['Links halten','Eine halbe Sekunde ruhig halten zum Hinlegen. Wiederholen zum Aufstehen. Ziehen zum Kriechen.'],
  ['Rechts ziehen','Blick drehen und zielen.'],
  ['Rechts tippen','Visier öffnen. Im Visier schießen.'],
  ['Rechts ruhig halten','Atem anhalten. Nach ruhigem Halten beim Loslassen schießen. Wegziehen bricht den Schuss ab.'],
  ['Zwei Finger','Zum Zoomen im Visier spreizen oder zusammenziehen.'],
  ['Munition antippen','Nachladen. Für die Pistole auf den Waffennamen tippen.'],
  ['Stören','CROWN Link 6 s stören. Kostet 60 % des Wärmebildakkus.'],
  ['Wärme und Echo','Wärmebild einblenden oder eine Geräuschquelle am Ziel platzieren.'],
  ['Auftragsname','Karte und Pause. In T3 mit zwei Fingern zoomen, ziehen und per Tipp eine Route setzen.'],
];
const tastatur=[
  ['E · N','Benutzen, klettern, ziehen oder hacken. Mit N zwischen gesicherten Punkten wechseln.'],
  ['B · V · J','Fernglas, eigene Drohne oder gekaperte Kameras. Mit Feuer oder Zielen zurück.'],
  ['E · C','Im Flug steigen oder sinken. Mit W A S D steuern und die Kamera mit der Maus schwenken.'],
  ['H · Y','6 Sekunden scannen oder Visier bis 400 m einstellen.'],
  ['3 · 4','Spezialmunition A oder B laden. Erneut drücken für Standard.'],
  ['5 · 6','Heilen oder Sender aufstellen. Markierte Einheit anvisieren und mit 6 koppeln. Gemeinsam feuern oder erneut 6 drücken.'],
  ['7 · 8 · 9','Sensormine, Impulsgranate oder einzelnen Gegner weglocken.'],
  ['W A S D','Bewegen. Mit Umschalt sprinten.'],
  ['Maus','Der erste Linksklick aktiviert die Maus ohne Schuss. Ohne Mausfang zum Zielen ziehen.'],
  ['Rechtsklick · Leertaste','Visier aufsetzen oder absetzen.'],
  ['Linksklick · F','Schießen.'],
  ['Umschalt · Strg','Im Visier den Atem anhalten.'],
  ['Mausrad · + / −','Zoom einstellen.'],
  ['Z','Hinlegen oder aufstehen.'],
  ['C · R · Q','Hocken, nachladen, Waffe wechseln.'],
  ['X','CROWN Link 6 s stören. Kostet 60 % des Wärmebildakkus.'],
  ['T · G','Wärmebild einblenden oder Echo auslösen.'],
  ['M · Esc','Karte und Pause. In T3 per Mausrad zoomen und ziehen. C zentriert die Karte auf Enzo.'],
];


// Refresh live bindings only when the user changes language. World data,
// equipment stats, mission progress and running audio remain untouched.
export function localize(value){
  setLanguage(value);
  chapters=t(operations,einsaetze).map((text,i)=>({...text,clock:locations[i][0],temp:locations[i][1]}));
  targets=t(['','Patrol bot','Command unit','Sentry','Relay','Power cell','Drone','Plate','Terminal','Lumo','Black box','Supplies','Warden','Jammer'],
    ['','Suchbot','Leitroboter','Turmbot','Relais','Speicher','Drohne','Scheibe','Terminal','Lumo','Blackbox','Nachschub','Panzerbot','Störsender']);
  [t('Camera','Kamera'),t('Turret','Geschützturm'),t('Mortar','Mörser'),t('Fuse','Sicherung'),t('Mine','Mine'),'Aegis',t('Battery','Batterie')].forEach((v,i)=>targets[K.CAMERA+i]=v);
  [t('Safe pad','Sicherungspunkt'),t('Service panel','Wartungskonsole'),t('Ladder','Leiter'),t('Code vault','Codetresor'),t('Valve','Ventil'),t('Route chart','Kurskarte')].forEach((v,i)=>targets[K.PAD+i]=v);
  keyNames=t(['Standard','Veteran','Rookie'],['Standard','Veteran','Einstieg']);
  grades=t(['Power saver','Balanced','High','Auto'],['Sparmodus','Ausgewogen','Hoch','Automatisch']);
  helpTouch=t(touch,beruehrung);
  helpPC=t(keyboard,tastatur);
  guns.forEach((g,i)=>{[g.type,g.tag,g.detail]=t(equipment,ausruestung)[i];});
  robots.forEach((r,i)=>{
    r.name=targets[r.kind];
    [r.type,r.note]=t(intel,daten)[i];
  });
}
localize(0);
