import assert from 'node:assert/strict';
import {createWorld,stepWorld,driveAI,recoverCar,standings} from '../game/src/world.js';
import {at,nearest,createTrack} from '../game/src/tracks.js';
import {STEP,CARS,LAPS} from '../game/src/config.js';
import {simulateShot} from '../game/src/shots.js';
const neutral={throttle:0,brake:0,steer:0,handbrake:false,boost:false};
let assertions=0;const check=(test,message)=>{assert.ok(test,message);assertions++;};
function run(w,seconds,controls=()=>neutral){for(let i=0;i<Math.round(seconds/STEP);i++)stepWorld(w,controls(w),STEP);return w;}
for(let t=0;t<2;t++){
 const track=createTrack(t);check(track.length>4500,'substantial circuit length');
 for(let i=0;i<30;i++){const p=at(track,i*track.length/30),q=nearest(track,p.x,p.y);check(q.distance<.01,'spline arc and nearest agree');}
 for(let car=0;car<CARS.length;car++){
  const w=createWorld({track:t,car,seed:13});let offroad=0;
  for(let i=0;i<120*130&&w.stage!=='finished';i++){
   stepWorld(w,driveAI(w,w.cars[0]),STEP);if(w.cars[0].offroad)offroad++;
   if(i%120===0)for(const c of w.cars)check(Number.isFinite(c.x+c.y+c.progress+c.speed),'finite physics');
  }
  const p=w.cars[0];check(w.stage==='finished',`track ${t} car ${car}: finish`);
  check(p.laps.length===LAPS&&p.checkpoint===12,'all twelve quarter checkpoints earned');
  check(p.laps.every(t=>t>10),'laps are not immediate or zero');
  check(p.finish>40&&p.finish<110,'race duration valid');
  check(p.best===Math.min(...p.laps),'best lap correct');
  const gaps=w.cars.map(c=>Math.abs(c.progress-p.progress));check(Math.max(...gaps)<2000,'field stays within half a lap');
  console.log(`race track=${t} car=${car} finish=${p.finish.toFixed(3)}s place=${standings(w).indexOf(p)+1} offroad=${offroad}f maxGap=${Math.round(Math.max(...gaps))}`);
 }
}
let w=createWorld();run(w,3);check(w.cars.every(c=>c.speed===0),'start lights hold field');
w.cars=[w.cars[0]]; // Isolate the throttle check from an opponent nudging the stationary player.
run(w,2);check(w.cars[0].speed===0,'no throttle means no movement');
run(w,1,()=>({...neutral,throttle:1}));check(w.cars[0].speed>100,'throttle moves car');
const before=w.cars[0].speed;run(w,.3,()=>({...neutral,brake:1}));check(w.cars[0].speed<before*.5,'brake slows decisively');
const a=createWorld(),b=createWorld();run(a,3.7);run(b,3.7);
const point=at(a.track,100);Object.assign(a.cars[0],point,{vx:300*Math.cos(point.angle),vy:300*Math.sin(point.angle)});
const outside=at(b.track,100,180);Object.assign(b.cars[0],outside,{vx:300*Math.cos(point.angle),vy:300*Math.sin(point.angle)});
run(a,.15,()=>({...neutral,throttle:1}));run(b,.15,()=>({...neutral,throttle:1}));check(b.cars[0].speed<a.cars[0].speed*.85,'offroad slowdown');
w=createWorld();run(w,3.7);const p=w.cars[0];p.progress=1000;p.s=at(w.track,1000).s;p.x=1000;p.y=600;
recoverCar(w,p);check(nearest(w.track,p.x,p.y).distance<1,'recover on circuit');check(p.progress===1000&&p.checkpoint===0,'recover grants no progress or checkpoint');
const frozen=JSON.stringify(simulateShot('end',1).world.cars);
check(frozen===JSON.stringify(simulateShot('end',1).world.cars),'fixed-step deterministic');
for(const scene of ['start','play','ridge','end']){
 const result=simulateShot(scene,1);check(result.world.cars.every(c=>Number.isFinite(c.x+c.y)),'shot state valid');
 if(scene==='end')check(result.world.stage==='finished','end scene plays to flag');
 if(scene==='play')check(result.world.driftTotal>1&&result.world.skids.length>0,'play scene has real drift history');
}
console.log(`PASS: ${assertions} simulation assertions`);
