// Generated from engine/types.blood by tools/layout.mjs.
export const K = Object.freeze({
  "PLAY": 0,
  "WON": 1,
  "DEAD": 2,
  "LINK_LOST": 3,
  "EXPIRED": 4,
  "DEPARTED": 5,
  "SYNC_LOST": 6,
  "LAST_MISSION": 15,
  "GRAVITY": 9.6,
  "FIRE": 1,
  "ADS": 2,
  "RELOAD": 4,
  "CROUCH": 8,
  "STEADY": 16,
  "RUN": 32,
  "HEAT": 64,
  "SWAP": 128,
  "DECOY": 256,
  "JAM": 512,
  "PRONE": 1024,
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
  "BRUSH": 35,
  "REEDS": 36,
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
  "UPLINK": 28,
  "INTERRUPT": 29,
  "JAMMED": 30,
  "LOW_POWER": 31,
  "SWEEP": 32,
  "ISOLATED": 33,
  "TRACE": 34,
  "ORDER": 35,
  "HEARD": 36,
  "TOWER_LOCK": 37,
  "PROTECTED": 38,
  "IDENTIFIED": 39,
  "VAULT": 40,
  "NEED_COVER": 41,
  "CLOSE_ALARM": 42,
  "STEP_CROUCH": 3,
  "STEP_WALK": 13,
  "STEP_RUN": 30,
  "CONTACT_RADIUS": 11,
  "TOWER_RANGE": 104,
  "FIELD_RANGE": 51,
  "ORDER_PENDING": 0,
  "ORDER_FAILED": 1,
  "ORDER_MET": 2,
  "ORDER_BONUS": 600,
  "JAM_COST": 60,
  "JAM_DURATION": 6,
  "TRACE_LIMIT": 6,
  "TRACE_RADIUS": 9,
  "TRACE_WINDOW": 12,
  "CALL_EXIT": 1,
  "CALL_OPEN": 2,
  "CALL_NEAR": 3,
  "CALL_TIMER": 4,
  "CALL_HURT": 5,
  "CALL_LEAD": 6,
  "CALL_INTEL": 7,
  "CALL_DANGER": 8,
  "CALL_SAFE": 9,
  "SCAN": 2048,
  "BINOCULARS": 4096,
  "FLY": 8192,
  "CAMERA_VIEW": 16384,
  "USE": 32768,
  "ZERO": 65536,
  "LOAD_A": 131072,
  "LOAD_B": 262144,
  "PATCH": 524288,
  "TRIP": 1048576,
  "ARC": 2097152,
  "EMITTER": 4194304,
  "BAIT": 8388608,
  "TRAVEL": 16777216,
  "ASCEND": 33554432,
  "DESCEND": 67108864,
  "CAMERA": 14,
  "TURRET": 15,
  "MORTAR": 16,
  "FUSE": 17,
  "MINE": 18,
  "AEGIS": 19,
  "BATTERY": 20,
  "PAD": 61,
  "SERVICE": 62,
  "LADDER": 63,
  "CRAWL": 37,
  "RAMP": 38,
  "PIERCER": 1,
  "EMP": 2,
  "BURST": 3,
  "PING": 4,
  "BEACON": 5,
  "GUIDED": 6,
  "KIT_DRONE": 1,
  "KIT_PATCH": 2,
  "KIT_EMITTER": 4,
  "KIT_TRIP": 8,
  "KIT_ARC": 16,
  "KIT_BAIT": 32,
  "CAMO": 1,
  "SOLES": 2,
  "TRACKER": 4,
  "PREDICT": 8,
  "MAPPER": 16,
  "STABILIZER": 32,
  "PAYLOAD": 43,
  "TOOL": 44,
  "HACK": 45,
  "ABORT_VIEW": 46,
  "MASKED": 47,
  "TARGET_LOCK": 48,
  "REINFORCE": 49,
  "BARRAGE": 50,
  "BOUNTY": 51,
  "BANK": 52,
  "DECOY_HIT": 53,
  "EXPOSED": 54,
  "TIDE_ALERT": 55,
  "WRONG_WAY": 56,
  "POWER_CUT": 57,
  "RELOCATED": 58,
  "T3": 12,
  "BORDER": 300,
  "OUTER": 350,
  "WALL_PANEL": 39,
  "DECK": 40,
  "RUNG": 41,
  "RACK_UNIT": 42,
  "LAB": 43,
  "BUNKER": 44,
  "LINTEL": 45,
  "MAINTENANCE": 46,
  "WINCH": 47,
  "GANTRY": 48,
  "CODE": 64,
  "VALVE": 65,
  "CHART": 66,
  "LIFT": 59,
  "CHECKPOINT": 60,
  "AREA_CLEAR": 61,
  "AUXILIARY": 62,
  "CALL_STAGE": 10,
  "CALL_ESCAPE": 11,
  "SEARCH_RADIUS": 159,
  "MAX_ACTORS": 96,
  "MAX_PROPS": 1280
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
export class Memory {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
    this.turn = new Point(u, f, offset+0);
  }
  get detour() { return this.f[this.offset+3]; }
  get reported() { return this.u[this.offset+4]; }
  get scan() { return this.f[this.offset+5]; }
}
export class Field {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
    this.mind = Array.from({ length:96 }, (_, i) => new Memory(u, f, offset+0+i*6));
    this.last_contact = new Point(u, f, offset+582);
  }
  get audible() { return this.f[this.offset+576]; }
  get heard() { return this.f[this.offset+577]; }
  get warning() { return this.f[this.offset+578]; }
  get verified() { return this.u[this.offset+579]; }
  get pair() { return this.f[this.offset+580]; }
  get quiet() { return this.f[this.offset+581]; }
  get search_delay() { return this.f[this.offset+585]; }
  get report_age() { return this.f[this.offset+586]; }
  get cover_start() { return this.u[this.offset+587]; }
  get cover() { return this.f[this.offset+588]; }
  get exposed() { return this.f[this.offset+589]; }
  get visibility() { return this.f[this.offset+590]; }
}
export class Tactics {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
    this.incident = new Point(u, f, offset+4);
    this.search = new Point(u, f, offset+9);
    this.origin = new Point(u, f, offset+14);
  }
  get linked() { return this.u[this.offset+0]; }
  get nodes() { return this.u[this.offset+1]; }
  get transmitter() { return this.u[this.offset+2]; }
  get countdown() { return this.f[this.offset+3]; }
  get jam() { return this.f[this.offset+7]; }
  get sweep() { return this.f[this.offset+8]; }
  get reports() { return this.u[this.offset+12]; }
  get signature() { return this.u[this.offset+13]; }
  get expiry() { return this.f[this.offset+17]; }
  get order() { return this.u[this.offset+18]; }
  get window() { return this.f[this.offset+19]; }
}
export class Itinerary {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
    this.stops = Array.from({ length:8 }, (_, i) => new Point(u, f, offset+0+i*3));
  }
  get count() { return this.u[this.offset+24]; }
  get speed() { return this.f[this.offset+25]; }
}
export class Site {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
    this.lanes = Array.from({ length:32 }, (_, i) => new Itinerary(u, f, offset+0+i*26));
    this.west = new Point(u, f, offset+835);
    this.east = new Point(u, f, offset+838);
    this.north = new Point(u, f, offset+841);
    this.spawn = new Point(u, f, offset+844);
    this.dock = new Point(u, f, offset+847);
  }
  get count() { return this.u[this.offset+832]; }
  get solids() { return this.u[this.offset+833]; }
  get blocks() { return this.u[this.offset+834]; }
}
export class Systems {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
    this.trail = new Point(u, f, offset+2);
    this.shelter = new Point(u, f, offset+16);
  }
  get disrupted() { return this.f[this.offset+0]; }
  get tagged() { return this.f[this.offset+1]; }
  get age() { return this.f[this.offset+5]; }
  get wait() { return this.f[this.offset+6]; }
  get identified() { return this.u[this.offset+7]; }
  get concealed() { return this.u[this.offset+8]; }
  get dormant() { return this.u[this.offset+9]; }
  get lane() { return this.u[this.offset+10]; }
  get mate() { return this.u[this.offset+11]; }
  get stop() { return this.u[this.offset+12]; }
  get pause() { return this.f[this.offset+13]; }
  get follower() { return this.u[this.offset+14]; }
  get hunker() { return this.f[this.offset+15]; }
}
export class Charge {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
  }
  get mode() { return this.u[this.offset+0]; }
  get through() { return this.u[this.offset+1]; }
  get sync() { return this.u[this.offset+2]; }
}
export class Aircraft {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
    this.velocity = new Point(u, f, offset+0);
  }
  get height() { return this.f[this.offset+3]; }
  get agl() { return this.f[this.offset+4]; }
  get target_yaw() { return this.f[this.offset+5]; }
  get target_pitch() { return this.f[this.offset+6]; }
  get target_zoom() { return this.f[this.offset+7]; }
  get mount() { return this.f[this.offset+8]; }
  get pan() { return this.f[this.offset+9]; }
  get tilt() { return this.f[this.offset+10]; }
  get roll() { return this.f[this.offset+11]; }
  get lift() { return this.f[this.offset+12]; }
  get strength() { return this.f[this.offset+13]; }
  get contact() { return this.f[this.offset+14]; }
  get shadow() { return this.f[this.offset+15]; }
  get probe() { return this.f[this.offset+16]; }
  get elapsed() { return this.f[this.offset+17]; }
}
export class Operations {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
    this.systems = Array.from({ length:96 }, (_, i) => new Systems(u, f, offset+0+i*19));
    this.payloads = Array.from({ length:12 }, (_, i) => new Charge(u, f, offset+1824+i*3));
    this.optic = new Point(u, f, offset+1873);
    this.wire = new Point(u, f, offset+1888);
    this.tripod = new Point(u, f, offset+1892);
    this.strike = new Point(u, f, offset+1906);
    this.landing = new Point(u, f, offset+1930);
    this.climb_from = new Point(u, f, offset+1933);
    this.air = new Aircraft(u, f, offset+1940);
    this.motors = Array.from({ length:96 }, (_, i) => new Point(u, f, offset+1958+i*3));
  }
  get active() { return this.u[this.offset+1860]; }
  get perks() { return this.u[this.offset+1861]; }
  get tools() { return this.u[this.offset+1862]; }
  get type_a() { return this.u[this.offset+1863]; }
  get type_b() { return this.u[this.offset+1864]; }
  get count_a() { return this.u[this.offset+1865]; }
  get count_b() { return this.u[this.offset+1866]; }
  get ammo() { return this.u[this.offset+1867]; }
  get zeroing() { return this.u[this.offset+1868]; }
  get bipod() { return this.u[this.offset+1869]; }
  get lens() { return this.u[this.offset+1870]; }
  get camera() { return this.u[this.offset+1871]; }
  get feed() { return this.u[this.offset+1872]; }
  get bearing() { return this.f[this.offset+1876]; }
  get elevation() { return this.f[this.offset+1877]; }
  get zoom() { return this.f[this.offset+1878]; }
  get drone() { return this.f[this.offset+1879]; }
  get scan() { return this.f[this.offset+1880]; }
  get scan_delay() { return this.f[this.offset+1881]; }
  get disrupted() { return this.u[this.offset+1882]; }
  get grid_cut() { return this.u[this.offset+1883]; }
  get drag() { return this.u[this.offset+1884]; }
  get near() { return this.u[this.offset+1885]; }
  get hacks() { return this.u[this.offset+1886]; }
  get trap() { return this.u[this.offset+1887]; }
  get emitter() { return this.u[this.offset+1891]; }
  get lock() { return this.u[this.offset+1895]; }
  get seed() { return this.u[this.offset+1896]; }
  get primary() { return this.u[this.offset+1897]; }
  get rogue() { return this.u[this.offset+1898]; }
  get bounty() { return this.u[this.offset+1899]; }
  get sortie() { return this.u[this.offset+1900]; }
  get reserve() { return this.u[this.offset+1901]; }
  get reinforcements() { return this.f[this.offset+1902]; }
  get vigilant() { return this.f[this.offset+1903]; }
  get shell() { return this.f[this.offset+1904]; }
  get shell_wait() { return this.f[this.offset+1905]; }
  get hazard() { return this.u[this.offset+1909]; }
  get exposure() { return this.f[this.offset+1910]; }
  get handover() { return this.f[this.offset+1911]; }
  get backup() { return this.u[this.offset+1912]; }
  get carried() { return this.u[this.offset+1913]; }
  get banked() { return this.u[this.offset+1914]; }
  get travel() { return this.u[this.offset+1915]; }
  get combined() { return this.u[this.offset+1916]; }
  get long_shot() { return this.u[this.offset+1917]; }
  get hurt() { return this.u[this.offset+1918]; }
  get stage() { return this.u[this.offset+1919]; }
  get fallback() { return this.u[this.offset+1920]; }
  get panel() { return this.u[this.offset+1921]; }
  get checkpoint() { return this.u[this.offset+1922]; }
  get required() { return this.u[this.offset+1923]; }
  get revealed() { return this.u[this.offset+1924]; }
  get diverted() { return this.u[this.offset+1925]; }
  get rearguard() { return this.u[this.offset+1926]; }
  get danger() { return this.u[this.offset+1927]; }
  get ladder() { return this.u[this.offset+1928]; }
  get ascent() { return this.f[this.offset+1929]; }
  get perched() { return this.u[this.offset+1936]; }
  get falling() { return this.f[this.offset+1937]; }
  get drop_from() { return this.f[this.offset+1938]; }
  get disabled_at() { return this.f[this.offset+1939]; }
}
export class World {
  constructor(u, f, offset) {
    this.u=u; this.f=f; this.offset=offset;
    this.player = new Player(u, f, offset+6);
    this.highlight = new Highlight(u, f, offset+60);
    this.trail = Array.from({ length:64 }, (_, i) => new Point(u, f, offset+85+i*3));
    this.extract = new Point(u, f, offset+279);
    this.events = Array.from({ length:48 }, (_, i) => new Event(u, f, offset+283+i*6));
    this.actors = Array.from({ length:96 }, (_, i) => new Actor(u, f, offset+573+i*26));
    this.rounds = Array.from({ length:12 }, (_, i) => new Ball(u, f, offset+3069+i*16));
    this.pulses = Array.from({ length:96 }, (_, i) => new Pulse(u, f, offset+3261+i*11));
    this.props = Array.from({ length:1280 }, (_, i) => new Prop(u, f, offset+4318+i*13));
    this.path = new Route(u, f, offset+20958);
    this.tactics = new Tactics(u, f, offset+21112);
    this.field = new Field(u, f, offset+21132);
    this.ops = new Operations(u, f, offset+21723);
    this.site = new Site(u, f, offset+23969);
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
  get prop_count() { return this.u[this.offset+4317]; }
}
export const bytes = 99276;
