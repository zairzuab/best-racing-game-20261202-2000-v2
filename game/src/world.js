import {CARS,DRIVERS,LAPS,clamp,mod,angleDelta} from './config.js';
import {createTrack,at,nearest} from './tracks.js';

export function createWorld({track=0,car=0,seed=1,difficulty=1}={}) {
 const course=createTrack(track);
 const w={track:course,time:0,raceTime:0,countdown:3.6,stage:'countdown',cars:[],skids:[],particles:[],
  seed:seed||1,difficulty,flash:0,notice:'',noticeTime:0,driftTotal:0,finishOrder:[]};
 w.random=()=>{w.seed^=w.seed<<13;w.seed^=w.seed>>>17;w.seed^=w.seed<<5;return (w.seed>>>0)/4294967296;};
 for(let i=0;i<6;i++) {
  const s=-70-Math.floor(i/2)*85, lane=i%2===0?-37:37;
  const p=at(course,s,lane),spec=CARS[i===0?car:i%3];
  w.cars.push({id:i,name:DRIVERS[i].name,color:i===0?spec.color:DRIVERS[i].color,spec,
   x:p.x,y:p.y,angle:p.angle,vx:0,vy:0,speed:0,steer:0,slip:0,offroad:false,
   s:mod(s,course.length),progress:s,checkpoint:0,lap:1,lapStart:0,laps:[],best:Infinity,
   lane,charge:50,boosting:false,drifting:false,driftChain:0,finish:null,wrongWay:0,recoveries:0,
   aiSkill:.96+i*.008,boostUsed:0});
 }
 return w;
}

