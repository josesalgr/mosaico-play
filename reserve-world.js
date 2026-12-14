import {SPECIES,roundSpecies,zoneValue} from './reserve-model.js?v=atlas18';
import {zoneDataMarkup,surveyPresenceMarkup,fieldMarkers} from './zone-data.js?v=alegria21';
import {animalSprite,inside} from './wildlife.js?v=reservas8';
export const polygonPath=p=>`M${p.map(([x,y])=>`${x.toFixed(2)},${y.toFixed(2)}`).join('L')}Z`;
export function polygonCenter(p){let a=0,x=0,y=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length],cross=p[i][0]*q[1]-q[0]*p[i][1];a+=cross;x+=(p[i][0]+q[0])*cross;y+=(p[i][1]+q[1])*cross;}return [x/(3*a),y/(3*a)];}
export function animalPositions(unit,species){const center=polygonCenter(unit.polygon),count=species.length;return species.map((j,k)=>{
 let dx=count===1?0:count===2?(k===0?-25:25):(k%2?-26:26),dy=count<=2?4:(k<2?-9:30);
 let p=[center[0]+dx,center[1]+dy];for(let n=0;n<12&&!inside(p,unit.polygon,12);n++){dx*=.75;dy*=.75;p=[center[0]+dx,center[1]+dy];}
 return {species:j,x:p[0],y:p[1]};
});}
let instance=0;
// Keep every effect inside the purchased polygon and behind the data.
function protectionBurst(x,y,small){
 const sparks=Array.from({length:14},(_,k)=>{
  const leaf=k%2===0;
  return `<g transform="rotate(${k*360/14})"><g class="reserve-spark" style="--lag:${k%4*36}ms">
   ${leaf?'<path d="M0 10Q-18-3 3-17Q14-5 0 10Z" fill="#b9f455" stroke="#156448" stroke-width="2"/><path d="M0 10 2-9" stroke="#197349" stroke-width="2"/>':'<path d="M0-15Q1-2 10 0Q1 2 0 15Q-1 2-10 0Q-1-2 0-15" fill="#fff9ae" stroke="#ffce3c" stroke-width="2"/>'}
  </g></g>`;
 }).join('');
 return `<g class="reserve-burst" transform="translate(${x} ${y}) scale(${small?.87:1.28})">
  <circle class="claim-wave" r="95" fill="#eaff93" fill-opacity=".29" stroke="#fff9a6" stroke-width="8"/>${sparks}
 </g>`;
}
function reserveEdge(polygon,color){
 const d=polygonPath(polygon);
 return `<g class="reserve-edge" fill="none" stroke-linejoin="round">
  <path d="${d}" stroke="#c9fc66" stroke-width="32" opacity=".34"/>
  <path d="${d}" stroke="${color}" stroke-width="21"/>
  <path d="${d}" stroke="#fff397" stroke-width="15"/>
  <path d="${d}" stroke="${color}" stroke-width="9"/>
 </g>`;
}
function landscape(prefix){return `<defs><linearGradient id="${prefix}sanctuary" x2="0.35" y2="1">
 <stop stop-color="#65f054" stop-opacity=".36"/><stop offset=".58" stop-color="#00b368" stop-opacity=".32"/><stop offset="1" stop-color="#00754d" stop-opacity=".58"/>
 </linearGradient><pattern id="${prefix}removed" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><path d="M0 0V12" stroke="#ad4f4a" stroke-width="5" opacity=".4"/></pattern></defs>
 <image href="./aralia.svg?v=atlas18" width="1200" height="800" pointer-events="none"/>`;}
