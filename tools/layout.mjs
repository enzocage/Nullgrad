// Emit a zero-copy, read-only view over Blood's @repr(C) records.
// Keep this intentionally narrow. Reject anything with non-word alignment.
import fs from 'node:fs';
import { strict as assert } from 'node:assert';
const src = fs.readFileSync('engine/types.blood', 'utf8');
const out = ['// Generated from engine/types.blood by tools/layout.mjs.'];
const constants = [...src.matchAll(/^pub const (\w+): (?:u32|f32) = (\d+(?:\.\d+)?)$/gm)].map(([,name,n])=>[name,Number(n)]);
out.push('export const K = Object.freeze(' + JSON.stringify(Object.fromEntries(constants),null,2)+');');
let sizes = {f32:1,u32:1};
for (const [,name,body] of src.matchAll(/@repr\(C\)\s+(?:@derive\(Copy\)\s+)?pub struct (\w+) \{\n([^]*?)\n\}/g)) {
  let off=0;
  let init=[], fields=[];
  for(const line of body.trim().split('\n')) {
    const [,id,kind,length] = line.trim().match(/^pub (\w+): \[?(\w+)(?:; (\d+)\])? = .+$/) ?? [];
    assert(sizes[kind], 'Unsupported field ' + line);
    const n=Number(length||1);
    if(kind==='u32'||kind==='f32') {
      assert.equal(n,1);
      const view=kind==='f32'?'f':'u';
      fields.push('  get '+id+'() { return this.'+view+'[this.offset+'+off+']; }');
    } else {
      const assign='    this.'+id+' = ';
      const ctor='new '+kind+'(u, f, offset+'+off;
      init.push(assign+(length?'Array.from({ length:'+n+' }, (_, i) => '+ctor+'+i*'+sizes[kind]+'));':ctor+');'));
    }
    off+=sizes[kind]*n;
  }
  sizes[name]=off;
  out.push('export class '+name+' {','  constructor(u, f, offset) {','    this.u=u; this.f=f; this.offset=offset;',...init,'  }',...fields,'}');
}
assert(sizes.World>1000);
fs.chmodSync('web/engine.wasm',0o644);
out.push('export const bytes = ' + sizes.World*4 + ';','');
fs.writeFileSync('web/host/layout.js',out.join('\n'));
