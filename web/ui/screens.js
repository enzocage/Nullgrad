import { resource } from '../host/media.js';
import { dialogue } from '../host/dialogue.js';
import { recordings, incidents, memories, titles } from '../host/story.js';
import { K } from '../host/layout.js';
import { chapters, guns, robots, keyNames, grades, pad, clock, points, decimal, targetName, helpPC, helpTouch } from './content.js';
import { icon as i } from './icons.js';

export const action=(id,label,mark='',extra='')=>
  `<button type="button" class="action ${extra}" data-act="${id}">${mark?i(mark):''}<span>${label}</span></button>`;

export const primary=(id,label)=>
  `<button class="primary" data-act="${id}"><span>${label}</span>${i('go')}</button>`;
const tool=(id,name,label,attr='')=>
  `<button class="tool" aria-label="${label}" title="${label}" data-act="${id}" ${attr}>${i(name)}</button>`;
const mark=`<img width="42" height="42" class="crest" src="${resource('assets/icons/mark.svg')}" alt="">`;
const stars=n=>`<span class="stars" aria-label="${n} von 3 Sternen">${[1,2,3].map(v=>i('star',v<=n?'earned':'')).join('')}</span>`;
const station=(m)=>`<span class="station">${i('pin')} ${chapters[m].area}<b>/</b>${chapters[m].clock} <b>/</b> ${chapters[m].temp} C</span>`;
export function isFull(){return !!(document.fullscreenElement||document.webkitFullscreenElement);}
const fullTool=()=>location.hostname!=='appassets.androidplatform.net'&&
  (document.fullscreenEnabled||document.webkitFullscreenEnabled)?
  tool('fullscreen',isFull()?'restore':'fullscreen',isFull()?'Vollbild beenden':'Vollbild'):'';
const audioTool=o=>tool('audio',o.muted||o.volume===0?'mute':'sound',o.muted||o.volume===0?'Ton einschalten':'Stummschalten');
const robotTool=()=>'<button class="action models-open" data-act="robots" aria-label="Roboter" title="Roboter">'+i('robot')+'<span>Roboter</span></button>';
const optionTool=()=>tool('settings','sliders','Einstellungen');
const header=(title,o,side='')=>`<header class="subhead">${action('back','Zurück','back','back')}
  <div class="subline"></div><h1>${title}</h1>
  <div class="utility">${side}${audioTool(o)}${fullTool()}</div></header>`;

export function home(profile,paused){
  const o=profile.options, m=paused?.mission||o.mission, mission=chapters[m];
  return `<section class="home">
    <header class="mainhead">
      <div class="brand">${mark}<span>Nordkommando</span></div>
      <div class="utility">
        <button class="score" data-act="missions" title="Sterne der Kampagne" aria-label="${profile.stars} von 15 Sternen, Aufträge öffnen">
          ${i('star','earned')}<strong>${pad(profile.stars)}</strong><span>/ 15</span>
        </button>
        ${tool('archive','radio','Funkarchiv')}${audioTool(o)}${fullTool()}${optionTool()}
      </div>
    </header>
    <div class="hero">
      <div class="eyebrow"><span></span>Operation</div>
      <h1 class="wordmark"><img src="${resource('assets/wordmark.svg')}" alt="Nullgrad" width="546" height="104" draggable="false"></h1>
      <nav class="actions" aria-label="Hauptmenü">
        ${paused?primary('recover','Fortsetzen'):primary('start','Einsatz starten')}
        ${action('missions','Aufträge','map')}
        ${action('armory','Ausrüstung','briefcase')}
        ${action('training','Übungsplatz','target')}
        ${action('help','Steuerung','gamepad')}
      </nav>
    </div>
    <footer class="homefoot">
      <button class="current" data-act="missions">
        <span class="diamond"></span><span class="id">Auftrag ${pad(m)}</span>
        <span class="separator"></span><strong>${mission.name}</strong>${paused?clock(paused.time):''}${i('right')}
      </button>
      <div class="where">${station(m)}</div>
    </footer>
  </section>`;
}

const chapterLine=(mission,j,selected,record)=>`<button class="entry ${j===selected?'selected':''}"
  aria-pressed="${j===selected}" data-act="choose" data-value="${j}">
  <span class="entry-index">${pad(j)}</span>
  <span class="entry-data"><strong>${mission.name}</strong><small>${mission.area}</small></span>${stars(record.stars)}</button>`;
