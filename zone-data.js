import {ranges} from './roaming.js?v=rutas20';
import {portrait,gold,crest} from './field-icons.js?v=alegria21';
import {SPECIES,roundSpecies,zoneValue} from './reserve-model.js?v=atlas18';
import {zoneDataLayout} from './zone-data-layout.js?v=presencia15';

// Keep the movement of the animal independent of the reaction and of its data.
function celebrate(j,art,age,{compact=false,left=false,forecast=false}={}){
 if(age===undefined)return art;
 const name=['owl','frog','butterfly','orchid'][j];
 const delay=70+j*92-age;
 const heart=`<g transform="scale(${left?-1:1} 1)"><g class="joy-heart${forecast?' forecast-heart':''}" opacity="0" stroke-linejoin="round">
  <path d="M0 10C-3 7-12 1-12-5C-12-12-4-15 0-9C4-15 12-12 12-5C12 1 3 7 0 10Z" fill="#fa4668" stroke="#fff9dc" stroke-width="2.8"/>
  <path d="M-8-5Q-8-8-5-8" stroke="white" stroke-width="2.6" stroke-linecap="round" fill="none"/>
 </g></g>`;
 return `<g data-reaction="${name}" style="--response-delay:${delay}ms" aria-hidden="true">
  ${compact?'':'<circle class="joy-glow" r="20" fill="#ffe765" stroke="#fff9bf" stroke-width="2" opacity="0"/>'}
  <g class="response-body">${art}</g>
  ${compact?'':heart}
 </g>`;
}

export function surveyPresenceMarkup(unit, round, layer) {
 const species = roundSpecies(round).filter(j => unit.v[j] === 1);
 if(species.length)return fieldMarkers(unit,round,{showCosts:false,layer,purchased:true,survey:true});
 const {x,y,scale}=zoneDataLayout(unit.polygon,1,{columns:1,showCosts:true,maxScale:2,entryWidth:110,rowHeight:34});
 return `<g class="survey-presences" transform="translate(${x} ${y}) scale(${scale})" pointer-events="none" aria-hidden="true">${crest(0,-17,24)}<text class="survey-no-presence" y="17" text-anchor="middle">Sin presencias</text></g>`;
}

export function zoneDataMarkup(unit,r,{showCosts=true,showData=true,layer='all',purchased=false,reactionAge}={}){
 const species=roundSpecies(r),count=showData?species.length:0;
 const forecast=r.forecast?.[r.units.indexOf(unit)];
 const entryWidth=showData&&forecast?99:showData&&r.uncertainty?73:50;
 const rowHeight=26;
 if(!showCosts&&!showData)return '';
 const {x,y,scale,width,height,columns}=zoneDataLayout(unit.polygon,count,{showCosts:showCosts||showData,maxScale:r.units.length>6?1.4:1.55,entryWidth,rowHeight});
 const top=-height/2,costY=top+12,valuesTop=top+36;
 const cost=showCosts?`<g class="zone-cost ${purchased?'is-purchased':''}" data-zone-cost="${unit.cost}" transform="translate(0 ${costY})">${purchased?crest(-14,0,24):`<svg class="purchase-coin" x="-28" y="-12" width="24" height="24" viewBox="0 0 32 32">${gold}</svg>`}<text x="3" y="8">${unit.cost}</text></g>`:(purchased?crest(0,costY,24):'');
 const values=showData?species.map((j,k)=>{
  const left=-width/2+(columns===1&&entryWidth===50?7:0)+(k%columns)*entryWidth;
  const cy=valuesTop+Math.floor(k/columns)*rowHeight,zero=unit.v[j]===0,dim=layer!=='all'&&String(j)!==String(layer);
  const numbers=forecast
   ? `<text class="zone-before" x="25" y="7">${forecast[j]}%</text><text class="zone-arrow" x="65" y="7">→</text><text class="zone-outcome ${zero?'absent':'present'}" x="84" y="8">${unit.v[j]}</text>`
   : `<text class="${r.uncertainty?'zone-probability':''}" x="27" y="8">${zoneValue(r,unit.v[j])}</text>`;
  return `<g class="zone-species-value ${zero?'is-zero':''} ${dim?'is-dimmed':''}" data-species="${j}" data-value="${unit.v[j]}" color="${SPECIES[j].color}" transform="translate(${left} ${cy})">${celebrate(j,portrait(j,'x="0" y="-12" width="24" height="24"'),zero||dim?undefined:reactionAge,{compact:true})}${numbers}</g>`;
 }).join(''):'';
 return `<g class="zone-readout" data-readout-width="${width}" data-readout-height="${height}" data-readout-scale="${scale}" transform="translate(${x.toFixed(5)} ${y.toFixed(5)}) scale(${scale.toFixed(6)})" pointer-events="none" aria-hidden="true">${cost}${values}</g>`;
}

