import {SPECIES,roundSpecies,zoneValue} from './reserve-model.js?v=presencia15';
import {icon} from './icons.js';
import {zoneDataLayout} from './zone-data-layout.js?v=presencia15';

const coin='<circle cx="12" cy="12" r="9"/><path d="M15 8.5c-1-2-6-1.6-6 1 0 2.8 6 1.8 6 4.5 0 2.6-5 3-6 1M12 5.5v13"/>';
export function surveyPresenceMarkup(unit, round, layer) {
 const species = roundSpecies(round).filter(j => unit.v[j] === 1);
 const columns = species.length > 1 ? 2 : 1;
 const {x, y, scale, width, height} = zoneDataLayout(unit.polygon, Math.max(species.length, 1), {
  columns, showCosts: false, maxScale: 1.85, entryWidth: species.length ? 39 : 100, rowHeight: 34,
 });
 const markers = species.map((j, i) => {
  const left = -width / 2 + (columns === 1 ? 10 : 0) + (i % columns) * 39;
  const top = -height / 2 + Math.floor(i / columns) * 34;
  const dimmed = layer !== 'all' && String(j) !== String(layer);
  const glyph = icon(SPECIES[j].key).replace('<svg ', '<svg x="4" y="3" width="25" height="25" ');
  return `<g class="survey-presence ${dimmed ? 'survey-presence-muted' : ''}" data-survey-species="${j}" transform="translate(${left} ${top})" style="color:${SPECIES[j].color}"><rect width="34" height="31" rx="8"/>${glyph}</g>`;
 }).join('');
 return `<g class="survey-presences" transform="translate(${x} ${y}) scale(${scale})" pointer-events="none" aria-hidden="true">${markers || '<text class="survey-no-presence" y="5" text-anchor="middle">Sin presencias</text>'}</g>`;
}

export function zoneDataMarkup(unit,r,{showCosts=true,showData=true,layer='all',purchased=false}={}){
 const species=roundSpecies(r),count=showData?species.length:0;
 const forecast=r.forecast?.[r.units.indexOf(unit)];
 const entryWidth=showData&&forecast?99:showData&&r.uncertainty?73:50;
 const rowHeight=26;
 if(!showCosts&&!showData)return '';
 const {x,y,scale,width,height,columns}=zoneDataLayout(unit.polygon,count,{showCosts,maxScale:r.units.length>6?1.4:1.55,entryWidth,rowHeight});
 const top=-height/2,costY=top+12,valuesTop=top+(showCosts?24:0)+12;
 const cost=showCosts?`<g class="zone-cost ${purchased?'is-purchased':''}" data-zone-cost="${unit.cost}" transform="translate(0 ${costY})"><svg class="purchase-coin" x="-28" y="-12" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">${coin}</svg><text x="3" y="8">${unit.cost}</text></g>`:'';
 const values=showData?species.map((j,k)=>{
  const left=-width/2+(columns===1&&entryWidth===50?7:0)+(k%columns)*entryWidth;
  const cy=valuesTop+Math.floor(k/columns)*rowHeight,zero=unit.v[j]===0,dim=layer!=='all'&&String(j)!==String(layer);
  const numbers=forecast
   ? `<text class="zone-before" x="25" y="7">${forecast[j]}%</text><text class="zone-arrow" x="65" y="7">→</text><text class="zone-outcome ${zero?'absent':'present'}" x="84" y="8">${unit.v[j]}</text>`
   : `<text class="${r.uncertainty?'zone-probability':''}" x="27" y="8">${zoneValue(r,unit.v[j])}</text>`;
  return `<g class="zone-species-value ${zero?'is-zero':''} ${dim?'is-dimmed':''}" data-species="${j}" data-value="${unit.v[j]}" color="${SPECIES[j].color}" transform="translate(${left} ${cy})">${icon(SPECIES[j].key).replace('<svg ', '<svg x="0" y="-12" width="24" height="24" ')}${numbers}</g>`;
 }).join(''):'';
 return `<g class="zone-readout" data-readout-width="${width}" data-readout-height="${height}" data-readout-scale="${scale}" transform="translate(${x.toFixed(5)} ${y.toFixed(5)}) scale(${scale.toFixed(6)})" pointer-events="none" aria-hidden="true">${cost}${values}</g>`;
}