const join=items=>items.join('');

export function missions(profile){
  const o=profile.options,m=o.mission,chapter=chapters[m],record=profile.best[m];
  return `<section class="page">
    ${header('Aufträge',o,robotTool())}
    <div class="split">
      <aside class="selection">
        <div class="rail-title">Kampagne <span>${profile.best.slice(1).filter(r=>r.wins).length} / 5</span></div>
        <nav class="entries">${join(chapters.map((a,j)=>j?chapterLine(a,j,m,profile.best[j]):''))}</nav>
        <div class="record">${i('star','earned')} ${profile.stars} / 15 <span>Erhaltene Sterne</span></div>
      </aside>
      <article class="brief dossier">
        <div class="art"><img src="${resource('assets/scenes/'+m+'.webp')}" alt="${chapter.area}" draggable="false">
          <div class="plate"><div class="kicker">Auftrag ${pad(m)}</div><h2>${chapter.name}</h2></div>
          ${station(m)}
          <button class="listen" data-act="archive">${i('radio')} Funkarchiv</button>
        </div>
        <div class="scroll details" tabindex="0">
          <p>${chapter.story}</p>
          <ul class="tasks">${join(chapter.goals.map(t=>`<li>${t}</li>`))}</ul>
          <div class="bonus">${i('star')} Bonus <span>Blackbox bergen · Unentdeckt bleiben</span></div>
          ${record.wins?`<div class="bonus">${i('clock')} Bestzeit <span>${clock(record.time)} · ${points(record.score)} Punkte</span></div>`:''}
        </div>
        <footer class="launch">${action('armory',guns[o.kit].name,'briefcase','ghost')}${primary('start','Einsatz starten')}</footer>
      </article>
    </div>
  </section>`;
}

