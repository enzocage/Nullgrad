import {stageLabel} from './objectives.js';
import { fieldKit } from './gear.js';
import { t as tr, lineText, lineRole } from '../host/language.js';
import { songs } from '../host/menu.js';
import { resource } from '../host/media.js';
import { dialogue } from '../host/dialogue.js';
import { recordings, incidents, memories, titleFor } from '../host/story.js';
import { K } from '../host/layout.js';
import { chapters, guns, robots, keyNames, grades, pad, clock, points, decimal, targetName, helpPC, helpTouch, fieldOrder, nodeName, tacticalTier, tierName, tierDetail } from './content.js';
import { icon as i } from './icons.js';

export const action=(id,label,mark='',extra='')=>
  `<button type="button" class="action ${extra}" data-act="${id}">${mark?i(mark):''}<span>${label}</span></button>`;

export const primary=(id,label)=>
  `<button class="primary" data-act="${id}"><span>${label}</span>${i('go')}</button>`;
const tool=(id,name,label,attr='')=>
  `<button class="tool" aria-label="${label}" title="${label}" data-act="${id}" ${attr}>${i(name)}</button>`;
const mark=`<img width="42" height="42" class="crest" src="${resource('assets/icons/mark.svg')}" alt="">`;
const stars=n=>`<span class="stars" aria-label="${n} ${tr("of 3 stars","von 3 Sternen")}">${[1,2,3].map(v=>i('star',v<=n?'earned':'')).join('')}</span>`;
const station=(m)=>`<span class="station">${i('pin')} ${chapters[m].area}<b>/</b>${chapters[m].clock} <b>/</b> ${chapters[m].temp} C</span>`;
export function isFull(){return !!(document.fullscreenElement||document.webkitFullscreenElement);}
const fullTool=()=>globalThis.document&&location.hostname!=='appassets.androidplatform.net'&&
  (document.fullscreenEnabled||document.webkitFullscreenEnabled)?
  tool('fullscreen',isFull()?'restore':'fullscreen',isFull()?tr("Exit full screen","Vollbild beenden"):tr("Full screen","Vollbild")):'';
const audioTool=o=>tool('audio',o.muted||o.volume===0?'mute':'sound',o.muted||o.volume===0?tr("Unmute","Ton einschalten"):tr("Mute","Stummschalten"));
const robotTool=()=>action('robots',tr("Robots","Roboter"),'robot','models-open');
const optionTool=()=>tool('settings','sliders',tr("Settings","Einstellungen"));
const header=(title,o,side='')=>`<header class="subhead">${action('back',tr("Back","Zurück"),'back','back')}
  <div class="subline"></div><h1>${title}</h1>
  <div class="utility">${side}${audioTool(o)}${fullTool()}</div></header>`;

const player=({name,seconds})=>`<button type="button" class="title-track" data-act="soundtrack"
    aria-label="${tr('Play '+name,name+' abspielen')}" aria-pressed="false">
    <span class="track-key">${i('play')}${i('pause')}</span>
    <span class="track-name">${name}</span>
    <canvas aria-hidden="true" class="meter" width="220" height="56"></canvas>
    <time class="track-clock" aria-hidden="true">${clock(seconds)}</time>
  </button>`;

const starTotal=K.LAST_MISSION*3, reports=K.LAST_MISSION+1;
const campaigns=[
  {name:()=>tr('Northern Command','Nordkommando'),ids:[1,2,3,4,5]},
  {name:()=>tr('Silent Current','Stille Strömung'),ids:[6,7,8]},
  {name:()=>tr('Glass Horizon','Glashorizont'),ids:[9,10,11]},
  {name:()=>tr('Low Tide','Ebbe'),ids:[12,13,14,15]},
];
const rank=m=>`<span class="rank" data-tier="${tacticalTier(m)}" aria-label="${tr('Tactical tier','Taktikstufe')} ${tacticalTier(m)}" title="${tierName(m)}">T${tacticalTier(m)}<b></b><b></b><b></b></span>`;
const tierText=m=>tr('Tactics ','Taktik ')+tacticalTier(m)+' / 3';
const campaignFor=m=>campaigns.find(c=>c.ids.includes(m))||campaigns[0];
function campaignTabs(p,selected,action){
  return `<nav class="campaign-tabs" aria-label="${tr('Campaigns','Kampagnen')}">
    ${campaigns.map((c,i)=>{
      const wins=c.ids.filter(j=>p.best[j].wins).length;
      const start=c.ids.find(j=>!p.best[j].wins)||c.ids[0];
      return `<button data-act="${action}" data-value="${start}" data-campaign="${i+1}" aria-pressed="${c===selected}">
        ${rank(c.ids[0])}${c.name()}<small>${wins} / ${c.ids.length}</small></button>`;
    }).join('')}
  </nav>`;
}

export function home(profile,paused){
  const o=profile.options, m=paused?.mission||o.mission, mission=chapters[m];
  return `<section class="home">
    <header class="mainhead">
      <div class="brand">${mark}<span>${tr("Northern Command","Nordkommando")}</span></div>
      <div class="utility">
        <button class="score" data-act="missions" title="${tr("Campaign stars","Sterne der Kampagne")}" aria-label="${profile.stars} ${tr("of "+starTotal+" stars, open missions","von "+starTotal+" Sternen, Aufträge öffnen")}">
          ${i('star','earned')}<strong>${pad(profile.stars)}</strong><span>/ ${starTotal}</span>
        </button>
        ${tool('archive','radio',tr("Comms archive","Funkarchiv"))}${audioTool(o)}${fullTool()}${optionTool()}
      </div>
    </header>
    <div class="hero">
      <div class="eyebrow"><span></span>Operation</div>
      <h1 class="wordmark">
        <img src="${resource('assets/wordmark.svg')}" alt="Nullgrad" width="546" height="104" draggable="false">
        <img src="${resource('assets/wordmark.svg')}" alt="" aria-hidden="true" class="cut" width="546" height="104" draggable="false">
        <span class="code-light" aria-hidden="true"></span>
      </h1>
      <nav class="actions" aria-label="${tr("Main menu","Hauptmenü")}">
        ${paused?primary('recover',tr("Resume","Fortsetzen")):primary('start',tr("Start mission","Einsatz starten"))}
        ${action('missions',tr("Missions","Aufträge"),'map')}
        ${action('armory',tr("Loadout","Ausrüstung"),'briefcase')}
        ${action('training',tr("Firing range","Übungsplatz"),'target')}
        ${action('help',tr("Controls","Steuerung"),'gamepad')}
      </nav>
    </div>
    <footer class="homefoot">
      <button class="current" data-act="missions">
        <span class="diamond"></span><span class="id"><span>${tr("Mission","Auftrag")} </span>${pad(m)}</span>
        <span class="separator"></span><strong>${mission.name}</strong>${paused?clock(paused.time):''}${i('right')}
      </button>
      ${player(songs.home)}
      <div class="where">${station(m)}</div>
    </footer>
  </section>`;
}

