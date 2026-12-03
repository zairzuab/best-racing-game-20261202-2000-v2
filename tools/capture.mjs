// Development-only capture helper. Playwright is not needed by the game or hand-in.
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync,readFileSync,statSync} from 'node:fs';
const base=process.env.GAME_URL||'http://127.0.0.1:8099';
mkdirSync('screenshots',{recursive:true});mkdirSync('evidence',{recursive:true});
const browser=await chromium.launch({executablePath:'/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell',headless:true,args:['--no-sandbox','--disable-gpu','--use-gl=angle','--use-angle=swiftshader'],chromiumSandbox:false});
const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const scenes=JSON.parse(readFileSync('shots.json','utf8')),report=[];
for(const [name,url]of Object.entries(scenes)) {
 await page.goto(base+url);await page.waitForFunction(()=>window.__shotReady===true);await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(120);
 const state=await page.evaluate(()=>window.raceState());
 const path=`screenshots/${name}.jpg`;
 await page.screenshot({path,type:'jpeg',quality:91,fullPage:false});
 const bytes=statSync(path).size;if(bytes>262144)throw new Error(`${path}: ${bytes} exceeds cap`);
 report.push({path,bytes,state});console.log(name,bytes,JSON.stringify({stage:state.stage,time:state.time,lap:state.cars[0].lap,speed:state.cars[0].speed,drift:state.driftTotal,skids:state.skids,particles:state.particles}));
}
writeFileSync('evidence/capture.json',JSON.stringify({errors,report},null,2));
await browser.close();if(errors.length)throw new Error(errors.join('\n'));