export function reserveWorld({round:r,plan,layer='all',selected=-1,showCosts=true,illustrated=false,showData=false,borders=true,mini=false,referencePlan=null,lastChange=null,focusSurvey=false,reactions=new Map()}){
 const prefix=`aralia-${++instance}-`,background=landscape(prefix),species=roundSpecies(r),dense=r.units.length>24;
 const zones=r.units.map((u,i)=>{
  const [x,y]=polygonCenter(u.polygon),protectedUnit=plan[i]==='protect',diff=referencePlan?(protectedUnit?(referencePlan[i]?'kept':'added'):(referencePlan[i]?'removed':null)):null;
  const color=diff==='added'?'#267caa':diff==='removed'?'#b45c52':'#00664b',present=layer==='all'||u.v[Number(layer)]>0,chosen=selected===i;
  const sanctuary=protectedUnit&&!mini&&!diff;
  const fill=sanctuary?`url(#${prefix}sanctuary)`:focusSurvey&&!protectedUnit?'#e6e8df':diff==='removed'?`url(#${prefix}removed)`:protectedUnit?color:layer!=='all'&&present?SPECIES[Number(layer)].color:!present?'#e7e8d9':'transparent';
  const opacity=sanctuary?1:focusSurvey?(protectedUnit?.30:.58):diff==='removed'?1:protectedUnit?.28:layer!=='all'&&present?.2:!present?.7:0;
  const clip=`${prefix}unit-${i}`,visibleSpecies=species.filter(j=>u.v[j]>0&&(layer==='all'||String(j)===String(layer)));
  const animals=mini||showData||focusSurvey||illustrated?'':animalPositions(u,visibleSpecies).map(p=>{const size=dense?38:48;return `<g class="fauna-position" data-animal-species="${p.species}" data-habitat="${u.v[p.species]}" transform="translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})"><svg x="${-size/2}" y="${-size/2}" width="${size}" height="${size}" viewBox="0 0 64 64" overflow="visible"><g class="fauna-creature creature-${p.species}" style="--creature-delay:-${(i+p.species)*1.7}s">${animalSprite(p.species)}</g></svg></g>`;}).join('');
  const reactionAge=protectedUnit&&!focusSurvey&&!mini&&!referencePlan?reactions.get(i):undefined;
  const options={showCosts,showData,layer,purchased:protectedUnit,reactionAge};
  const readout = focusSurvey
   ? (protectedUnit ? surveyPresenceMarkup(u,r,layer) : '')
   : (mini ? '' : illustrated ? fieldMarkers(u,r,options) : zoneDataMarkup(u,r,options));
  const censusNames = species.filter(j=>u.v[j]===1).map(j=>SPECIES[j].name).join(', ');
  const details = focusSurvey
   ? (protectedUnit ? 'Presencias: '+(censusNames||'ninguna') : 'Fuera de tu red')
   : species.map(j=>`${SPECIES[j].name}: ${zoneValue(r,u.v[j])}`).join(', ');
  const changed=!mini&&lastChange?.cell===i;
  const burst=changed&&protectedUnit?protectionBurst(x,y,r.units.length>6):'';
  const money=changed?`<text class="purchase-feedback ${lastChange.action==='erase'?'refund':''}" x="${x}" y="${y-(r.units.length>6?59:86)}" text-anchor="middle">${lastChange.action==='erase'?'+':'−'}${u.cost} cr</text>`:'';
  const label=mini&&(protectedUnit||diff)?`<text class="reserve-symbol" x="${x}" y="${y+9}" text-anchor="middle" font-size="30" font-weight="750" fill="${diff==='removed'?'#934b43':color}">${diff==='added'?'+':diff==='removed'?'−':'✓'}</text>`:'';
  return `<g class="parcel-zone ${protectedUnit?'is-protect':''} ${chosen?'is-inspected':''} ${diff?'diff-'+diff:''} ${lastChange?.cell===i&&protectedUnit?'just-protect':''}" data-cell="${i}" style="--phase:-${(i*1.713+.69).toFixed(3)}s" data-diff="${diff||''}" role="button" tabindex="${mini?-1:0}" aria-pressed="${protectedUnit}" aria-label="Zona, ${protectedUnit?'seleccionada':'sin seleccionar'}, coste ${u.cost}. ${details}"><title>Coste: ${u.cost} créditos · ${details}</title><defs><clipPath id="${clip}"><path d="${polygonPath(u.polygon)}"/></clipPath></defs><path class="parcel-hit" d="${polygonPath(u.polygon)}" fill="${fill}" fill-opacity="${opacity}" stroke="${protectedUnit||diff?color:'#fffef0'}" stroke-opacity="${protectedUnit||diff?1:borders?.96:0}" stroke-width="${mini?protectedUnit||diff?4:1:protectedUnit||diff?6:3.6}" stroke-dasharray="${diff==='removed'?'8 5':'none'}"/><g class="country-unit-content" clip-path="url(#${clip})" pointer-events="none" opacity="${present?1:.25}">${protectedUnit&&!mini?reserveEdge(u.polygon,color):''}${burst}${animals}${label}${readout}${money}</g></g>`;
 }).join('');
 return `<svg class="world-map reserve-country ${mini?'mini-country':''} ${focusSurvey?'survey-country':''}" viewBox="65 15 1105 774" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Aralia, país ficticio con ${r.units.length} unidades candidatas a reserva">${background}<g class="map-parcels">${zones}</g></svg>`;
}