const chapterLine=(mission,j,selected,record)=>`<button class="entry ${j===selected?'selected':''}"
  aria-pressed="${j===selected}" data-act="choose" data-value="${j}">
  <span class="entry-index">${pad(j)}${rank(j)}</span>
  <span class="entry-data"><strong>${mission.name}</strong><small>${mission.area}</small></span>${stars(record.stars)}</button>`;
const join=items=>items.join('');

function orderStatus(w){
  if(w.tactics.order===K.ORDER_FAILED)return tr('Order missed','Zusatz verpasst');
  if(w.tactics.order===K.ORDER_MET)return tr('Order complete','Zusatz erfüllt');
  return fieldOrder(w.mission);
}
const linkHelp=()=>tr('Witnesses call in shutdowns. Repeated fire can reveal your position. Jam the link or disable the sector nodes.',
  'Zeugen melden Ausfälle. Wiederholte Schüsse können dich verraten. Störe den Funk oder schalte die Netzknoten aus.');

const fromPad=(m,saved)=>saved&&saved.world.mission===m?
  `<button class="action from-pad" data-act="fromPad" data-value="${m}">${i('pin')}<span>${tr('Checkpoint','Sicherung')} ${saved.world.done}/${saved.world.total}</span></button>`:'';
export function missions(profile,saved){
  const o=profile.options,m=o.mission,chapter=chapters[m],record=profile.best[m];
  const campaign=campaignFor(m),linked=o.linked||m>5;
  return `<section class="page tour">
    ${header(tr("Missions","Aufträge"),o,player(songs.missions)+robotTool())}
    ${campaignTabs(profile,campaign,'choose')}
    <div class="split">
      <aside class="selection">
        <div class="rail-title">${campaign.name()} <span>${campaign.ids.filter(j=>profile.best[j].wins).length} / ${campaign.ids.length}</span></div>
        <nav class="entries">${join(campaign.ids.map(j=>chapterLine(chapters[j],j,m,profile.best[j])))}</nav>
        <div class="record">${i('star','earned')} ${profile.stars} / ${starTotal} <span>${tr("Stars earned","Erhaltene Sterne")}</span></div>
      </aside>
      <article class="brief dossier">
        <div class="art"><img src="${resource('assets/scenes/'+m+'.webp')}" alt="${chapter.area}" draggable="false">
          <div class="plate"><div class="kicker">${tr("Mission","Auftrag")} ${pad(m)} · ${tierText(m)}</div><h2>${chapter.name}</h2></div>
          ${station(m)}
          <button class="listen" data-act="archive">${i('radio')} ${tr("Comms archive","Funkarchiv")}</button>
        </div>
        <div class="order-bar">
          <button data-act="link" ${m>5?'disabled':''} aria-pressed="${linked}" title="${linkHelp()}">${i('radio')} CROWN Link <b>${m>5?i('lock'):linked?tr('On','An'):tr('Off','Aus')}</b></button>
          <span class="order-text ${profile.orders[m]?'achieved':''}">${linked?i(profile.orders[m]?'check':'order')+fieldOrder(m):tr('Classic rules','Klassische Regeln')}</span>
        </div>
        <div class="scroll details" tabindex="0">
          <div class="tier-detail">${rank(m)}<span><b>${tierText(m)} · ${tierName(m)}</b> · ${tierDetail(m)}</span></div>
          ${fromPad(m,saved)}
          <p>${chapter.story}</p>
          ${m>=K.T3?`<p class="field-summary">${tr('600 × 600 m · 8 halls · 21 patrol routes · 5 stages','600 × 600 m · 8 Hallen · 21 Routen · 5 Phasen')}</p>`:''}
          <ul class="tasks">${join(chapter.goals.map(t=>`<li>${t}</li>`))}</ul>
          <div class="bonus">${i('star')} Bonus <span>${tr("Recover the black box · Stay undetected","Blackbox bergen · Unentdeckt bleiben")}</span></div>
          ${linked?`<div class="bonus">${i('radio')} ${tr('Nodes','Netz')} <span>${nodeName(m)}</span></div>
          <div class="bonus">${i('order')} +${K.ORDER_BONUS} <span>${tr('Extract after completing the field order','Zusatzauftrag erfüllen und abziehen')} · ${profile.orders.filter(Boolean).length} / ${K.LAST_MISSION}</span></div>`:''}
          ${m>=K.T3?`<div class="bonus">${i('pin')} +250 <span>${tr('Per extra objective secured together. Use a green pad for a checkpoint.','Je gemeinsam gesichertem weiteren Ziel. Grüne Punkte speichern den Einsatz.')}</span></div>
          <div class="bonus">${i('robot')} +750 <span>${tr('Recover the box before disabling the rogue interceptor.','Erst die Blackbox bergen, dann den abtrünnigen Bot stoppen.')}</span></div>`:''}
          ${record.wins?`<div class="bonus">${i('clock')} ${tr("Best time","Bestzeit")} <span>${clock(record.time)} · ${points(record.score)} ${tr("points","Punkte")}</span></div>`:''}
        </div>
        <footer class="launch">${action('armory',guns[o.kit].name,'briefcase','ghost')}${primary('start',tr("Start mission","Einsatz starten"))}</footer>
      </article>
    </div>
  </section>`;
}

