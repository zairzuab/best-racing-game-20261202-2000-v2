// The cars are deliberately different, not just differently coloured.
export const LAPS = 3;
export const STEP = 1 / 120;
export const METERS_PER_UNIT = 0.62 / 3.6;
export const CARS = [
  {name:'NEEDLE', tag:'GRIP / PRECISION', color:'#7dffe0', max:440, accel:230, grip:9.2, steer:2.55, length:51, width:27, shape:0},
  {name:'COMET', tag:'POWER / LONG STRAIGHTS', color:'#ffb65b', max:495, accel:245, grip:6.8, steer:2.15, length:58, width:30, shape:1},
  {name:'WISP', tag:'SLIDE / QUICK ROTATION', color:'#dba0ff', max:455, accel:220, grip:5.6, steer:2.95, length:47, width:29, shape:2},
];
export const DRIVERS = [
  {name:'YOU', color:'#7dffe0'}, {name:'SOL',color:'#ffb65b'},
  {name:'VESPER',color:'#dba0ff'}, {name:'KITE',color:'#ff678e'},
  {name:'ORBIT',color:'#74baff'}, {name:'ROOK',color:'#f3ed9e'},
];
export const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
export const mod = (v,n) => ((v%n)+n)%n;
export const angleDelta = (a,b) => Math.atan2(Math.sin(a-b),Math.cos(a-b));
export function clock(t) {
  if (!Number.isFinite(t)) return '--:--.---';
  const ms=Math.floor(Math.max(0,t)*1000);
  return `${String(Math.floor(ms/60000)).padStart(2,'0')}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}.${String(ms%1000).padStart(3,'0')}`;
}
