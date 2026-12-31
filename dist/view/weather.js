import { norm, rgb } from './math.js';

// Scene-specific grades, all expressed in the output colour space.
const scenarios=[
  [[-0.44,0.63,-0.65],0xffebce,0x3e6883,0xe2eaf1,0x97aebd,.0027,0],
  [[0.56,0.39,-0.78],0xffd5a9,0x395d7c,0xf5c9b0,0x91adbf,.00295,0],
  [[-0.48,0.21,-0.87],0xff9a5c,0x293754,0xff9e72,0x7d8ca6,.0032,.24],
  [[-0.51,0.61,0.68],0xf3f9ff,0x295a7e,0xdbeafa,0x9ab8cd,.0030,0],
  [[0.41,0.34,-0.7],0x7696bf,0x091328,0x47858e,0x345169,.0029,1],
  [[0.37,0.44,-0.88],0xffc486,0x394358,0xffd293,0x989d9e,.0042,.09],
  [[-.43,.25,-.85],0xffb080,0x26374e,0xd78e69,0x6d88a4,.0032,.31],
  [[-.35,.42,-.79],0x819bcf,0x0b1634,0x525da2,0x3a5872,.0038,.94],
  [[.6,.41,-.5],0xffe6d5,0x325171,0xceedfa,0xb3c3cf,.0045,.04],
  [[-.55,.37,-.82],0xffd06a,0x303f68,0xffa164,0x787794,.0025,.13],
  [[.41,.63,-.72],0x79c6eb,0x09223b,0x517cac,0x426b91,.0023,.82],
  [[.28,.21,-.91],0xffb48a,0x3b4056,0xff774d,0x897681,.00375,.25],
  [[.57,.35,-.77],0xffdb9f,0x243b59,0xffb372,0x8c979e,.00165,.12],
  [[-.53,.51,-.71],0x94acd6,0x0b1638,0x4c879d,0x395b76,.00178,.88],
  [[-.24,.68,.77],0xfff1de,0x1b6285,0xdbeef2,0xa0b9ca,.00196,.01],
  [[-.49,.27,-.88],0xffae6a,0x2a4065,0xff8857,0x947d87,.00141,.18],
  [[.67,.43,-.44],0x8aabd7,0x081735,0x506fa0,0x345169,.0043,.98],
];
export const refuge=scenarios.length-1;
export function weather(mission) {
  const [sun,light,sky,horizon,air,fog,night]=scenarios[mission];
  return { sun:norm(sun), sunlight:rgb(light), sky:rgb(sky), horizon:rgb(horizon),
    air:rgb(air), fog, night, sector:mission };
}