function meter(name,value,n){
  return `<div class="meter"><div>${name}<b>${value}</b></div><div class="gauge"><span style="width:${Math.round(n*100)}%"></span></div></div>`;
}
export function armory(profile){
  const o=profile.options,gun=guns[o.kit];
  return `<section class="page">
    ${header('Ausrüstung',o,robotTool())}
    <div class="split kits">
      <aside class="selection">
        <div class="rail-title">Primärwaffe <span>${pad(o.kit+1)} / 03</span></div>
        <nav class="entries">${join(guns.slice(0,3).map((g,j)=>`<button class="entry ${o.kit===j?'selected':''}"
          data-act="kit" data-value="${j}" aria-pressed="${o.kit===j}"><span class="entry-index">${pad(j+1)}</span>
          <span class="entry-data"><strong>${g.name}</strong><small>${g.type}</small></span>${i(o.kit===j?'check':'right')}</button>`))}
        </nav>
        <div class="gear-note"><span class="kicker">Immer dabei</span><strong>Kite P12</strong>
          <p>Impulspistole · 12 Ladungen</p><p>Wärmesicht · 3 Echos</p></div>
      </aside>
      <article class="dossier">
        <div class="art table">
          <div id="turntable" tabindex="0" role="img" aria-label="3D-Ansicht von ${gun.name}. Ziehen oder Pfeiltasten zum Drehen."></div>
          <div class="plate"><div class="kicker">${gun.tag}</div><h2>${gun.name}</h2></div>
          <span class="drag">${i('rotate')} Ziehen zum Drehen</span>
        </div>
        <div class="scroll details" tabindex="0">
          <p>${gun.detail}</p>
          <div class="meters">
            ${meter('Wirkung',gun.power,gun.power/150)}
            ${meter('Magazin',gun.capacity+' Schuss',gun.capacity/10)}
            ${meter('Tempo',decimal(gun.cycle)+' s',.26/gun.cycle)}
            ${meter('Reichweite des Schalls',gun.noise+' m',gun.noise/110)}
          </div>
        </div>
        <footer class="launch">${action('training','Übungsplatz','target','ghost')}${primary('back','Ausrüsten')}</footer>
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
    ${header('Einstellungen',o)}
    <div class="sheet scroll">
      <div>
        ${settingHeading('Steuerung')}
        ${slider(o,'sensitivity','Empfindlichkeit',20,200)}
        ${slider(o,'scopeSpeed','Im Visier',20,160)}
        ${toggle(o,'assist','Zielhilfe bei Touch')}
        ${toggle(o,'lefty','Touchseiten tauschen')}
        ${toggle(o,'invert','Blick vertikal umkehren')}
        ${toggle(o,'haptics','Vibration bei Touch')}
        ${settingHeading('Ton')}
        ${slider(o,'volume','Lautstärke')}
        ${slider(o,'music','Filmmusik')}
        ${slider(o,'speech','Funkstimmen')}
        ${toggle(o,'captions','Untertitel')}
      </div>
      <div>
        ${settingHeading('Spiel')}
        ${cycle(o,'difficulty','Schwierigkeit',keyNames)}
        <p id="difficulty-hint">${difficultyHint(o.difficulty,inGame)}</p>
        ${toggle(o,'ballistics','Treffpunkt im Visier')}
        ${toggle(o,'hints','Bedienhinweise')}
        ${settingHeading('Bild')}
        ${cycle(o,'quality','Grafik',grades)}
        ${toggle(o,'reduced','Bewegung reduzieren')}
        <p>Automatisch passt die Auflösung während des Spiels an die Bildrate an.</p>
        ${settingHeading('Speicher')}
        ${action('offline','Offline speichern','download','ghost')}
        <p id="local-help" aria-live="polite"></p>
        <p class="saving">${i(profile.available?'check':'close')} ${profile.available?'Fortschritt wird auf diesem Gerät gespeichert.':'Speichern ist im Browser derzeit gesperrt.'}</p>
      </div>
    </div>
    <footer class="buttons">${action('defaults','Standardwerte','retry','ghost')}${primary('back','Fertig')}</footer>
  </section>`;
}
export function difficultyHint(n,inGame) {
  return ['Normale Sichtweite und normale Trefferwirkung.','Roboter sehen weiter und treffen härter. 50 % mehr Punkte.','Kürzere Sichtweite der Roboter und weniger Schaden für dich.'][n]+
    (inGame?' Gilt ab dem nächsten Start.':'');
}
export function guide(profile,touch){
  const o=profile.options;
  const rows=touch?helpTouch:helpPC;
  const swap=s=>!touch||!o.lefty?s:s.replace('Links','@').replace('Rechts','Links').replace('@','Rechts');
  return `<section class="page">
    ${header('Steuerung',o)}
    <div class="help-tabs">
      <button class="${touch?'on':''}" data-act="touch" aria-pressed="${touch}">Touch</button>
      <button class="${!touch?'on':''}" data-act="mouse" aria-pressed="${!touch}">Maus &amp; Tastatur</button>
    </div>
    <div class="sheet scroll guide" tabindex="0">
      <dl>${join(rows.map(([title,text])=>`<div><dt>${swap(title)}</dt><dd>${text}</dd></div>`))}</dl>
      <div class="tips">
        <h3>${i('target')} Entfernung und Wind</h3>
        <p>Das Fadenkreuz zeigt die Laufachse. Der kleine orange Punkt darunter schätzt den Treffpunkt bei der gemessenen Entfernung. Richte diesen Punkt auf dein Ziel. Halte bei Bewegung etwas vor.</p>
        <h3>${i('eye')} Aufklären</h3>
        <p>Behalte einen Roboter kurz im Visier, um ihn auf der Karte zu markieren. Ein Treffer am leuchtenden Sensor ist besonders effektiv. Die gelbe Anzeige warnt vor Entdeckung. Ducke dich oder verschwinde hinter Deckung. Das Wärmebild verbraucht Akku.</p>
        <h3>${i('map')} Rückweg</h3>
        <p>Orange Rauten markieren Ziele. Sichere zuerst alle orange markierten Ziele. Geh danach zum blauen Ziel und bleib kurz in seiner Nähe. Sobald alle Ziele erfüllt sind, folge der grünen Markierung zum Abholpunkt.</p>
        <p>Tippe auf die Karte in der Pause. Eine violette Route führt zum gewählten Punkt. Der Pfeil am Kompass zeigt die nächste Kurve. Tippe erneut auf den Punkt, um ihn zu entfernen.</p>
        <p>Jede Blackbox enthält eine persönliche Nachricht fürs Funkarchiv. Sie und ein Einsatz ohne Alarm bringen je einen weiteren Stern. Nachschubkisten füllen Gesundheit und Reserven auf.</p>
      </div>
    </div>
    <footer class="buttons">${action('settings','Einstellungen','sliders','ghost')}${primary('back','Verstanden')}</footer>
  </section>`;
}

