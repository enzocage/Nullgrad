import { t as tr } from './language.js';
// On the web and in the APK the same relative URLs work under any prefix.
// The optional single-file edition supplies the media in this document.
const pack=globalThis.document?.getElementById?.('ng-media');
export const packed=!!pack;
const data=pack?JSON.parse(pack.textContent):null;
pack?.remove();
const buffers=new Map();
const url=name=>new URL('../'+name,import.meta.url).href;

// Only images are used directly in markup.
export function resource(name){
  if(!packed)return url(name);
  if(!Object.hasOwn(data,name))throw Error(tr("Missing image · ","Bild fehlt · ")+name);
  const [type,raw]=data[name];
  return 'data:'+type+';base64,'+raw;
}

// A fresh Response is required for each read. Even a blob: fetch can be
// refused by offline WebKit, so avoid the network loader entirely here.
export async function media(name){
  if(!packed)return fetch(url(name));
  if(!buffers.has(name)){
    if(!Object.hasOwn(data,name))throw Error(tr("Missing file · ","Datei fehlt · ")+name);
    const [,raw]=data[name];
    const body=atob(raw),bytes=new Uint8Array(body.length);
    for(let i=0;i<bytes.length;i++)bytes[i]=body.charCodeAt(i);
    buffers.set(name,bytes);
    delete data[name];
  }
  return new Response(buffers.get(name),{headers:{'Content-Type':'application/octet-stream'}});
}
