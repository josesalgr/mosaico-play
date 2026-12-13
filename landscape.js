import {inhabitants,interventionScene} from './wildlife.js';
import {CELLS,SPECIES} from './model.js';

// Sites describe real positions in one continuous fictional landscape.
// Voronoi planning units partition the same landscape used by both player and MIP.
export const PLACES=[
 [150,145],[355,140],[590,110],[790,250],
 [175,330],[1000,145],[570,315],[855,630],
 [185,525],[475,470],[780,435],[1050,550],
 [620,665],[340,665],[1050,715],[1000,370]
];
function halfPlane(polygon,a,b,c){
 const result=[];
 for(let i=0;i<polygon.length;i++){
  const p=polygon[i],q=polygon[(i+1)%polygon.length];
  const dp=a*p[0]+b*p[1]-c,dq=a*q[0]+b*q[1]-c;
  if(dp<=1e-8)result.push(p);
  if((dp<0&&dq>0)||(dp>0&&dq<0)){const t=dp/(dp-dq);result.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);}
 }
 return result;
}
export const PARCELS=PLACES.map((p,i)=>{
 let polygon=[[10,10],[1190,10],[1190,790],[10,790]];
 PLACES.forEach((q,j)=>{if(i!==j)polygon=halfPlane(polygon,2*(q[0]-p[0]),2*(q[1]-p[1]),q[0]**2+q[1]**2-p[0]**2-p[1]**2);});
 return polygon;
});
const polygonPath=p=>`M${p.map(v=>v.map(n=>n.toFixed(2)).join(',')).join('L')}Z`;
const forest='M0 0H535C516 74 513 160 431 235C353 307 459 368 390 453C318 521 269 558 183 611L0 609Z';
const steppe='M806 0H1200V427C1105 435 1074 353 1002 331C906 313 958 223 839 203C790 184 817 75 806 0Z';
const river='M610-30C500 80 760 120 715 220C670 290 570 275 630 350C680 410 855 365 815 465C790 540 1020 490 1030 600C1040 650 1000 710 1050 830';
function tree(x,y,s,c){return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="12" rx="17" ry="8" fill="#244631" opacity=".17"/><path d="M0 0v17" stroke="#756340" stroke-width="3"/><path d="M0-29-17-2h7L-22 12H22L10-2h7Z" fill="${c}"/><path d="M0-29V12H22L10-2h7Z" fill="#244a34" opacity=".2"/></g>`;}
function broadleaf(x,y,s){return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="10" rx="17" ry="7" fill="#456341" opacity=".2"/><path d="M0-10v26" stroke="#7c7049" stroke-width="3"/><circle cx="-9" cy="-7" r="13" fill="#779a5b"/><circle cx="8" cy="-11" r="16" fill="#92ac66"/><circle cy="-23" r="15" fill="#a1b76f"/></g>`;}
function village(){return `<g transform="translate(1110 323)"><ellipse cx="10" cy="20" rx="70" ry="23" fill="#b6b28b" opacity=".3"/>${[[-40,0],[0,-20],[32,10],[-5,25]].map(([x,y])=>`<g transform="translate(${x} ${y})"><path d="M-14-10H14V14H-14Z" fill="#eee3c5"/><path d="M-18-10 0-23 18-10Z" fill="#b17d55"/><path d="M-14 14 14 14 20 9 20-12 14-10" fill="#d5c7a6"/><path d="M-3 14V2H4V14" fill="#89795d"/></g>`).join('')}</g>`;}
function baseArt(){
 let out=`<defs><clipPath id="forest-clip"><path d="${forest}"/></clipPath><clipPath id="steppe-clip"><path d="${steppe}"/></clipPath><pattern id="land-grain" width="17" height="19" patternUnits="userSpaceOnUse"><circle cx="3" cy="5" r=".8" fill="#57704a" opacity=".15"/><circle cx="12" cy="14" r=".6" fill="#fff" opacity=".4"/></pattern><pattern id="degraded-ground" width="26" height="27" patternUnits="userSpaceOnUse"><path d="m4 8 7 6-2 7m2-7 9-4" stroke="#a58d61" stroke-width="1" opacity=".5"/></pattern></defs>
 <rect width="1200" height="800" fill="#d5dca9"/>
 <path d="M0 611C230 535 367 544 456 415S770 447 831 630L1026 800H0Z" fill="#c3ce8d"/>
 <path d="M0 800V662L151 604 242 664 178 800Z" fill="#b9c282"/><path d="m242 664 90-121 132 18 13 171-122 68H178Z" fill="#d7ce91"/><path d="m464 561 75-131 132 46-9 141-185 115Z" fill="#c6d398"/><path d="m477 732 185-115 127 89-11 94H355Z" fill="#b7c98a"/><path d="m789 706-127-89 96-118 157 53 73 120-7 128H778Z" fill="#d7d69e"/>
 <g fill="none" stroke="#f2edcc" stroke-width="8" opacity=".7"><path d="m0 662 151-58 91 60 90-121 132 18 75-131"/><path d="m178 800 64-136m113 136 122-68 185-115 127 89m-312 26-13-171m198 56 96-118 157 53"/></g>
 <g fill="none" stroke="#8eaa6b" stroke-width="3" opacity=".8"><path d="m0 663 151-58 91 60 90-121 132 18 75-131"/><path d="m355 800 122-68 185-115 127 89m-312 26-13-171m198 56 96-118 157 53"/></g>
 <path d="${steppe}" fill="#ded2a0"/><path d="${forest}" fill="#8fad7b"/>
 <g fill="none" stroke="#68855d" stroke-width="1.5" opacity=".18">${Array.from({length:8},(_,i)=>`<path d="M${-80+i*9} ${90+i*30}C${220+i*12} ${-20+i*25} ${410+i*9} ${140+i*22} ${425+i*12} ${310+i*30}"/>`).join('')}</g>
 <g clip-path="url(#steppe-clip)" stroke="#bca75e" fill="none" stroke-width="1.5" opacity=".6">${Array.from({length:120},(_,i)=>{const x=765+(i*79)%465,y=(i*53)%460;return `<path d="m${x} ${y} 2-6 2 6m5 1 1-4"/>`;}).join('')}</g>
 <g clip-path="url(#forest-clip)">${Array.from({length:145},(_,i)=>{const x=(i*83+21)%560,y=(i*131+43)%650;return tree(x,y,.5+(i%5)*.11,['#648457','#769466','#55764e','#8ba372'][i%4]);}).join('')}</g>
 <path d="${river}" fill="none" stroke="#a6bd89" stroke-width="147" opacity=".55"/>
 <path d="${river}" fill="none" stroke="#dce4b0" stroke-width="65"/>
 <path d="${river}" fill="none" stroke="#628f8b" stroke-width="43"/>
 <path d="${river}" fill="none" stroke="#73b9c8" stroke-width="35"/>
 <path d="${river}" fill="none" stroke="#b1dce0" stroke-width="2" opacity=".8"/>
 <path class="river-flow" d="${river}" fill="none" stroke="#d2edf0" stroke-width="2" stroke-dasharray="7 38" opacity=".55"/>
 <path d="M736 230Q781 221 829 245M813 465Q745 483 720 530" fill="none" stroke="#a6c8bd" stroke-width="7"/>
 <ellipse cx="575" cy="306" rx="45" ry="24" fill="#85bac1" transform="rotate(12 575 306)"/>
 <g fill="none" stroke="#d3e6dc" opacity=".7"><ellipse cx="571" cy="302" rx="16" ry="3"/><path d="M553 314h23"/></g>
 <path d="M1220 346C1098 286 936 393 954 556S815 681 642 728 403 592 235 650 53 712-10 700" fill="none" stroke="#c6b78a" stroke-width="11"/>
 <path d="M1220 346C1098 286 936 393 954 556S815 681 642 728 403 592 235 650 53 712-10 700" fill="none" stroke="#f2e6bf" stroke-width="7"/>
 ${village()}
 <g transform="translate(996 538) rotate(-35)"><path d="M-30-10H30V10H-30Z" fill="#a5875d"/><path d="M-32-12H32M-32 12H32" stroke="#806a49" stroke-width="3"/>${[-22,-11,0,11,22].map(x=>`<path d="M${x}-9V9" stroke="#d7c7a0" stroke-width="3"/>`).join('')}</g>
 <g>${[[460,240,.7],[405,340,.6],[290,480,.8],[50,570,.6],[462,537,.5],[340,570,.6],[749,421,.6],[848,415,.7],[916,459,.65],[973,469,.5],[1083,615,.65],[992,673,.5],[985,322,.5],[413,692,.45]].map(p=>broadleaf(...p)).join('')}</g>
 <g stroke="#6e9a65" stroke-width="2" fill="none">${Array.from({length:30},(_,i)=>{const x=535+(i*43)%250,y=265+(i*17)%90;return `<path d="M${x} ${y}v-11m0 7-4-7m4 4 4-8"/>`;}).join('')}</g>
 <g fill="#a9b08c">${[[469,60],[485,74],[495,54],[1145,85],[1119,102],[98,482]].map(([x,y])=>`<path d="m${x} ${y} 9-11 14 6 3 10-17 5Z"/>`).join('')}</g>
 <rect width="1200" height="800" fill="url(#land-grain)"/>
 <g class="biome-labels" text-anchor="middle" fill="#466046" font-family="inherit" font-size="19" font-weight="650" letter-spacing="3"><text x="210" y="48">BOSQUE DE LA UMBRÍA</text><text x="1005" y="48" fill="#897846">ESTEPA DORADA</text><text x="339" y="788" fill="#73834c">MOSAICO AGRARIO</text><text x="1052" y="454" font-size="14" letter-spacing="2" fill="#507f78">VEGAS Y HUMEDALES</text></g>
 <text x="744" y="366" transform="rotate(18 744 366)" font-family="inherit" font-size="17" font-style="italic" letter-spacing="2" fill="#3b7c8e">Río Claro</text>
 <g transform="translate(1150 719)" fill="#55714f"><path d="M0-23 8 7 0 1-8 7Z"/><text y="-32" text-anchor="middle" font-size="17">N</text></g>`;
 return out;
}
const BACKGROUND=baseArt();
export function habitatFor(cell,action,potential=false,level=0){return (action==='restore'||(potential&&level===1&&cell.restore))?cell.restore.v:cell.v;}
function symbol(key,x,y,size,paths){return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[key]}</svg>`;}
let svgInstance=0;
export function worldMap({plan,level=0,layer='all',selected=-1,potential=false,costs=true,borders=true,paths,mini=false,showData=false,lastChange=null,mission=null,riverGraph=null}){
 const prefix=`landscape-${++svgInstance}-`;
 const background=BACKGROUND.replaceAll('id="',`id="${prefix}`).replaceAll('url(#',`url(#${prefix}`);
 const tint=layer==='all'?'#477345':SPECIES[Number(layer)].color;
 let celebration='';
 const zones=CELLS.map((cell,i)=>{
  const [x,y]=PLACES[i],action=plan[i],v=habitatFor(cell,action,potential,level),present=layer==='all'||v[Number(layer)]>0;
  const enabled=!mission||mission.active.includes(i),shownValues=v.map((n,j)=>enabled&&(!mission||mission.targets[j]>0)?n:0);
  const color=action==='restore'?'#d29d40':action==='protect'?'#246949':tint;
  const chosen=selected===i;
  const fill=action?color:layer!=='all'&&present?tint:(!present?'#e4e6d9':'transparent');
  const opacity=action ? .18 : layer!=='all'&&present ? .14+v[Number(layer)]*.045 : !present ? .48 : 0;
  const marked=action?`<path d="${polygonPath(PARCELS[i])}" fill="${color}" fill-opacity=".12" stroke="${color}" stroke-width="${mini?7:4}" stroke-linejoin="round"/>`:'';
  const clipId=prefix+'parcel-'+i;
  const scene=interventionScene({cell,index:i,polygon:PARCELS[i],center:PLACES[i],action,clipId});
  const animals=inhabitants({index:i,polygon:PARCELS[i],center:PLACES[i],values:shownValues,layer,clipId});
  if(mini)return scene+marked;
  const fresh=lastChange?.cell===i&&lastChange?.action===action;
  const feedback=fresh&&action?`<g transform="translate(${x} ${Math.max(60,y-105)})" pointer-events="none"><g class="action-feedback"><rect x="-105" y="-23" width="210" height="42" rx="21" fill="${action==='restore'?'#6e8c40':'#275e43'}"/><text text-anchor="middle" y="5" font-size="23" font-weight="700" fill="#fff5d8">${action==='restore'?'¡Hábitat recuperado!':'¡Reserva creada!'}</text></g></g>`:'';
  if(feedback)celebration=feedback;
  const symbols=SPECIES.map((s,j)=>({s,j,n:shownValues[j]})).filter(o=>o.n>0&&(layer==='all'||String(o.j)===String(layer)));
  const pins=symbols.map(({s,j,n},k)=>{
   const ox=symbols.length===1?0:(k%2?40:-40),oy=symbols.length<=2?22:14+Math.floor(k/2)*43;
   return `<g class="habitat-pin" data-species="${j}" data-habitat="${n}" transform="translate(${x+ox} ${y+oy})" style="color:${s.color}"><rect x="-33" y="-17" width="66" height="35" rx="17" fill="#fffdf5" stroke="${s.color}" stroke-opacity=".22"/>${symbol(s.key,-26,-13,27,paths)}<text x="15" y="7" font-size="23" text-anchor="middle" font-weight="700" fill="currentColor">${n}</text></g>`;
  }).join('');
  const price=action==='restore'?cell.restore.cost:potential&&level===1&&cell.restore?cell.restore.cost:cell.cost;
  return `<g class="parcel-zone ${action?'is-'+action:''} ${fresh?'just-'+action:''} ${chosen?'is-inspected':''} ${!present?'outside-layer':''} ${enabled?'':'inactive-parcel'}" data-cell="${i}" role="button" tabindex="${enabled?0:-1}" aria-disabled="${!enabled}" aria-pressed="${chosen}" aria-label="${cell.id}, ${cell.name}. ${action==='restore'?'Restaurada':action==='protect'?'Protegida':'Sin intervención'}. ${SPECIES.flatMap((s,j)=>!mission||mission.targets[j]>0?[s.name+': '+v[j]]:[]).join(', ')}${enabled?'':'. Fuera de esta misión'}. Coste ${price} créditos.">
   <title>${cell.id} · ${cell.name} · pulsa para explorar</title>
   <path class="parcel-hit" d="${polygonPath(PARCELS[i])}" fill="${fill}" fill-opacity="${opacity}" stroke="${chosen?'#fff':action?color:'#f9f8df'}" stroke-opacity="${chosen||action?1:borders?.65:0}" stroke-width="${chosen?5:action?3:1.6}" stroke-dasharray="${chosen||action?'none':'6 5'}"/>
   ${scene}
   ${animals}
   ${!enabled?`<path class="inactive-cover" d="${polygonPath(PARCELS[i])}" fill="#e2e7d8" fill-opacity=".87" pointer-events="none"/>`:''}
   <g class="parcel-content" pointer-events="none" opacity="${enabled?(present?1:.4):0}">
    <g class="parcel-badge" transform="translate(${x} ${y-37})"><rect x="${costs?-48:-23}" y="-16" width="${costs?96:46}" height="32" rx="16" fill="${action?color:'#fffdf0'}" stroke="${action?color:'#abb98f'}" stroke-width="1.4"/><text x="${costs?-23:0}" y="6" font-size="19" font-weight="650" text-anchor="middle" fill="${action?'#fff':'#3e5b3b'}">${cell.id}</text>${costs?`<path d="M0-8V8" stroke="${action?'#fff6':'#b9c3a2'}"/><text x="24" y="6" font-size="19" font-weight="700" text-anchor="middle" fill="${action?'#fff':'#3e5b3b'}">${price}</text>`:''}</g>
    ${pins}
    ${action?`<g transform="translate(${x+53} ${y-38})" style="color:${color}"><circle r="15" fill="#fffef4"/>${symbol(action==='restore'?'sprout':'shield',-11,-11,22,paths)}</g>`:''}
   </g>
  </g>`;
 }).join('');
 const network=riverGraph?`<g class="river-network" pointer-events="none">${riverGraph.edges.map(([a,b])=>{const [x1,y1]=PLACES[a],[x2,y2]=PLACES[b],secured=riverGraph.eligible.includes(a)&&riverGraph.eligible.includes(b);return `<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="${secured?'#207e8a':'#e0ad42'}" stroke-width="${secured?7:4}" stroke-dasharray="${secured?'none':'10 9'}" opacity=".8"/>`;}).join('')}${[2,14].map(i=>`<circle cx="${PLACES[i][0]}" cy="${PLACES[i][1]-37}" r="35" fill="none" stroke="#e9b33a" stroke-width="4"/>`).join('')}</g>`:'';
 return `<svg class="world-map ${mini?'mini-world':''} ${showData?'is-data':'is-life'}" viewBox="0 0 1200 800" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Valle del Río Claro: bosque al oeste, estepa al noreste, mosaico agrario al sur y un río continuo con humedales">${background}${network}<g class="map-parcels">${zones}</g>${celebration}</svg>`;
}