export function pause(profile,w,mark){
  const m=w.mission, chapter=chapters[m];
  const replay=mark?'<button class="action models-open watch" data-act="replay" aria-label="Treffer in Zeitlupe ansehen" title="Treffer in Zeitlupe ansehen">'+i('play')+'<span>Zeitlupe</span></button>':'';
  return `<section class="page">
    ${header('Einsatz pausiert',profile.options,replay+optionTool())}
    <div class="split paused">
      <div class="pauseside">
        <div class="kicker">${m?'Auftrag '+pad(m):'Training'} · ${keyNames[w.difficulty]}</div>
        <h2>${chapter.name}</h2>
        <p>${w.done} / ${w.total} Ziele · ${clock(w.time)}</p>
        <nav class="actions">
          ${primary('resume','Fortsetzen')}
          ${action('help','Steuerung','gamepad')}
          ${action('restart','Neu starten','retry')}
          ${action('leave','Hauptmenü','exit')}
        </nav>
      </div>
      <div class="map-area">
        <canvas id="chart" role="button" tabindex="0" aria-label="Wegpunkt setzen" title="Karte antippen, um ein Ziel zu setzen oder zu entfernen"></canvas>
        <div class="map-key">
          <div class="rail-title">Lagekarte</div>
          <div><b class="triangle"></b>Position</div>
          <div><b class="diamond"></b>Ziel</div>
          ${m?`<div><b class="diamond cyan"></b>Annähern</div>
            <div><b class="diamond yellow"></b>Blackbox</div>
            <div><b class="supply">+</b>Nachschub</div>
            <div><b class="diamond green"></b>Abholung</div>`:''}
          <button data-act="route" class="route-key">${i('pin')}<span>Wegpunkt</span>${i('close')}</button>
        </div>
      </div>
    </div>
  </section>`;
}

const failures=['','','Du bist im Einsatz gefallen.','Lumo ist ausgefallen. Sein Startcode ist verloren.','Das Zeitfenster für die Abholung ist abgelaufen.',
  'Der Frachter ist mit den Akkus ausgelaufen. Erkunde vor dem ersten Treffer die Position aller drei Ziele.'];
const stat=(label,value)=>`<div class="stat"><strong>${value}</strong><span>${label}</span></div>`;

export function result(profile,w,record,mark){
  const win=w.state===K.WON,m=w.mission;
  const campaign=profile.best.slice(1).every(r=>r.wins);
  const title=win?m?'Auftrag erfüllt':'Training beendet':'Einsatz gescheitert';
  const next=win&&m>0&&m<5;
  return `<section class="page result">
    <article>
      <div class="kicker">${chapters[m].name} · ${keyNames[w.difficulty]}</div>
      <h1>${title}</h1>
      ${win?`<div class="rating">${stars(w.stars)}<strong>${points(w.score)} Punkte</strong>${record?'<span>Bestleistung</span>':''}</div>`:
        `<p>${failures[w.state]||'Einsatz beendet'}</p>`}
      ${win&&m&&campaign?'<p>Die Lichter auf Svaløy gehen wieder an. Alle fünf Aufträge sind abgeschlossen.</p>':''}
      <div id="result-caption" role="status" aria-live="polite"></div>
      <div class="stats">
        ${stat('Zeit',clock(w.time))}${stat('Ziele',w.done+' / '+w.total)}
        ${stat('Treffer',w.hits+' / '+w.shots)}
        ${mark?`<button class="stat film-stat" data-act="replay" title="Treffer in Zeitlupe ansehen">
          <strong>${i('play')}${Math.round(mark.distance)} m</strong><span>Zeitlupe</span>
        </button>`:stat('Distanz',Math.round(w.best_range)+' m')}
      </div>
      <p>${m?(w.picked?'Blackbox gesichert':'Blackbox verpasst')+' · '+(w.spotted_count?'Alarm ausgelöst':'Unentdeckt'):
        '5 Schüsse für drei Sterne · Bis 8 Schüsse für zwei Sterne'}</p>
      <footer class="buttons">
        ${action('home','Hauptmenü','back','ghost')}
        ${win?action('again','Wiederholen','retry','ghost'):''}
        ${next?primary('next','Nächster Auftrag'):win?primary(m?'missions':'start',m?'Aufträge':'Einsatz starten'):primary('again','Neuer Versuch')}
      </footer>
    </article>
  </section>`;
}