function meter(name,value,n){
  return `<div class="meter"><div>${name}<b>${value}</b></div><div class="gauge"><span style="width:${Math.round(n*100)}%"></span></div></div>`;
}
export function pack(profile){
  return `<section class="page kit-page">${header(tname(),profile.options,player(songs.armory))}${fieldKit(profile)}</section>`;
}
const tname=()=>tr('Field kit','Feldset');
export function armory(profile){
  const o=profile.options,gun=guns[o.kit];
  return `<section class="page">
    ${header(tr("Loadout","Ausrüstung"),o,player(songs.armory)+robotTool())}
    <div class="split kits">
      <aside class="selection">
        <div class="rail-title">${tr("Primary weapon","Primärwaffe")} <span>${pad(o.kit+1)} / 03</span></div>
        <nav class="entries">${join(guns.slice(0,3).map((g,j)=>`<button class="entry ${o.kit===j?'selected':''}"
          data-act="kit" data-value="${j}" aria-pressed="${o.kit===j}"><span class="entry-index">${pad(j+1)}</span>
          <span class="entry-data"><strong>${g.name}</strong><small>${g.type}</small></span>${i(o.kit===j?'check':'right')}</button>`))}
        </nav>
        <div class="gear-note"><span class="kicker">${tr("Standard issue","Immer dabei")}</span><strong>Kite P12</strong>
          <p>${tr("Pulse pistol · 12 rounds","Impulspistole · 12 Ladungen")}</p><p>${tr("Thermal optics · 3 Echo decoys","Wärmesicht · 3 Echos")}</p></div>
      </aside>
      <article class="dossier">
        <div class="art table">
          <div id="turntable" tabindex="0" role="img" aria-label="${tr("3D view of","3D-Ansicht von")} ${gun.name}. ${tr("Drag or use arrow keys to rotate.","Ziehen oder Pfeiltasten zum Drehen.")}"></div>
          <div class="plate"><div class="kicker">${gun.tag}</div><h2>${gun.name}</h2></div>
          <span class="drag">${i('rotate')} ${tr("Drag to rotate","Ziehen zum Drehen")}</span>
        </div>
        <div class="scroll details" tabindex="0">
          <p>${gun.detail}</p>
          <div class="meters">
            ${meter(tr("Power","Wirkung"),gun.power,gun.power/150)}
            ${meter(tr("Magazine","Magazin"),gun.capacity+tr(" rounds"," Schuss"),gun.capacity/10)}
            ${meter(tr("Cycle time","Tempo"),decimal(gun.cycle)+' s',.26/gun.cycle)}
            ${meter(tr("Audible range","Reichweite des Schalls"),gun.noise+' m',gun.noise/110)}
          </div>
        </div>
        <footer class="launch">${action('pack',tname(),'briefcase','ghost')}${action('training',tr('Range','Übung'),'target','ghost')}${primary('back',tr("Equip","Ausrüsten"))}</footer>
      </article>
    </div>
  </section>`;
}

