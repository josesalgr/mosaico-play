import {portrait,gold} from './field-icons.js';
import {SPECIES,roundSpecies,zoneValue} from './reserve-model.js?v=atlas18';
import {zoneDataLayout} from './zone-data-layout.js?v=presencia15';

export function surveyPresenceMarkup(unit, round, layer) {
 const species = roundSpecies(round).filter(j => unit.v[j] === 1);
 const columns = species.length > 1 ? 2 : 1;
 const {x, y, scale, width, height} = zoneDataLayout(unit.polygon, Math.max(species.length, 1), {
  columns, showCosts: false, maxScale: 2.15, entryWidth: species.length ? 39 : 100, rowHeight: 34,
 });
 const markers = species.map((j, i) => {
  const left = -width / 2 + (columns === 1 ? 10 : 0) + (i % columns) * 39;
  const top = -height / 2 + Math.floor(i / columns) * 34;
  const dimmed = layer !== 'all' && String(j) !== String(layer);
  const glyph = portrait(j, 'x="0" y="-2" width="34" height="34"');
  return `<g class="survey-presence ${dimmed ? 'survey-presence-muted' : ''}" data-survey-species="${j}" transform="translate(${left} ${top})" style="color:${SPECIES[j].color}">${glyph}</g>`;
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
 const cost=showCosts?`<g class="zone-cost ${purchased?'is-purchased':''}" data-zone-cost="${unit.cost}" transform="translate(0 ${costY})"><svg class="purchase-coin" x="-28" y="-12" width="24" height="24" viewBox="0 0 32 32">${gold}</svg><text x="3" y="8">${unit.cost}</text></g>`:'';
 const values=showData?species.map((j,k)=>{
  const left=-width/2+(columns===1&&entryWidth===50?7:0)+(k%columns)*entryWidth;
  const cy=valuesTop+Math.floor(k/columns)*rowHeight,zero=unit.v[j]===0,dim=layer!=='all'&&String(j)!==String(layer);
  const numbers=forecast
   ? `<text class="zone-before" x="25" y="7">${forecast[j]}%</text><text class="zone-arrow" x="65" y="7">→</text><text class="zone-outcome ${zero?'absent':'present'}" x="84" y="8">${unit.v[j]}</text>`
   : `<text class="${r.uncertainty?'zone-probability':''}" x="27" y="8">${zoneValue(r,unit.v[j])}</text>`;
  return `<g class="zone-species-value ${zero?'is-zero':''} ${dim?'is-dimmed':''}" data-species="${j}" data-value="${unit.v[j]}" color="${SPECIES[j].color}" transform="translate(${left} ${cy})">${portrait(j,'x="0" y="-12" width="24" height="24"')}${numbers}</g>`;
 }).join(''):'';
 return `<g class="zone-readout" data-readout-width="${width}" data-readout-height="${height}" data-readout-scale="${scale}" transform="translate(${x.toFixed(5)} ${y.toFixed(5)}) scale(${scale.toFixed(6)})" pointer-events="none" aria-hidden="true">${cost}${values}</g>`;
}

// On the illustrated map each portrait is one presence. Zero values have no
// marker. The optional numeric view above shows all coefficients explicitly.
export function fieldMarkers(unit,r,{showCosts=true,showData=true,layer='all',purchased=false}={}){
 const present=roundSpecies(r).filter(j=>unit.v[j]>0);
 if(!present.length)return showCosts?zoneDataMarkup(unit,r,{showData:false,purchased}):'';
 const forecasts=r.uncertainty&&showData;
 const entryWidth=forecasts?56:49;
 const columns=present.length===4?2:present.length;
 const rowHeight=forecasts?65:48;
 // Reserve an extra 17 units for the taller coin and space below it.
 const rows=Math.ceil(present.length/columns);
 const layout=zoneDataLayout(unit.polygon,present.length,{
  showCosts,columns,entryWidth:Math.max(entryWidth,88/columns),
  rowHeight:rowHeight+(showCosts?17/rows:0),maxScale:r.units.length===6?1.86:1.32,padding:10,
 });
 const {x,y,height,scale}=layout;
 const token=showCosts?`<g class="price-tag ${purchased?'bought':''}" data-zone-cost="${unit.cost}" transform="translate(0 ${-height/2+17})">
  <path d="M-21-17H21a17 17 0 0 1 0 34H-21a17 17 0 0 1 0-34Z"/>
  <svg class="purchase-coin" x="-35" y="-15" width="30" height="30" viewBox="0 0 32 32">${gold}</svg>
  <text x="10" y="10" text-anchor="middle">${unit.cost}</text>
  ${purchased?'<circle cx="31" cy="-12" r="13" fill="#006749" stroke="white" stroke-width="2.5"/><path d="m25-12 4 4 8-9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>':''}
 </g>`:'';
 const markers=present.map((j,i)=>{
  const left=(i%columns-(columns-1)/2)*entryWidth;
  const top=-height/2+(showCosts?41:0)+Math.floor(i/columns)*rowHeight;
  const faded=layer!=='all'&&String(j)!==String(layer);
  return `<g class="habitat-marker" data-species="${j}" data-value="${unit.v[j]}" transform="translate(${left} ${top})" opacity="${faded?.2:1}">
   ${portrait(j,'width="46" height="46" x="-23" y="0"')}
   ${forecasts?`<text class="chance" text-anchor="middle" y="61">${zoneValue(r,unit.v[j])}</text>`:''}
  </g>`;
 }).join('');
 return `<g class="field-markers" transform="translate(${x} ${y}) scale(${scale})" aria-hidden="true">${token}${markers}</g>`;
}
