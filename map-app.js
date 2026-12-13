import {createDirectActions} from './direct-actions.js?v=arrastra4';
import {CELLS,SPECIES,TARGETS,LEVELS,options,evaluate,buildMIP,solveExact} from './model.js';

import {worldMap,habitatFor} from './landscape.js?v=vida3';

const $=s=>document.querySelector(s);
const paths={
 shield:'<path d="M12 3 4 6v6c0 4 4 7 8 9 4-2 8-5 8-9V6Z"/><path d="m8 12 3 3 5-6"/>',
 sprout:'<path d="M12 21V10M12 15C5 15 3 11 3 6c6 0 9 3 9 9ZM12 11c0-6 3-9 9-9 0 6-3 9-9 9ZM6 21h12"/>',
 erase:'<path d="m4 14 9-10a2 2 0 0 1 3 0l5 5a2 2 0 0 1 0 3l-9 9H8l-4-4a2 2 0 0 1 0-3Zm5-5 9 9M12 21h10"/>',
 leaf:'<path d="M5 20C2 8 10 3 21 3c0 13-7 19-16 17ZM4 21l11-11M8 16v-5m0 5h5"/>',
 compare:'<path d="M4 20V10m5 10V4m6 16v-7m5 7V7"/>',
 bird:'<path d="M6 9 5 4l6 3h2l6-3-1 5c2 6 0 12-6 12S4 15 6 9Z"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="12" r="2"/><path d="m11 16 1 2 1-2"/>',
 frog:'<circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><path d="M4 12c0-5 16-5 16 0 0 4-3 6-8 6s-8-2-8-6ZM5 16l-3 5 6-1m11-4 3 5-6-1M8 13q4 4 8 0"/><path d="M7 7h.01M17 7h.01"/>',
 butterfly:'<path d="M12 9C5 0 0 6 5 13c-5 6 3 11 7 3 4 8 12 3 7-3 5-7 0-13-7-4Zm0 0v10m0-10-3-6m3 6 3-6"/>',
 flower:'<path d="M12 14c-8 8-12-3-5-5-5-7 5-12 5-4 0-8 10-3 5 4 7 2 3 13-5 5Zm0 1v7m0-2c-4 0-6-2-6-4 4 0 6 2 6 4Z"/><circle cx="12" cy="10" r="2"/>'
};
function icon(name,cls=''){return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||paths.leaf}</svg>`;}
function bits(v,all=false){return v.map((n,j)=>n||all?`<span class="species-bit ${n?'':'is-zero'}" style="color:${SPECIES[j].color}" title="${SPECIES[j].name}: ${n} unidades">${icon(SPECIES[j].key)}${n}</span>`:'').join('');}
function storageGet(){try{return JSON.parse(localStorage.getItem('mosaico-v1')||'null');}catch{return null;}}
const stored=storageGet();
function safePlan(p,level){return CELLS.map((c,i)=>options(c,level).some(o=>o.action===p?.[i])?p[i]:null);}
let state={level:stored?.level===1?1:0,plans:[safePlan(stored?.plans?.[0],0),safePlan(stored?.plans?.[1],1)],best:[null,null],revealed:[false,false]};
// Recompute bests from valid saved plans; no persisted score can alter evaluation.
let bestPlans=[0,1].map(l=>safePlan(stored?.bestPlans?.[l],l));
state.best=bestPlans.map((p,l)=>evaluate(p,l).feasible?evaluate(p,l).cost:null);
state.plans.forEach((p,l)=>{const e=evaluate(p,l);if(e.feasible&&(state.best[l]===null||e.cost<state.best[l])){state.best[l]=e.cost;bestPlans[l]=[...p];}});
let tool='inspect',view='player',inspected=-1,history=[[],[]],reference=[null,null],toastTimer;
let layer='all',potential=false,showCosts=false,showBorders=true,zoom=1,mapFit=false,dragged=false;
let showData=false,lastChange=null,effectTimer;
let directActions=null;
let glpkPromise=null;
function engine(){return glpkPromise??=(async()=>{const {default:GLPK}=await import('./vendor/index.js');return GLPK();})();}
// Warm up the worker in the background without revealing the solution.
engine().catch(()=>{});
function save(){try{localStorage.setItem('mosaico-v1',JSON.stringify({level:state.level,plans:state.plans,bestPlans:bestPlans}));}catch{}}
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3500);}
function openModal(eyebrow,body){$('#modal-eyebrow').textContent=eyebrow;$('#modal-body').innerHTML=body;if(!$('#modal').open)$('#modal').showModal();}
function closeModal(){$('#modal').close();}
$('#close-modal').addEventListener('click',closeModal);
$('#modal').addEventListener('click',e=>{if(e.target===$('#modal')){const r=$('#modal').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();}});

function visiblePlan(){return view==='optimal'&&reference[state.level]?reference[state.level].plan:state.plans[state.level];}
function displayedValues(cell,i){return habitatFor(cell,visiblePlan()[i],potential,state.level);}
function renderLayers(){
 $('#species-layers').innerHTML=`<button class="layer-button" data-layer="all" aria-pressed="${layer==='all'}">${icon('leaf')} Todas</button>`+SPECIES.map((s,j)=>`<button class="layer-button" style="--layer-color:${s.color}" data-layer="${j}" aria-pressed="${String(layer)===String(j)}">${icon(s.key)} ${s.name}</button>`).join('');
 const count=layer==='all'?16:CELLS.filter((c,i)=>displayedValues(c,i)[Number(layer)]>0).length;
 $('#layer-description').innerHTML=layer==='all'?(showData?'<strong>Datos de hábitat:</strong> los símbolos numerados muestran las unidades que usa el modelo.':'<strong>Un valle con vida:</strong> búhos entre los árboles, ranas junto al agua y mariposas y orquídeas en los claros. Los animales ilustran presencia, no abundancia.'):`<strong>${SPECIES[Number(layer)].name}</strong> · ${SPECIES[Number(layer)].habitat} · hábitat en <strong>${count} parcelas</strong>. Las zonas sin presencia quedan atenuadas.`;
 if(potential&&state.level===1)$('#layer-description').innerHTML+=' <span class="layer-chip">Potencial de restauración · no modifica tu plan</span>';
}
function renderMap(){
 $('#map').innerHTML=worldMap({plan:visiblePlan(),level:state.level,layer,selected:inspected,potential,costs:showCosts,borders:showBorders,paths,showData,lastChange:lastChange?.level===state.level?lastChange:null});
 $('#map').style.width=`${zoom*100}%`;
 $('#map').classList.toggle('is-fit',mapFit);$('#map-viewport').classList.toggle('is-fit',mapFit);
 $('#zoom-out').disabled=zoom<=.8;
 $('#zoom-in').disabled=zoom>=1.8;directActions?.refresh();
}
function renderTrackers(){
 $('#cost-label').textContent=view==='optimal'?'Coste del óptimo':'Coste de tu plan';
 const e=evaluate(visiblePlan(),state.level);
 $('#species-trackers').innerHTML=SPECIES.map((s,j)=>`<button class="species-row" data-layer="${j}" aria-pressed="${String(layer)===String(j)}" aria-label="Ver distribución de ${s.name}. Hábitat asegurado: ${e.totals[j]} de 6" style="--species-color:${s.color};--species-bg:${s.color}14"><span class="species-avatar">${icon(s.key)}</span><span><span class="species-meta"><strong>${s.name}</strong><span class="${e.totals[j]>=TARGETS[j]?'met':''}">${e.totals[j]} / ${TARGETS[j]} ${e.totals[j]>=TARGETS[j]?'✓':''}</span></span><span class="progress" role="progressbar" aria-label="Hábitat de ${s.name}" aria-valuemin="0" aria-valuemax="6" aria-valuenow="${Math.min(6,e.totals[j])}" aria-valuetext="${e.totals[j]} de 6 unidades"><i style="width:${Math.min(100,e.totals[j]/TARGETS[j]*100)}%"></i></span></span></button>`).join('');
 $('#cost').innerHTML=`${e.cost} <small>créditos</small>`;$('#met-count').textContent=`${e.met} / 4`;$('#parcel-count').textContent=`${e.count} ${e.count===1?'parcela':'parcelas'}`;
 const own=evaluate(state.plans[state.level],state.level);$('#compare').disabled=!own.feasible;
 $('#compare-hint').textContent=view==='optimal'?'Estás explorando el óptimo. Vuelve a «Tu plan» para actuar.':own.feasible?'¡Las cuatro tienen hábitat! Compara tu combinación.':`Te ${own.met===3?'falta':'faltan'} ${4-own.met} ${own.met===3?'meta':'metas'} de hábitat.`;
 $('#best').hidden=state.best[state.level]===null;$('#best').textContent=`Tu mejor plan: ${state.best[state.level]} créditos`;
}
function valueCards(v){return `<div class="habitat-values">${SPECIES.map((s,j)=>`<span class="habitat-value" style="--species-color:${s.color};--species-bg:${s.color}12">${icon(s.key)}<strong>${v[j]}</strong><small>${s.name}</small></span>`).join('')}</div>`;}
function inspect(i){
 if(i<0){$('#inspect-id').textContent='EXPLORA';$('#inspector-title').textContent='Conoce el valle';$('#inspect-content').innerHTML=`<div class="inspect-empty"><p>Arrastra las fichas que están sobre el mapa para proteger o restaurar una zona. Pulsa una parcela si quieres consultar primero su hábitat.</p><div class="mini-instruction">${icon('leaf')} Explorar el mapa no cambia tu plan.</div><div class="mini-instruction">${icon('shield')} Tú decides qué lugares proteger.</div></div>`;return;}
 const c=CELLS[i],a=visiblePlan()[i],type={forest:'Bosque y arbolado',wetland:'Río y humedales',meadow:'Pradera abierta',steppe:'Estepa',degraded:'Hábitat degradado'}[c.type];
 $('#inspect-id').textContent=c.id;$('#inspector-title').textContent=c.name;
 const current=a==='restore'?c.restore.v:c.v;
 $('#inspect-content').innerHTML=`<div class="inspect-type">${type} ${a?`· <span class="selection-chip">${a==='restore'?'Restaurada':'Protegida'}</span>`:''}</div>${valueCards(current)}${c.restore&&state.level===1&&a!=='restore'?`<div class="potential-values"><span>Si restauras esta parcela</span><div class="amounts">${bits(c.restore.v,true)}</div></div>`:''}<div class="action-choice">${view==='optimal'?'<p class="action-hint">Esta es la referencia óptima. Selecciona «Tu plan» sobre el mapa para seguir decidiendo.</p>':`<button class="parcel-action ${a==='protect'?'is-chosen':''}" data-action="protect" ${a==='protect'?'disabled':''}><span>${icon('shield')} ${a==='protect'?'Ya protegida':'Proteger'}</span><strong>${c.cost} créditos</strong></button>${state.level===1&&c.restore?`<button class="parcel-action restore-choice ${a==='restore'?'is-chosen':''}" data-action="restore" ${a==='restore'?'disabled':''}><span>${icon('sprout')} ${a==='restore'?'Ya restaurada':'Restaurar'}</span><strong>${c.restore.cost} créditos</strong></button>`:''}${a?'<button class="remove-action" data-action="erase">Quitar la intervención</button>':''}`}</div><p class="inspect-caption">${c.restore?(state.level===0?'La restauración de esta zona se desbloquea en el reto 2.': 'Restaurar incluye asegurar la parcela. Se paga solo la acción elegida, sin sumar protección.'): 'Proteger asegura el hábitat indicado para las cuatro especies.'} Los valores son unidades de hábitat, no individuos.</p>`;
}
function render(){
 const level=LEVELS[state.level];$('#level-title').textContent=level.name;$('#level-description').textContent=level.description;
 $('#show-costs').checked=showCosts;$('#show-data').checked=showData;
 [0,1].forEach(l=>$('#level-'+l).setAttribute('aria-pressed',String(l===state.level)));
 $('#potential-label').hidden=state.level===0;$('#show-potential').checked=potential;
 $('#views').hidden=!reference[state.level];$('#view-player').setAttribute('aria-pressed',String(view==='player'));$('#view-optimal').setAttribute('aria-pressed',String(view==='optimal'));
 $('#map-title').textContent=view==='optimal'?'Una solución óptima en el mismo valle':'Explora el Valle del Río Claro';
 $('#undo').disabled=!history[state.level].length||view==='optimal';$('#reset').disabled=!state.plans[state.level].some(Boolean)||view==='optimal';
 $('#map-guidance').textContent=view==='optimal'?'Compara dónde interviene el óptimo. Tu plan se conserva al volver a «Tu plan».':inspected<0?'Arrastra Proteger o Restaurar sobre una zona del mapa.':`${CELLS[inspected].id} seleccionada. Puedes arrastrar una ficha sobre ella para intervenir.`;
 $('#field-note').textContent=state.level===0?'Busca combinaciones de lugares que se complementen. Proteger solo bosque deja fuera a las especies del río y los espacios abiertos.':'Activa «Potencial al restaurar» para explorar cómo podrían cambiar las distribuciones. Esa vista no añade acciones a tu plan.';
 renderLayers();renderMap();renderTrackers();inspect(inspected);save();
}
function selectParcel(i){
 if(!Number.isInteger(i)||i<0||i>=CELLS.length)return;
 inspected=i;render();$('#map').querySelector(`[data-cell="${i}"]`)?.focus({preventScroll:true});
}
function applyAction(action){
 if(inspected<0){toast('Primero pulsa una zona del mapa para explorarla.');return;}
 if(view==='optimal'){toast('Vuelve a «Tu plan» para elegir tus acciones.');return;}
 const c=CELLS[inspected],p=state.plans[state.level];
 if(action!=='erase'&&!options(c,state.level).some(o=>o.action===action)){toast(state.level===0?'La restauración se desbloquea en el reto 2.':'Esta parcela no necesita restauración.');return;}
 const next=action==='erase'?null:action;if(p[inspected]===next)return;
 const before=evaluate(p,state.level);history[state.level].push([...p]);p[inspected]=next;const after=evaluate(p,state.level);lastChange={cell:inspected,action:next,level:state.level};render();clearTimeout(effectTimer);effectTimer=setTimeout(()=>{lastChange=null;renderMap();},2200);
 const completed=SPECIES.filter((s,j)=>before.totals[j]<TARGETS[j]&&after.totals[j]>=TARGETS[j]);
 toast(completed.length?`¡Meta alcanzada! ${completed.map(s=>s.name).join(' · ')}`:`${c.id} ${next==='restore'?'recuperada · proyección a 10 años':next==='protect'?'protegida':'sin intervención'} · coste total ${after.cost} créditos`);
}
function setLevel(l){state.level=l;view='player';potential=false;inspected=-1;render();if(l===1&&!state.plans[1].some(Boolean))toast('Ahora puedes restaurar las cuatro zonas degradadas. Explora su potencial.');}
function setLayer(value){layer=String(layer)===String(value)&&value!=='all'?'all':value;render();}
$('#species-layers').addEventListener('click',e=>{const b=e.target.closest('[data-layer]');if(b)setLayer(b.dataset.layer);});
$('#species-trackers').addEventListener('click',e=>{const b=e.target.closest('[data-layer]');if(b)setLayer(b.dataset.layer);});
$('#inspect-content').addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b)applyAction(b.dataset.action);});
$('#map').addEventListener('click',e=>{if(dragged){dragged=false;return;}if(directActions?.handleMapClick(e))return;const b=e.target.closest('[data-cell]');if(b)selectParcel(Number(b.dataset.cell));});
$('#map').addEventListener('keydown',e=>{if(directActions?.handleMapKey(e))return;if(e.key==='Enter'||e.key===' '){const b=e.target.closest('[data-cell]');if(b){e.preventDefault();selectParcel(Number(b.dataset.cell));}}});
[0,1].forEach(l=>$('#level-'+l).addEventListener('click',()=>setLevel(l)));
$('#view-player').addEventListener('click',()=>{view='player';render();});$('#view-optimal').addEventListener('click',()=>{view='optimal';render();});
$('#undo').addEventListener('click',()=>{if(history[state.level].length){state.plans[state.level]=history[state.level].pop();render();}});
$('#reset').addEventListener('click',()=>{if(state.plans[state.level].some(Boolean)){history[state.level].push([...state.plans[state.level]]);state.plans[state.level]=CELLS.map(()=>null);view='player';render();toast('Plan vacío. Puedes deshacer para recuperarlo.');}});
$('#show-data').addEventListener('change',e=>{showData=e.target.checked;renderLayers();renderMap();});
$('#show-costs').addEventListener('change',e=>{showCosts=e.target.checked;renderMap();});
$('#show-borders').addEventListener('change',e=>{showBorders=e.target.checked;renderMap();});
$('#show-potential').addEventListener('change',e=>{potential=e.target.checked;render();});
function changeZoom(delta){mapFit=false;zoom=Math.max(.8,Math.min(1.8,Math.round((zoom+delta)*10)/10));renderMap();}
$('#zoom-in').addEventListener('click',()=>changeZoom(.2));$('#zoom-out').addEventListener('click',()=>changeZoom(-.2));
$('#zoom-fit').addEventListener('click',()=>{mapFit=true;zoom=1;renderMap();$('#map-viewport').scrollTo({left:0,top:0,behavior:'smooth'});});
let dragStart=null;
$('#map-viewport').addEventListener('pointerdown',e=>{dragged=false;if(e.pointerType==='mouse'&&e.button===0){dragStart={x:e.clientX,y:e.clientY,left:e.currentTarget.scrollLeft,top:e.currentTarget.scrollTop};}});
$('#map-viewport').addEventListener('pointermove',e=>{if(!dragStart)return;const dx=e.clientX-dragStart.x,dy=e.clientY-dragStart.y;if(Math.abs(dx)+Math.abs(dy)>7){dragged=true;e.currentTarget.classList.add('dragging');e.currentTarget.scrollLeft=dragStart.left-dx;e.currentTarget.scrollTop=dragStart.top-dy;}});
window.addEventListener('pointerup',()=>{dragStart=null;$('#map-viewport').classList.remove('dragging');});
document.addEventListener('keydown',e=>{if($('#modal').open||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,textarea,select'))return;const a={'1':'protect','2':'restore','3':'erase'}[e.key];if(a){e.preventDefault();directActions?.arm(a);}});

async function optimize(level){if(reference[level])return reference[level];try{const g=await Promise.race([engine(),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Solver timeout')),12000))]);const start=performance.now();const solved=await g.solve(buildMIP(g,level),{msglev:g.GLP_MSG_OFF,presol:true,mipgap:0,tmlim:15});if(solved.result.status!==g.GLP_OPT)throw Error('Optimalidad no certificada');const plan=CELLS.map((c,i)=>options(c,level).find(o=>solved.result.vars[`${o.action}_${i}`]>.5)?.action||null);const check=evaluate(plan,level);if(!check.feasible||Math.abs(check.cost-solved.result.z)>.001)throw Error('Resultado inconsistente');reference[level]={plan,cost:check.cost,method:'MIP',status:'optimal',time:performance.now()-start};}catch(error){console.warn('GLPK no disponible; referencia exacta alternativa.',error);reference[level]=solveExact(level);}return reference[level];}
function miniMap(plan){return worldMap({plan,level:state.level,mini:true,paths});}
async function compare(){const level=state.level,player=[...state.plans[level]],own=evaluate(player,level);if(!own.feasible)return;const button=$('#compare');button.disabled=true;button.textContent='Resolviendo el modelo…';try{const ref=await optimize(level);if(state.best[level]===null||own.cost<state.best[level]){state.best[level]=own.cost;bestPlans[level]=[...player];}const saving=own.cost-ref.cost,efficiency=Math.round(ref.cost/own.cost*100),opt=evaluate(ref.plan,level);const removed=CELLS.filter((c,i)=>player[i]&&!ref.plan[i]).map(c=>c.id);const added=CELLS.filter((c,i)=>ref.plan[i]&&!player[i]).map(c=>c.id);const changed=CELLS.filter((c,i)=>player[i]&&ref.plan[i]&&player[i]!==ref.plan[i]).map(c=>c.id);const surplus=own.totals.map((v,j)=>({name:SPECIES[j].name,extra:v-TARGETS[j]})).filter(v=>v.extra>0).sort((a,b)=>b.extra-a.extra);let insight=saving===0?'Tu plan alcanza el coste mínimo. Puede haber varias combinaciones óptimas: no necesitas copiar este mapa para haberlo conseguido.':`Ambos planes cumplen las cuatro metas. La solución optimizada usa ${opt.count} parcelas${opt.restored?`, con ${opt.restored} restauradas`:''} y cuesta ${saving} créditos menos.`;if(saving>0&&surplus.length)insight+=` Tu plan supera la meta de ${surplus[0].name} en ${surplus[0].extra} unidades. Ese excedente es una pista para explorar intercambios, aunque por sí solo no explica todo el ahorro.`;
 if(level===state.level)render();openModal(`RETO ${level+1} COMPLETADO · COMPARA Y DESCUBRE`,`<h2 class="modal-title">${saving===0?'Has encontrado un plan óptimo.':'Conservar también es combinar.'}</h2><p class="modal-intro">Has asegurado el hábitat de las cuatro especies. Ahora compara tu decisión con una solución de coste mínimo.</p><div class="score-banner"><div class="score-number">${efficiency}<small>%</small></div><div><strong>Eficiencia de coste</strong><p>${saving===0?'Tu plan cuesta lo mismo que el óptimo.':`Podías ahorrar ${saving} créditos (${Math.round(saving/own.cost*100)}% de tu coste) cumpliendo las mismas metas.`}</p></div></div><div class="comparison"><div class="comparison-card"><div class="comparison-head"><span>Tu plan</span><strong>${own.cost} <small>créditos</small></strong></div>${miniMap(player)}<p>✓ 4 metas · ${own.count} parcelas · ${own.restored} restauradas</p></div><div class="comparison-card optimal"><div class="comparison-head"><span>Óptimo ${ref.method==='MIP'?'MIP':'exacto'}</span><strong>${ref.cost} <small>créditos</small></strong></div>${miniMap(ref.plan)}<p>✓ 4 metas · ${opt.count} parcelas · ${opt.restored} restauradas</p></div></div><div class="insight"><h3>${level===0?'La clave: complementariedad':'La clave: lugares y acciones'}</h3><p>${insight}</p><div class="change-list">${removed.length?`<span>Sin intervenir: ${removed.join(', ')}</span>`:''}${added.length?`<span>Incorporar: ${added.join(', ')}</span>`:''}${changed.length?`<span>Cambiar acción: ${changed.join(', ')}</span>`:''}</div></div><p class="solver-proof">${ref.method==='MIP'?`Resuelto con GLPK · ${level===0?16:20} decisiones binarias · optimalidad certificada · brecha 0%.`:'Referencia calculada por programación dinámica exacta: GLPK no está disponible en este navegador.'} Eficiencia = coste óptimo / tu coste × 100. Óptimo dentro de este modelo y estos datos.</p><div class="modal-actions"><button class="secondary" id="explore-optimal">Explorar el óptimo</button><button class="secondary" id="retry">Mejorar mi plan</button>${level===0?'<button class="primary" id="next-level">Probar restauración</button>':''}</div>`);
 $('#retry').addEventListener('click',()=>{setLevel(level);closeModal();});$('#explore-optimal').addEventListener('click',()=>{setLevel(level);view='optimal';render();closeModal();});$('#next-level')?.addEventListener('click',()=>{setLevel(1);closeModal();});
 }catch(error){console.error(error);toast('No se pudo completar la comparación. Tu plan está guardado; vuelve a intentarlo.');}finally{button.innerHTML=`Comparar con el óptimo <span>${icon('compare')}</span>`;button.disabled=!evaluate(state.plans[state.level],state.level).feasible;}}
$('#compare').addEventListener('click',compare);
function help(welcome=false){openModal('APRENDE JUGANDO · 5–10 MIN POR RETO',`<div class="welcome-leaf">${icon('leaf')}</div><h2 class="modal-title">Un paisaje. Cuatro especies.<br>Muchas decisiones posibles.</h2><p class="modal-intro">Eres responsable de la Reserva del Valle. Tu misión es alcanzar las metas de hábitat gastando lo mínimo. Al final, un optimizador resolverá el mismo problema que tú.</p><div class="steps"><div><span class="step-no">1</span><h3>Lee el paisaje</h3><p>Selecciona una especie para ver dónde vive. Activa «Ver datos de hábitat» y «Ver costes» si quieres consultar las cantidades del modelo. Los animales ilustran presencia, no número de individuos.</p></div><div><span class="step-no">2</span><h3>Construye tu plan</h3><p>Arrastra Proteger o Restaurar desde las fichas hasta una parcela. Antes de soltar verás el coste. También puedes pulsar una ficha y después la zona. Reúne 6 unidades por especie.</p></div><div><span class="step-no">3</span><h3>Descubre el óptimo</h3><p>Compara los dos planes y explora qué combinaciones permiten conservar con menos recursos.</p></div></div><div class="modal-callout"><strong>Después llega la restauración.</strong> En el segundo reto mantendrás el paisaje y las metas, y podrás recuperar cuatro parcelas degradadas. ¿Cambiará tu estrategia?</div><div class="modal-actions"><button class="primary" id="start">${welcome?'Empezar a conservar':'Volver al paisaje'}</button></div>`);$('#start').addEventListener('click',()=>{try{localStorage.setItem('mosaico-welcomed','1');}catch{}closeModal();});}
function modelInfo(){openModal('TRANSPARENCIA · EL MODELO',`<h2 class="modal-title">Las reglas detrás del paisaje</h2><div class="model-copy"><p>Este prototipo plantea un problema de selección de reservas y acciones. En cada parcela puedes elegir una acción o dejarla sin intervenir. El objetivo es minimizar el coste total y alcanzar al menos 6 unidades de hábitat para cada especie.</p><div class="formula">Minimizar ∑ costeᵢₐ · xᵢₐ<br>∑ hábitatᵢₐₛ · xᵢₐ ≥ 6, para cada especie s<br>∑ₐ xᵢₐ ≤ 1, para cada parcela i<br>xᵢₐ ∈ {0, 1}</div><h3>Una comparación con las mismas reglas</h3><p>El jugador y el optimizador disponen de los mismos datos, acciones y metas. El reto 1 tiene 16 variables binarias. El reto 2 tiene 20: proteger en las 16 parcelas y restaurar en las 4 degradadas. Restaurar incluye asegurar la parcela; su coste es total y su hábitat sustituye al de proteger, sin sumarlo dos veces.</p><h3>Qué representa el hábitat</h3><p>Datos ficticios y especies ilustrativas. Todas las contribuciones se evalúan al final de 10 años: proteger mantiene el hábitat actual y restaurar aporta el indicado en el cuaderno. Los animales animados ilustran presencia de especies, no número de individuos. La vegetación y las zonas húmedas recuperadas representan el resultado previsto de restaurar a diez años. Proteger conserva el hábitat existente. No hay azar, conectividad, dinámica poblacional ni costes de mantenimiento. El hábitat sin intervención no se acredita al plan. Alcanzar una meta de representación no equivale a demostrar persistencia de una población real.</p><h3>Cómo se calcula el óptimo</h3><p>Un solver MIP real, <a href="https://github.com/jvail/glpk.js" target="_blank" rel="noopener">GLPK / glpk.js 5.0.0</a>, resuelve el modelo binario en tu navegador. Solo se llama óptimo si el solver certifica optimalidad. Si GLPK no puede cargarse, se usa programación dinámica exacta y se identifica en los resultados.</p><p>El prototipo aún no ejecuta R ni <a href="https://josesalgr.github.io/multiscape/" target="_blank" rel="noopener">multiscape</a>. Su estructura de parcelas, acciones, costes y resultados permite preparar esa integración en una siguiente versión. Tus planes se guardan únicamente en este navegador.</p><p><a href="./vendor/LICENSE" target="_blank" rel="noopener">Licencia de GLPK / glpk.js</a> · <a href="./model.js" target="_blank" rel="noopener">Datos y formulación del escenario</a></p></div><div class="modal-actions"><button class="primary" id="model-close">Volver al juego</button></div>`);$('#model-close').addEventListener('click',closeModal);}
$('#help').addEventListener('click',()=>help());$('#model-info').addEventListener('click',modelInfo);
directActions=createDirectActions({dock:$('#action-dock'),map:$('#map'),viewport:$('#map-viewport'),status:$('#drag-status'),getContext:()=>({plan:state.plans[state.level],level:state.level,view}),onApply:(action,index)=>{inspected=index;applyAction(action);},onMessage:toast,icon});
$('#compare-icon').innerHTML=icon('compare');$('#note-icon').innerHTML=icon('leaf');$('#explore-icon').innerHTML=icon('leaf');
render();
