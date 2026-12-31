// Export the edited production takes. No voice references, unsliced reels
// or filenames outside these release lists are read into the collection.
import {execFileSync as exec} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {dialogue} from '../web/host/dialogue.js';
import {titleFor,openings,approach,memories,returns,incidents,music} from '../web/host/story.js';
import {chapters,pad} from '../web/ui/content.js';
import {subtitles} from './captions.mjs';
import {out,studio,ff,effects} from './post.mjs';

const masters=process.argv.includes('--masters');
const base='Nullgrad-Audio';
const dir=fs.mkdtempSync('target/collection-'),root=dir+'/'+base;
const write=(name,data)=>{const file=root+'/'+name;fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,data);};
const musicTitles=['Nordkommando','Station Nord',...chapters.slice(1).map(ch=>ch.name),'Verfolgung','Countdown','Heimkehr'];
const musicTracks=['music/nord',...music,'music/chase','music/deadline','music/homecoming'];
const field={pulse:'Impuls',arc:'Lichtbogen',surge:'Überlastung',servo:'Stellmotor',bolt:'Verschluss',boots:'Schritte',fan:'Rotoren',port:'Hafen',fjord:'Fjord'};
const foley=['Auswahl','Bestätigung','Markierung','Visier','Schnee','Metall','Kontakt','Entladung',
  'Alarm','Panzerung','Auftragsziel','Echo','Herzschlag','Erfolg','Verbindung verloren','Rascheln',
  'Vorbeiflug','Abpraller','Lumos Signal','Ring auf der Tasse'];

const calls=chapters.map((ch,m)=>({
  title:pad(m)+' · '+ch.name+' · '+ch.area,
  names:[openings[m],m===0?'lead':null,approach[m],memories[m],returns[m],m===5?'homecoming':null].filter(Boolean)
}));
calls.push({title:'Situationsmeldungen',names:incidents});
const ids=calls.flatMap(ch=>ch.names);
assert.deepEqual([...ids].sort(),Object.keys(dialogue).sort());
const list=(name,files)=>write(name+'.m3u8','#EXTM3U\n'+files.map(f=>f+'\n').join(''));
const index=[],tracks=[],fx=[],lines=[],roles={};
const title=(i,label)=>pad(i)+' - '+label;
const stamped=n=>new Date(Math.round(n*1000)).toISOString().slice(14,23);
const checks=(file,seconds)=>{
  const length=Number(exec('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',file],{encoding:'utf8'}));
  assert.ok(Math.abs(length-seconds)<.001,`Timing ${file}: ${length} vs ${seconds}`);
};

try {
  for(const segment of calls){
    lines.push('','',segment.title.toUpperCase(),'─'.repeat(segment.title.length),'');
    for(const id of segment.names){
      const data=dialogue[id];
      const label=title(index.length+1,titleFor(id));
      const name='Funk/'+label;
      const mp3=name+'.mp3';
      index.push(mp3);
      write(mp3,fs.readFileSync(out+'/radio/'+id+'.mp3'));
      write(name+'.srt',subtitles(data.lines));
      if(masters){
        const wav=studio+'/'+id+'-radio.wav';
        checks(wav,data.duration);
        write('Funk WAV/'+label+'.wav',fs.readFileSync(wav));
        write('Funk WAV/'+label+'.srt',subtitles(data.lines));
      }
      lines.push(label+'  ·  '+stamped(data.duration)+(memories.includes(id)?'  ·  Blackbox':''));
      for(const row of data.lines){
        roles[row.role]=(roles[row.role]||0)+1;
        lines.push(stamped(row.at)+'  '+(row.role==='Signal'?'['+row.speech+']':row.role+' · '+row.speech));
      }
      lines.push('');
    }
  }
  for(const [i,file] of musicTracks.entries()){
    const name='Musik/'+title(i+1,musicTitles[i])+'.mp3';
    write(name,fs.readFileSync(out+'/'+file+'.mp3'));tracks.push(name);
  }
  for(const [key,name] of Object.entries(field)){
    const file='Effekte/'+title(fx.length+1,name)+'.mp3';
    write(file,fs.readFileSync(out+'/'+key+'.mp3'));fx.push(file);
  }
  const bank=masters?effects:out+'/foley.mp3';
  const src=dir+'/cue.wav';
  for(const [i,name] of foley.entries()){
    const file='Effekte/'+title(fx.length+1,name)+'.wav';
    ff('-i',bank,'-ss',String(i*1.5),'-t','1.5','-ac','1','-ar','24000','-map_metadata','-1','-c:a','pcm_s16le',src);
    const bytes=fs.readFileSync(src);
    assert.ok(bytes.length>=72000&&bytes.length<72512,file);
    write(file,bytes);fx.push(file);
  }
  list('01 - Funk',index);list('02 - Musik',tracks);list('03 - Effekte',fx);
  const titleBlock=[
    'NULLGRAD  /  DIE AUFNAHMEN','',
    'Svaløy nach dem Sonnensturm',
    'Jonas ist allein im Sperrgebiet. Mara hält die Verbindung.',
    'Zwischen den Störgeräuschen hören sie ein Zeichen, das nur sie kennen.','',
    '01  FUNK      '+index.length+' Szenen mit deutschen Untertiteln',
    '02  MUSIK     '+tracks.length+' Instrumentalstücke für die Einsätze und die Heimkehr',
    '03  EFFEKTE   '+fx.length+' Geräusche, davon '+foley.length+' kurze Signale aus Bloodshot','',
    'Öffne eine der M3U8-Listen im Audioplayer oder wähle eine Aufnahme im jeweiligen Ordner.',
    'Die Zeitmarken im Text und in den SRT-Dateien beginnen für jede Aufnahme neu bei null.',
    'Die Situationsmeldungen hängen vom Spielverlauf ab. Einige schließen sich gegenseitig aus.',
    masters?'„Funk WAV“ enthält die fertigen Funkdialoge vor der MP3-Kompression (48 kHz, Mono).':'',
    'Die Rollen Mara und Jonas sind mit zwei fiktiven deutschen Stimmen von Sound besetzt.',
    'Die Musik und neun Geräuschaufnahmen entstanden mit Sound. Die anderen Geräusche wurden in Blood erzeugt.',
    '', 'Mara · '+roles.Mara+' Einsätze   /   Jonas · '+roles.Jonas+' Einsätze   /   '+roles.Signal+' Zeichen'];
  write('Nullgrad - Dialogbuch.txt','\ufeff'+[...titleBlock,...lines].join('\r\n'));
  const zip=path.resolve(dir,base+'.zip');
  exec('zip',['-q','-X','-r',zip,base],{cwd:dir});
  exec('unzip',['-tqq',zip]);
  fs.renameSync(zip,'target/'+base+'.zip');
  console.log(base,index.length,'scenes',roles,tracks.length,'music',fx.length,'effects',masters?'with WAV':'game files');
}finally{
  fs.rmSync(dir,{recursive:true,force:true});
}
