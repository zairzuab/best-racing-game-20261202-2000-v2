// Everything audible is synthesised locally, only after a user gesture.
export class RaceAudio {
 constructor(){this.enabled=false;this.ctx=null;this.lastLight=-1;}
 unlock() {
  if(!this.ctx){
   const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return false;
   this.ctx=new Audio();const ctx=this.ctx;
   this.master=ctx.createGain();this.master.gain.value=0;this.master.connect(ctx.destination);
   this.engine=ctx.createOscillator();this.engine.type='sawtooth';
   this.filter=ctx.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=650;
   this.motorGain=ctx.createGain();this.motorGain.gain.value=.08;
   this.engine.connect(this.filter);this.filter.connect(this.motorGain);this.motorGain.connect(this.master);this.engine.start();
   const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buffer.getChannelData(0);
   // Deterministic noise: a small local PRNG, not an audio asset.
   let seed=41;for(let i=0;i<data.length;i++){seed=(seed*16807)%2147483647;data[i]=(seed/2147483647)*2-1;}
   this.noise=ctx.createBufferSource();this.noise.buffer=buffer;this.noise.loop=true;
   this.skidFilter=ctx.createBiquadFilter();this.skidFilter.type='bandpass';this.skidFilter.frequency.value=1250;this.skidFilter.Q.value=1.8;
   this.skidGain=ctx.createGain();this.skidGain.gain.value=0;
   this.noise.connect(this.skidFilter);this.skidFilter.connect(this.skidGain);this.skidGain.connect(this.master);this.noise.start();
  }
  this.ctx.resume().catch(()=>{});return true;
 }
 toggle(){if(!this.unlock())return false;this.enabled=!this.enabled;return this.enabled;}
 beep(frequency,duration=.12) {
  if(!this.ctx||!this.enabled)return;
  const ctx=this.ctx,o=ctx.createOscillator(),g=ctx.createGain();
  o.type='sine';o.frequency.value=frequency;g.gain.setValueAtTime(.12,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+duration);
  o.connect(g);g.connect(this.master);o.start();o.stop(ctx.currentTime+duration);
 }
 update(w,paused) {
  if(!this.ctx)return;const now=this.ctx.currentTime,c=w.cars[0];
  this.master.gain.setTargetAtTime(this.enabled&&!paused?.33:0,now,.06);
  this.engine.frequency.setTargetAtTime(40+(c.speed%105)*1.1+c.speed*.16+(c.boosting?25:0),now,.05);
  this.filter.frequency.setTargetAtTime(350+c.speed*3,now,.08);
  this.skidGain.gain.setTargetAtTime(c.drifting?.15:c.offroad?.05:0,now,.06);
  const light=w.countdown>0?Math.floor(3.6-w.countdown):-1;
  if(light!==this.lastLight){if(w.countdown>0)this.beep(420);else if(w.raceTime<.1)this.beep(840,.35);this.lastLight=light;}
 }
}
