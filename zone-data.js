import {SPECIES,roundSpecies} from './reserve-model.js';
import {polygonCenter} from './reserve-world.js?v=datos9';
import {icon} from './icons.js';
import {zoneDataLayout} from './zone-data-layout.js';

export const coinIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15 8.5c-1-2-6-1.6-6 1 0 2.8 6 1.8 6 4.5 0 2.6-5 3-6 1M12 5.5v13"/></svg>';
export function zoneDataCard(unit,r,{showCosts=true,large=false}={}){
 return `<span class="zone-data-head"><strong>${unit.id}</strong>${showCosts?`<span class="zone-cost" data-zone-cost="${unit.cost}" title="Coste de proteger: ${unit.cost} créditos">${coinIcon}<b>${unit.cost}</b><small>cr</small></span>`:''}</span><span class="zone-data-values" style="--zone-columns:${large?1:2}">${roundSpecies(r).map(j=>`<span class="zone-species-value ${unit.v[j]===0?'is-zero':''}" data-species="${j}" data-value="${unit.v[j]}" style="--value-color:${SPECIES[j].color}" title="${SPECIES[j].name}: ${unit.v[j]} unidades de hábitat">${icon(SPECIES[j].key)}${large?`<span>${SPECIES[j].name}</span>`:''}<b>${unit.v[j]}</b></span>`).join('')}</span>`;
}
export function createZoneData({surface,viewport,map,root,focus,getContext}){
 let frame=null,hovered=null,lastAnchor=null,previousRound=null,pinned=null;
 function hideFocus(){focus.hidden=true;hovered=null;pinned=null;}
 function showFocus(index,anchor){
  const {round:r,enabled,showCosts}=getContext();if(!enabled||document.body.classList.contains('dragging-action')){hideFocus();return;}
  const unit=r.units[index];if(!unit)return;hovered=index;lastAnchor=anchor;
  focus.innerHTML=zoneDataCard(unit,r,{showCosts,large:true});focus.hidden=false;
  const rect=surface.getBoundingClientRect(),short=rect.height<190,columns=short?2:1,width=Math.min(short?310:210,rect.width-16),height=Math.ceil(roundSpecies(r).length/columns)*30+47;
  focus.querySelector('.zone-data-values').style.setProperty('--zone-columns',columns);
  const x=anchor?.x??rect.width/2,y=anchor?.y??rect.height/2;
  let left=x+72;if(left+width>rect.width-8)left=x-width-72;
  focus.style.width=`${width}px`;focus.style.left=`${Math.max(8,Math.min(rect.width-width-8,left))}px`;
  focus.style.top=`${Math.max(8,Math.min(rect.height-height-8,y-height/2))}px`;
 }
 function render(){
  frame=null;const {round:r,enabled,showCosts,plan,selected,referencePlan}=getContext();root.hidden=!enabled;surface.classList.toggle('has-zone-data',enabled);
  if(previousRound!==r.id){hideFocus();previousRound=r.id;}
  if(pinned!==null&&pinned!==selected){if(Number.isInteger(selected)&&selected>=0)pinned=selected;else hideFocus();}
  if(!enabled){root.innerHTML='';hideFocus();return;}
  const boundary=surface.getBoundingClientRect(),mapRect=map.getBoundingClientRect(),w=surface.clientWidth,h=surface.clientHeight,scale=mapRect.width/1200;
  const anchors=r.units.flatMap((unit,index)=>{const [cx,cy]=polygonCenter(unit.polygon),x=mapRect.left-boundary.left+cx*scale,y=mapRect.top-boundary.top+cy*scale;return x>=0&&x<=w&&y>=0&&y<=h?[{index,x,y}]:[];});
  const layout=zoneDataLayout(anchors,w,h,roundSpecies(r).length);
  const lines=layout.cards.map(c=>`<path data-label-for="${c.index}" d="M${c.anchorX.toFixed(2)} ${c.anchorY.toFixed(2)}L${(c.x+layout.width/2).toFixed(2)} ${(c.y+layout.height/2).toFixed(2)}"/><circle cx="${c.anchorX.toFixed(2)}" cy="${c.anchorY.toFixed(2)}" r="2" fill="#658474"/>`).join('');
  root.innerHTML=`<svg class="zone-data-leaders" width="${w}" height="${h}" aria-hidden="true">${lines}</svg>`+layout.cards.map(c=>{
   const unit=r.units[c.index],chosen=plan[c.index]==='protect',diff=referencePlan?(chosen?(referencePlan[c.index]?'kept':'added'):(referencePlan[c.index]?'removed':null)):null;
   return `<button type="button" class="zone-data-card ${chosen?'is-protected':''} ${selected===c.index?'is-inspected':''} ${diff?'diff-'+diff:''}" data-label-cell="${c.index}" style="left:${c.x.toFixed(2)}px;top:${c.y.toFixed(2)}px;width:${layout.width.toFixed(2)}px;height:${layout.height.toFixed(2)}px;--data-scale:${layout.scale}" aria-label="${unit.id}. Coste ${unit.cost} créditos. ${roundSpecies(r).map(j=>`${SPECIES[j].name}: ${unit.v[j]}`).join(', ')}. ${chosen?'Seleccionada':'Sin seleccionar'}" aria-pressed="${chosen}">${zoneDataCard(unit,r,{showCosts})}</button>`;
  }).join('');
  if(pinned!==null&&r.units[pinned])showSelected(pinned);
  else if(hovered!==null&&r.units[hovered])showFocus(hovered,lastAnchor);else hideFocus();
 }
 function requestRender(){if(frame!==null)cancelAnimationFrame(frame);frame=requestAnimationFrame(render);}
 function highlight(index){map.querySelectorAll('.data-card-hover').forEach(e=>e.classList.remove('data-card-hover'));root.querySelectorAll('.is-active').forEach(e=>e.classList.remove('is-active'));if(index!==null){map.querySelector(`[data-cell="${index}"]`)?.classList.add('data-card-hover');root.querySelector(`[data-label-for="${index}"]`)?.classList.add('is-active');}}
 function showCard(card){const rect=card.getBoundingClientRect(),s=surface.getBoundingClientRect(),index=Number(card.dataset.labelCell);highlight(index);showFocus(index,{x:rect.left-s.left+rect.width/2,y:rect.top-s.top+rect.height/2});}
 root.addEventListener('pointerover',e=>{const card=e.target.closest('[data-label-cell]');if(card&&pinned===null&&e.pointerType!=='touch')showCard(card);});
 root.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||!(e.movementX||e.movementY))return;pinned=null;const card=e.target.closest('[data-label-cell]');if(card)showCard(card);});
 root.addEventListener('pointerout',e=>{if(pinned!==null||e.relatedTarget?.closest?.('[data-label-cell]')===e.target.closest('[data-label-cell]'))return;hideFocus();highlight(null);});
 root.addEventListener('focusin',e=>{const card=e.target.closest('[data-label-cell]');if(card){const rect=card.getBoundingClientRect(),s=surface.getBoundingClientRect();showFocus(Number(card.dataset.labelCell),{x:rect.left-s.left+rect.width/2,y:rect.top-s.top+rect.height/2});}});
 root.addEventListener('focusout',()=>{if(pinned===null)hideFocus();});root.addEventListener('pointerdown',hideFocus);
 viewport.addEventListener('scroll',()=>{hideFocus();requestRender();},{passive:true});
 function showSelected(index){const card=root.querySelector(`[data-label-cell="${index}"]`);if(!card)return;pinned=index;showCard(card);}
 return {render:requestRender,hideFocus,showSelected};
}
