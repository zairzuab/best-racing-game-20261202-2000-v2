// Local file/cap/reference checks; the competition's sealed scorer is not in the kit.
import assert from 'node:assert/strict';
import {readdirSync,readFileSync,statSync,lstatSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,dirname,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {buildDossier,htmlFacts,sourceImports,readGameTree} from '../vendor/makefun-game.ts';
const caps={text_max_bytes:163840,screenshots:{max:4,max_bytes:262144},game_max_files:993,game_max_bytes:50331648,game_path_max_bytes:1000};
const sha=b=>createHash('sha256').update(b).digest('hex');
const root=resolve('.'),kit='/home/hatch/workspace/makefun/best-racing-game-20261202-2000-kit/best-racing-game-20261202-2000-kit';
assert.equal(sha(readFileSync('vendor/makefun-game.ts')),sha(readFileSync(join(kit,'starter/vendor/makefun-game.ts'))));
assert.equal(sha(readFileSync('serve.ts')),sha(readFileSync(join(kit,'starter/serve.ts'))));
assert.equal(sha(readFileSync('LICENSE')),sha(readFileSync(join(kit,'starter/LICENSE'))));
assert.equal(JSON.parse(readFileSync('.makefun/owner.json')).wallet,'GNNATfJcRJvsd2NnQXHXszLAknthoUGmduQZMHVyNCbq');
for(const path of ['main.ts','README.md','shots.json','game/index.html'])assert.ok(statSync(path).size>0);
const tree=readGameTree('game',caps),facts=htmlFacts(readFileSync('game/index.html','utf8'));
function reference(ref,from){if(ref.startsWith('data:'))return;assert.ok(!/^\w+:|^\/\//.test(ref),`external reference ${ref}`);const path=resolve('game',dirname(from),ref.split(/[?#]/)[0]);assert.ok(path.startsWith(join(root,'game')+'/'));assert.ok(lstatSync(path).isFile(),path);}
for(const script of facts.scripts)if(script.src)reference(script.src,'index.html');
for(const link of facts.links)reference(link.href,'index.html');
for(const resource of facts.resources)reference(resource.src,'index.html');
for(const f of tree.files)if(/\.m?js$/.test(f.path)){
 const path=join('game',f.path),source=readFileSync(path,'utf8');execFileSync(process.execPath,['--check',path]);
 for(const ref of sourceImports(source))reference(ref,f.path);
 assert.ok(!/\bfetch\s*\(|XMLHttpRequest|https?:\/\//.test(source),'no runtime network calls');
}
function manifest(dir){let out={};for(const e of readdirSync(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())for(const [k,v]of Object.entries(manifest(p)))out[e.name+'/'+k]=v;else out[e.name]=sha(readFileSync(p));}return out;}
execFileSync(process.execPath,['main.ts'],{env:{...process.env,MAKEFUN_OUTPUT_DIR:'out'}});
const first=manifest('out');
execFileSync(process.execPath,['main.ts'],{env:{...process.env,MAKEFUN_OUTPUT_DIR:'out'}});
const second=manifest('out');assert.deepEqual(first,second,'two runs identical');
const expected=buildDossier('out',caps),actual=readFileSync('out/dossier.json');assert.deepEqual(Buffer.from(expected),actual,'dossier matches unchanged library');
assert.ok(actual.length<=1572864);const dossier=JSON.parse(actual);assert.equal(dossier.images.length,4);assert.equal(dossier.cover,0);assert.equal(dossier.images[0].name,'1-start.jpg');
assert.ok(!dossier.text.includes('[Cut at'),'all original source fits dossier text budget');
const report={status:'PASS',gameFiles:tree.files.length,gameEntries:tree.count,gameBytes:tree.totalBytes,dossierBytes:actual.length,dossierTextBytes:Buffer.byteLength(dossier.text),outputFiles:Object.keys(first).length,twoRunsIdentical:true,vendorUnchanged:true,referencesLocal:true,manifest:first};
writeFileSync('evidence/handin-tests.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
