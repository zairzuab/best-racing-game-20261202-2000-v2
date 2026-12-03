// Browser acceptance: exercise the shipped UI, real keyboard listener, and the full race loop.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {writeFileSync,mkdirSync} from 'node:fs';
mkdirSync('evidence',{recursive:true});
const browser=await chromium.launch({executablePath:'/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell',headless:true,args:['--no-sandbox','--disable-gpu','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[],external=[],checks=[];
page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:8099/')&&!r.url().startsWith('data:'))external.push(r.url());});
const check=(v,name)=>{assert.ok(v,name);checks.push(name);console.log('PASS',name);};
const state=()=>page.evaluate(()=>window.raceState());
await page.clock.install();await page.goto('http://127.0.0.1:8099/');await page.waitForFunction(()=>!!window.raceState);
check((await state()).garage,'garage opens');
await page.click('[data-car="1"]');await page.click('[data-track="1"]');
check((await state()).track==='EMBER RIDGE','mouse selects alternate circuit');
check(await page.locator('[data-car="1"]').getAttribute('aria-pressed')==='true','mouse selects car');
await page.click('#difficulty-button');check((await page.locator('#difficulty-button').textContent()).includes('ROOKIE'),'difficulty toggle');
await page.keyboard.press('Enter');await page.click('#sound-button');check((await state()).sound,'WebAudio enables on user gesture');
await page.keyboard.down('ArrowUp');await page.clock.runFor(2000);
check((await state()).cars[0].speed===0,'lights hold throttle before start');
await page.clock.runFor(2300);check((await state()).cars[0].speed>50,'keyboard throttle moves car after green');
const beforeSteer=(await state()).cars[0].angle;await page.keyboard.down('ArrowRight');await page.clock.runFor(350);await page.keyboard.up('ArrowRight');
check(Math.abs((await state()).cars[0].angle-beforeSteer)>.1,'keyboard steering rotates car');
await page.keyboard.up('ArrowUp');await page.keyboard.press('KeyP');let frozen=await state();await page.clock.runFor(1500);
check((await state()).time===frozen.time&&await page.locator('#pause').isVisible(),'pause freezes race and field');
await page.click('#resume-button');check(!(await state()).paused,'mouse resume');
await page.keyboard.press('KeyC');check((await state()).chase,'camera toggle');
await page.keyboard.press('KeyR');check((await state()).cars[0].speed===0,'keyboard recovery');
await page.keyboard.press('Escape');check((await state()).garage,'escape returns to garage');
// Restart in the technical Wisp for a complete keyboard-driven race.
await page.click('[data-car="2"]');await page.click('[data-track="0"]');await page.keyboard.press('Enter');
await page.evaluate(async()=>{
 const {driveAI}=await import('./src/world.js'),{createTrack,nearest}=await import('./src/tracks.js'),{CARS}=await import('./src/config.js');
 const track=createTrack(0),held=new Set();let steerDuty=0;
 function key(code,on){if(on&&!held.has(code)){held.add(code);dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}));}else if(!on&&held.has(code)){held.delete(code);dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}));}}
 function control(){
  const s=window.raceState();if(s.stage==='finished'){for(const k of [...held])key(k,false);return;}
  const cars=s.cars.map(c=>({...c,s:nearest(track,c.x,c.y).s,lane:0,vx:Math.cos(c.angle)*c.speed,vy:Math.sin(c.angle)*c.speed,spec:CARS[c.id===0?2:c.id%3]}));
  const w={cars,track,raceTime:s.time,difficulty:0},cmd=driveAI(w,cars[0]);
  steerDuty+=Math.abs(cmd.steer);const steer=steerDuty>=1?Math.sign(cmd.steer):0;if(steer)steerDuty-=1;
  key('ArrowUp',cmd.throttle>.5);key('ArrowDown',cmd.brake>.3);key('ArrowRight',steer>0);key('ArrowLeft',steer<0);key('ShiftLeft',cmd.boost);
  requestAnimationFrame(control);
 }
 requestAnimationFrame(control);
});
const laps=new Set();let full;
for(let i=0;i<25;i++){
 await page.clock.runFor(5000);full=await state();laps.add(full.cars[0].lap);
 console.log('race',full.time.toFixed(2),'lap',full.cars[0].lap,'progress',full.cars[0].progress.toFixed(0));
 if(full.stage==='finished')break;
}
check(full.stage==='finished','keyboard-driven race reaches chequered flag');
check(full.cars[0].laps.length===3,'all three laps counted in browser');
check(await page.locator('#results').isVisible(),'results screen appears');
check(await page.locator('.result-row:not(.heading)').count()===6,'six-driver results');
const resultTime=full.time;await page.clock.runFor(1000);check((await state()).time===resultTime,'finish freezes race clock');
await page.click('#again-button');check((await state()).stage==='countdown','results replay starts fresh');
await page.keyboard.press('Escape');
const layout=await page.evaluate(()=>{
 const targets=[...document.querySelectorAll('header,footer,aside,aside>*:not(canvas),.garage-card,#garage button')];
 return targets.map(e=>({name:e.id||e.className||e.tagName,x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y,right:e.getBoundingClientRect().right,bottom:e.getBoundingClientRect().bottom,overflow:e.scrollWidth>e.clientWidth+2}));
});
check(layout.every(r=>r.x>=0&&r.y>=0&&r.right<=1281&&r.bottom<=721),'UI elements remain inside viewport');
check(layout.filter(r=>r.name==='rail-actions').every(r=>r.bottom<672),'rail actions clear footer');
await page.setViewportSize({width:960,height:540});await page.clock.runFor(100);
check(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth&&document.documentElement.scrollHeight===innerHeight),'responsive letterboxing without scrollbars');
check(errors.length===0,'no browser JavaScript errors');check(external.length===0,'no external network requests');
writeFileSync('evidence/browser-tests.json',JSON.stringify({checks,errors,external,fullRace:full,lapsObserved:[...laps],layout},null,2));
console.log(`PASS: ${checks.length} browser checks`);await browser.close();