export function confirmDialog(actionId){
  const leave=actionId==='leave';
  return `<div class="dialog-back"><section role="alertdialog" aria-modal="true" aria-label="Bestätigen" class="dialog">
    <h2>${leave?'Einsatz verlassen?':'Einsatz neu starten?'}</h2>
    <p>Der Fortschritt in diesem Einsatz geht verloren. Deine Bestleistungen bleiben erhalten.</p>
    <footer class="buttons">${action('cancel','Zurück','back','ghost')}${primary(leave?'home':'again',leave?'Verlassen':'Neu starten')}</footer>
  </section></div>`;
}
export function loading(m){
  const chapter=chapters[m];
  return `<section class="loading">
    <div class="kicker">${m?'Auftrag '+pad(m):'Training'} · ${chapter.area}</div>
    <h1>${chapter.name}</h1>
    <p>${chapter.cue}</p>
    <div class="progress"><div></div></div>
    <small id="status">Ausrüstung wird vorbereitet</small>
  </section>`;
}

export function refreshTools(o){
  document.querySelectorAll('[data-act="audio"]').forEach(el=>{el.outerHTML=audioTool(o);});
  document.querySelectorAll('[data-act="fullscreen"]').forEach(el=>{el.outerHTML=fullTool();});
}
export function archive(profile,chapter,id) {
  const special=chapter===6;
  const list=special?incidents.map(id=>({id,title:titles[id],available:profile.heard.has(id)})):
    recordings(chapter,profile);
  const title=special?'Unterwegs':chapters[chapter].name;
  const description=item=>item.id===memories[chapter]?'Blackbox':item.id==='homecoming'?'Epilog':
    !special&&item===list[0]?'Einsatzbriefing':item.available?'Funkspruch':'Im Einsatz';
  const selected=list.find(row=>row.available&&row.id===id)||list.find(r=>r.available);
  const track=selected?.id;
  const lines=dialogue[track]?.lines||[];
  const topics=[...chapters.map(c=>c.name),'Unterwegs'];
  const order=[1,2,3,4,5,0,6];
  return `<section class="page radio-page">
    ${header('Funkarchiv',profile.options)}
    <div class="archive-body">
      <section class="log-list">
        <div class="group">
          ${order.map(m=>`<button aria-label="${topics[m]}" data-act="group" data-value="${m}" aria-pressed="${chapter===m}">${m===6?i('radio'):m===0?i('target'):pad(m)}</button>`).join('')}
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
          <img src="${resource('assets/mara.webp')}" alt="Mara in der Funkstation" draggable="false">
          ${track==='homecoming'?'<button class="listen" data-act="film">'+i('play')+' Szene ansehen</button>':''}
          <div class="plate"><div class="kicker">Mara · Jonas</div><h2>${selected?.title||title}</h2></div>
        </div>
        <div class="scroll script" tabindex="0">
          ${lines.map((l,j)=>`<button data-act="seek" data-value="${j}" data-role="${l.role}"><b>${l.role}</b><span>${l.speech}</span></button>`).join('')||
            '<p>Während des Einsatzes kannst du hier neue Funksprüche freischalten.</p>'}
        </div>
        ${track?`<div class="player-bar">
          <button data-act="listen" aria-label="Abspielen" class="listen-key">${i('play')}${i('pause')}</button>
          <div class="timeline"><span></span></div>
          <time>00:00</time><small>/ ${clock(Math.ceil(dialogue[track].duration))}</small>
          ${tool('rewind','retry','Von vorne abspielen')}
        </div>`:''}
      </section>
    </div>
  </section>`;
}
export function archiveTrack(p,m,index){
  return m===6?incidents[index]:recordings(m,p)[index]?.id;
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
  if(btn.classList.toggle('playing',playing))btn.setAttribute('aria-label','Pausieren');
  else btn.setAttribute('aria-label',started?'Fortsetzen':'Abspielen');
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
  return `<section class="film" aria-label="Heimkehr">
    <div class="from"><b>Heimkehr</b> Svaløy</div>
    <div class="utility">${audioTool(o)}
      ${tool('freeze','pause','Pause')}
      ${action('skip','Überspringen','go','ghost')}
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
    const label=paused?'Abspielen':'Pause';
    key.innerHTML=i(paused?'play':'pause');
    key.setAttribute('aria-label',label);
    key.title=label;
  }
}

export function caption(el,line) {
  if(!el)return;
  if(!line){if(el.childNodes.length)el.replaceChildren();return;}
  if(el.lastElementChild?.textContent===line.speech)return;
  const b=document.createElement('b'),span=document.createElement('span');
  b.textContent=line.role;span.textContent=line.speech;
  el.dataset.role=line.role;
  el.replaceChildren(b,span);
}
export function machines(profile,index,zoom){
  const item=robots[index];
  return `<section class="page fieldbook" style="--identity:${item.color}">
    ${header('Roboter',profile.options)}
    <div class="split">
      <aside class="selection">
        <div class="rail-title">Einheiten <span>${pad(index+1)} / 06</span></div>
        <nav class="entries">${join(robots.map((a,j)=>`<button class="entry ${index===j?'selected':''}"
          data-act="unit" data-value="${j}" aria-label="${a.name}" aria-pressed="${index===j}"><span class="entry-index">${a.code}</span>
          <span class="entry-data"><strong>${a.name}</strong><small>${a.type}</small></span>${i('right')}</button>`))}
        </nav>
      </aside>
      <article class="dossier">
        <div class="art table">
          <div id="turntable" tabindex="0" role="img" aria-label="3D-Ansicht von ${item.name}. Ziehen oder Pfeiltasten zum Drehen."></div>
          <div class="plate"><div class="kicker">${item.type}</div><h2>${item.name}</h2></div>
          <span class="serial">${item.code}</span>
          ${tool('enlarge','zoom','Detailansicht',`aria-pressed="${zoom>1}"`)}
          <span class="drag">${i('rotate')} Ziehen zum Drehen</span>
        </div>
        <div class="scroll details" tabindex="0">
          <p><b>Mara</b> ${item.note}</p>
          <div class="meters">
            ${meter('Stabilität',item.integrity,item.integrity/166)}
            ${meter('Sichtweite',item.sight?item.sight+' m':'Verbündet',item.sight/74)}
          </div>
        </div>
        <footer class="launch">
          ${action('back','Zurück','back','ghost')}
          ${primary('start','Einsatz starten')}
        </footer>
      </article>
    </div>
  </section>`;
}
export function replay(o,mark){
  const name=targetName(mark.mission,mark.kind);
  const label=mark.kind===K.DISK?'Trainingsziel':mark.sensor?'Sensortreffer':'Abschaltung';
  return `<section class="film replay" aria-label="Treffer in Zeitlupe">
    <div class="from"><b>Zeitlupe</b> ${guns[mark.weapon].name}</div>
    <div class="utility">${audioTool(o)}${action('back','Zurück','back','ghost')}</div>
    <div class="playback">
      <div class="readback">
        <b>${name}</b><span>${label}</span>
        <span class="values">${Math.round(mark.distance)} m <i></i> ${Math.round(mark.seconds*1000)} ms</span>
      </div>
      <div class="transport">
        ${tool('roll','pause','Pause')}
        <input aria-label="Zeitlupe durchsuchen" type="range" min="0" max="1" step="0.001" value="0">
        ${tool('restartClip','retry','Von vorne abspielen')}
      </div>
    </div>
  </section>`;
}
export function replayProgress(t,held,ratio){
  const key=document.querySelector('[data-act="roll"]');
  if(!key)return;
  if(held!==key.classList.contains('held')){
    key.classList.toggle('held',held);
    const label=held?'Abspielen':'Pause';
    key.innerHTML=i(held?'play':'pause');
    key.setAttribute('aria-label',label);
    key.title=label;
  }
  const slider=document.querySelector('.transport input');
  slider.value=ratio;
  slider.style.setProperty('--pos',(ratio*100).toFixed(2)+'%');
  slider.setAttribute('aria-valuetext',decimal(t)+' Sekunden');
}
