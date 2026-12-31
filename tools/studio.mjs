// The offline compiler uses Bloodshot's pure Blood API. Build in an isolated
// tree so neither upstream checkout needs changes or native film backends.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = path.resolve(process.env.BLOODSHOT_DIR ?? path.join(root, '../bloodshot'));
const build = path.join(root, 'target/studio');
const rev = 'a252171c624867c5071230551127cd12f63331c1';
const pin = 'f3fc22cb0beab5bef698feaf274a7d472deb61af';
const compiler = process.env.BLOOD_BIN ?? path.join(source,'.toolchain/blood-0.0.23-f3fc22cb0/bin/blood');
const flags = { stdio:'inherit', cwd:build };
// Verify the checkout without depending on its branch name.
execFileSync('git',['diff','--quiet',rev,'--','src','scripts/BLOOD_SHA','workspace.blood'],{cwd:source,stdio:'inherit'});
const text = name => fs.readFileSync(path.join(source,name),'utf8');
if (text('scripts/BLOOD_SHA').trim() !== pin || !fs.existsSync(path.join(source,'pkg/ui'))) {
  throw Error('Read docs/build.md for the pinned Bloodshot setup.');
}
fs.mkdirSync(build,{recursive:true});
if (!fs.existsSync(path.join(build,rev))) {
  for(const name of ['src','pkg']) fs.cpSync(path.join(source,name),path.join(build,name),{
    recursive:true,
    filter:file => fs.statSync(file).isDirectory() ? !['examples','vendor'].includes(path.basename(file)) :
      file.endsWith('.blood')
  });
  fs.writeFileSync(path.join(build,'workspace.blood'),text('workspace.blood').replace('"tools",',''));
  // Keep the original declarations and capabilities. Omit platform-specific
  // C/Objective-C linkage, which isn't used by the mesh or DSP builders.
  for(const name of ['src/package.blood','pkg/ui/package.blood']) {
    let code = text(name).replace(/(symbols: \[[^\n]*\])[^]*?\n    } }\n/,'$1\n    } }\n');
    if (name.startsWith("src")) code = code.replace('"src/examples/**/*.blood", "src/cli/*.blood", "src/bloodshot_tests.blood"', '"src/models/*.blood"');
    fs.writeFileSync(path.join(build,name),code);
  }
  fs.writeFileSync(path.join(build,rev),pin);
}
const dir=path.join(build,'src/models');
fs.mkdirSync(dir,{recursive:true});
for(const f of fs.readdirSync(dir)) if(f.endsWith('.blood') && !fs.existsSync(path.join(root,'models',f))) fs.unlinkSync(path.join(dir,f));
for(const f of fs.readdirSync(path.join(root,'models'))) if(f.endsWith('.blood')) fs.copyFileSync(path.join(root,'models',f),path.join(dir,f));
execFileSync(compiler,['build','bloodshot.arctic.main','-o','../forge'],flags);
execFileSync(path.join(root,'target/forge'),[],{...flags,cwd:root});
import {gzipSync} from 'node:zlib';
for (const name of ['arctic.ice','fields.rgba']) {
  fs.writeFileSync(path.join(root,'web/assets/models',name+'.gz'),
    gzipSync(fs.readFileSync(path.join(root,'target',name)),{level:9}));
}
execFileSync('ffmpeg',['-v','error','-y','-i','target/foley.wav','-af','volume=-3.5dB','-codec:a','libmp3lame','-q:a','2','web/assets/audio/foley.mp3'],{...flags,cwd:root});
