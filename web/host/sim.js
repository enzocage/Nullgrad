import { t as tr } from './language.js';
import { media } from './media.js';
import { World, bytes } from './layout.js';

export class Simulation {
  static async load() {
    const response = await media('engine.wasm');
    if (!response.ok) throw Error(tr("Failed to load the Blood module","Blood-Modul konnte nicht geladen werden"));
    const { instance } = await WebAssembly.instantiate(await response.arrayBuffer());
    return new Simulation(instance);
  }
  constructor(instance) {
    const api = this.api = instance.exports;
    api.__wasm_call_ctors?.();
    if (api.ng_size() !== bytes) throw Error(tr("Game module version mismatch","Versionskonflikt im Spielmodul"));
    this.ptr = api.blood_alloc(bytes, 16);
    if (!this.ptr) throw Error(tr("Insufficient memory for this mission","Kein Speicher für die Mission"));
    this.bind();
  }
  bind() {
    const buffer = this.api.memory.buffer;
    this.world = new World(new Uint32Array(buffer), new Float32Array(buffer), this.ptr >>> 2);
  }
  begin(mission=1,kit=0,difficulty=0,linked=false,pack=null) {
    this.api.ng_new(this.ptr,mission,kit,difficulty);
    if(linked)this.api.ng_link(this.ptr);
    if(pack)this.api.ng_pack(this.ptr,pack.type_a,pack.type_b,pack.tools,pack.perks,pack.seed);
    this.bind();
    return this.world;
  }
  step(dt,dx=0,dy=0,forward=0,right=0,buttons=0,zoom=0,assist=0) {
    this.api.ng_tick(this.ptr, dt, dx, dy, forward, right, buttons, zoom, assist);
    if(!this.world.u.byteLength) this.bind();
    return this.world;
  }
  waypoint(x,z,actor=0) {
    const ok=this.api.ng_waypoint(this.ptr,x,z,actor);
    if(!this.world.u.byteLength)this.bind();
    return !!ok;
  }
  clearWaypoint() {
    this.api.ng_clear_route(this.ptr);
  }
  watched(index,x,z) {
    return !!this.api.ng_watch(this.ptr,index,x,z);
  }
  elevation(x,z) {
    return this.api.ng_land(this.world.mission,x,z);
  }
}
