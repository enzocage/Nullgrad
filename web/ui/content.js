import { K } from '../host/layout.js';

export const chapters=[
  {name:'Übungsplatz',area:'Station Nord',clock:'11:05',temp:'−08°',weather:'Klar',
   story:'Teste das Impulsgewehr an fünf Scheiben. Zwei laufen auf Schienen. Halte den orangefarbenen Punkt bei einem bewegten Ziel ein Stück voraus.',
   goals:['Fünf Scheiben treffen','Für drei Sterne genügen fünf Schüsse'],cue:'Triff alle fünf Scheiben'},
  {name:'Funkstille',area:'Kaldvik',clock:'06:12',temp:'−17°',weather:'Morgenrot',
   story:'Seit dem Sonnensturm blockieren die Wartungsroboter von Svaløy den Funk. Du bist als einziger Mensch im Sperrgebiet. Öffne für Mara die Verbindung zur Polarstation.',
   goals:['Den orangefarbenen Leitroboter abschalten','Das Relais vor der Schüssel deaktivieren','Den Abholpunkt am Osthang erreichen'],cue:'Leitroboter und Relais abschalten'},
  {name:'Treibgut',area:'Hafen Varg',clock:'16:48',temp:'−11°',weather:'Abendrot',
   story:'Mara hat ein führerloses Schiff entdeckt. Der Ladebot will mit den letzten Akkus der Insel auslaufen. Sobald du das erste Ziel ausschaltest, beginnt die Abfahrt.',
   goals:['Den Ladebot am Kai abschalten','Vor dem Ablegen beide roten Speicher entladen','Zum Abholpunkt am Westhang gehen'],cue:'Ladebot und zwei Speicher abschalten'},
  {name:'Spiegelbruch',area:'Observatorium',clock:'10:23',temp:'−24°',weather:'Schneefall',
   story:'Aus dem Observatorium kommt ein Hilferuf in Maschinencode. Der Störsender und eine fliegende Sensordrohne blockieren das Signal. Hole die Aufzeichnung am Terminal ab.',
   goals:['Den Störsender abschalten','Die Sensordrohne deaktivieren','Am Terminal 2,3 Sekunden warten','Den Abholpunkt im Osten erreichen'],cue:'Störsender, Drohne und Terminal'},
  {name:'Nachtwache',area:'Pass Helle',clock:'23:31',temp:'−28°',weather:'Polarlicht',
   story:'Der kleine Reparaturroboter Lumo hat den Hilferuf gesendet. Er trägt den Startcode des Kraftwerks. Schalte erst die beiden Turmroboter ab und halte Lumo aus der Schusslinie.',
   goals:['Beide Turmroboter abschalten','Zum türkisfarbenen Lumo gehen und warten','Mit Lumo zum Westpass'],cue:'Turmroboter abschalten, Lumo schützen'},
  {name:'Letztes Licht',area:'Kraftwerk Eira',clock:'07:42',temp:'−20°',weather:'Schneetreiben',
   story:'Mit Lumos Code kannst du das Stromnetz neu starten. Trenne den Hauptroboter von den Relais. Nach dem letzten Ziel bleiben 90 Sekunden, bis die Schutzschleusen schließen.',
   goals:['Den Hauptroboter abschalten','Beide Relais deaktivieren','Das Terminal zwischen den Generatoren erreichen','In 90 Sekunden zum Ostpass'],cue:'Hauptroboter, zwei Relais und Terminal'}
];

export const guns=[
  {name:'Ravn M5',type:'Impulsgewehr',tag:'Präzision',capacity:5,speed:318,power:142,cycle:1.24,noise:89,
   detail:'Ein starker Impuls legt die meisten Roboter sofort still. Die Spulen brauchen danach eine kurze Ladepause.'},
  {name:'Lynx SD',type:'Schallgedämpft',tag:'Tarnung',capacity:7,speed:250,power:101,cycle:.87,noise:19,
   detail:'Ein leiser Impuls verrät selten deinen Standort. Bei Seitenwind braucht die langsamere Ladung mehr Vorhalt.'},
  {name:'Storm K10',type:'Halbautomatik',tag:'Tempo',capacity:10,speed:350,power:88,cycle:.32,noise:104,
   detail:'Die Spulen laden schnell nach. Das starke Summen der Impulse weckt die Sensoren der ganzen Station.'},
  {name:'Kite P12',type:'Impulspistole',capacity:12,speed:185,power:51,cycle:.24,noise:13},
];
export const targets=['','Suchbot','Leitroboter','Turmbot','Relais','Speicher','Drohne','Scheibe','Terminal','Lumo','Blackbox','Nachschub','Panzerbot','Störsender'];
export const targetName=(m,k)=>k===K.DIRECTOR&&m===2?'Ladebot':k===K.DIRECTOR&&m===5?'Hauptroboter':targets[k]||'Ziel';
export const isUse=k=>k>=K.TERMINAL && k<=K.SUPPLY;
export const isWalker=k=>k===K.PATROL||k===K.SENTRY||k===K.WARDEN||k===K.DIRECTOR;
export const sensor=k=>isWalker(k)?2.44:k===K.GUIDE_BOT?1.69:k===K.DRONE?.41:k===K.DISK?2.16:k===K.SUPPLY||k===K.INTEL?.75:k===K.CELL?1.14:2.06;
export const keyNames=['Standard','Veteran','Einstieg'];
export const grades=['Sparmodus','Ausgewogen','Hoch','Automatisch'];
export const pad=n=>String(n).padStart(2,'0');
export const clock=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60));
export const decimal=n=>n.toFixed(1).replace('.',',');
export const points=n=>Math.floor(n).toLocaleString('de-DE');

