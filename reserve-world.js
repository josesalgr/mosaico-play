import {COUNTRY,RIVER,SPECIES,roundSpecies} from './reserve-model.js';
import {animalSprite,inside} from './wildlife.js?v=reservas8';
export const polygonPath=p=>`M${p.map(([x,y])=>`${x.toFixed(2)},${y.toFixed(2)}`).join('L')}Z`;
export function polygonCenter(p){let a=0,x=0,y=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length],cross=p[i][0]*q[1]-q[0]*p[i][1];a+=cross;x+=(p[i][0]+q[0])*cross;y+=(p[i][1]+q[1])*cross;}return [x/(3*a),y/(3*a)];}
export function animalPositions(unit,species){const center=polygonCenter(unit.polygon),count=species.length;return species.map((j,k)=>{
 let dx=count===1?0:count===2?(k===0?-25:25):(k%2?-26:26),dy=count<=2?4:(k<2?-9:30);
 let p=[center[0]+dx,center[1]+dy];for(let n=0;n<12&&!inside(p,unit.polygon,12);n++){dx*=.75;dy*=.75;p=[center[0]+dx,center[1]+dy];}
 return {species:j,x:p[0],y:p[1]};
});}
let instance=0;
function tree(x,y,s=1){return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 10V-13" stroke="#7c7150" stroke-width="3"/><path d="M0-29-17-2h9l-13 15H21L8-2h9Z" fill="#638b62"/><path d="M0-29V13H21L8-2h9Z" fill="#477652" opacity=".4"/></g>`;}
function landscape(prefix){return `<defs><clipPath id="${prefix}country"><path d="${polygonPath(COUNTRY.boundary)}"/></clipPath><pattern id="${prefix}grain" width="19" height="17" patternUnits="userSpaceOnUse"><circle cx="5" cy="7" r=".8" fill="#34584f" opacity=".13"/></pattern><pattern id="${prefix}removed" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><path d="M0 0V12" stroke="#ad4f4a" stroke-width="5" opacity=".3"/></pattern></defs>
 <rect width="1200" height="800" fill="#d5e4e6"/><path d="${polygonPath(COUNTRY.boundary)}" fill="#c7d7ac" stroke="#acc6be" stroke-width="14"/>
 <g clip-path="url(#${prefix}country)" pointer-events="none">
  <path d="M60 40H600L555 195 440 350 470 510 350 685 160 670Z" fill="#97b78a"/>
  <path d="M600 40 1200 80 1140 410 900 410 795 290Z" fill="#d8cc99"/>
  <path d="M360 380 620 280 910 410 1080 590 820 785 420 755 260 590Z" fill="#c4d29c"/>
  <g fill="none" stroke="#e9e3b8" stroke-width="7" opacity=".65"><path d="M200 560 440 500 650 620 935 560M260 680 440 500 480 365M440 500 420 740M650 620 690 760M650 620 740 400M935 560 1030 670"/></g>
  <g fill="none" stroke="#90a973" stroke-width="2" opacity=".6"><path d="M200 560 440 500 650 620 935 560M260 680 440 500 480 365M440 500 420 740M650 620 690 760M650 620 740 400"/></g>
  ${Array.from({length:95},(_,i)=>{const x=120+(i*79)%410,y=105+(i*137)%540;return tree(x,y,.45+(i%4)*.12);}).join('')}
  <g fill="none" stroke="#b4a665" stroke-width="1.7" opacity=".55">${Array.from({length:75},(_,i)=>{const x=750+(i*67)%360,y=110+(i*47)%270;return `<path d="m${x} ${y} 3-8 3 8m5 1 1-5"/>`;}).join('')}</g>
  <polyline points="${RIVER.map(p=>p.join(',')).join(' ')}" fill="none" stroke="#afcaaa" stroke-width="42" stroke-linejoin="round"/>
  <polyline points="${RIVER.map(p=>p.join(',')).join(' ')}" fill="none" stroke="#80b6c1" stroke-width="24" stroke-linejoin="round"/>
  <polyline class="river-flow" points="${RIVER.map(p=>p.join(',')).join(' ')}" fill="none" stroke="#dbf0ee" stroke-width="2" stroke-dasharray="6 32"/>
  <g fill="#a7a48a" stroke="#e4e3c9" stroke-width="2">${[[350,105],[410,110],[470,100],[520,120],[580,105]].map(([x,y])=>`<path d="M${x-25} ${y+27}L${x} ${y-18}L${x+30} ${y+27}Z"/>`).join('')}</g>
  <rect width="1200" height="800" fill="url(#${prefix}grain)"/>
 </g>
 <path d="${polygonPath(COUNTRY.boundary)}" fill="none" stroke="#6b9587" stroke-width="2.5"/>
 <g class="country-labels" fill="#46664d" text-anchor="middle" font-size="17" font-weight="650" letter-spacing="3" opacity=".55" pointer-events="none"><text x="310" y="160">BOSQUES DEL NORTE</text><text x="930" y="185">ESTEPAS DEL ESTE</text><text x="420" y="680">LLANURA CENTRAL</text><text x="925" y="635">MARISMAS DEL SUR</text></g>
 <text x="65" y="54" font-size="28" fill="#37665d" letter-spacing="6" font-weight="750">ARALIA</text><text x="65" y="79" font-size="15" fill="#63837b" letter-spacing="2">PAÍS FICTICIO</text>
 <g transform="translate(1110 700)" fill="#64847b"><path d="M0-22 8 7 0 1-8 7Z"/><text y="-30" text-anchor="middle" font-size="16">N</text></g>`;}
export function reserveWorld({round:r,plan,layer='all',selected=-1,showCosts=true,showData=false,borders=true,mini=false,referencePlan=null,lastChange=null}){
 const prefix=`aralia-${++instance}-`,background=landscape(prefix),species=roundSpecies(r),dense=r.units.length>24;
 const zones=r.units.map((u,i)=>{
  const [x,y]=polygonCenter(u.polygon),protectedUnit=plan[i]==='protect',diff=referencePlan?(protectedUnit?(referencePlan[i]?'kept':'added'):(referencePlan[i]?'removed':null)):null;
  const color=diff==='added'?'#267caa':diff==='removed'?'#b45c52':'#39734e',present=layer==='all'||u.v[Number(layer)]>0,chosen=selected===i;
  const fill=diff==='removed'?`url(#${prefix}removed)`:protectedUnit?color:layer!=='all'&&present?SPECIES[Number(layer)].color:!present?'#e7e8d9':'transparent';
  const opacity=diff==='removed'?1:protectedUnit?.25:layer!=='all'&&present?.2:!present?.7:0;
  const clip=`${prefix}unit-${i}`,visibleSpecies=species.filter(j=>u.v[j]>0&&(layer==='all'||String(j)===String(layer)));
  const animals=mini?'':animalPositions(u,visibleSpecies).map(p=>{const size=dense?38:48;return `<g class="fauna-position" data-animal-species="${p.species}" data-habitat="${u.v[p.species]}" transform="translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})"><svg x="${-size/2}" y="${-size/2}" width="${size}" height="${size}" viewBox="0 0 64 64" overflow="visible"><g class="fauna-creature creature-${p.species}" style="--creature-delay:-${(i+p.species)*1.7}s">${animalSprite(p.species)}</g></svg>${showData?`<g class="country-quantity"><circle cx="${size/2-1}" cy="${size/2-2}" r="13" fill="#fffef6" stroke="${SPECIES[p.species].color}"/><text x="${size/2-1}" y="${size/2+5}" text-anchor="middle" font-size="20" font-weight="750" fill="${SPECIES[p.species].color}">${u.v[p.species]}</text></g>`:''}</g>`;}).join('');
  let labelOffset=dense?38:50,labelY=y-labelOffset;
  for(let n=0;n<12&&![-1,1].every(dx=>[-1,1].every(dy=>inside([x+dx*(showCosts?43:25),labelY+dy*15],u.polygon)));n++){labelOffset*=.75;labelY=y-labelOffset;}
  const label=mini?((protectedUnit||diff)?`<text x="${x}" y="${y+8}" text-anchor="middle" font-size="25" font-weight="750" fill="${diff==='removed'?'#934b43':color}">${diff==='added'?'+':diff==='removed'?'−':''}${u.id}</text>`:''):`<g class="parcel-badge" transform="translate(${x} ${labelY})"><rect x="${showCosts?-43:-25}" y="-14" width="${showCosts?86:50}" height="29" rx="14" fill="${protectedUnit?color:'#fffef2'}" stroke="${protectedUnit?color:'#9cad85'}" stroke-width="1.4"/><text x="${showCosts?-18:0}" y="6" text-anchor="middle" font-size="18" font-weight="700" fill="${protectedUnit?'white':'#3e5b3b'}">${u.id}</text>${showCosts?`<path d="M9-7V8" stroke="${protectedUnit?'#ffffff66':'#b8c2a4'}"/><text x="27" y="6" text-anchor="middle" font-size="18" font-weight="750" fill="${protectedUnit?'white':'#3e5b3b'}">${u.cost}</text>`:''}</g>`;
  return `<g class="parcel-zone ${protectedUnit?'is-protect':''} ${chosen?'is-inspected':''} ${diff?'diff-'+diff:''} ${lastChange?.cell===i&&protectedUnit?'just-protect':''}" data-cell="${i}" data-diff="${diff||''}" role="button" tabindex="${mini?-1:0}" aria-pressed="${chosen}" aria-label="${u.id}, ${protectedUnit?'seleccionada':'sin seleccionar'}, coste ${u.cost}. ${species.map(j=>`${SPECIES[j].name}: ${u.v[j]}`).join(', ')}"><title>${u.id} · ${u.cost} créditos · ${species.map(j=>`${SPECIES[j].name}: ${u.v[j]}`).join(' · ')}</title><defs><clipPath id="${clip}"><path d="${polygonPath(u.polygon)}"/></clipPath></defs><path class="parcel-hit" d="${polygonPath(u.polygon)}" fill="${fill}" fill-opacity="${opacity}" stroke="${chosen?'#fff':protectedUnit||diff?color:'#f9fae7'}" stroke-opacity="${chosen||protectedUnit||diff?1:borders?.8:0}" stroke-width="${mini?protectedUnit||diff?4:1:chosen?5:protectedUnit||diff?3:1.6}" stroke-dasharray="${diff==='removed'?'8 5':'none'}"/><g class="country-unit-content" clip-path="url(#${clip})" pointer-events="none" opacity="${present?1:.25}">${animals}${label}${protectedUnit&&!mini?`<circle class="reserve-stamp" cx="${x+48}" cy="${labelY}" r="11" fill="${color}"/><path d="m${x+43} ${labelY} 4 4 7-8" fill="none" stroke="white" stroke-width="2.5"/>`:''}</g></g>`;
 }).join('');
 return `<svg class="world-map reserve-country ${mini?'mini-country':''}" viewBox="0 0 1200 800" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Aralia, país ficticio con ${r.units.length} unidades candidatas a reserva">${background}<g class="map-parcels">${zones}</g></svg>`;
}
