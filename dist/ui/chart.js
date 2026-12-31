// Units here are fractions of the full map, independent of CSS and device
// pixel ratios. Keep the point between the fingers fixed when zooming.
import {clamp} from '../view/math.js';

export class ChartView {
  constructor(){this.zoom=1;this.x=.5;this.y=.5;}
  focus(x,y,zoom){
    this.zoom=clamp(zoom,1,7);
    const edge=.5/this.zoom;
    this.x=clamp(x,edge,1-edge);
    this.y=clamp(y,edge,1-edge);
  }
  world(u,v){return [this.x+(u-.5)/this.zoom,this.y+(v-.5)/this.zoom];}
  transform(from,to,factor){
    const [x,y]=this.world(...from),zoom=clamp(this.zoom*factor,1,7);
    this.focus(x-(to[0]-.5)/zoom,y-(to[1]-.5)/zoom,zoom);
  }
}

export function mountChart(canvas,operator,redraw){
  const box=canvas.parentElement;
  const view=canvas.chartView=new ChartView();
  const down=new Map();
  let dragged=false,start,cancel=false;
  const redrawMap=()=>{
    box.querySelector('[data-zoom="out"]').disabled=view.zoom<1.002;
    box.querySelector('[data-zoom="in"]').disabled=view.zoom>6.99;
    box.querySelector('output').textContent=Number(view.zoom.toFixed(1))+'×';
    canvas.classList.toggle('zoomed',view.zoom>1.001);
    redraw();
  };
  function action(key){
    if(key==='center')view.focus(...operator,Math.max(3,view.zoom));
    else if(key==='reset')view.focus(.5,.5,1);
    else if(key==='in'&&view.zoom===1)view.focus(...operator,2);
    else view.focus(view.x,view.y,view.zoom*(key==='out'?.5:2));
    redrawMap();
  }
  for(const button of box.querySelectorAll('[data-zoom]'))button.addEventListener('click',()=>action(button.dataset.zoom));
  const pos=e=>{
    const b=canvas.getBoundingClientRect();
    return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height];
  };
  const measure=()=>{
    const [p,q]=down.values();
    return q?{at:[(p[0]+q[0])*.5,(p[1]+q[1])*.5],span:Math.max(.018,Math.hypot(p[0]-q[0],p[1]-q[1]))}:{at:p,span:1};
  };
  canvas.addEventListener('keydown',e=>{
    const key={Equal:'in',NumpadAdd:'in',Minus:'out',NumpadSubtract:'out',KeyC:'center',Digit0:'reset',Home:'reset'}[e.code];
    if(key){e.preventDefault();action(key);}
  });
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    const at=pos(e);
    view.transform(at,at,Math.exp(clamp(-e.deltaY*(e.deltaMode?.08:.0026),-.7,.7)));
    redrawMap();
  },{passive:false});
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||down.size>=2)return;
    if(!down.size){
      start=[e.clientX,e.clientY];
      dragged=cancel=false;
    }else dragged=true;
    down.set(e.pointerId,pos(e));
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!down.has(e.pointerId))return;
    if(!dragged&&Math.hypot(e.clientX-start[0],e.clientY-start[1])<6)return;
    dragged=true;
    const before=measure();
    down.set(e.pointerId,pos(e));
    const after=measure();
    view.transform(before.at,after.at,after.span/before.span);
    redrawMap();
  });
  const lift=e=>{
    if(!down.delete(e.pointerId))return;
    cancel=dragged||e.type==='pointercancel';
  };
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,lift);
  canvas.addEventListener('click',e=>{
    if(cancel){e.stopPropagation();e.preventDefault();cancel=false;}
  });
  redrawMap();
}