// On the illustrated map each portrait is one presence. Zero values have no
// marker. The optional numeric view above shows all coefficients explicitly.
export function fieldMarkers(unit,r,{showCosts=true,showData=true,layer='all',purchased=false,survey=false,reactionAge}={}){
 const present=roundSpecies(r).filter(j=>unit.v[j]>0);
 if(!present.length)return showCosts?zoneDataMarkup(unit,r,{showData:false,purchased}):'';
 const forecasts=r.uncertainty&&showData;
 const entryWidth=forecasts?56:49;
 const columns=present.length===4?2:present.length;
 const rowHeight=forecasts?65:48;
 // Use identical bounds before and after purchase so the species never jump.
 const badgeSpace=showCosts?49:38;
 const rows=Math.ceil(present.length/columns);
 const layout=zoneDataLayout(unit.polygon,present.length,{
  showCosts:false,columns,entryWidth:Math.max(entryWidth,106/columns),
  rowHeight:rowHeight+badgeSpace/rows,maxScale:r.units.length===6?1.86:1.32,padding:10,
 });
 const {x,y,scale}=layout;
 const {badgeY,tracks}=ranges(unit.polygon,layout,present,forecasts,showCosts);
 const token=showCosts?`<g class="price-tag ${purchased?'bought':''}" data-zone-cost="${unit.cost}" transform="translate(${purchased?-12:0} ${badgeY})">
  <path d="M-21-17H21a17 17 0 0 1 0 34H-21a17 17 0 0 1 0-34Z"/>
  <svg class="purchase-coin" x="-35" y="-15" width="30" height="30" viewBox="0 0 32 32">${gold}</svg>
  <text x="${purchased?7:10}" y="10" text-anchor="middle">${unit.cost}</text>
  ${purchased?crest(42,0,46):''}
 </g>`:(purchased?crest(0,badgeY,34):'');
 const owlWings='<g class="flight-wings" opacity="0" fill="#aa5a33" stroke="#512f2a" stroke-width="1.7" stroke-linejoin="round"><path d="M-9 5Q-11-8-26-10Q-26-4-22-2L-25-3Q-24 4-20 5L-22 6Q-18 10-9 9Z"/><path d="M9 5Q11-8 26-10Q26-4 22-2L25-3Q24 4 20 5L22 6Q18 10 9 9Z"/></g>';
 const frogFeet='<path d="M-5 8Q-21-1-16 12L-20 17L-15 16L-13 19L-5 13 M5 8Q21-1 16 12L20 17L15 16L13 19L5 13" fill="#8ad848" stroke="#1b5137" stroke-width="1.6" stroke-linejoin="round"/>';
 const chances=[];
 const markers=tracks.map(route=>{
  const {j,home:[cx,cy],size}=route;
  const faded=layer!=='all'&&String(j)!==String(layer);
  const marker=survey?`class="survey-presence" data-survey-species="${j}"`:`class="habitat-marker" data-species="${j}" data-value="${unit.v[j]}"`;
  const moving=route.loop.length>0;
  const travel=moving?`data-flight='${JSON.stringify(route,(_,v)=>typeof v==='number'?Math.round(v*100)/100:v)}'`:'';
  const shadow=j===1? `<g class="footprint" transform="translate(${cx} ${cy+16})" opacity=".26"><ellipse rx="15" ry="3.5" fill="#143925"/></g>`:'';
  const age=faded||survey?undefined:reactionAge;
  const wings=j===0&&age!==undefined?owlWings.replace('flight-wings','joy-wings'):'';
  const face=portrait(j,`width="${size}" height="${size}" x="${-size/2}" y="${-size/2}"`);
  const body=celebrate(j,wings+(j===1?frogFeet:'')+face,age,{left:cx<0,forecast:forecasts});
  if(forecasts)chances.push(`<text class="chance" text-anchor="middle" x="${cx}" y="${cy+38}" opacity="${faded?.2:1}">${zoneValue(r,unit.v[j])}</text>`);
  return `<g ${marker} opacity="${faded?.2:1}">
   <g ${travel}>${shadow}<g class="traveller" transform="translate(${cx} ${cy})">
    ${j===0?owlWings:''}${body}
   </g></g>
  </g>`;
 }).join('');
 return `<g class="${survey?'survey-presences':'field-markers'}" transform="translate(${x} ${y}) scale(${scale})" aria-hidden="true">${markers}${chances.join('')}${token}</g>`;
}
