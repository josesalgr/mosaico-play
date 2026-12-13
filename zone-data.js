import {SPECIES,roundSpecies} from './reserve-model.js?v=progreso14';
import {icon} from './icons.js';
import {zoneDataLayout} from './zone-data-layout.js?v=progreso14';

const coin='<circle cx="12" cy="12" r="9"/><path d="M15 8.5c-1-2-6-1.6-6 1 0 2.8 6 1.8 6 4.5 0 2.6-5 3-6 1M12 5.5v13"/>';
export function zoneDataMarkup(unit,r,{showCosts=true,showData=true,layer='all',purchased=false}={}){
 const species=roundSpecies(r),count=showData?species.length:0,index=r.units.indexOf(unit),bounds=r.uncertainty?.bounds[index],forecast=r.forecast?.[index],detailed=showData&&Boolean(bounds||forecast),entryWidth=detailed?110:50,rowHeight=detailed?30:25;
 if(!showCosts&&!showData)return '';
 const layout=zoneDataLayout(unit.polygon,count,{showCosts,maxScale:r.units.length>6?1.4:1.55,entryWidth,rowHeight,columns:detailed?1:null}),{x,y,scale,width,height,columns}=layout;
 const top=-height/2,costY=top+12,valuesTop=top+(showCosts?24:0)+12;
 const cost=showCosts?`<g class="zone-cost ${purchased?'is-purchased':''}" data-zone-cost="${unit.cost}" transform="translate(0 ${costY})"><svg class="purchase-coin" x="-28" y="-12" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">${coin}</svg><text x="3" y="8">${unit.cost}</text></g>`:'';
 const values=showData?species.map((j,k)=>{
  const left=-width/2+(columns===1&&!detailed?7:0)+(k%columns)*entryWidth,cy=valuesTop+Math.floor(k/columns)*rowHeight,zero=unit.v[j]===0,dim=layer!=='all'&&String(j)!==String(layer),delta=forecast?unit.v[j]-forecast[j]:0;
  const numbers=forecast?`<text class="zone-before" x="25" y="7">${forecast[j]}</text><text class="zone-arrow" x="41" y="7">→</text><text x="61" y="8">${unit.v[j]}</text><text class="zone-change ${delta<0?'negative':delta>0?'positive':''}" x="83" y="7">${delta>0?'+':''}${delta||'='}</text>`:`<text x="27" y="8">${unit.v[j]}</text>${bounds?`<text class="zone-range" x="49" y="7">[${bounds[j][0]}–${bounds[j][1]}]</text>`:''}`;
  return `<g class="zone-species-value ${zero?'is-zero':''} ${dim?'is-dimmed':''}" data-species="${j}" data-value="${unit.v[j]}" color="${SPECIES[j].color}" transform="translate(${left} ${cy})">${icon(SPECIES[j].key).replace('<svg ', '<svg x="0" y="-12" width="24" height="24" ')}${numbers}</g>`;
 }).join(''):'';
 return `<g class="zone-readout" data-readout-width="${width}" data-readout-height="${height}" data-readout-scale="${scale}" transform="translate(${x.toFixed(5)} ${y.toFixed(5)}) scale(${scale.toFixed(6)})" pointer-events="none" aria-hidden="true">${cost}${values}</g>`;
}
