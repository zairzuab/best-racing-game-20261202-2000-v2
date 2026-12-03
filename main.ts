// APEX / AFTERGLOW: deterministic, offline hand-in. Node 22 standard library only.
// The game is already static; no package installation, network, or build is needed.
import {cpSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildDossier} from './vendor/makefun-game.ts';

const source=fileURLToPath(new URL('.',import.meta.url));
const output=resolve(process.env.MAKEFUN_OUTPUT_DIR??'/output');
if(output===resolve(source))throw new Error('Output must not be the source directory.');
mkdirSync(output,{recursive:true});
for(const folder of ['game','screenshots']) {
  const destination=join(output,folder);
  rmSync(destination,{recursive:true,force:true});
  cpSync(join(source,folder),destination,{recursive:true});
}
const dossier=buildDossier(output,{
  text_max_bytes:163840,
  screenshots:{max:4,max_bytes:262144},
  game_max_files:993,
  game_max_bytes:50331648,
  game_path_max_bytes:1000,
});
if(dossier.length>1572864)throw new Error('Dossier exceeds the competition’s 1.5 MiB limit.');
writeFileSync(join(output,'dossier.json'),dossier);
console.log(`APEX / AFTERGLOW written to ${output}; dossier ${dossier.length} bytes.`);