const settingHeading=title=>`<div class="rail-title">${title}</div>`;
function slider(o,id,name,min=0,max=100) {
  return `<label class="row"><span>${name}</span><input type="range" min="${min}" max="${max}" data-option="${id}" aria-label="${name}" value="${o[id]}"><output>${o[id]} %</output></label>`;
}
function toggle(o,id,name){
  return `<label class="row"><span>${name}</span><input type="checkbox" role="switch" aria-label="${name}" data-option="${id}" ${o[id]?'checked':''}></label>`;
}
function cycle(o,id,name,values){
  return `<label class="row"><span>${name}</span><select data-option="${id}" aria-label="${name}">${join(values.map((v,j)=>`<option value="${j}" ${j===o[id]?'selected':''}>${v}</option>`))}</select></label>`;
}
export function settings(profile,inGame){
  const o=profile.options;
  return `<section class="page">
    ${header(tr("Settings","Einstellungen"),o)}
    <div class="sheet scroll">
      <div>
        ${settingHeading(tr('Language','Sprache'))}
        ${cycle(o,'language',tr('Menu language','Menüsprache'),['English','Deutsch'])}
        ${cycle(o,'subtitleLanguage',tr('Subtitle language','Untertitelsprache'),[tr('Match menu','Wie Menü'),'English','Deutsch'])}
        ${toggle(o,'captions',tr("Subtitles","Untertitel"))}
        <p>${tr('Voices are in English. Data messages stay visible when subtitles are off.','Die Stimmen sind englisch. Datennachrichten bleiben auch ohne Untertitel sichtbar.')}</p>
        ${settingHeading(tr("Controls","Steuerung"))}
        ${slider(o,'sensitivity',tr("Sensitivity","Empfindlichkeit"),20,200)}
        ${slider(o,'scopeSpeed',tr("Scope sensitivity","Im Visier"),20,160)}
        ${toggle(o,'assist',tr("Touch aim assist","Zielhilfe bei Touch"))}
        ${toggle(o,'lefty',tr("Swap touch sides","Touchseiten tauschen"))}
        ${toggle(o,'invert',tr("Invert vertical look","Blick vertikal umkehren"))}
        ${toggle(o,'haptics',tr("Touch vibration","Vibration bei Touch"))}
        ${settingHeading(tr("Audio","Ton"))}
        ${slider(o,'volume',tr("Master volume","Lautstärke"))}
        ${slider(o,'music',tr("Music","Filmmusik"))}
        ${slider(o,'speech',tr("Comms volume","Funkstimmen"))}
      </div>
      <div>
        ${settingHeading(tr("Gameplay","Spiel"))}
        ${cycle(o,'difficulty',tr("Difficulty","Schwierigkeit"),keyNames)}
        <p id="difficulty-hint">${difficultyHint(o.difficulty,inGame)}</p>
        ${toggle(o,'linked','CROWN Link')}
        <p>${linkHelp()} ${tr('Optional in missions 1–5. Always active in missions 6–15.','Optional in Einsatz 1–5. In Einsätzen 6–15 immer aktiv.')}${inGame?tr(' Applies on your next deployment.',' Gilt ab dem nächsten Start.'):''}</p>
        ${toggle(o,'ballistics',tr("Impact dot","Treffpunkt im Visier"))}
        ${toggle(o,'hints',tr("Control hints","Bedienhinweise"))}
        ${settingHeading(tr("Display","Bild"))}
        ${cycle(o,'quality',tr("Graphics","Grafik"),grades)}
        ${cycle(o,'forest',tr('Winter trees','Winterwald'),tr(['Mixed forest','Nordmann fir','Silver fir','Subalpine fir','Korean fir'],['Mischwald','Nordmanntanne','Weißtanne','Felsentanne','Koreatanne']))}
        ${toggle(o,'reduced',tr("Reduce motion","Bewegung reduzieren"))}
        <p>${tr("Auto adjusts the resolution to keep the frame rate steady.","Automatisch passt die Auflösung während des Spiels an die Bildrate an.")}</p>
        ${settingHeading(tr("Storage","Speicher"))}
        ${action('offline',tr("Save offline","Offline speichern"),'download','ghost')}
        <p id="local-help" aria-live="polite"></p>
        <p class="saving">${i(profile.available?'check':'close')} ${profile.available?tr("Progress is saved on this device.","Fortschritt wird auf diesem Gerät gespeichert."):tr("This browser is blocking local saves.","Speichern ist im Browser derzeit gesperrt.")}</p>
      </div>
    </div>
    <footer class="buttons">${action('defaults',tr("Reset defaults","Standardwerte"),'retry','ghost')}${primary('back',tr("Done","Fertig"))}</footer>
  </section>`;
}
export function difficultyHint(n,inGame) {
  return [tr("Standard detection range and damage.","Normale Sichtweite und normale Trefferwirkung."),tr("Robots see farther and deal more damage. Earn 50% more points.","Roboter sehen weiter und treffen härter. 50 % mehr Punkte."),tr("Robots have shorter sight lines and deal less damage.","Kürzere Sichtweite der Roboter und weniger Schaden für dich.")][n]+
    (inGame?tr(" Applies on your next deployment."," Gilt ab dem nächsten Start."):'');
}
export function guide(profile,touch,inMatch=false){
  const o=profile.options;
  const rows=touch?helpTouch:helpPC;
  const swap=s=>!touch||!o.lefty?s:s.replace(/left|right|Links|Rechts/g,side=>({left:'right',right:'left',Links:'Rechts',Rechts:'Links'})[side]);
  return `<section class="page">
    ${header(tr("Controls","Steuerung"),o,inMatch?'':player(songs.help))}
    <div class="help-tabs">
      <button class="${touch?'on':''}" data-act="touch" aria-pressed="${touch}">Touch</button>
      <button class="${!touch?'on':''}" data-act="mouse" aria-pressed="${!touch}">${tr("Mouse &amp; keyboard","Maus &amp; Tastatur")}</button>
    </div>
    <div class="sheet scroll guide" tabindex="0">
      <dl>${join(rows.map(([title,text])=>`<div><dt>${swap(title)}</dt><dd>${text}</dd></div>`))}</dl>
      <div class="tips">
        <h3>${i('target')} ${tr("Range and wind","Entfernung und Wind")}</h3>
        <p>${tr("The orange dot estimates impact at the measured range. With the field kit, pale blue dots show drift in 100 m steps. Use Zero to shift the scale. Guided loads ignore wind and drop. Lead moving targets.","Orange zeigt den Treffpunkt für die gemessene Entfernung. Mit dem Feldset zeigen hellblaue Punkte den Versatz in 100-m-Schritten. Mit Visier änderst du die Einstellung. Lenkimpulse gleichen Wind und Schwerkraft aus. Halte bei Bewegung vor.")}</p>
        <h3>${i('eye')} ${tr("Recon","Aufklären")}</h3>
        <p>${tr("Hold a robot in the scope to tag it on your map. Its glowing sensor is a weak point. When the detection meter turns yellow, crouch or take cover. Thermal vision drains the battery.","Behalte einen Roboter kurz im Visier, um ihn auf der Karte zu markieren. Ein Treffer am leuchtenden Sensor ist besonders effektiv. Die gelbe Anzeige warnt vor Entdeckung. Ducke dich oder verschwinde hinter Deckung. Das Wärmebild verbraucht Akku.")}</p>
        <h3>${i('eye')} ${tr('Cover and noise','Tarnung und Geräusche')}</h3>
        <p>${tr('The eye shows your visibility relative to standing in the open. Drop prone in a juniper bush or a reed bed. The mint circles on the map mark these hiding places. A muzzle flash briefly exposes you. Only solid cover stops incoming fire.',
          'Das Auge zeigt deine Sichtbarkeit relativ zum aufrechten Stand im Freien. Lege dich ins Gebüsch oder Schilf. Mintfarbene Kreise markieren Verstecke auf der Karte. Das Mündungslicht verrät dich kurz. Nur feste Deckung stoppt Beschuss.')}</p>
        <p>${tr('In daylight with CROWN Link on, sentries see 104 m (136 m in T3) and patrols 51 m. At standard difficulty, sprinting carries 30 m, walking 13 m, crouching 3 m and crawling 1 m. Solid obstacles muffle steps. The dashed white ring shows how far a step can carry.',
          'Mit CROWN Link sehen Turmwachen bei Tag 104 m (136 m in T3) weit, Patrouillen 51 m. Auf Standard hört man Sprinten 30 m weit, Gehen 13 m, Schleichen 3 m und Kriechen 1 m. Hindernisse dämpfen Schritte. Der weiße gestrichelte Ring zeigt ihre Reichweite.')}</p>
        <h3>${i('radio')} CROWN Link</h3>
        <p>${tr('Within 11 m of a shutdown, a partner with a clear view calls the whole sector immediately. They converge on the firing point if the partner can see it. Jam before the shot or disable the node first. A tower stays on its platform and covers the search.',
          'Bis 11 m Abstand alarmiert eine Wache mit freier Sicht beim Ausfall ihres Partners sofort den Sektor. Sieht sie den Abschussort, rücken die Einheiten dorthin vor. Störe vor dem Schuss oder trenne zuerst den Netzknoten. Turmwachen sichern die Suche von oben.')}</p>
        <p>${linkHelp()} ${tr('A red fan on the map shows where a tagged machine can see you in your current stance. Darker overlaps mean several sensors cover the same ground.',
          'Auf der Karte siehst du die Sichtfelder markierter Roboter für deine aktuelle Haltung. Wo sich die Flächen überlagern, sehen dich mehrere Sensoren.')}</p>
        <p>${tr('When the uplink timer appears, disable the transmitting bot or tap Jam (X). A missed call gives patrols the location of the disabled machine. A sweep does not cost the stealth star until a robot sees you.',
          'Während des Countdowns kannst du den sendenden Roboter ausschalten oder auf Stören (X) tippen. Sonst suchen die Patrouillen beim ausgefallenen Roboter. Den Tarnstern verlierst du erst bei Sichtkontakt.')}</p>
        <p>${tr('A full trace sends patrols to your firing position. The M5 adds three bars, the K10 two and the suppressed weapons one. Move 9 m from the first shot, wait 12 s or jam the link. Jamming costs 60% of your battery. It blocks reports for 6 s. Robots still see and hear you.',
          'Bei voller Ortungsanzeige suchen die Roboter an deiner Feuerposition. Die M5 füllt drei Balken, die K10 zwei und die leisen Waffen einen. Wechsle den Standort um 9 m, warte 12 s oder störe den Funk. Stören kostet 60 % Akku und blockiert 6 s lang Meldungen. Roboter sehen und hören dich weiter.')}</p>
        <h3>${i('briefcase')} T3 · Low Tide</h3>
        <p>${tr('Match the number on a door to its district on the zoomed map. A yellow circle marks a search area. Tag a moving target or use a local scan to place its exact position on the map.',
          'Die Türnummer steht auch auf der vergrößerten Karte. Ein gelber Kreis markiert das Suchgebiet. Markiere ein bewegliches Ziel oder nutze den Nahscan, damit seine Position auf der Karte erscheint.')}</p>
        <p>${tr('Orange ladders lead to the roofs. Use E or the action beside Kit at the top or bottom. Crawl under striped gates. Shoot the fuse to shut down cameras, turrets and the jammer, or keep power on to access camera feeds from a service panel.',
          'Orange Leitern führen aufs Dach. Nutze oben oder unten E oder die Aktion neben Kit. Krieche unter gestreiften Toren durch. Ein Treffer auf die Sicherung deaktiviert Kameras, Geschütze und Störsender. Mit Strom kannst du die Kameras über eine Wartungskonsole kapern.')}</p>
        <p>${tr('Destroying the gatehouse jammer restores tags. Before the countdown ends, use any violet service panel, disable Aegis in the east or cut power. Otherwise Aegis restores the patrol radio. You can still stop it later.',
          'Zerstöre den Störsender am Torhaus, um wieder zu markieren. Nutze rechtzeitig eine violette Konsole, schalte Aegis im Osten aus oder kappe den Strom. Sonst übernimmt Aegis den Patrouillenfunk. Auch danach kannst du die Verbindung unterbrechen.')}</p>
        <p>${tr('At a green pad, use E once the area is clear. Recover the checkpoint from Missions, Pause or after failure. Deliver several objectives together for a bonus. N transfers to another secured pad if you carry no objectives. Your next save replaces the old checkpoint for this mission.',
          'Am grünen Punkt in Sicherheit E drücken. Lade den Stand unter Aufträge, in der Pause oder nach dem Scheitern. Mehrere Ziele gemeinsam abgeben bringt einen Bonus. Ohne offene Fracht wechselt N zu einem anderen gesicherten Punkt. Die nächste Sicherung ersetzt die letzte dieser Mission.')}</p>
        <p>${tr('A search calls in a reserve squad. Jam or disable the caller in five seconds. A sighting can bring mortar fire. Get under a roof or leave the 11 m impact area. Use the scan mask to find mines. Approach carefully to disarm them with E.',
          'Bei einer Suche wird Verstärkung gerufen. Störe den Funk oder stoppe den Sender in fünf Sekunden. Bei Sichtkontakt droht Mörserfeuer. Suche ein Dach oder verlasse den Radius von 11 m. Scanne nach Minen und entschärfe sie vorsichtig mit E.')}</p>
        <h3>${i('map')} ${tr("Objectives and extraction","Rückweg")}</h3>
        <p>${tr("Disable all orange targets first. Approach the blue marker and hold your position there. When all objectives are complete, follow the green marker to extraction.","Orange Rauten markieren Ziele. Sichere zuerst alle orange markierten Ziele. Geh danach zum blauen Ziel und bleib kurz in seiner Nähe. Sobald alle Ziele erfüllt sind, folge der grünen Markierung zum Abholpunkt.")}</p>
        <p>${tr("Tap the map while paused to set a waypoint. Follow the violet route and the turn arrow on your compass. Tap the waypoint again to clear it.","Tippe auf die Karte in der Pause. Eine violette Route führt zum gewählten Punkt. Der Pfeil am Kompass zeigt die nächste Kurve. Tippe erneut auf den Punkt, um ihn zu entfernen.")}</p>
        <p>${tr("Each black box holds intelligence on CROWN. Earn an extra star for recovering it and one for staying undetected. Supply crates restore health and ammunition.","Jede Blackbox liefert Informationen zu CROWN. Berge sie und bleib unentdeckt, um je einen weiteren Stern zu erhalten. Nachschubkisten füllen Gesundheit und Reserven auf.")}</p>
      </div>
    </div>
    <footer class="buttons">${action('settings',tr("Settings","Einstellungen"),'sliders','ghost')}${primary('back',tr("Got it","Verstanden"))}</footer>
  </section>`;
}

