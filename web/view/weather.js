import { norm, rgb } from './math.js';

// Scene-specific grades, all expressed in the output colour space.
const scenarios=[
  [[-0.44,0.63,-0.65],0xffebce,0x3e6883,0xe2eaf1,0x97aebd,.0027,0],
  [[0.56,0.39,-0.78],0xffd5a9,0x395d7c,0xf5c9b0,0x91adbf,.00295,0],
  [[-0.48,0.21,-0.87],0xff9a5c,0x293754,0xff9e72,0x7d8ca6,.0032,.24],
  [[-0.51,0.61,0.68],0xf3f9ff,0x295a7e,0xdbeafa,0x9ab8cd,.0030,0],
  [[0.41,0.34,-0.7],0x7696bf,0x091328,0x47858e,0x345169,.0029,1],
  [[0.37,0.44,-0.88],0xffc486,0x394358,0xffd293,0x989d9e,.0042,.09],
  [[.67,.43,-.44],0x8aabd7,0x081735,0x506fa0,0x345169,.0043,.98],
];
export function weather(mission) {
  const [sun,light,sky,horizon,air,fog,night]=scenarios[mission];
  return { sun:norm(sun), sunlight:rgb(light), sky:rgb(sky), horizon:rgb(horizon),
    air:rgb(air), fog, night, sector:mission };
}
