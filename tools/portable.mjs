// Standalone edition. A local file has no server or service worker.
// Keep native ES modules and use a fully local import map and asset table.
import fs from 'node:fs';
import {posix as path} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {inventory} from './cache.mjs';

const web=new URL('../web/',import.meta.url);
const mime={
  wasm:'application/wasm',gz:'application/octet-stream',
  webp:'image/webp',woff2:'font/woff2',mp3:'audio/mpeg',png:'image/png',svg:'image/svg+xml',
  vert:'text/plain',frag:'text/plain',glsl:'text/plain'
};
const read=name=>fs.readFileSync(new URL(name,web));
const text=name=>read(name).toString('utf8');
const type=name=>mime[path.extname(name).slice(1)];
const uri=name=>{
  assert.ok(type(name),name);
  return 'data:'+type(name)+';base64,'+read(name).toString('base64');
};
const json=value=>JSON.stringify(value).replaceAll('<','\\u003c');

export function portable(){
  const files=inventory().files;
  const imports={},media={},notices={};
  for(const name of files){
    if(name.endsWith('.LICENSE'))notices[name]=text(name);
    if(type(name)&&/^(?:engine\.wasm|assets\/(?:laura\.webp|wordmark\.svg|icons\/mark\.svg|(?:models|audio|scenes)\/.+)|view\/glsl\/.+)$/.test(name)){
      media[name]=[type(name),read(name).toString('base64')];
    }
    if(!name.endsWith('.js')||name==='host/worker.js')continue;
    const source=text(name).replace(/^(import .+ from )'(\.[^']+)'/gm,(_,clause,relative)=>{
      const dependency=path.join(path.dirname(name),relative);
      assert.ok(files.includes(dependency),name+' → '+dependency);
      return clause+"'nullgrad/"+dependency+"'";
    });
    assert.ok(!/^import .* from ['"]\./m.test(source),'Relative import in '+name);
    imports['nullgrad/'+name]='data:text/javascript;base64,'+Buffer.from(source).toString('base64');
  }
  const css=file=>text(file).replace(/url\(\.\.\/([^()]+)\)/g,(_,name)=>'url('+uri(name)+')');
  const html=text('index.html')
    .replace(/^ +<link rel="(?:preload|manifest|apple-touch-icon)".*\n/gm,'')
    .replace('href="assets/icons/icon.svg"','href="'+uri('assets/icons/icon.svg')+'"')
    .replace('src="assets/icons/mark.svg"','src="'+uri('assets/icons/mark.svg')+'"')
    .replace(/<link rel="stylesheet" href="(.+?\.css)">/g,(_,file)=>'<style>\n'+css(file)+'</style>')
    .replace(/<template id="online-links">[\s\S]*?<\/template>/,'')
    .replace(/<script id="web-start">[\s\S]*?<\/script>/,'')
    .replace('</body>',()=>[
      '<script id="ng-licenses" type="application/json">'+json(notices)+'</script>',
      '<script id="ng-media" type="application/json">'+json(media)+'</script>',
      '<script type="importmap">'+json({imports})+'</script>',
      '<script type="module">import "nullgrad/main.js";</script>',
      '</body>'
    ].join('\n'));
  assert.ok(!/<(?:link|script|img)\b[^>]* (?:href|src)="(?!data:)/i.test(html));
  return html;
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const html=portable();
  fs.mkdirSync('target',{recursive:true});
  fs.writeFileSync('target/Nullgrad.html',html);
  console.log('Nullgrad.html ·',Buffer.byteLength(html),'bytes · self-contained');
}