export function pause(profile,w,mark,saved){
  const m=w.mission, chapter=chapters[m];
  const replay=mark?action('replay',tr("Slow motion","Zeitlupe"),'play','models-open watch'):'';
  return `<section class="page">
    ${header(tr("Mission paused","Einsatz pausiert"),profile.options,fromPad(m,saved)+replay+optionTool())}
    <div class="split paused">
      <div class="pauseside">
        <div class="kicker">${m?tr('Mission ','Auftrag ')+pad(m):'Training'} · ${keyNames[w.difficulty]}${m?' · '+tierText(m):''}</div>
        <h2>${chapter.name}</h2>
        <p>${m>=K.T3?stageLabel(w)+' · '+w.ops.banked+'/'+w.total+' '+tr('banked','gesichert'):w.done+' / '+w.total+' '+tr("objectives","Ziele")} · ${clock(w.time)}</p>
        ${w.tactics?.linked?`<div class="pause-order" data-status="${w.tactics.order}">${i('order')}<span>${orderStatus(w)}</span></div>`:''}
        <nav class="actions">
          ${primary('resume',tr("Resume","Fortsetzen"))}
          ${action('help',tr("Controls","Steuerung"),'gamepad')}
          ${action('restart',tr("Restart","Neu starten"),'retry')}
          ${action('leave',tr("Main menu","Hauptmenü"),'exit')}
        </nav>
      </div>
      <div class="map-area">
        <div class="map-frame">
        <canvas id="chart" role="button" tabindex="0" aria-label="${tr("Set waypoint","Wegpunkt setzen")}" title="${tr("Tap the map to set or remove a waypoint","Karte antippen, um ein Ziel zu setzen oder zu entfernen")}"></canvas>
        ${m>=K.T3?`<div class="map-tools" role="group" aria-label="${tr("Map zoom","Kartenzoom")}">
          <button data-zoom="in" aria-label="${tr("Zoom in","Vergrößern")}">+</button>
          <button data-zoom="out" aria-label="${tr("Zoom out","Verkleinern")}">−</button>
          <button data-zoom="center" aria-label="${tr("Locate player","Eigene Position")}">${i('target')}</button>
          <button data-zoom="reset" aria-label="${tr("Show full map","Ganze Karte")}"><output>1×</output></button>
        </div>`:''}
        </div>
        <div class="map-key">
          <div class="rail-title">${tr("Tactical map","Lagekarte")}</div>
          <div><b class="triangle"></b>Position</div>
          <div><b class="diamond"></b>${tr("Target","Ziel")}</div>
          ${m?`<div><b class="diamond cyan"></b>${tr("Approach","Annähern")}</div>
            <div><b class="diamond yellow"></b>${tr("Black box","Blackbox")}</div>
            <div><b class="supply">+</b>${tr("Supplies","Nachschub")}</div>
            <div><b class="diamond green"></b>${tr("Extraction","Abholung")}</div>`:''}
          ${m?`<div class="brush-key"><b></b>${tr("Foliage","Gebüsch")}</div><div class="sight-key"><b></b>${tr('Tagged sight','Sichtfeld')}</div>`:''}
          <button data-act="route" class="route-key">${i('pin')}<span>${tr("Waypoint","Wegpunkt")}</span>${i('close')}</button>
        </div>
      </div>
    </div>
  </section>`;
}

