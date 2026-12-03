import {CARS,LAPS,STEP,METERS_PER_UNIT,clock} from './config.js';
import {createTrack} from './tracks.js';
import {createWorld,stepWorld,standings,recoverCar} from './world.js';
import {Renderer} from './render.js';
import {Input} from './input.js';
import {RaceAudio} from './audio.js';
import {simulateShot} from './shots.js';

const $=id=>document.getElementById(id);
let choice={track:0,car:0,difficulty:1},world=createWorld(choice),garage=true,paused=false,chase=false,showLine=false,shot=false;
let resultShown=false,last=0,accumulator=0,uiTick=0;
const renderer=new Renderer($('race'),$('minimap')),audio=new RaceAudio();
const input=new Input(action);
const records={};
try {Object.assign(records,JSON.parse(localStorage.getItem('apex-afterglow-records')||'{}'));}catch{}
function fit(){const scale=Math.min(innerWidth/1280,innerHeight/720);$('app').style.transform=`translate(${(innerWidth-1280*scale)/2}px,${(innerHeight-720*scale)/2}px) scale(${scale})`;}
window.addEventListener('resize',fit);fit();
window.addEventListener('error',e=>{$('error').hidden=false;$('error').textContent='Race stopped: '+e.message;});
function selections() {
 $('car-options').innerHTML=CARS.map((c,i)=>`<button data-car="${i}" class="${choice.car===i?'selected':''}" aria-pressed="${choice.car===i}"><span class="car-silhouette" style="--car:${c.color}"></span><b>${c.name}</b><small>${c.tag}</small></button>`).join('');
 $('track-options').innerHTML=[0,1].map(i=>{const t=createTrack(i);return `<button data-track="${i}" class="${choice.track===i?'selected':''}" aria-pressed="${choice.track===i}"><b>${t.name}</b><small>${i?'TECHNICAL / TIGHT SWITCHBACKS':'FLOWING / FAST HARBOUR LOOP'}</small></button>`;}).join('');
 $('car-options').querySelectorAll('button').forEach(b=>b.onclick=()=>{choice.car=+b.dataset.car;preview();});
 $('track-options').querySelectorAll('button').forEach(b=>b.onclick=()=>{choice.track=+b.dataset.track;preview();});
 $('difficulty-button').textContent='FIELD: '+(choice.difficulty?'CLUB':'ROOKIE');
 const pb=records[`${choice.track}:${choice.car}`];
 $('garage-tip').textContent=(pb?'PERSONAL BEST '+clock(pb)+' · ':'')+'ARROWS / WASD to drive · SPACE to slide · ENTER to race';
}
function preview(){world=createWorld(choice);selections();updateHUD();renderer.draw(world,{garage:true});}
function startRace() {
 audio.unlock();input.clear();world=createWorld(choice);garage=false;paused=false;resultShown=false;shot=false;accumulator=0;
 $('garage').hidden=true;$('results').hidden=true;$('pause').hidden=true;updateHUD();
}
function openGarage(){garage=true;paused=false;shot=false;$('garage').hidden=false;$('pause').hidden=true;$('results').hidden=true;preview();}
function setPaused(value){if(garage||world.stage==='finished'||shot)return;paused=value;input.clear();$('pause').hidden=!paused;$('pause-button').textContent=paused?'▶ RESUME':'Ⅱ PAUSE';}
function action(name) {
 if(name==='sound'){audio.toggle();$('sound-button').textContent=audio.enabled?'SOUND ON':'SOUND OFF';return;}
 if(name==='camera'){chase=!chase;return;}if(name==='line'){showLine=!showLine;return;}
 if(name==='enter'){if(garage||world.stage==='finished')startRace();else if(paused)setPaused(false);return;}
 if(name==='garage'){if(garage)startRace();else openGarage();return;}
 if(name==='pause')setPaused(!paused);
 if(name==='blur')setPaused(true);
 if(name==='recover'&&!garage&&!paused&&!shot&&world.stage==='racing')recoverCar(world,world.cars[0]);
}
$('start-button').onclick=startRace;$('again-button').onclick=startRace;$('restart-button').onclick=startRace;
$('pause-button').onclick=()=>action('pause');$('resume-button').onclick=()=>setPaused(false);
$('sound-button').onclick=()=>action('sound');$('menu-button').onclick=openGarage;$('result-garage').onclick=openGarage;
$('difficulty-button').onclick=()=>{choice.difficulty=1-choice.difficulty;selections();};
for(let i=0;i<16;i++)$('rev-bars').appendChild(document.createElement('i'));
function updateHUD() {
 const c=world.cars[0],order=standings(world),pos=order.indexOf(c)+1;
 $('position').innerHTML=`${String(pos).padStart(2,'0')} <small>/ 06</small>`;
 $('lap').innerHTML=`${String(c.lap).padStart(2,'0')} <small>/ ${String(LAPS).padStart(2,'0')}</small>`;
 $('time').textContent=clock(world.raceTime);$('best').textContent=clock(c.best);
 $('speed').textContent=String(Math.round(c.speed*.62)).padStart(3,'0');
 $('boost-value').textContent=Math.round(c.charge)+'%';$('charge-fill').style.width=c.charge+'%';
 $('charge-fill').style.background=c.boosting?'#fff5ce':c.color;
 [...$('rev-bars').children].forEach((bar,i)=>bar.className=i<c.speed/c.spec.max*16?(i>12?'on hot':'on'):'');
 $('order').innerHTML=order.map((r,i)=>`<li class="${r.id===0?'player':''}"><b>${i+1}</b><i style="background:${r.color}"></i><span>${r.name}</span><span class="gap">${i===0?'LEAD':Math.max(0,Math.round((order[0].progress-r.progress)*METERS_PER_UNIT))+'m'}</span></li>`).join('');
 $('circuit-name').textContent=world.track.name;$('circuit-sub').textContent=world.track.subtitle;
 $('round-label').textContent=`CIRCUIT 0${world.track.index+1} / 02`;
 $('distance-label').textContent=(world.track.length*METERS_PER_UNIT/1000).toFixed(2)+' KM';
 $('car-label').textContent=c.spec.name+' / '+c.spec.tag.split(' / ')[0];
 $('notice').textContent=world.noticeTime>0?world.notice:'';
 const status=garage?'PICK A MACHINE / OWN THE NIGHT':world.stage==='countdown'?'HOLD YOUR LINE / WATCH THE LIGHTS':c.wrongWay>.5?'WRONG WAY / TURN AROUND':c.offroad?'OFF TRACK / GRIP LOST':c.boosting?'AFTERGLOW / FULL BURN':c.drifting?'SLIDING / +CHARGE':world.stage==='finished'?'CHEQUERED FLAG / RACE COMPLETE':chase?'CHASE CAM / C FOR CIRCUIT VIEW':'CIRCUIT VIEW / C FOR CHASE CAM';
 $('drive-status').textContent=status;$('drive-status').style.color=c.offroad?'#ffb65b':c.color;
 const lights=$('start-lights');lights.hidden=garage||world.countdown===0&&world.raceTime>1;
 if(!lights.hidden){const lit=world.countdown>0?Math.min(3,Math.floor(3.6-world.countdown)+1):3;lights.innerHTML=[0,1,2].map(i=>`<i class="${world.countdown===0?'go':i<lit?'lit':''}"></i>`).join('');}
 if(world.stage==='finished'&&!resultShown&&!garage)showResults();
}
function showResults() {
 resultShown=true;const c=world.cars[0],order=standings(world),pos=order.indexOf(c)+1;
 const key=`${world.track.index}:${CARS.indexOf(c.spec)}`;
 if(!records[key]||c.best<records[key]){records[key]=c.best;try{localStorage.setItem('apex-afterglow-records',JSON.stringify(records));}catch{}}
 $('result-heading').textContent=`${world.track.name} / ${c.spec.name} / ${LAPS} LAPS COMPLETE`;
 $('result-title').textContent=pos===1?'AFTERGLOW CAPTURED.':pos<=3?'A PLACE IN THE GLOW.':'THE NIGHT ISN’T OVER.';
 $('result-summary').innerHTML=`<div><label>FINISH</label><b>P${pos} / 6</b></div><div><label>RACE TIME</label><b>${clock(c.finish)}</b></div><div><label>BEST LAP</label><b>${clock(c.best)}</b></div><div><label>DRIFT</label><b>${world.driftTotal.toFixed(1)}s</b></div>`;
 $('result-table').innerHTML=`<div class="result-row heading"><span>POS</span><span>DRIVER / MACHINE</span><span>BEST LAP</span><span>FLAG / DISTANCE LEFT</span></div>`+order.map((r,i)=>`<div class="result-row ${r.id===0?'you':''}"><span>0${i+1}</span><span>${r.name} <small>/ ${r.spec.name}</small></span><span>${clock(r.best)}</span><span>${r.finish!==null?clock(r.finish):Math.ceil(Math.max(0,world.track.length*LAPS-r.progress)*METERS_PER_UNIT)+'m TO FLAG'}</span></div>`).join('');
 $('results').hidden=false;audio.beep(pos===1?1050:630,.4);
}
const params=new URLSearchParams(location.search);
if(params.has('shot')) {
 const captured=simulateShot(params.get('shot'),Number(params.get('seed'))||1);
 world=captured.world;chase=captured.scene.chase;shot=true;garage=false;
 choice={track:world.track.index,car:CARS.indexOf(world.cars[0].spec),difficulty:1};
 $('garage').hidden=true;
}
selections();updateHUD();renderer.draw(world,{chase,line:showLine,garage});
// Read-only snapshots are useful for accessibility, diagnostics, and browser acceptance tests.
window.raceState=()=>({stage:world.stage,countdown:world.countdown,time:world.raceTime,track:world.track.name,paused,garage,
 cars:world.cars.map(c=>({id:c.id,x:c.x,y:c.y,angle:c.angle,speed:c.speed,progress:c.progress,lap:c.lap,laps:[...c.laps],finish:c.finish,offroad:c.offroad,charge:c.charge,drifting:c.drifting})),
 driftTotal:world.driftTotal,particles:world.particles.length,skids:world.skids.length,chase,sound:audio.enabled});
window.__shotReady=shot;
function frame(now) {
 const elapsed=last?Math.min((now-last)/1000,.1):0;last=now;
 if(!garage&&!paused&&!shot&&world.stage!=='finished'){
  accumulator+=elapsed;const controls=input.read();
  while(accumulator>=STEP){stepWorld(world,controls,STEP);accumulator-=STEP;}
 }else accumulator=0;
 if(now-uiTick>45){updateHUD();uiTick=now;}
 renderer.draw(world,{chase,line:showLine,garage});audio.update(world,garage||paused||shot||world.stage==='finished');
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
