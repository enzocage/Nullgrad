import {clamp} from '../view/math.js';

// Video and radio use the same irregular packet clock. A weak signal
// lengthens dropouts, but never changes the controls or the aiming ray.
export function downlink(air){
  const t=air.elapsed;
  const loss=clamp(1-air.strength),age=Math.floor(t/.69);
  const event=(Math.sin(age*71.37+3.18)*1852.54)%1;
  const phase=t-.69*age,level=clamp((loss-.09)*1.25);
  const disturbance=level>.01&&Math.abs(event)<.07+level*.77&&phase<.102+.206*level;
  const acquire=clamp(1-t/.45)**2;
  const burst=Math.max(air.contact,disturbance?level:0);
  return {loss,burst,age,acquire,power:clamp(.17*loss+.85*burst+.94*acquire)};
}
