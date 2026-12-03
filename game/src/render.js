import {at,nearest} from './tracks.js';
import {clamp} from './config.js';

function line(ctx,points,width,color,closed=false) {
 ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
 if(closed)ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
}
function polygon(ctx,points,color) {
 ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function text(ctx,t,x,y,size,color,align='left',font='Arial') {
 ctx.font=`700 ${size}px ${font}`;ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(t,x,y);
}
function road(ctx,t,width,color) {line(ctx,t.samples,width,color,true);}
function building(ctx,x,y,w,h,color='#263b4d') {
 ctx.fillStyle='#030c1844';ctx.fillRect(x+12,y+18,w,h);ctx.fillStyle='#0b1926';ctx.fillRect(x,y,w,h);
 ctx.fillStyle=color;ctx.fillRect(x-3,y-5,w,h);ctx.strokeStyle='#506171';ctx.lineWidth=2;ctx.strokeRect(x-3,y-5,w,h);
 for(let a=8;a<w-5;a+=18){ctx.fillStyle='#8cdfd155';ctx.fillRect(x+a,y+h-6,8,3);}
 ctx.fillStyle='#192d3b';ctx.fillRect(x+9,y+7,w-25,h-25);
 ctx.strokeStyle='#385061';ctx.lineWidth=2;for(let a=15;a<w-20;a+=15){ctx.beginPath();ctx.moveTo(x+a,y+7);ctx.lineTo(x+a,y+h-18);ctx.stroke();}
}
function tree(ctx,x,y,size=16) {
 ctx.fillStyle='#030e1966';ctx.beginPath();ctx.ellipse(x+7,y+9,size,size*.65,0,0,7);ctx.fill();
 ctx.fillStyle='#1e4548';ctx.beginPath();ctx.arc(x,y,size,0,7);ctx.fill();ctx.fillStyle='#31615c';ctx.beginPath();ctx.arc(x-4,y-5,size*.63,0,7);ctx.fill();
}
function lamp(ctx,x,y) {
 const g=ctx.createRadialGradient(x,y,0,x,y,65);g.addColorStop(0,'#fcdf8720');g.addColorStop(1,'#fcdf8700');ctx.fillStyle=g;ctx.fillRect(x-65,y-65,130,130);
 ctx.fillStyle='#07121e';ctx.fillRect(x-2,y-2,5,18);ctx.fillStyle='#ffe5b1';ctx.fillRect(x-6,y-6,12,5);
}
export function paintCircuit(track) {
 const canvas=document.createElement('canvas');canvas.width=2200;canvas.height=1200;
 const ctx=canvas.getContext('2d');
 const ridge=track.theme==='ridge';
 ctx.fillStyle=ridge?'#222a36':'#142e3b';ctx.fillRect(0,0,2200,1200);
 const grad=ctx.createLinearGradient(0,0,2200,1200);grad.addColorStop(0,ridge?'#414054':'#243f50');grad.addColorStop(1,ridge?'#192b35':'#102c38');ctx.fillStyle=grad;ctx.fillRect(0,0,2200,1200);
 ctx.strokeStyle='#8cc1bd06';ctx.lineWidth=1;
 for(let x=0;x<2200;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1200);ctx.stroke();}
 for(let y=0;y<1200;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(2200,y);ctx.stroke();}
 if(!ridge) {
  polygon(ctx,[[475,450],[660,423],[875,490],[1060,530],[1140,635],[1030,770],[800,788],[590,715],[460,590]],'#0b2733');
  polygon(ctx,[[490,465],[662,441],[863,507],[1040,549],[1115,633],[1017,750],[804,771],[605,700],[480,586]],'#0e3542');
  ctx.strokeStyle='#387b8050';ctx.lineWidth=2;
  for(let y=480;y<750;y+=15){ctx.beginPath();ctx.moveTo(620+(y%35),y);ctx.lineTo(850+(y%45),y);ctx.stroke();}
  for(const [x,y,a] of [[700,530,.2],[920,660,-.2]]){ctx.save();ctx.translate(x,y);ctx.rotate(a);polygon(ctx,[[-60,-12],[37,-12],[55,0],[37,12],[-60,12]],'#9db3b6');ctx.fillStyle='#304f5b';ctx.fillRect(-30,-9,45,18);ctx.fillStyle='#f5b277';ctx.fillRect(0,-7,10,14);ctx.restore();}
  building(ctx,600,810,230,45);building(ctx,850,825,170,40);
  // A dock crane, made from girders rather than an image.
  line(ctx,[{x:490,y:710},{x:490,y:630},{x:630,y:570}],9,'#d79d62');
  line(ctx,[{x:490,y:630},{x:630,y:630},{x:630,y:570},{x:540,y:630}],3,'#b37a4b');
  line(ctx,[{x:622,y:575},{x:622,y:660}],2,'#a8bcc4');
 } else {
  for(let i=0;i<9;i++){
   polygon(ctx,[[520+i*19,520+i*6],[860+i*20,400+i*5],[1170+i*13,555+i*8],[990+i*12,710+i*7],[620+i*13,700+i*7]],i%2?'#36434b':'#303c46');
  }
  line(ctx,[{x:540,y:680},{x:760,y:610},{x:960,y:630},{x:1190,y:550}],20,'#1b5360');
  building(ctx,1220,750,160,55,'#45505a');
 }
 // Deterministic scenery avoids the entire road envelope.
 for(let i=0;i<230;i++) {
  const x=40+(i*197%2110),y=45+(i*349%1100);
  if(nearest(track,x,y).distance>track.width*.78 && !(x>430&&x<1180&&y>400&&y<810))tree(ctx,x,y,9+i%13);
 }
 for(const [x,y,w,h] of [[380,35,230,45],[1480,35,240,45],[25,420,34,200],[2025,360,70,190]]) {
  if(nearest(track,x+w/2,y+h/2).distance>track.width*.6)building(ctx,x,y,w,h);
 }
 // Stadium lighting / barriers / red and cream kerbs.
 road(ctx,track,track.width+42,'#07152088');
 road(ctx,track,track.width+27,'#71888c');
 for(let s=0;s<track.length;s+=37) {
  const ps=[];for(let d=0;d<=38;d+=6)ps.push(at(track,s+d));
  line(ctx,ps,track.width+21,Math.floor(s/37)%2?'#e3daca':'#d66a77');
 }
 road(ctx,track,track.width,'#2c3545');
 road(ctx,track,track.width-10,'#303a4a');
 for(const side of [-1,1]) {
  const ps=track.samples.map(p=>({x:p.x-Math.sin(p.angle)*side*(track.width/2-9),y:p.y+Math.cos(p.angle)*side*(track.width/2-9)}));
  line(ctx,ps,2,'#d0d4c875',true);
 }
 ctx.setLineDash([17,35]);road(ctx,track,2,'#a5bec226');ctx.setLineDash([]);
 for(let s=150;s<track.length;s+=380) {
  const p=at(track,s);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);
  line(ctx,[{x:-14,y:-7},{x:-4,y:0},{x:-14,y:7}],3,'#a9c2bc3a');ctx.restore();
 }
 for(let s=210;s<track.length;s+=310){const p=at(track,s,track.width/2+39);lamp(ctx,p.x,p.y);}
 // Starting grid and real finish stripe at arc length zero.
 for(let i=0;i<6;i++){
  const p=at(track,-70-Math.floor(i/2)*85,i%2===0?-37:37);
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.strokeStyle='#b9c9c15c';ctx.lineWidth=2;ctx.strokeRect(-29,-19,58,38);ctx.restore();
 }
 const start=at(track,0);ctx.save();ctx.translate(start.x,start.y);ctx.rotate(start.angle);
 for(let i=0;i<2;i++)for(let j=0;j<12;j++){ctx.fillStyle=(i+j)%2?'#101b29':'#ecebd9';ctx.fillRect(i*10-10,-track.width/2+j*track.width/12,10,track.width/12);}
 ctx.restore();
 // Pit lane and paddock, deliberately below the racing surface.
 line(ctx,[{x:350,y:1140},{x:1040,y:1140}],32,'#253d4b');
 line(ctx,[{x:350,y:1140},{x:1040,y:1140}],2,'#829a9b');
 for(let i=0;i<6;i++){building(ctx,380+i*92,1160,75,27,i%2?'#335c62':'#455164');}
 text(ctx,'PIT LANE  /  60',695,1130,13,'#8aa7af','center');
 text(ctx,ridge?'EMBER':'HALO',ridge?1100:815,ridge?610:610,70,ridge?'#8a7a8850':'#76a9b74a','center');
 text(ctx,ridge?'R I D G E':'D O C K S',ridge?1100:815,ridge?650:650,24,'#8ea8b24a','center');
 for(const sector of track.sectors){const p=at(track,sector.s*track.length,track.width/2+65);text(ctx,sector.name,p.x,p.y,13,'#a7bbc099','center');}
 return canvas;
}

