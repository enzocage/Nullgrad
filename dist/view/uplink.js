import { t } from '../host/language.js';

// Small status map for the physical screen at the safe house. The entire
// texture is made once on entry. The shader handles the restoration sweep.
const continents=[
  [[-168,66],[-149,71],[-128,70],[-97,73],[-82,69],[-94,57],[-81,54],[-76,63],[-56,52],[-68,45],[-75,39],[-81,29],[-81,25],[-88,30],[-96,28],[-97,19],[-89,21],[-83,11],[-77,7],[-87,9],[-106,20],[-117,29],[-124,43],[-125,51],[-145,61],[-165,55],[-157,62]],
  [[-72,77],[-42,82],[-15,79],[-22,70],[-45,59],[-56,67]],
  [[-79,9],[-64,11],[-52,5],[-48,0],[-34,-7],[-39,-19],[-49,-27],[-56,-35],[-65,-42],[-68,-53],[-73,-55],[-75,-40],[-71,-23],[-81,-6]],
  [[-10,36],[-17,22],[-13,10],[-5,5],[9,4],[12,-5],[14,-16],[11,-19],[21,-35],[32,-30],[35,-18],[42,-12],[42,-4],[52,11],[43,11],[34,30],[25,32],[17,31],[10,37],[-2,36]],
  [[-9,36],[-10,43],[0,45],[8,54],[18,57],[9,58],[11,64],[25,71],[40,66],[53,69],[72,70],[91,78],[112,74],[127,72],[145,69],[165,69],[178,65],[163,61],[160,51],[150,59],[136,55],[140,47],[129,42],[125,36],[119,25],[109,20],[107,10],[101,15],[104,2],[97,8],[93,21],[88,22],[78,8],[70,22],[61,25],[55,27],[51,19],[43,14],[34,34],[26,37],[24,41],[19,38],[15,41],[12,45],[3,43],[-1,37]],
  [[113,-22],[128,-14],[138,-17],[142,-11],[154,-26],[147,-38],[136,-34],[130,-31],[116,-35]],
  [[130,33],[140,40],[144,45],[145,40],[139,34]],
  [[95,5],[102,0],[106,-6],[116,-8],[111,-1],[119,6],[119,-4],[110,-7],[102,-6]],
  [[130,-2],[140,-3],[150,-10],[137,-8]],
  [[165,-47],[179,-36],[174,-42]],[[50,-14],[49,-24],[44,-25]],
  [[-8,50],[-5,58],[2,51]],[[12,42],[16,39],[16,37]],
];
const sites=[[-122,38],[-100,20],[-74,41],[-47,-23],[-70,-34],[-1,52],[22,52],[9,6],[31,30],[18,-34],[55,25],[78,22],[104,1],[121,31],[140,36],[151,-34]];
export function uplink(gl,handle){
  const screen=document.createElement('canvas');
  screen.width=1024;screen.height=556;
  const c=screen.getContext('2d',{alpha:false});
  const project=([lo,lat])=>[496+lo*2.52,281-lat*2.58];
  const line=(x,y,X,Y)=>{c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();};
  c.fillStyle='#061522';c.fillRect(0,0,1024,556);
  c.fillStyle='#102934';c.fillRect(0,0,1024,57);c.fillRect(0,476,1024,80);
  c.strokeStyle='#1b3c4d';c.lineWidth=1.5;
  for(let i=0;i<26;i++)line(16+i*40,65,16+i*40,462);
  for(let j=0;j<11;j++)line(12,65+j*39,1012,65+j*39);
  c.fillStyle='#285668';c.strokeStyle='#5997a6';c.lineWidth=1.7;
  for(const coast of continents){
    c.beginPath();c.moveTo(...project(coast[0]));
    for(const point of coast.slice(1))c.lineTo(...project(point));
    c.closePath();c.fill();c.stroke();
  }
  const [x,y]=project([15,78]);
  c.strokeStyle='#81ebd48c';c.lineWidth=1.6;
  for(const point of sites){
    const [u,v]=project(point);
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,Math.min(v,y)+13,u,v);c.stroke();
    c.beginPath();c.arc(u,v,11,0,Math.PI*2);c.stroke();
    c.fillStyle='#68f0d7';c.beginPath();c.arc(u,v,5,0,Math.PI*2);c.fill();
  }
  c.fillStyle='#fff5d6';c.fillRect(x-7,y-7,14,14);
  c.font='500 23px Coord,monospace';c.fillStyle='#d9f6fc';
  c.fillText(t('NORTHERN COMMAND   /   SVALØY','NORDKOMMANDO   /   SVALØY'),25,37);
  c.fillStyle='#ff8049';c.textAlign='right';c.fillText('CROWN   /   OFFLINE',995,37);
  c.font='700 51px Line,sans-serif';c.textAlign='left';c.fillStyle='#74fada';
  c.fillText(t('MANUAL CONTROL RESTORED','HANDBETRIEB WIEDERHERGESTELLT'),27,533);
  c.font='500 36px Coord,monospace';c.textAlign='right';c.fillText('16 / 16',989,528);
  gl.activeTexture(gl.TEXTURE2);
  const texture=handle||gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,screen);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.activeTexture(gl.TEXTURE0);
  return texture;
}
