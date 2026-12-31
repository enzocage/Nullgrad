import { t as tr } from './language.js';
import { packed } from './media.js';

// A player can download the whole campaign from Settings. Browsing the
// title screen alone never triggers an installation or a 15 MB transfer.
export class Offline {
  constructor(notify){
    this.notify=notify;
    this.supported=!!(globalThis.isSecureContext&&navigator.serviceWorker&&globalThis.caches);
    this.bundled=packed||location.hostname==='appassets.androidplatform.net';
    this.ready=this.bundled;
    this.busy=false;
    this.percent=0;
    this.message='';
    if(!this.supported||this.bundled)return;
    navigator.serviceWorker.addEventListener('message',e=>{
      if(!this.busy||e.data?.type!=='ng-download'||!e.data.total)return;
      this.percent=Math.min(99,Math.floor(100*e.data.done/e.data.total));
      this.refresh();
    });
    this.status();
  }
  async status(){
    try{
      const reg=await navigator.serviceWorker.getRegistration(new URL('../',import.meta.url));
      if(reg?.active?.scriptURL===new URL('../sw.js',import.meta.url).href){
        this.ready=true;
        const notify=()=>{
          if((reg.waiting||reg.installing)?.state==='installed'){
            this.message=()=>tr("Update saved. Close all Nullgrad tabs to launch the new version.","Update gespeichert. Schließe alle Tabs mit Nullgrad, um die neue Version zu starten.");
          }
          this.refresh();
        };
        const watch=()=>reg.installing?.addEventListener('statechange',notify);
        reg.addEventListener('updatefound',watch);
        watch();
        notify();
      }
    }catch{this.supported=false;this.refresh();}
  }
  refresh(){
    const button=document.querySelector('[data-act="offline"]');
    if(!button)return;
    const label=button.querySelector('span');
    button.disabled=!this.supported||this.busy||this.ready;
    button.classList.toggle('stored',this.ready);
    label.textContent=this.ready?tr("Available offline","Offline spielbar"):this.busy?tr("Downloading · ","Wird geladen · ")+this.percent+' %':tr("Save offline","Offline speichern");
    document.querySelector('#local-help').textContent=this.message?this.message():(
      packed?tr("This file includes the full game, voices and music.","Diese Datei enthält das ganze Spiel mit allen Stimmen und Musikstücken."):
      this.bundled?tr("The app already includes all game and audio files.","Die App enthält bereits alle Spiel- und Tondateien."):
      !this.supported?tr("Saving offline requires HTTPS or localhost and access to browser storage.","Offline-Speichern benötigt HTTPS oder localhost und Browserzugriff auf Speicher."):
      this.ready?tr("All missions, models, voices and music are saved on this device.","Alle Einsätze, Modelle, Stimmen und Musik sind auf diesem Gerät gespeichert."):
      this.busy?tr("Keep this window open until the download finishes.","Lass dieses Fenster bis zum Ende des Downloads geöffnet."):
      tr("Download the full game with audio to this device (about 16 MB).","Lädt das ganze Spiel mit Ton auf dieses Gerät (ca. 16 MB)."));
  }
  async install(){
    if(!this.supported||this.busy||this.ready)return;
    this.busy=true;this.percent=0;this.message='';this.refresh();
    try{
      const reg=await navigator.serviceWorker.register(new URL('../sw.js',import.meta.url),{updateViaCache:'none'});
      const worker=reg.installing||reg.waiting||reg.active;
      if(!worker)throw Error('Service Worker unavailable');
      await new Promise((resolve,reject)=>{
        const check=()=>{
          if(worker.state==='redundant'||worker.state==='activated'){
            worker.removeEventListener('statechange',check);
            if(worker.state==='activated')resolve();
            else reject(Error('Installation failed'));
          }
        };
        worker.addEventListener('statechange',check);
        check();
      });
      this.ready=true;
      this.notify(tr("Download complete · Available offline","Download fertig · Offline spielbar"));
    }catch{
      this.message=()=>tr("Download interrupted. Check your connection and free space, then try again.","Download unterbrochen. Prüfe Verbindung und freien Speicher und versuche es erneut.");
      this.notify(tr("Download interrupted","Download unterbrochen"));
    }finally{
      this.busy=false;this.refresh();
    }
  }
}