export function drawCar(ctx,c,time) {
 const spec=c.spec,l=spec.length,w=spec.width;
 ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.angle);
 ctx.fillStyle='#010b1590';ctx.beginPath();ctx.ellipse(4,8,l*.64,w*.7,0,0,7);ctx.fill();
 if(c.boosting) {
  const g=ctx.createLinearGradient(-l/2,0,-l/2-75,0);g.addColorStop(0,'#eaffec');g.addColorStop(.25,c.color+'cc');g.addColorStop(1,c.color+'00');
  polygon(ctx,[[-l/2,-9],[-l/2-65-Math.sin(time*50)*15,0],[-l/2,9]],g);
 }
 ctx.fillStyle='#070e17';for(const x of [-l*.3,l*.28])for(const y of [-w*.57,w*.4]){ctx.fillRect(x-6,y,13,w*.25);}
 const tip=spec.shape===0?l*.56:spec.shape===1?l*.52:l*.49;
 polygon(ctx,[[-l*.5,-w*.42],[l*.2,-w*.5],[tip,-w*.3],[tip,w*.3],[l*.2,w*.5],[-l*.5,w*.42]],c.color);
 ctx.fillStyle='#ffffff45';ctx.fillRect(-l*.35,-w*.40,l*.55,3);
 polygon(ctx,[[-l*.15,-w*.33],[l*.18,-w*.28],[l*.25,w*.28],[-l*.15,w*.33]],'#112736');
 ctx.fillStyle='#c9e9ed44';ctx.fillRect(l*.12,-w*.26,3,w*.52);
 ctx.fillStyle='#0a1c2a';ctx.fillRect(-l*.36,-w*.3,l*.15,w*.6);
 ctx.fillStyle='#dffff0';ctx.fillRect(l*.4,-w*.34,5,5);ctx.fillRect(l*.4,w*.16,5,5);
 ctx.fillStyle='#ff6689';ctx.fillRect(-l*.5,-w*.35,3,7);ctx.fillRect(-l*.5,w*.13,3,7);
 if(spec.shape!==2){ctx.fillStyle='#15212b';ctx.fillRect(-l*.48,-w*.65,5,w*1.3);ctx.fillStyle=c.color;ctx.fillRect(-l*.49,-w*.65,2,w*1.3);}
 if(c.id===0){ctx.fillStyle='#f8ffff';ctx.fillRect(-3,-2,8,4);}
 ctx.restore();
 if(c.id===0) {
  const y=c.y-44;ctx.fillStyle=c.color;polygon(ctx,[[c.x-7,y-6],[c.x+7,y-6],[c.x,y+2]],c.color);
  text(ctx,'YOU',c.x,y-13,15,'#e9ffff','center');
 }
}

