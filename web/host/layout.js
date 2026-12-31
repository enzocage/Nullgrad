// Generated from engine/types.blood by tools/layout.mjs.
export const K = Object.freeze({
  "PLAY": 0,
  "WON": 1,
  "DEAD": 2,
  "LINK_LOST": 3,
  "EXPIRED": 4,
  "DEPARTED": 5,
  "FIRE": 1,
  "ADS": 2,
  "RELOAD": 4,
  "CROUCH": 8,
  "STEADY": 16,
  "RUN": 32,
  "HEAT": 64,
  "SWAP": 128,
  "DECOY": 256,
  "PATROL": 1,
  "DIRECTOR": 2,
  "SENTRY": 3,
  "RELAY": 4,
  "CELL": 5,
  "DRONE": 6,
  "DISK": 7,
  "TERMINAL": 8,
  "GUIDE_BOT": 9,
  "INTEL": 10,
  "SUPPLY": 11,
  "WARDEN": 12,
  "JAMMER": 13,
  "CABIN": 1,
  "WAREHOUSE": 2,
  "BOX": 3,
  "CONTAINER": 4,
  "TOWER": 5,
  "ANTENNA": 6,
  "DISH": 7,
  "WALL": 8,
  "TRUCK": 9,
  "CRANE": 10,
  "SILO": 11,
  "DOME": 12,
  "WINDMILL": 13,
  "LIGHT": 14,
  "STONE": 15,
  "FIR": 16,
  "SHIP": 17,
  "BARRIER": 18,
  "GATE": 19,
  "GENERATOR": 20,
  "EXIT": 21,
  "FLAG": 22,
  "PIPE": 23,
  "FLOE": 24,
  "STUMP": 25,
  "SLED": 26,
  "SKERRY": 27,
  "LIGHTHOUSE": 28,
  "BOATHOUSE": 29,
  "SPAN": 30,
  "MORAINE": 31,
  "PYLON": 32,
  "TRACKS": 33,
  "SPILLWAY": 34,
  "SHOT": 1,
  "RICOCHET": 2,
  "HIT": 3,
  "POWER_DOWN": 4,
  "SURGE": 5,
  "INCOMING": 6,
  "WOUND": 7,
  "RELOAD_BEGIN": 8,
  "ACTION": 9,
  "TOGGLE": 10,
  "SPOTTED": 11,
  "CLEAR": 12,
  "MARKED": 13,
  "EMPTY": 14,
  "DISTRACT": 15,
  "GEAR": 16,
  "IMPACT": 17,
  "OBJECTIVE": 18,
  "END": 19,
  "PICKUP": 20,
  "FOOT": 21,
  "CONTACT_START": 22,
  "RACK": 23,
  "DISCHARGE": 24,
  "RADIO": 25,
  "SYSTEM_ON": 26,
  "UNMOOR": 27,
  "CALL_EXIT": 1,
  "CALL_OPEN": 2,
  "CALL_NEAR": 3,
  "CALL_TIMER": 4,
  "CALL_HURT": 5,
  "CALL_LEAD": 6,
  "CALL_INTEL": 7,
  "CALL_DANGER": 8,
  "CALL_SAFE": 9
});
export class Point {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
  }
  get x() { return this.f[this.offset+0]; }
  get y() { return this.f[this.offset+1]; }
  get z() { return this.f[this.offset+2]; }
}
export class Prop {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
    this.pos = new Point(u, f, offset+2);
    this.scale = new Point(u, f, offset+5);
    this.half = new Point(u, f, offset+9);
  }
  get kind() { return this.u[this.offset+0]; }
  get palette() { return this.u[this.offset+1]; }
  get angle() { return this.f[this.offset+8]; }
  get solid() { return this.u[this.offset+12]; }
}
export class Actor {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
    this.pos = new Point(u, f, offset+2);
    this.home = new Point(u, f, offset+5);
    this.noise = new Point(u, f, offset+20);
  }
  get kind() { return this.u[this.offset+0]; }
  get goal() { return this.u[this.offset+1]; }
  get angle() { return this.f[this.offset+8]; }
  get route() { return this.f[this.offset+9]; }
  get stride() { return this.f[this.offset+10]; }
  get phase() { return this.f[this.offset+11]; }
  get hp() { return this.f[this.offset+12]; }
  get down() { return this.f[this.offset+13]; }
  get drop() { return this.f[this.offset+14]; }
  get marked() { return this.f[this.offset+15]; }
  get visible() { return this.u[this.offset+16]; }
  get suspicion() { return this.f[this.offset+17]; }
  get firing() { return this.f[this.offset+18]; }
  get investigate() { return this.f[this.offset+19]; }
  get draw() { return this.f[this.offset+23]; }
  get last_seen() { return this.f[this.offset+24]; }
  get progress() { return this.f[this.offset+25]; }
}
export class Ball {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
    this.pos = new Point(u, f, offset+0);
    this.origin = new Point(u, f, offset+3);
    this.velocity = new Point(u, f, offset+7);
    this.acceleration = new Point(u, f, offset+10);
  }
  get age() { return this.f[this.offset+6]; }
  get life() { return this.f[this.offset+13]; }
  get weapon() { return this.u[this.offset+14]; }
  get distance() { return this.f[this.offset+15]; }
}
export class Pulse {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
    this.origin = new Point(u, f, offset+0);
    this.pos = new Point(u, f, offset+3);
    this.velocity = new Point(u, f, offset+6);
  }
  get life() { return this.f[this.offset+9]; }
  get energy() { return this.f[this.offset+10]; }
}
export class Event {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
    this.pos = new Point(u, f, offset+1);
  }
  get kind() { return this.u[this.offset+0]; }
  get arg() { return this.u[this.offset+4]; }
  get value() { return this.f[this.offset+5]; }
}
export class Player {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
    this.pos = new Point(u, f, offset+0);
    this.decoy_point = new Point(u, f, offset+43);
  }
  get yaw() { return this.f[this.offset+3]; }
  get pitch() { return this.f[this.offset+4]; }
  get look_yaw() { return this.f[this.offset+5]; }
  get look_pitch() { return this.f[this.offset+6]; }
  get kick() { return this.f[this.offset+7]; }
  get hp() { return this.f[this.offset+8]; }
  get damage_angle() { return this.f[this.offset+9]; }
  get damage_time() { return this.f[this.offset+10]; }
  get walk() { return this.f[this.offset+11]; }
  get speed() { return this.f[this.offset+12]; }
  get crouching() { return this.u[this.offset+13]; }
  get stance() { return this.f[this.offset+14]; }
  get scoped() { return this.u[this.offset+15]; }
  get zoom() { return this.f[this.offset+16]; }
  get steady() { return this.u[this.offset+17]; }
  get breath() { return this.f[this.offset+18]; }
  get exhausted() { return this.f[this.offset+19]; }
  get visor() { return this.u[this.offset+20]; }
  get battery() { return this.f[this.offset+21]; }
  get weapon() { return this.u[this.offset+22]; }
  get kit() { return this.u[this.offset+23]; }
  get rounds() { return this.u[this.offset+24]; }
  get reserve() { return this.u[this.offset+25]; }
  get saved_rounds() { return this.u[this.offset+26]; }
  get saved_reserve() { return this.u[this.offset+27]; }
  get capacity() { return this.u[this.offset+28]; }
  get reload() { return this.f[this.offset+29]; }
  get reload_time() { return this.f[this.offset+30]; }
  get cooldown() { return this.f[this.offset+31]; }
  get switch_time() { return this.f[this.offset+32]; }
  get rack() { return this.f[this.offset+33]; }
  get range() { return this.f[this.offset+34]; }
  get bias_x() { return this.f[this.offset+35]; }
  get bias_y() { return this.f[this.offset+36]; }
  get tag_time() { return this.f[this.offset+37]; }
  get aiming_at() { return this.u[this.offset+38]; }
  get hit_flash() { return this.f[this.offset+39]; }
  get sensor_flag() { return this.u[this.offset+40]; }
  get distractions() { return this.u[this.offset+41]; }
  get decoy_time() { return this.f[this.offset+42]; }
}
export class Highlight {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
    this.launch = new Point(u, f, offset+0);
    this.impact = new Point(u, f, offset+3);
    this.curve = new Point(u, f, offset+6);
  }
  get seconds() { return this.f[this.offset+9]; }
  get distance() { return this.f[this.offset+10]; }
  get index() { return this.u[this.offset+11]; }
  get weapon() { return this.u[this.offset+12]; }
  get sensor() { return this.u[this.offset+13]; }
}
export class Route {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
    this.pin = new Point(u, f, offset+0);
    this.turns = Array.from({ length:48 }, (_, i) => new Point(u, f, offset+5+i*3));
    this.origin = new Point(u, f, offset+151);
  }
  get link() { return this.u[this.offset+3]; }
  get count() { return this.u[this.offset+4]; }
  get distance() { return this.f[this.offset+149]; }
  get check_at() { return this.f[this.offset+150]; }
}
export class World {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
    this.player = new Player(u, f, offset+6);
    this.highlight = new Highlight(u, f, offset+60);
    this.trail = Array.from({ length:64 }, (_, i) => new Point(u, f, offset+85+i*3));
    this.extract = new Point(u, f, offset+279);
    this.events = Array.from({ length:48 }, (_, i) => new Event(u, f, offset+283+i*6));
    this.actors = Array.from({ length:32 }, (_, i) => new Actor(u, f, offset+573+i*26));
    this.rounds = Array.from({ length:12 }, (_, i) => new Ball(u, f, offset+1405+i*16));
    this.pulses = Array.from({ length:32 }, (_, i) => new Pulse(u, f, offset+1597+i*11));
    this.props = Array.from({ length:448 }, (_, i) => new Prop(u, f, offset+1950+i*13));
    this.path = new Route(u, f, offset+7774);
  }
  get mission() { return this.u[this.offset+0]; }
  get difficulty() { return this.u[this.offset+1]; }
  get state() { return this.u[this.offset+2]; }
  get random() { return this.u[this.offset+3]; }
  get time() { return this.f[this.offset+4]; }
  get wind() { return this.f[this.offset+5]; }
  get alarm() { return this.f[this.offset+52]; }
  get detection() { return this.f[this.offset+53]; }
  get spotted_count() { return this.u[this.offset+54]; }
  get shots() { return this.u[this.offset+55]; }
  get hits() { return this.u[this.offset+56]; }
  get sensor_hits() { return this.u[this.offset+57]; }
  get disabled() { return this.u[this.offset+58]; }
  get best_range() { return this.f[this.offset+59]; }
  get extracted() { return this.f[this.offset+74]; }
  get picked() { return this.u[this.offset+75]; }
  get total() { return this.u[this.offset+76]; }
  get done() { return this.u[this.offset+77]; }
  get deadline() { return this.f[this.offset+78]; }
  get departure() { return this.f[this.offset+79]; }
  get drift() { return this.f[this.offset+80]; }
  get restored() { return this.f[this.offset+81]; }
  get trail_head() { return this.u[this.offset+82]; }
  get trail_count() { return this.u[this.offset+83]; }
  get trail_length() { return this.f[this.offset+84]; }
  get stars() { return this.u[this.offset+277]; }
  get score() { return this.u[this.offset+278]; }
  get event_count() { return this.u[this.offset+282]; }
  get messages() { return this.u[this.offset+571]; }
  get actor_count() { return this.u[this.offset+572]; }
  get prop_count() { return this.u[this.offset+1949]; }
}
export const bytes = 31712;