export const helpTouch=[
  ['Links ziehen','Gehen. Weiter ziehen zum Sprinten.'],
  ['Links tippen','In die Hocke gehen oder aufstehen. Im Visier zurück zur Übersicht.'],
  ['Rechts ziehen','Blick drehen und zielen.'],
  ['Rechts tippen','Visier öffnen. Im Visier schießen.'],
  ['Rechts ruhig halten','Atem anhalten. Nach ruhigem Halten beim Loslassen schießen. Wegziehen bricht den Schuss ab.'],
  ['Zwei Finger','Zum Zoomen im Visier spreizen oder zusammenziehen.'],
  ['Munition antippen','Nachladen. Für die Pistole auf den Waffennamen tippen.'],
  ['Wärme und Echo','Wärmebild einblenden oder eine Geräuschquelle am Ziel platzieren.'],
  ['Auftragsname','Karte und Pause öffnen.'],
];
export const helpPC=[
  ['W A S D','Bewegen. Mit Umschalt sprinten.'],
  ['Maus','Umsehen. Ohne Mausfang mit gedrückter Taste ziehen.'],
  ['Rechtsklick · Leertaste','Visier aufsetzen oder absetzen.'],
  ['Linksklick · F','Schießen.'],
  ['Umschalt · Strg','Im Visier den Atem anhalten.'],
  ['Mausrad · + / −','Zoom einstellen.'],
  ['C · R · Q','Hocken, nachladen, Waffe wechseln.'],
  ['T · G','Wärmebild einblenden oder Echo auslösen.'],
  ['M · Esc','Karte und Pause öffnen.'],
];
// Machine notes are written in Mara's voice. Values refer to daytime at
// standard difficulty before discovery, while the player stands upright.
export const robots=[
  {kind:K.DIRECTOR,name:'Leitroboter',type:'Koordination',code:'K2',color:'#ff6a36',integrity:105,sight:51,
   note:'Die orange Panzerung erkennst du selbst im Schneetreiben. Am Hafen steuert er den Frachter, in Eira verriegelt er das Kraftwerk. Der helle Sensor sitzt über dem Brustkern.'},
  {kind:K.PATROL,name:'Suchbot',type:'Patrouille',code:'K1',color:'#ff914f',integrity:85,sight:51,
   note:'Er hört deine Schritte, wenn du sprintest. Lenke ihn mit einem Echo ab und schleich an ihm vorbei. Solange er dich nur hört, kennt er deine genaue Position nicht.'},
  {kind:K.SENTRY,name:'Turmbot',type:'Fernüberwachung',code:'K3',color:'#f9a89a',integrity:85,sight:74,
   note:'Die beiden Antennen verraten ihn. Er hat die größte Sichtweite und bleibt auf seinem Turm. Die weißen Platten verschwinden fast im Schnee. Das Wärmebild hilft dir.'},
  {kind:K.WARDEN,name:'Panzerbot',type:'Anlagenschutz',code:'K4',color:'#ffcc61',integrity:166,sight:51,
   note:'Der goldene Rahmen hält selbst einem starken Impuls stand. Warte, bis er sich zu dir dreht. Seine violette Kameralinse ist seine Schwachstelle.'},
  {kind:K.DRONE,name:'Drohne',type:'Luftaufklärung',code:'D1',color:'#ff8c56',integrity:85,sight:68,
   note:'Ihr Sensor sieht in alle Richtungen. Sie kann selbst keine Impulse abfeuern, warnt aber die ganze Station. Beobachte ihre Flugkurve, bevor du das Gelände betrittst.'},
  {kind:K.GUIDE_BOT,name:'Lumo',type:'Reparatur',code:'L1',color:'#77ebd1',integrity:36,sight:0,
   note:'Den Kleinen haben wir zusammengebaut. Siehst du die beiden türkisfarbenen Augen? Halte ihn aus der Schusslinie. Wenn die Türme aus sind, bleib kurz neben ihm. Er erkennt dich.'},
];
