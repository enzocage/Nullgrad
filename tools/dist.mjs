// STRATO static hosting. Copy only files from the verified offline manifest.
// Run from any working directory. Node and the compiler stay on the build PC.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {inventory,generate} from './cache.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const dir=path.join(root,'dist');
const read=f=>fs.readFileSync(path.join(root,f));
const entries=()=>fs.readdirSync(dir,{recursive:true,withFileTypes:true}).filter(x=>!x.isDirectory())
  .map(x=>path.relative(dir,path.join(x.parentPath??x.path,x.name)).split(path.sep).join('/'));

export function distribution(check=false){
  const bundle=inventory();
  const worker=generate(bundle);
  if(!check)fs.writeFileSync(path.join(root,'web/sw.js'),worker);
  if(read('web/sw.js').toString()!==worker)throw Error('Refresh the web build with npm run dist.');
  const files=new Set([...bundle.files,'sw.js','.htaccess']);
  if(!check)fs.mkdirSync(dir,{recursive:true});
  if(fs.lstatSync(dir).isSymbolicLink())throw Error('Expected a local dist directory');
  for(const name of entries())if(!files.has(name))throw Error('Unexpected file in dist, review before uploading: '+name);
  let size=0;
  for(const name of files){
    const data=read(name==='.htaccess'?'tools/strato.htaccess':'web/'+name);
    const file=path.join(dir,name);
    if(!check){
      let parent=dir;
      for(const folder of name.split('/').slice(0,-1)){
        parent=path.join(parent,folder);
        if(!fs.existsSync(parent))fs.mkdirSync(parent);
        if(fs.lstatSync(parent).isSymbolicLink())throw Error('Unexpected link in dist');
        fs.chmodSync(parent,0o755);
      }
      if(fs.lstatSync(file,{throwIfNoEntry:false})?.isSymbolicLink())throw Error('Unexpected link in dist');
      fs.writeFileSync(file,data);
      fs.chmodSync(file,0o644);
    }
    if(!fs.readFileSync(file).equals(data))throw Error('Stale dist/'+name+'. Run npm run dist.');
    size+=data.length;
  }
  if(!check)fs.chmodSync(dir,0o755);
  return {version:bundle.version,count:files.size,size};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const {version,count,size}=distribution(process.argv.includes('--check'));
  console.log('STRATO · dist/ ·',version,'·',count,'files ·',size,'bytes');
}
