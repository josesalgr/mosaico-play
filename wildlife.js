// Decorative inhabitants communicate habitat presence, never population counts.
// Positions are deterministic, stay inside their planning unit, and are shared
// by the player and optimal-reference views.
function random(seed){let n=seed>>>0;return ()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296;};}
export function inside(point,polygon,padding=0){return polygon.every((a,i)=>{const b=polygon[(i+1)%polygon.length],cross=(b[0]-a[0])*(point[1]-a[1])-(b[1]-a[1])*(point[0]-a[0]);return cross>=padding*Math.hypot(b[0]-a[0],b[1]-a[1])-1e-6;});}
export function faunaLocations({index,polygon,center,values}){
 const result=[],occupied=[];
 values.forEach((value,species)=>{
  if(value<=0)return;
  const rng=random((index+1)*7919+(species+1)*65537);
  const count=value>=3?2:1;
  for(let k=0;k<count;k++){
   let point=null;
   for(let attempt=0;attempt<150;attempt++){
    const candidate=[center[0]+(rng()-.5)*230,center[1]+(rng()-.5)*180];
    if(Math.hypot(candidate[0]-center[0],candidate[1]-(center[1]-37))<44)continue;
    if(Math.abs(candidate[0]-center[0]-12)<65&&Math.abs(candidate[1]-Math.min(center[1]+83,750)-4)<32)continue;
    if(inside(candidate,polygon,25)&&occupied.every(p=>Math.hypot(p[0]-candidate[0],p[1]-candidate[1])>43)){point=candidate;break;}
   }
   if(!point)point=[center[0],center[1]+30];
   occupied.push(point);result.push({species,x:point[0],y:point[1],variation:(index+species+k)%4,delay:-rng()*15});
  }
 });
 return result;
}
const OWL=`<ellipse cx="33" cy="58" rx="23" ry="5" fill="#3e4e32" opacity=".2"/><path d="M9 55H55" stroke="#8a6943" stroke-width="6" stroke-linecap="round"/><path d="m28 49-3 9m15-9 3 9" stroke="#d7ac58" stroke-width="3"/><path d="M15 27 13 9 29 18h8L51 9l-2 19c7 22-2 30-17 30S10 48 15 27" fill="#8a6c45" stroke="#624e37" stroke-width="1.5"/><ellipse cx="32" cy="39" rx="13" ry="15" fill="#e2d3ac"/><path d="M16 31q-9 7 0 19m32-19q9 7 0 19" stroke="#695a40" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="23" cy="28" r="11" fill="#f2e7ca"/><circle cx="41" cy="28" r="11" fill="#f2e7ca"/><g class="owl-eyes"><circle cx="24" cy="28" r="6" fill="#e9b957"/><circle cx="40" cy="28" r="6" fill="#e9b957"/><circle cx="25" cy="28" r="3" fill="#30372d"/><circle cx="39" cy="28" r="3" fill="#30372d"/><circle cx="26" cy="27" r="1" fill="white"/><circle cx="40" cy="27" r="1" fill="white"/></g><path d="m28 35 4 6 4-6Z" fill="#d5a14a"/><g stroke="#bda57a" stroke-width="2"><path d="m27 43 2 3m6-3 2 3m-7 4 2 2"/></g>`;
const FROG=`<ellipse cx="32" cy="55" rx="26" ry="6" fill="#397d82" opacity=".2"/><ellipse cx="32" cy="51" rx="29" ry="9" fill="#87a660"/><path d="m8 51 24-1-11 8Z" fill="#729454"/><g class="frog-body"><ellipse cx="16" cy="42" rx="13" ry="11" fill="#78a34e"/><ellipse cx="48" cy="42" rx="13" ry="11" fill="#78a34e"/><path d="m9 45-6 10h16m36-10 6 10H45" stroke="#547f3c" stroke-width="4" stroke-linecap="round" fill="none"/><ellipse cx="32" cy="34" rx="22" ry="19" fill="#91bb5c" stroke="#628d42" stroke-width="1.5"/><ellipse cx="32" cy="42" rx="14" ry="9" fill="#bfce7c"/><circle cx="20" cy="18" r="10" fill="#91bb5c"/><circle cx="44" cy="18" r="10" fill="#91bb5c"/><circle cx="20" cy="17" r="6" fill="#f7edc9"/><circle cx="44" cy="17" r="6" fill="#f7edc9"/><circle cx="21" cy="17" r="3" fill="#303c29"/><circle cx="43" cy="17" r="3" fill="#303c29"/><path d="M23 35q9 9 18 0" stroke="#52773c" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="18" cy="33" r="3" fill="#b4ca77"/><circle cx="47" cy="32" r="3" fill="#b4ca77"/></g>`;
const BUTTERFLY=`<ellipse cx="32" cy="58" rx="18" ry="4" fill="#6c7d40" opacity=".12"/><g class="butterfly-wings"><path d="M30 30C2-4-7 30 17 39 2 58 26 65 31 40" fill="#eca649" stroke="#ad6a31" stroke-width="1.5"/><path d="M34 30C62-4 71 30 47 39 62 58 38 65 33 40" fill="#efb657" stroke="#ad6a31" stroke-width="1.5"/><path d="M27 27C10 9 4 28 20 33m17-6c17-18 23 1 7 6" fill="#f9d997"/><circle cx="19" cy="44" r="5" fill="#b77142"/><circle cx="45" cy="44" r="5" fill="#b77142"/></g><path d="M32 24v24" stroke="#66503b" stroke-width="5" stroke-linecap="round"/><path d="m31 25-6-10m8 10 6-10" stroke="#66503b" stroke-width="2" stroke-linecap="round"/><circle cx="25" cy="15" r="2" fill="#66503b"/><circle cx="39" cy="15" r="2" fill="#66503b"/>`;
const ORCHID=`<ellipse cx="32" cy="59" rx="23" ry="5" fill="#66824f" opacity=".15"/><path d="M31 57V16m2 32 12-10M31 37 19 29" stroke="#739b51" stroke-width="3" fill="none"/><path d="M31 55C6 56 7 37 30 49m2 7c23 1 25-19 1-7" fill="#8cb15b"/><g class="orchid-flowers" fill="#be82b9" stroke="#986197" stroke-width="1"><path d="M31 21C9 22 17 5 28 15c-8-20 13-21 7 0 15-13 22 6 3 7 13 16-9 20-9 4-15 13-25-3-7-8Z"/><path d="M46 38c-16 0-11-13-3-6-5-14 10-13 6 0 12-7 15 6 1 6 9 12-7 14-7 3-10 7-14-4-3-5Z"/></g><circle cx="31" cy="22" r="4" fill="#f5dda7"/><circle cx="46" cy="38" r="2.5" fill="#f5dda7"/>`;
export function inhabitants({index,polygon,center,values,layer='all',clipId}){
 const sprites=[OWL,FROG,BUTTERFLY,ORCHID];
 return `<g class="wildlife" clip-path="url(#${clipId})" pointer-events="none" aria-hidden="true">${faunaLocations({index,polygon,center,values}).filter(p=>layer==='all'||String(p.species)===String(layer)).map(p=>`<g class="fauna-position" data-animal-species="${p.species}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})"><svg x="-28" y="-29" width="56" height="56" viewBox="0 0 64 64" overflow="visible"><g class="fauna-creature creature-${p.species}" style="--creature-delay:${p.delay.toFixed(2)}s">${sprites[p.species]}</g></svg></g>`).join('')}</g>`;
}
function sapling(x,y,size){return `<g class="new-growth" transform="translate(${x} ${y}) scale(${size})"><ellipse cy="11" rx="14" ry="5" fill="#44632f" opacity=".13"/><path d="M0 10V-13" stroke="#8e7950" stroke-width="3"/><circle cx="-7" cy="-15" r="12" fill="#80ad55"/><circle cx="8" cy="-18" r="13" fill="#95bf64"/><circle cy="-27" r="12" fill="#b1ce78"/></g>`;}
function reserveSign(x,y,restore){return `<g class="reserve-sign" transform="translate(${x} ${y})"><path d="M-24 0v34m48-34v34" stroke="#8f734c" stroke-width="5"/><rect x="-45" y="-14" width="90" height="31" rx="5" fill="${restore?'#51804a':'#286347'}" stroke="#f1e7c5" stroke-width="2"/><path d="m-36 1 4-7 4 7m-4-7v14" stroke="#d0e3a8" stroke-width="1.8" fill="none"/><text x="7" y="6" text-anchor="middle" font-size="11" font-weight="750" letter-spacing="1" fill="#fff7de">${restore?'RECUPERADA':'RESERVA'}</text></g>`;}
export function interventionScene({cell,index,polygon,center,action,clipId}){
 const [x,y]=center;
 let ground='';
 if(cell.restore){
  if(action==='restore'){
   const wet=index!==9;
   ground=`<g class="recovery-scene" data-land-state="restored"><ellipse cx="${x}" cy="${y+23}" rx="100" ry="72" fill="#b3cf80"/><ellipse cx="${x-26}" cy="${y+41}" rx="73" ry="46" fill="#a2c478"/>${wet?`<ellipse cx="${x+17}" cy="${y+25}" rx="62" ry="33" fill="#73b9bb"/><ellipse cx="${x+17}" cy="${y+25}" rx="52" ry="25" fill="#91ced0"/><path d="M${x-15} ${y+22}h27m8 13h18" stroke="#dcf1dd" stroke-width="2" opacity=".7"/>${Array.from({length:7},(_,k)=>{const px=x-62+k*19,py=y+48+(k%2)*8;return `<path d="M${px} ${py}v-20m0 12-6-10m6 5 6-14" stroke="#6d9a51" stroke-width="2.5" fill="none"/>`;}).join('')}`:sapling(x-58,y+10,.9)+sapling(x+61,y+35,.75)+sapling(x+17,y-18,.5)}${Array.from({length:16},(_,k)=>{const px=x-76+(k*37)%155,py=y-28+(k*23)%100;return `<path d="m${px} ${py} 2-7 3 7" stroke="#7ba351" stroke-width="2" fill="none"/><circle cx="${px+2}" cy="${py-9}" r="3" fill="${k%2?'#e4be64':'#bc8fbe'}"/>`;}).join('')}</g>`;
  }else ground=`<g class="degraded-scene" data-land-state="degraded"><ellipse cx="${x}" cy="${y+23}" rx="95" ry="65" fill="#d4c195" opacity=".95"/><ellipse cx="${x+30}" cy="${y+30}" rx="50" ry="30" fill="#c4b185"/><g stroke="#aa9468" fill="none" stroke-width="2"><path d="m${x-52} ${y+12} 18 12-3 18m3-18 18-7m39 24 11 8 15-13m-13-17 9-11-2-12"/></g><g transform="translate(${x-37} ${y+47})"><ellipse rx="12" ry="5" fill="#b29866"/><path d="M-9 0v-14q9-7 18 0V0" fill="#9d8056"/><ellipse cy="-14" rx="9" ry="4" fill="#d5bb86"/></g><path d="M${x+52} ${y-14}v28m0-14-11-7m11-2 9-12" stroke="#9b8c62" stroke-width="4" fill="none"/></g>`;
 }
 const stakes=action==='protect'?polygon.filter((_,k)=>k%2===0).map(([px,py])=>{const sx=px*.88+x*.12,sy=py*.88+y*.12;return `<g class="reserve-stake" transform="translate(${sx} ${sy})"><path d="M0 10V-17" stroke="#9b7d4c" stroke-width="3"/><path d="M0-17 17-11 0-5Z" fill="#467c4f" stroke="#e8edc2" stroke-width="1"/></g>`;}).join(''):'';
 return `<g class="intervention-scene" clip-path="url(#${clipId})" pointer-events="none" aria-hidden="true">${ground}${stakes}${action?reserveSign(x+12,Math.min(y+83,750),action==='restore'):''}</g>`;
}

export function animalSprite(species){return [OWL,FROG,BUTTERFLY,ORCHID][species];}
