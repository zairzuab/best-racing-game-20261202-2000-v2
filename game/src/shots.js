import {createWorld,stepWorld,driveAI} from './world.js';
import {STEP} from './config.js';

// Browser capture scenes are genuine, seeded fixed-step races. No state is staged.
export const SHOT_SCENES = {
 start:{seconds:4.5,track:0,car:0,chase:false},
 play:{seconds:15.2,track:0,car:2,chase:true,drift:true},
 ridge:{seconds:24,track:1,car:1,chase:false},
 end:{seconds:100,track:0,car:0,chase:false},
};
export function simulateShot(name,seed=1) {
 const scene=SHOT_SCENES[name]||SHOT_SCENES.start;
 const world=createWorld({track:scene.track,car:scene.car,seed});
 const steps=Math.round(scene.seconds/STEP);
 for(let i=0;i<steps&&world.stage!=='finished';i++)stepWorld(world,driveAI(world,world.cars[0],{showDrift:!!scene.drift}),STEP);
 return {world,scene};
}