const failures=()=>['','',tr("Agent killed in action.","Du bist im Einsatz gefallen."),tr("Lumo disabled. Factory override lost.","Lumo ist ausgefallen. Der Werkscode ist verloren."),tr("The extraction window has closed.","Das Zeitfenster für die Abholung ist abgelaufen."),
  tr("The backup clock left port. Locate all three targets before the first hit.","Der Frachter ist mit der Ersatzuhr ausgelaufen. Orte alle drei Ziele vor dem ersten Treffer."),
  tr("Archive reset. Disable both red cells within 12 seconds.","Archiv gelöscht. Deaktiviere beide roten Speicher innerhalb von 12 Sekunden.")];
const stat=(label,value)=>`<div class="stat"><strong>${value}</strong><span>${label}</span></div>`;

export function result(profile,w,record,mark,saved){
  const win=w.state===K.WON,m=w.mission;
  const campaign=profile.best.slice(1).every(r=>r.wins);
  const title=win?m?tr("Mission complete","Auftrag erfüllt"):tr("Training complete","Training beendet"):tr("Mission failed","Einsatz gescheitert");
  const next=win&&m>0&&m<K.LAST_MISSION;
  return `<section class="page result">
    <article>
      <div class="kicker">${chapters[m].name} · ${keyNames[w.difficulty]}</div>
      <h1>${title}</h1>
      ${win?`<div class="rating">${stars(w.stars)}<strong>${points(w.score)} ${tr("points","Punkte")}</strong>${record?`<span>${tr("New record","Bestleistung")}</span>`:''}</div>`:
        `<p>${failures()[w.state]||tr("Mission ended","Einsatz beendet")}</p>`}
      ${win&&m&&campaign?`<p>${tr("CROWN is offline. Special Agent Enzo Cage has restored human control of robots around the world.","CROWN ist offline. Spezialagent Enzo Cage hat die Roboter weltweit wieder unter menschliche Kontrolle gebracht.")}</p>`:''}
      <div id="result-caption" role="status" aria-live="polite"></div>
      ${win&&m>=K.T3?`<p>${tr('Bounty','Prämie')} +${w.ops.bounty*750} · ${tr('Combined objectives','Gemeinsame Ziele')} +${w.ops.combined*250}</p>`:''}
      <div class="stats">
        ${stat(tr("Time","Zeit"),clock(w.time))}${stat(tr("Objectives","Ziele"),w.done+' / '+w.total)}
        ${stat(tr("Hits","Treffer"),w.hits+' / '+w.shots)}
        ${mark?`<button class="stat film-stat" data-act="replay" title="${tr("Watch hit in slow motion","Treffer in Zeitlupe ansehen")}">
          <strong>${i('play')}${Math.round(mark.distance)} m</strong><span>${tr("Slow motion","Zeitlupe")}</span>
        </button>`:stat(tr("Longest hit","Distanz"),Math.round(w.best_range)+' m')}
      </div>
      <p>${m?(w.picked?tr("Black box secured","Blackbox gesichert"):tr("Black box missed","Blackbox verpasst"))+' · '+(w.spotted_count?tr("Alarm triggered","Alarm ausgelöst"):tr("Undetected","Unentdeckt"))+
        (win&&w.tactics?.linked?` · <b class="order-outcome" data-status="${w.tactics.order}">${orderStatus(w)}${w.tactics.order===K.ORDER_MET?' +'+K.ORDER_BONUS:''}</b>`:''):
        tr("5 shots for three stars · Up to 8 for two","5 Schüsse für drei Sterne · Bis 8 Schüsse für zwei Sterne")}</p>
      <footer class="buttons">
        ${action('home',tr("Main menu","Hauptmenü"),'back','ghost')}
        ${win?'':fromPad(m,saved)}
        ${win?action('again',tr("Replay","Wiederholen"),'retry','ghost'):''}
        ${next?primary('next',m===5||m===8||m===11?tr("Next campaign","Nächste Kampagne"):tr("Next mission","Nächster Auftrag")):win?primary(m?'missions':'start',m?tr("Missions","Aufträge"):tr("Start mission","Einsatz starten")):primary('again',tr("Retry","Neuer Versuch"))}
      </footer>
    </article>
  </section>`;
}

