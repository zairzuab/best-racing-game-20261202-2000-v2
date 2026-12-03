export class Input {
 constructor(onAction) {
  this.keys=new Set();
  const actions={Enter:'enter',Escape:'garage',KeyP:'pause',KeyM:'sound',KeyR:'recover',KeyC:'camera',KeyL:'line'};
  window.addEventListener('keydown',e=>{
   if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
   if(actions[e.code])e.preventDefault();
   this.keys.add(e.code);if(!e.repeat&&actions[e.code])onAction(actions[e.code]);
  });
  window.addEventListener('keyup',e=>this.keys.delete(e.code));
  window.addEventListener('blur',()=>{this.keys.clear();onAction('blur');});
 }
 read() {
  const has=(...names)=>names.some(n=>this.keys.has(n));
  return {throttle:has('ArrowUp','KeyW')?1:0,brake:has('ArrowDown','KeyS')?1:0,
   steer:(has('ArrowRight','KeyD')?1:0)-(has('ArrowLeft','KeyA')?1:0),handbrake:has('Space'),boost:has('ShiftLeft','ShiftRight')};
 }
 clear(){this.keys.clear();}
}