// Pure pursuit follows a look-ahead point; curvature scanning makes braking anticipatory.
export function driveAI(w,c,{pace=1,showDrift=false}={}) {
 const t=w.track, speed=Math.hypot(c.vx,c.vy),n=nearest(t,c.x,c.y);
 let lane=c.id===0?0:Math.sin(w.raceTime*.45+c.id*2)*19;
 for(const other of w.cars) {
  if(other===c)continue;
  const gap=mod(other.s-c.s,t.length);
  if(gap>0&&gap<170&&Math.abs(other.lane-lane)<28)lane+=(c.id%2?1:-1)*24;
 }
 lane=clamp(lane,-t.width*.27,t.width*.27);
 const look=at(t,n.s+60+speed*.26,lane);
 const error=angleDelta(Math.atan2(look.y-c.y,look.x-c.x),c.angle);
 let bend=0;
 for(let d=55;d<=400;d+=45) {
  const a=at(t,n.s+d),b=at(t,n.s+d+55);
  bend=Math.max(bend,Math.abs(angleDelta(b.angle,a.angle))*(1-d/620));
 }
 const relative=clamp((w.cars[0].progress-c.progress)/1500,-.08,.10);
 let target=clamp(440-bend*370,145,430)*pace*(c.id===0?1:c.aiSkill+relative)* (w.difficulty===0&&c.id!==0?.88:1);
 if(Math.abs(error)>.75)target=Math.min(target,170);
 const drift=showDrift&&speed>170&&Math.abs(error)>.22&&Math.abs(error)<.85;
 return {throttle:speed<target?1:.12,brake:speed>target+14?.65:0,
  steer:clamp(error*2.5,-1,1),handbrake:drift,boost:bend<.07&&speed>300&&c.charge>25};
}
function emit(w,c,kind) {
 const co=Math.cos(c.angle),si=Math.sin(c.angle);
 w.particles.push({x:c.x-co*23,y:c.y-si*23,vx:-co*35+(w.random()-.5)*55,
  vy:-si*35+(w.random()-.5)*55,life:kind==='smoke'?.8:.35,max:kind==='smoke'?.8:.35,
  size:kind==='smoke'?9:3,kind});
}
export function recoverCar(w,c) {
 const p=at(w.track,c.progress,0);
 c.x=p.x;c.y=p.y;c.angle=p.angle;c.vx=0;c.vy=0;c.speed=0;c.s=p.s;
 c.charge=Math.max(0,c.charge-15);c.recoveries++;
 if(c.id===0){w.notice='BACK ON TRACK / momentum lost';w.noticeTime=2.5;}
}
function updateCar(w,c,control,dt) {
 const t=w.track, spec=c.spec, previous={x:c.x,y:c.y};
 const n=nearest(t,c.x,c.y); c.offroad=n.distance>t.width/2-8;
 const co=Math.cos(c.angle),si=Math.sin(c.angle);
 let forward=c.vx*co+c.vy*si, lateral=-c.vx*si+c.vy*co;
 c.steer+=(control.steer-c.steer)*Math.min(1,dt*12);
 c.boosting=!!(control.boost&&c.charge>0&&forward>100&&!c.offroad);
 const acceleration=spec.accel*control.throttle*(c.boosting?1.7:1);
 forward+=(acceleration- .0011*forward*Math.abs(forward)-forward*.085-control.brake*440)*dt;
 if(!control.throttle&&Math.abs(forward)<2)forward=0;
 forward=clamp(forward,0,spec.max*(c.boosting?1.21:1));
 if(c.offroad)forward*=Math.exp(-dt*2.1);
 const speedFactor=clamp(forward/100,0,1)*(1-.34*clamp(forward/spec.max,0,1));
 const turn=c.steer*spec.steer*speedFactor*(control.handbrake?1.28:1);
 c.angle+=turn*dt;
 const grip=control.handbrake?spec.grip*.22:spec.grip;
 lateral*=Math.exp(-grip*dt);
 // A small outward weight transfer makes high speed steering visibly slide.
 lateral-=turn*forward*dt*.58;
 c.vx=Math.cos(c.angle)*forward-Math.sin(c.angle)*lateral;
 c.vy=Math.sin(c.angle)*forward+Math.cos(c.angle)*lateral;
 c.x+=c.vx*dt;c.y+=c.vy*dt;
 c.speed=Math.hypot(c.vx,c.vy);c.slip=Math.abs(lateral);
 c.drifting=c.speed>130&&c.slip>22&&!c.offroad;
 if(c.boosting){c.charge=Math.max(0,c.charge-27*dt);c.boostUsed+=dt;}
 else c.charge=clamp(c.charge+(c.drifting?15:1.8)*dt,0,100);
 c.driftChain=c.drifting?c.driftChain+dt:0;
 if(c.id===0&&c.drifting)w.driftTotal+=dt;
 if((c.drifting||control.brake>.4)&&c.speed>90) {
  if(w.time%(1/35)<dt) {
   for(const side of [-1,1])w.skids.push({x1:previous.x-co*17-si*side*12,y1:previous.y-si*17+co*side*12,
    x2:c.x-co*17-si*side*12,y2:c.y-si*17+co*side*12,life:15});
   if(c.drifting)emit(w,c,'smoke');
  }
 }
 if(c.boosting&&w.time%(1/30)<dt)emit(w,c,'boost');
 if(c.offroad&&c.speed>85&&w.time%(1/18)<dt)emit(w,c,'dust');
 const next=nearest(t,c.x,c.y);
 const delta=mod(next.s-c.s+t.length/2,t.length)-t.length/2;
 // Progress is earned only by travelling the circuit, never by teleporting or cutting an island.
 if(Math.abs(delta)<65&&next.distance<t.width*.8)c.progress+=delta;
 c.s=next.s;c.lane=next.offset;
 c.wrongWay=delta<-.2?Math.min(2,c.wrongWay+dt):Math.max(0,c.wrongWay-dt*2);
 while(c.progress>=(c.checkpoint+1)*t.length/4) {
  c.checkpoint++;
  if(c.checkpoint%4===0) {
   const lapTime=w.raceTime-c.lapStart;
   c.laps.push(lapTime);c.best=Math.min(c.best,lapTime);c.lapStart=w.raceTime;
   c.lap=Math.min(LAPS,c.laps.length+1);
   if(c.id===0){w.notice=c.laps.length===2?'FINAL LAP / make it count':'LAP COMPLETE / '+lapTime.toFixed(3)+' s';w.noticeTime=3;}
   if(c.laps.length===LAPS){c.finish=w.raceTime;w.finishOrder.push(c.id);break;}
  }
 }
 if(c.x<20||c.x>2180||c.y<20||c.y>1170)recoverCar(w,c);
}
export function standings(w) {
 return [...w.cars].sort((a,b)=>a.finish!==null&&b.finish!==null?a.finish-b.finish:a.finish!==null?-1:b.finish!==null?1:b.progress-a.progress);
}
export function stepWorld(w,input,dt) {
 if(w.stage==='finished')return;
 w.time+=dt;w.noticeTime=Math.max(0,w.noticeTime-dt);w.flash=Math.max(0,w.flash-dt*3);
 if(w.countdown>0) {
  w.countdown=Math.max(0,w.countdown-dt);
  if(w.countdown===0){w.stage='racing';w.notice='GO / find your line';w.noticeTime=1.8;}
  return;
 }
 w.raceTime+=dt;
 for(const c of w.cars) {
  if(c.finish!==null)continue;
  const controls=c.id===0?input:driveAI(w,c);
  updateCar(w,c,controls,dt);
 }
 for(let i=0;i<w.cars.length;i++)for(let j=i+1;j<w.cars.length;j++) {
  const a=w.cars[i],b=w.cars[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
  if(d<31&&d>.01&&a.finish===null&&b.finish===null) {
   const nx=dx/d,ny=dy/d,push=(31-d)*.5;
   a.x-=nx*push;a.y-=ny*push;b.x+=nx*push;b.y+=ny*push;
   const rel=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
   if(rel>0){a.vx-=nx*rel*.55;a.vy-=ny*rel*.55;b.vx+=nx*rel*.55;b.vy+=ny*rel*.55;}
   if(rel>70){emit(w,a,'spark');if(i===0)w.flash=.5;}
  }
 }
 for(const p of w.particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;}
 w.particles=w.particles.filter(p=>p.life>0).slice(-250);
 for(const s of w.skids)s.life-=dt;
 w.skids=w.skids.filter(s=>s.life>0).slice(-1600);
 if(w.cars[0].finish!==null) {w.stage='finished';w.notice='';w.noticeTime=0;}
}