export function confirmDialog(actionId){
  const leave=actionId==='leave';
  return `<div class="dialog-back"><section role="alertdialog" aria-modal="true" aria-label="${tr("Confirm","Bestätigen")}" class="dialog">
    <h2>${leave?tr("Leave mission?","Einsatz verlassen?"):tr("Restart mission?","Einsatz neu starten?")}</h2>
    <p>${tr("Progress in this mission will be lost. Your records will be saved.","Der Fortschritt in diesem Einsatz geht verloren. Deine Bestleistungen bleiben erhalten.")}</p>
    <footer class="buttons">${action('cancel',tr("Back","Zurück"),'back','ghost')}${primary(leave?'home':'again',leave?tr("Leave","Verlassen"):tr("Restart","Neu starten"))}</footer>
  </section></div>`;
}
export function loading(m){
  const chapter=chapters[m];
  return `<section class="loading">
    <div class="kicker">${m?tr("Mission ","Auftrag ")+pad(m):'Training'} · ${chapter.area}${m?' · '+tierText(m):''}</div>
    <h1>${chapter.name}</h1>
    <p>${chapter.cue}</p>
    <div class="progress"><div></div></div>
    <small id="status">${tr("Preparing loadout","Ausrüstung wird vorbereitet")}</small>
  </section>`;
}

export function refreshTools(o){
  document.querySelectorAll('[data-act="audio"]').forEach(el=>{el.outerHTML=audioTool(o);});
  document.querySelectorAll('[data-act="fullscreen"]').forEach(el=>{el.outerHTML=fullTool();});
}
export function archive(profile,chapter,id) {
  const special=chapter===reports;
  const list=special?incidents.map(id=>({id,title:titleFor(id),available:profile.heard.has(id)})):
    recordings(chapter,profile);
  const title=special?tr("Field reports","Unterwegs"):chapters[chapter].name;
  const description=item=>item.id===memories[chapter]?tr("Black box","Blackbox"):item.id==='homecoming'?tr("Epilogue","Epilog"):
    !special&&item===list[0]?tr("Briefing","Einsatzbriefing"):item.available?tr("Transmission","Funkspruch"):tr("In the field","Im Einsatz");
  const selected=list.find(row=>row.available&&row.id===id)||list.find(r=>r.available);
  const track=selected?.id;
  const lines=dialogue[track]?.lines||[];
  const topics=[...chapters.map(c=>c.name),tr("Field reports","Unterwegs")];
  const campaign=campaignFor(special||!chapter?profile.options.mission:chapter);
  const order=[...campaign.ids,0,reports];
  return `<section class="page radio-page tour">
    ${header(tr("Comms archive","Funkarchiv"),profile.options)}
    ${campaignTabs(profile,campaign,'group')}
    <div class="archive-body">
      <section class="log-list">
        <div class="group">
          ${order.map(m=>`<button aria-label="${topics[m]}" data-act="group" data-value="${m}" aria-pressed="${chapter===m}">${m===reports?i('radio'):m===0?i('target'):pad(m)}</button>`).join('')}
        </div>
        <div class="rail-title">${title}<span>${list.filter(r=>r.available).length} / ${list.length}</span></div>
        <nav class="scroll tapes">
          ${list.map((r,j)=>`<button class="tape ${r===selected?'on':''}" data-act="tape" data-value="${j}" ${!r.available?'disabled':''} aria-pressed="${r===selected}">
            ${i(!r.available?'lock':r===selected?'radio':'play')}
            <span><b>${r.title}</b><small>${description(r)}</small></span><em>${r.available?clock(Math.ceil(dialogue[r.id].duration)):''}</em>
          </button>`).join('')}
        </nav>
      </section>
      <section class="radio-desk" data-id="${track||''}">
        <div class="art operator">
          <img src="${resource('assets/laura.webp')}" alt="${tr("Laura at Northern Command","Laura in der Kommandozentrale")}" draggable="false">
          ${track==='homecoming'?`<button class="listen" data-act="film">${i('play')} ${tr("Watch scene","Szene ansehen")}</button>`:''}
          <div class="plate"><div class="kicker">Laura · Enzo Cage</div><h2>${selected?.title||title}</h2></div>
        </div>
        <div class="scroll script" tabindex="0">
          ${lines.map((l,j)=>`<button data-act="seek" data-value="${j}" data-role="${l.role}" data-mode="${l.mode}"><b>${lineRole(l)}</b><span>${lineText(l,profile.options)}</span></button>`).join('')||
            `<p>${tr("New transmissions unlock during missions.","Während des Einsatzes kannst du hier neue Funksprüche freischalten.")}</p>`}
        </div>
        ${track?`<div class="player-bar">
          <button data-act="listen" aria-label="${tr("Play","Abspielen")}" class="listen-key">${i('play')}${i('pause')}</button>
          <div class="timeline"><span></span></div>
          <time>00:00</time><small>/ ${clock(Math.ceil(dialogue[track].duration))}</small>
          ${tool('rewind','retry',tr("Play from start","Von vorne abspielen"))}
        </div>`:''}
      </section>
    </div>
  </section>`;
}
export function archiveTrack(p,m,index){
  return m===reports?incidents[index]:recordings(m,p)[index]?.id;
}

