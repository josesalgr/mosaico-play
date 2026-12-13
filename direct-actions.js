import {assessDrop} from './drop-rules.js?v=misiones7';

export function createDirectActions({dock,map,viewport,status,getContext,onApply,onMessage,icon,assess=assessDrop,labelRoot=null}){
 const tokens=Array.from(dock.querySelectorAll('[data-map-action]'));
 const labels={protect:'Proteger',restore:'Restaurar',erase:'Retirar'};
 let active=null,armed=null,hovered=null,ghost=null,preview=null,ignoreClickUntil=0,previousContext='',panFrame=null;
 function announce(text){if(status.textContent!==text)status.textContent=text;}
 function clearHighlight(){[map,labelRoot].filter(Boolean).forEach(root=>root.querySelectorAll('.drop-eligible,.drop-blocked,.drop-over,.drop-invalid').forEach(e=>e.classList.remove('drop-eligible','drop-blocked','drop-over','drop-invalid')));hovered=null;}
 function clearFloating(){ghost?.remove();preview?.remove();ghost=preview=null;}
 function highlight(action){
  clearHighlight();
  map.querySelectorAll('[data-cell]').forEach(e=>{const result=assess(getContext(),action,Number(e.dataset.cell));e.classList.add(result.allowed?'drop-eligible':'drop-blocked');});
 }
 function tokenState(){tokens.forEach(b=>b.setAttribute('aria-pressed',String(armed===b.dataset.mapAction)));dock.classList.toggle('has-armed-action',!!armed);viewport.classList.toggle('has-map-action',!!armed||!!active?.moved);}
 function cancel(message){
  const capture=active;active=null;armed=null;if(panFrame!==null)cancelAnimationFrame(panFrame);panFrame=null;clearFloating();clearHighlight();tokenState();document.body.classList.remove('dragging-action');
  if(capture?.button.hasPointerCapture?.(capture.pointerId))capture.button.releasePointerCapture(capture.pointerId);
  announce(message||getContext().instruction||'Arrastra una ficha al mapa. También puedes pulsar la ficha y después una zona.');
 }
 function arm(action){
  cancel();const button=tokens.find(b=>b.dataset.mapAction===action);
  if(!button||button.disabled){onMessage(action==='restore'?'La restauración se desbloquea en la misión 3.':getContext().view==='closed'||getContext().view==='evaluating'?getContext().instruction:'Vuelve a «Tu plan» para intervenir.');return;}
  armed=action;highlight(action);tokenState();announce(`${labels[action]} seleccionado. Pulsa una parcela o cancela con Escape.`);
 }
 function apply(action,index){const result=assess(getContext(),action,index);if(result.allowed)onApply(action,index);else onMessage(result.reason);return result.allowed;}
 function hit(x,y){const element=document.elementFromPoint(x,y)?.closest('[data-cell],[data-label-cell]');return element&&(map.contains(element)||labelRoot?.contains(element))?Number(element.dataset.cell??element.dataset.labelCell):null;}
 function mark(index,action){
  [map,labelRoot].filter(Boolean).forEach(root=>root.querySelectorAll('.drop-over,.drop-invalid').forEach(e=>e.classList.remove('drop-over','drop-invalid')));
  hovered=index;
  if(index===null)return assess(getContext(),action,null);
  const result=assess(getContext(),action,index);
  map.querySelector(`[data-cell="${index}"]`)?.classList.add(result.allowed?'drop-over':'drop-invalid');
  labelRoot?.querySelector(`[data-label-cell="${index}"]`)?.classList.add(result.allowed?'drop-over':'drop-invalid');
  return result;
 }
 function previewText(result,action){
  if(!result.allowed)return result.reason;
  const delta=result.delta>0?`+${result.delta}`:String(result.delta);
  const replace=result.replaces&&action!=='erase'?` · sustituye ${result.replaces==='restore'?'restauración':'protección'}`:'';
  return `${labels[action]} esta zona · ${result.cost} créditos${replace}. ${result.benefits?result.benefits+'. ':''}${result.remaining!==undefined?'Quedarían '+result.remaining+' créditos.':'Tu plan: '+result.totalBefore+' → '+result.totalAfter+' ('+delta+').'}`;
 }
 function updatePointer(x,y){
  if(!active?.moved)return;
  active.x=x;active.y=y;
  const result=mark(hit(x,y),active.action),text=previewText(result,active.action);
  ghost.style.left=`${x-26}px`;ghost.style.top=`${y-28}px`;ghost.classList.toggle('invalid',!result.allowed);
  const width=Math.min(265,window.innerWidth-24),left=Math.max(12,Math.min(window.innerWidth-width-12,x+32));
  preview.style.width=`${width}px`;preview.textContent=text;preview.style.left=`${left}px`;preview.style.top=`${Math.max(12,Math.min(window.innerHeight-110,y+35))}px`;
  preview.classList.toggle('invalid',!result.allowed);announce(text);
 }
 function panDuringDrag(){
  if(!active?.moved)return;
  const r=viewport.getBoundingClientRect(),x=active.x,y=active.y;
  const left=viewport.scrollLeft,top=viewport.scrollTop,page=window.scrollY;
  if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom){
   if(x<r.left+35)viewport.scrollLeft-=7;else if(x>r.right-35)viewport.scrollLeft+=7;
   if(y<r.top+28)viewport.scrollTop-=7;else if(y>r.bottom-28)viewport.scrollTop+=7;
  }
  if(viewport.scrollTop===top){if(y>window.innerHeight-55)window.scrollBy(0,7);else if(y<55)window.scrollBy(0,-7);}
  if(viewport.scrollLeft!==left||viewport.scrollTop!==top||window.scrollY!==page)updatePointer(x,y);
  panFrame=requestAnimationFrame(panDuringDrag);
 }
 function startDragging(){
  armed=null;active.moved=true;tokenState();document.body.classList.add('dragging-action');highlight(active.action);
  ghost=document.createElement('div');ghost.className=`action-ghost action-${active.action}`;ghost.setAttribute('aria-hidden','true');ghost.innerHTML=icon(active.action==='protect'?'shield':active.action==='restore'?'sprout':'erase');document.body.append(ghost);
  preview=document.createElement('div');preview.className='action-drop-preview';preview.setAttribute('aria-hidden','true');document.body.append(preview);panFrame=requestAnimationFrame(panDuringDrag);
 }
 for(const button of tokens){
  const action=button.dataset.mapAction;
  button.innerHTML=`<span class="action-token-art">${icon(action==='protect'?'shield':action==='restore'?'sprout':'erase')}</span><span class="action-token-copy"><strong>${labels[action]}</strong><small>${action==='erase'?'Quita una intervención':'Arrastra a una zona'}</small></span><span class="action-grip" aria-hidden="true">⠿</span>`;
  button.addEventListener('pointerdown',e=>{
   if(button.disabled||e.button!==0||!e.isPrimary)return;
   e.preventDefault();clearHighlight();clearFloating();active={action,button,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,moved:false};
   button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('click',()=>{if(performance.now()<ignoreClickUntil)return;if(armed===action)cancel();else arm(action);});
 }
 document.addEventListener('pointermove',e=>{
  if(!active||active.pointerId!==e.pointerId)return;
  e.preventDefault();
  if(!active.moved&&Math.hypot(e.clientX-active.startX,e.clientY-active.startY)>6)startDragging();
  updatePointer(e.clientX,e.clientY);
 },{passive:false});
 document.addEventListener('pointerup',e=>{
  if(!active||active.pointerId!==e.pointerId)return;
  const finishing=active;
  if(!finishing.moved){active=null;if(finishing.button.hasPointerCapture(e.pointerId))finishing.button.releasePointerCapture(e.pointerId);return;}
  const index=hit(e.clientX,e.clientY);ignoreClickUntil=performance.now()+400;cancel();
  if(index!==null)apply(finishing.action,index);else onMessage('Acción cancelada: suéltala dentro de una parcela.');
 });
 document.addEventListener('pointercancel',e=>{if(active?.pointerId===e.pointerId)cancel('Arrastre cancelado. Tu plan no ha cambiado.');});
 window.addEventListener('blur',()=>{if(active||armed)cancel();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(active||armed)){e.preventDefault();cancel('Acción cancelada.');}});
 for(const surface of [map,labelRoot].filter(Boolean))surface.addEventListener('pointermove',e=>{if(!armed||active)return;const result=mark(hit(e.clientX,e.clientY),armed);announce(previewText(result,armed));});
 map.addEventListener('pointerleave',()=>{if(armed&&!active){map.querySelectorAll('.drop-over,.drop-invalid').forEach(e=>e.classList.remove('drop-over','drop-invalid'));}});
 function handleMapClick(e){
  if(performance.now()<ignoreClickUntil)return true;
  if(!armed)return false;
  const zone=e.target.closest('[data-cell],[data-label-cell]');if(!zone)return false;
  const action=armed,index=Number(zone.dataset.cell??zone.dataset.labelCell);cancel();apply(action,index);return true;
 }
 function handleMapKey(e){if(!armed||!['Enter',' '].includes(e.key))return false;e.preventDefault();return handleMapClick(e);}
 function refresh(){
  const context=getContext(),signature=`${context.mission?.id??context.level}:${context.view}`;
  if(previousContext&&signature!==previousContext)cancel();previousContext=signature;
  for(const button of tokens){const action=button.dataset.mapAction;button.disabled=context.view!=='player'||(action==='restore'&&context.level===0);button.title=button.disabled?(action==='restore'&&context.level===0?'Desde la misión 3':'Vuelve a «Tu plan» para intervenir'):'Arrastra al mapa, o pulsa y elige una zona';button.querySelector('small').textContent=action==='restore'&&context.level===0?'Desde la misión 3':action==='erase'?'Quita una intervención':'Arrastra a una zona';}
  if(active?.moved){highlight(active.action);updatePointer(active.x,active.y);}else if(armed)highlight(armed);
  tokenState();if(!armed&&!active&&context.instruction)announce(context.instruction);
 }
 refresh();return {refresh,arm,cancel,handleMapClick,handleMapKey};
}
