import {mod,clamp} from './config.js';

// Hand-drawn closed splines; start points lie on the main straight.
const CIRCUITS = [
  {name:'HALO DOCKS', subtitle:'THE HARBOUR AFTER HOURS', width:176, theme:'harbour',
   points:[[570,1005],[320,1005],[175,850],[180,380],[300,200],[700,180],[845,340],[1100,365],[1240,200],[1770,200],[1980,380],[1950,580],[1740,655],[1540,570],[1330,690],[1420,910],[1200,1010],[880,1005]],
   sectors:[{s:.19,name:'01 / NORTH SWEEP'},{s:.43,name:'02 / THE SWITCHBACK'},{s:.70,name:'03 / ANCHOR HAIRPIN'}]},
  {name:'EMBER RIDGE', subtitle:'HIGH ALTITUDE / LOW MARGIN', width:160, theme:'ridge',
   points:[[600,1020],[320,1020],[190,850],[220,570],[420,440],[340,240],[600,155],[870,200],[1060,425],[1320,420],[1510,180],[1800,180],[1980,350],[1900,560],[1630,600],[1800,820],[1650,1015],[1210,1000],[1000,790],[800,850]],
   sectors:[{s:.20,name:'01 / CLIFFSIDE'},{s:.46,name:'02 / TWIN SUMMIT'},{s:.76,name:'03 / FALLING LEAF'}]},
];
function catmull(a,b,c,d,t) {
 const t2=t*t,t3=t2*t;
 return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);
}
export function createTrack(index=0) {
 const spec=CIRCUITS[mod(index,CIRCUITS.length)], raw=[], p=spec.points;
 for(let i=0;i<p.length;i++) for(let j=0;j<36;j++) {
  const ids=[mod(i-1,p.length),i,mod(i+1,p.length),mod(i+2,p.length)];
  raw.push({x:catmull(...ids.map(k=>p[k][0]),j/36), y:catmull(...ids.map(k=>p[k][1]),j/36)});
 }
 let length=0;
 const samples=raw.map((p,i)=>{
  const q=raw[(i+1)%raw.length], dx=q.x-p.x,dy=q.y-p.y;
  const s={...p,s:length,angle:Math.atan2(dy,dx)};
  length+=Math.hypot(dx,dy);return s;
 });
 const grid=new Map(),cellSize=128;
 for(let i=0;i<samples.length;i++) {
  const a=samples[i],b=samples[(i+1)%samples.length];
  for(let x=Math.floor(Math.min(a.x,b.x)/cellSize);x<=Math.floor(Math.max(a.x,b.x)/cellSize);x++)
   for(let y=Math.floor(Math.min(a.y,b.y)/cellSize);y<=Math.floor(Math.max(a.y,b.y)/cellSize);y++) {
    const key=x+','+y;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(i);
   }
 }
 return {...spec,index,samples,length,grid,cellSize};
}
export function at(track,s,offset=0) {
 s=mod(s,track.length);
 const ps=track.samples;
 let lo=0,hi=ps.length-1;
 while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(ps[mid].s<=s)lo=mid;else hi=mid-1;}
 const a=ps[lo],b=ps[(lo+1)%ps.length];
 const t=(s-a.s)/((b.s||track.length)-a.s);
 return {x:a.x+(b.x-a.x)*t-Math.sin(a.angle)*offset,
         y:a.y+(b.y-a.y)*t+Math.cos(a.angle)*offset,angle:a.angle,s};
}
export function nearest(track,x,y) {
 let best=Infinity,bestIndex=0,bestT=0;
 const ps=track.samples;
 const consider=i=>{
  const a=ps[i],b=ps[(i+1)%ps.length],dx=b.x-a.x,dy=b.y-a.y;
  const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy),0,1);
  const px=a.x+t*dx,py=a.y+t*dy,d=(x-px)**2+(y-py)**2;
  if(d<best){best=d;bestIndex=i;bestT=t;}
 };
 const gx=Math.floor(x/track.cellSize),gy=Math.floor(y/track.cellSize);
 for(let xx=gx-1;xx<=gx+1;xx++)for(let yy=gy-1;yy<=gy+1;yy++) {
  const bucket=track.grid.get(xx+','+yy);if(bucket)for(const i of bucket)consider(i);
 }
 // Outside the nearby road envelope, a full scan retains exact recovery/scenery queries.
 if(best>track.cellSize**2)for(let i=0;i<ps.length;i++)consider(i);
 const a=ps[bestIndex],b=ps[(bestIndex+1)%ps.length],dx=b.x-a.x,dy=b.y-a.y;
 const px=a.x+bestT*dx,py=a.y+bestT*dy,len=Math.hypot(dx,dy);
 return {x:px,y:py,s:a.s+bestT*len,angle:a.angle,offset:((x-px)*-dy+(y-py)*dx)/len,distance:Math.sqrt(best)};
}
export const TRACK_COUNT=CIRCUITS.length;