export function tapeProgress(radio,t,role) {
  const bar=document.querySelector('.player-bar');
  if(!bar)return;
  const id=document.querySelector('.radio-desk').dataset.id;
  const playing=radio.active;
  const started=radio.current?.id===id;
  const time=started?t??radio.position():0;
  const ratio=time/dialogue[id].duration;
  const btn=bar.querySelector('.listen-key');
  if(btn.classList.toggle('playing',playing))btn.setAttribute('aria-label',tr("Pause","Pausieren"));
  else btn.setAttribute('aria-label',started?tr("Resume","Fortsetzen"):tr("Play","Abspielen"));
  const label=clock(time);
  if(bar.querySelector('time').textContent!==label)bar.querySelector('time').textContent=label;
  bar.querySelector('.timeline span').style.transform='scaleX('+Math.min(1,ratio)+')';
  const lines=document.querySelectorAll('.script button');
  const line=document.querySelector('.script .current-line');
  const next=role?lines[dialogue[id].lines.indexOf(role)]:started?line:null;
  if(line!==next){
    line?.classList.remove('current-line');
    if(next){
      next.classList.add('current-line');
      next.scrollIntoView({block:'nearest'});
    }
  }
}

export function epilogue(o){
  return `<section class="film" aria-label="${tr("Mountain safe house","Bergversteck")}">
    <div class="from"><b>${tr("Mountain safe house","Bergversteck")}</b> Svaløy</div>
    <div class="utility">${audioTool(o)}
      ${tool('freeze','pause','Pause')}
      ${action('skip',tr("Skip","Überspringen"),'go','ghost')}
    </div>
    <div class="film-clock"><i></i></div>
  </section>`;
}
export function filmProgress(t,paused){
  const progress=document.querySelector('.film-clock i');
  if(!progress)return;
  progress.style.transform='scaleX('+Math.min(1,t/15.3)+')';
  const key=document.querySelector('[data-act="freeze"]');
  if(paused!==key.classList.contains('held')){
    key.classList.toggle('held',paused);
    const label=paused?tr("Play","Abspielen"):'Pause';
    key.innerHTML=i(paused?'play':'pause');
    key.setAttribute('aria-label',label);
    key.title=label;
  }
}

export function caption(el,line,options) {
  if(!el)return;
  if(!line){if(el.childNodes.length)el.replaceChildren();return;}
  const text=lineText(line,options);
  if(el.lastElementChild?.textContent===text&&el.dataset.role===line.role&&el.dataset.mode===line.mode)return;
  const b=document.createElement('b'),span=document.createElement('span');
  b.textContent=lineRole(line);span.textContent=text;
  el.dataset.mode=line.mode;
  el.dataset.role=line.role;
  el.replaceChildren(b,span);
}
export function machines(profile,index,zoom){
  const item=robots[index];
  return `<section class="page fieldbook" style="--identity:${item.color}">
    ${header(tr("Robots","Roboter"),profile.options)}
    <div class="split">
      <aside class="selection">
        <div class="rail-title">${tr("Units","Einheiten")} <span>${pad(index+1)} / 06</span></div>
        <nav class="entries">${join(robots.map((a,j)=>`<button class="entry ${index===j?'selected':''}"
          data-act="unit" data-value="${j}" aria-label="${a.name}" aria-pressed="${index===j}"><span class="entry-index">${a.code}</span>
          <span class="entry-data"><strong>${a.name}</strong><small>${a.type}</small></span>${i('right')}</button>`))}
        </nav>
      </aside>
      <article class="dossier">
        <div class="art table">
          <div id="turntable" tabindex="0" role="img" aria-label="${tr("3D view of","3D-Ansicht von")} ${item.name}. ${tr("Drag or use arrow keys to rotate.","Ziehen oder Pfeiltasten zum Drehen.")}"></div>
          <div class="plate"><div class="kicker">${item.type}</div><h2>${item.name}</h2></div>
          <span class="serial">${item.code}</span>
          ${tool('enlarge','zoom',tr("Zoom in","Detailansicht"),`aria-pressed="${zoom>1}"`)}
          <span class="drag">${i('rotate')} ${tr("Drag to rotate","Ziehen zum Drehen")}</span>
        </div>
        <div class="scroll details" tabindex="0">
          <p><b>Laura</b> ${item.note}</p>
          <div class="meters">
            ${meter(tr("Integrity","Stabilität"),item.integrity,item.integrity/166)}
            ${meter(tr("Sight range","Sichtweite"),item.sight?item.sight+' m':tr("Friendly","Verbündet"),item.sight/74)}
          </div>
        </div>
        <footer class="launch">
          ${action('back',tr("Back","Zurück"),'back','ghost')}
          ${primary('start',tr("Start mission","Einsatz starten"))}
        </footer>
      </article>
    </div>
  </section>`;
}
export function replay(o,mark){
  const name=targetName(mark.mission,mark.kind);
  const label=mark.kind===K.DISK?tr("Practice target","Trainingsziel"):mark.sensor?tr("Sensor hit","Sensortreffer"):tr("Disabled","Abschaltung");
  return `<section class="film replay" aria-label="${tr("Slow motion replay","Treffer in Zeitlupe")}">
    <div class="from"><b>${tr("Slow motion","Zeitlupe")}</b> ${guns[mark.weapon].name}</div>
    <div class="utility">${audioTool(o)}${action('back',tr("Back","Zurück"),'back','ghost')}</div>
    <div class="playback">
      <div class="readback">
        <b>${name}</b><span>${label}</span>
        <span class="values">${Math.round(mark.distance)} m <i></i> ${Math.round(mark.seconds*1000)} ms</span>
      </div>
      <div class="transport">
        ${tool('roll','pause','Pause')}
        <input aria-label="${tr("Seek in slow motion","Zeitlupe durchsuchen")}" type="range" min="0" max="1" step="0.001" value="0">
        ${tool('restartClip','retry',tr("Play from start","Von vorne abspielen"))}
      </div>
    </div>
  </section>`;
}
export function replayProgress(t,held,ratio){
  const key=document.querySelector('[data-act="roll"]');
  if(!key)return;
  if(held!==key.classList.contains('held')){
    key.classList.toggle('held',held);
    const label=held?tr("Play","Abspielen"):'Pause';
    key.innerHTML=i(held?'play':'pause');
    key.setAttribute('aria-label',label);
    key.title=label;
  }
  const slider=document.querySelector('.transport input');
  slider.value=ratio;
  slider.style.setProperty('--pos',(ratio*100).toFixed(2)+'%');
  slider.setAttribute('aria-valuetext',decimal(t)+tr(" seconds"," Sekunden"));
}
