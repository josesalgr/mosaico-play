import {inside} from './wildlife.js?v=reservas8';

// All positions are in the same local coordinates as the cost and portraits.
// Clip a convex patch by the price, the species' column and its probability.
const cached=new WeakMap();
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const d2=(a,b)=>(b[0]-a[0])**2+(b[1]-a[1])**2;
function patch(points,nx,ny,b){
 const result=[],gap=([x,y])=>x*nx+y*ny-b;
 for(let i=0;i<points.length;i++){
  const p=points[i],q=points[(i+1)%points.length],u=gap(p),v=gap(q);
  if(u>=0)result.push(p);
  if((u>=0)!==(v>=0))result.push(mix(p,q,u/(u-v)));
 }
 return result;
}
function inset(polygon,r){
 return polygon.reduce((pts,[x,y],i)=>{
  const [a,b]=polygon[(i+1)%polygon.length],dx=a-x,dy=b-y;
  return patch(pts,-dy,dx,dx*y-dy*x+r*Math.hypot(dx,dy));
 },polygon);
}
const centre=pts=>[0,1].map(j=>pts.reduce((a,p)=>a+p[j],0)/pts.length);
function endPoints(pts){
 let best=-1,pair;
 for(const p of pts)for(const q of pts){
  const dist=d2(p,q);
  if(dist>best){best=dist;pair=[p,q];}
 }
 return pair;
}
function track(pts,j,home){
 if(!pts.length||j===3)return {loop:[]};
 const mid=centre(pts);
 // A closed, rounded circuit through the free area, in vertex order.
 if(j===2)return {loop:pts.map(p=>mix(p,mid,.09))};
 const top=Math.min(...pts.map(p=>p[1])),bottom=Math.max(...pts.map(p=>p[1]));
 const air=Math.min(j===1?19:12,(bottom-top)*.34);
 const ground=patch(pts,0,1,top+air);
 const [p,q]=endPoints(ground);
 const stops=[p,q];
 if(j===1){
  // A third landing is worthwhile if it is well separated from both banks.
  const clearance=t=>Math.min(d2(p,t),d2(q,t));
  const stone=ground.reduce((best,t)=>clearance(t)>clearance(best)?t:best);
  if(clearance(stone)>22**2)stops.push(stone);
 }
 const loop=stops.map(p=>mix(p,mid,.11));
 // A quadratic arc stays in the patch whenever its control point does.
 const lifts=loop.map((a,i)=>{
  const control=mix(a,loop[(i+1)%loop.length],.5);
  let lift=air;
  while(lift>.2&&!inside([control[0],control[1]-2*lift],pts))lift*=.8;
  return lift;
 });
 return {loop,lifts};
}

export function ranges(polygon,layout,present,forecasts,showCosts){
 let store=cached.get(polygon);
 if(!store){store=new Map();cached.set(polygon,store);}
 const key=[present.join(''),!!forecasts,showCosts,layout.scale].join(':');
 if(store.has(key))return store.get(key);
 const {x,y,height,scale}=layout;
 const local=polygon.map(([a,b])=>[(a-x)/scale,(b-y)/scale]);
 const columns=present.length===4?2:present.length;
 const size=forecasts?39:42;
 const radius=size/2+1;
 const zone=inset(local,radius+8/scale);
 let badgeY=-height/2+(showCosts?22:16);
 const w=showCosts?54:18,h=showCosts?23:18;
 // Use space above the cost if available. Reserve the entire shield footprint
 // even on vacant parcels so a purchase never changes an animal's route.
 for(let k=0;k<22;k++){
  if(![-w,w].every(x=>inside([x,badgeY-h-1],local,10/scale)))break;
  badgeY--;
 }
 const ceiling=badgeY+h+radius+2;
 const tracks=present.map((j,i)=>{
  const col=i%columns,row=Math.floor(i/columns),step=forecasts?56:49;
  const cx=(col-(columns-1)/2)*step;
  const cy=-height/2+(showCosts?49:38)+row*(forecasts?65:48)+23;
  const home=[cx,cy];
  let pts=patch(zone,0,1,ceiling);
  if(col>0)pts=patch(pts,1,0,cx-step/2+radius);
  if(col<columns-1)pts=patch(pts,-1,0,-cx-step/2+radius);
  if(forecasts){
   // A stationary number remains immediately below its species.
   pts=patch(pts,1,0,cx-18);
   pts=patch(pts,-1,0,-cx-18);
   pts=patch(pts,0,-1,-cy-1);
   pts=patch(pts,0,1,cy-(row?4:20));
  }else if(present.length===4){
   pts=row?patch(pts,0,1,cy-2):patch(pts,0,-1,-cy-2);
  }
  return {...track(pts,j,home),j,home,size};
 });
 const result={badgeY,tracks};
 store.set(key,result);
 return result;
}