export class Renderer {
 constructor(canvas,minimap){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.map=minimap.getContext('2d');this.trackId=-1;this.camera={x:1100,y:600,scale:.445};}
 draw(w,{chase=false,line:showLine=false,garage=false}={}) {
  const ctx=this.ctx,t=w.track;
  if(this.trackId!==t.index){this.background=paintCircuit(t);this.trackId=t.index;}
  ctx.clearRect(0,0,1280,720);
  const bg=ctx.createLinearGradient(0,0,1280,720);bg.addColorStop(0,'#162c3a');bg.addColorStop(1,'#081623');ctx.fillStyle=bg;ctx.fillRect(0,0,1280,720);
  const c=w.cars[0];const scale=chase?1.05:.445;
  const targetX=chase?c.x+Math.cos(c.angle)*95:1100,targetY=chase?c.y+Math.sin(c.angle)*95:600;
  this.camera={x:targetX,y:targetY,scale};
  ctx.save();ctx.beginPath();ctx.rect(15,96,1020,571);ctx.clip();
  ctx.translate(521,384);ctx.scale(scale,scale);ctx.translate(-targetX,-targetY);
  ctx.drawImage(this.background,0,0);
  if(showLine){ctx.setLineDash([12,26]);road(ctx,t,3,'#7dffe04f');ctx.setLineDash([]);}
  for(const skid of w.skids)line(ctx,[{x:skid.x1,y:skid.y1},{x:skid.x2,y:skid.y2}],4,`rgba(8,15,23,${clamp(skid.life/15,0,.6)})`);
  for(const car of [...w.cars].sort((a,b)=>a.y-b.y))drawCar(ctx,car,w.time);
  for(const p of w.particles){ctx.globalAlpha=p.life/p.max*.55;ctx.fillStyle=p.kind==='smoke'?'#d9d8e5':p.kind==='boost'?'#8effdf':p.kind==='spark'?'#ffd783':'#bda383';ctx.beginPath();ctx.arc(p.x,p.y,p.size*(2-p.life/p.max),0,7);ctx.fill();}ctx.globalAlpha=1;
  if(w.stage==='finished'){
   for(let i=0;i<75;i++){
    const x=c.x+Math.sin(i*13.9)*300,y=c.y+Math.cos(i*7.8)*230;
    ctx.save();ctx.translate(x,y);ctx.rotate(i*1.7);ctx.fillStyle=['#7dffe0','#ffb65b','#dba0ff'][i%3];ctx.fillRect(0,0,4,10);ctx.restore();
   }
  }
  ctx.restore();
  // Thin framing and a quiet coordinate motif keep the scene distinct from the instrument panel.
  ctx.strokeStyle='#66859525';ctx.lineWidth=1;ctx.strokeRect(20,99,1010,561);
  if(c.boosting&&!garage){ctx.strokeStyle='#7dffe04a';for(let i=0;i<18;i++){const y=210+(i*97%380);const x=i%2?990:40;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(i%2?-1:1)*(20+i%35),y-5);ctx.stroke();}}
  if(w.flash>0){ctx.fillStyle=`rgba(255,160,100,${w.flash*.12})`;ctx.fillRect(20,99,1010,561);}
  this.drawMinimap(w);
 }
 drawMinimap(w) {
  const ctx=this.map;ctx.clearRect(0,0,192,116);ctx.save();ctx.translate(5,8);ctx.scale(.083,.083);
  road(ctx,w.track,32,'#496373');
  const p=at(w.track,0);ctx.fillStyle='#e6e9cf';ctx.fillRect(p.x-16,p.y-30,32,60);
  for(const c of [...w.cars].reverse()){ctx.fillStyle=c.color;ctx.beginPath();ctx.arc(c.x,c.y,c.id===0?35:24,0,7);ctx.fill();if(c.id===0){ctx.strokeStyle='#fff';ctx.lineWidth=9;ctx.stroke();}}
  ctx.restore();
 }
}