// Rounded corners on a closed polygon. Each segment is a quadratic Bézier,
// so even the turns are contained within the safe region.
function flutter(loop,t){
 const n=loop.length,f=n*t,i=Math.floor(f)%n,u=f-Math.floor(f);
 const p=loop[i],before=mix(loop[(i+n-1)%n],p,.5),after=mix(p,loop[(i+1)%n],.5);
 return mix(mix(before,p,u),mix(p,after,u),u);
}
export function pose(route,t){
 const {j,loop}=route;
 if(!loop.length)return {x:route.home[0],y:route.home[1],angle:0,sx:1,sy:1,alt:0};
 if(j===2){
  const u=t+.045*Math.sin(4*Math.PI*t);
  const [x,y]=flutter(loop,u);
  const dx=flutter(loop,u+.025)[0]-x;
  return {x,y,angle:Math.max(-18,Math.min(18,dx*2)),sx:1,sy:1,alt:0};
 }
 // Frogs compress on takeoff and landing. Owls spend most of their time
 // perched, with a shallower glide between their two resting places.
 const frog=j===1,duration=frog?.23:.29;
 const step=t*loop.length,k=Math.floor(step)%loop.length,phase=step%1;
 const a=loop[k],b=loop[(k+1)%loop.length],lift=route.lifts[k];
 const u=Math.min(1,Math.max(0,(phase-.32)/duration));
 const f=frog?u:u*u*(3-2*u);
 const [x,y]=mix(a,b,f);
 const alt=4*f*(1-f);
 const squat=frog?Math.max(0,1-Math.min(Math.abs(phase-.30),Math.abs(phase-.34-duration))/.052):0;
 const angle=Math.sign(b[0]-a[0])*alt*(frog?9:6);
 return {x,y:y-alt*lift+2*squat,angle,sx:1+.08*squat,sy:1-.15*squat,alt,shadowY:y+16};
}
function frames(route){
 const count=route.j===2?72:60*route.loop.length;
 const moves=[],shadows=[],wings=[];
 for(let i=0;i<=count;i++){
  const t=i/count;
  if(route.j!==2&&i%60!==0&&(i%60<13||i%60>40))continue;
  const {x,y,angle,sx,sy,alt,shadowY}=pose(route,t);
  moves.push({offset:t,transform:`translate(${x}px,${y}px) rotate(${angle}deg) scale(${sx},${sy})`});
  if(route.j===0){
   const flap=Math.sin(2*Math.PI*10*t);
   wings.push({offset:t,opacity:Math.min(1,alt*3),transform:`scale(${.5+alt*.5},${.77+.47*flap})`});
  }
  if(route.j===1)shadows.push({offset:t,transform:`translate(${x}px,${shadowY}px) scale(${1-alt*.48})`,opacity:.26-alt*.16});
 }
 return {moves,shadows,wings};
}

export function animateFauna(map,enabled){
 for(const el of map.querySelectorAll('[data-flight]')){
  if(!el.animate||!el.getAnimations)continue;
  for(const node of el.querySelectorAll('.traveller,.footprint,.flight-wings')){
   for(const anim of node.getAnimations())anim.cancel();
  }
  if(!enabled)continue;
  const route=JSON.parse(el.dataset.flight);
  const index=Number(el.closest('[data-cell]').dataset.cell);
  const duration=[8900,2450*route.loop.length,7100][route.j]+(index*617)%2050;
  const {moves,shadows,wings}=frames(route);
  const options={duration,iterations:Infinity};
  // Share the document clock to continue in place when an edit redraws the map.
  const start=-((index*2137+route.j*823)%duration);
  const run=(node,keys)=>{const a=node.animate(keys,options);a.startTime=start;};
  run(el.lastElementChild,moves);
  if(shadows.length)run(el.firstElementChild,shadows);
  if(wings.length)run(el.querySelector('.flight-wings'),wings);
 }
}
