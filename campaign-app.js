import {CELLS,SPECIES} from './model.js';
import {MISSIONS,RIVER_EDGES,missionSpecies,missionOptions,evaluateMission,assessMissionAction,buildMissionMIP,solveMissionExact,comparisonSteps} from './missions.js';
import {worldMap,habitatFor} from './landscape.js?v=misiones7';
import {createDirectActions} from './direct-actions.js?v=misiones7';
import {paths,icon} from './icons.js';

const $=s=>document.querySelector(s),empty=()=>CELLS.map(()=>null),storageKey='mosaico-campaign-v1';
let saved;try{saved=JSON.parse(localStorage.getItem(storageKey)||'null');}catch{}
function safePlan(p,m){const result=CELLS.map((c,i)=>missionOptions(m,i).some(o=>o.action===p?.[i])?p[i]:null);return evaluateMission(result,m).withinBudget?result:empty();}
const bestPlans=MISSIONS.map((m,i)=>safePlan(saved?.bestPlans?.[i],m));
const completed=()=>bestPlans.map((p,i)=>evaluateMission(p,MISSIONS[i]).feasible);
function unlocked(){const first=completed().indexOf(false);return first<0?MISSIONS.length-1:first;}
const state={mission:Math.min(Number.isInteger(saved?.mission)?Math.max(0,saved.mission):0,unlocked()),plans:MISSIONS.map((m,i)=>safePlan(saved?.plans?.[i],m)),seen:MISSIONS.map((m,i)=>saved?.seen?.[i]===true)};
let view='player',layer='all',inspected=-1,zoom=1,showData=false,showCosts=true,showBorders=true,potential=false;
let lastChange=null,goalPops=[],effectTimer,toastTimer,dragged=false,dragStart=null,replayTimer=null,evaluating=false;
const history=MISSIONS.map(()=>[]),reference=MISSIONS.map(()=>null);
const mission=()=>MISSIONS[state.mission],ownPlan=()=>state.plans[state.mission];
const visiblePlan=()=>view==='optimal'&&reference[state.mission]?reference[state.mission].plan:ownPlan();
let directActions,glpkPromise;
function engine(){return glpkPromise??=(async()=>{const {default:GLPK}=await import('./vendor/index.js');return GLPK();})();}
engine().catch(()=>{});
function save(){try{localStorage.setItem(storageKey,JSON.stringify({mission:state.mission,plans:state.plans,bestPlans,seen:state.seen}));}catch{}}
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3500);}
function stopReplay(){clearInterval(replayTimer);replayTimer=null;}
function openModal(label,html){stopReplay();$('#modal-eyebrow').textContent=label;$('#modal-body').innerHTML=html;if(!$('#modal').open)$('#modal').showModal();}
function closeModal(){stopReplay();$('#modal').close();}
$('#close-modal').addEventListener('click',closeModal);$('#modal').addEventListener('close',stopReplay);
$('#modal').addEventListener('click',e=>{if(e.target!==$('#modal'))return;const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();});

function instruction(){
 const m=mission(),e=evaluateMission(ownPlan(),m);
 if(view==='optimal')return 'Referencia óptima. Vuelve a «Tu plan» para seguir jugando.';
 if(e.feasible)return '¡Misión lista! Pulsa «Evaluar plan» y descubre cuánto puedes ahorrar.';
 if(e.remaining===0)return 'Presupuesto agotado. Retira una intervención y prueba otra combinación.';
 if(e.met===e.totalGoals&&m.river)return 'Las especies tienen hábitat. Falta conectar la laguna A3 con la turbera D3.';
 const j=missionSpecies(m).find(j=>e.totals[j]<m.targets[j]);
 return `${m.targets[j]-e.totals[j]} de hábitat más para ${SPECIES[j].name}. Arrastra una ficha; antes de soltar verás su aporte y coste.`;
}
function context(){return {plan:ownPlan(),level:mission().level,view,mission:mission(),instruction:instruction()};}
function fitMapSize(){const viewport=$('#map-viewport'),r=viewport.getBoundingClientRect();$('#map').style.width=`${Math.max(1,Math.floor(Math.min(r.width,r.height*1.5)*zoom))}px`;viewport.classList.toggle('is-zoomed',zoom>1);if(zoom===1){viewport.scrollLeft=0;viewport.scrollTop=0;}}
function mapMarkup(plan,m,extra={}){return worldMap({plan,level:m.level,paths,mission:m,riverGraph:m.river?{edges:RIVER_EDGES,...evaluateMission(plan,m).river}:null,...extra});}
function renderMap(){
 $('#map').innerHTML=mapMarkup(visiblePlan(),mission(),{layer,selected:inspected,potential,costs:showCosts,borders:showBorders,showData:showData||layer!=='all',lastChange:lastChange?.mission===state.mission?lastChange:null});
 fitMapSize();$('#zoom-out').disabled=zoom<=1;$('#zoom-in').disabled=zoom>=2.2;directActions?.refresh();
}
function renderTrackers(){
 const m=mission(),e=evaluateMission(visiblePlan(),m),species=missionSpecies(m);
 $('#cost-label').textContent=view==='optimal'?'Disponible en el óptimo':'Presupuesto disponible';
 $('#cost').innerHTML=`${e.remaining} <small>${e.remaining===1?'crédito':'créditos'}</small>`;$('#spent').textContent=`Gastados ${e.cost} / ${m.budget}`;
 $('#budget-fill').style.width=`${100*e.remaining/m.budget}%`;$('.mission-cost').classList.toggle('low-funds',e.remaining<=m.budget*.2);
 $('#goals-target').textContent=m.targets.every(t=>!t||t===m.targets[species[0]])?`${m.targets[species[0]]} por especie`:'Alcanza cada meta';
 $('#met-count').textContent=`${e.met+Number(!!m.river&&e.river.connected)} / ${species.length+Number(!!m.river)}`;
 $('#species-trackers').style.gridTemplateColumns=`repeat(${species.length},minmax(0,1fr))`;
 $('#species-trackers').innerHTML=species.map(j=>{const s=SPECIES[j],met=e.totals[j]>=m.targets[j];return `<button class="species-row ${met?'goal-met':''} ${goalPops.includes(j)?'goal-pop':''}" data-layer="${j}" aria-pressed="${String(layer)===String(j)}" aria-label="Ver ${s.name}. Hábitat asegurado: ${e.totals[j]} de ${m.targets[j]}" style="--species-color:${s.color};--species-bg:${s.color}14"><span class="species-avatar">${icon(s.key)}</span><span><span class="species-meta"><strong>${s.name}</strong><span>${e.totals[j]} / ${m.targets[j]} ${met?'✓':''}</span></span><span class="progress" role="progressbar" aria-label="Hábitat de ${s.name}" aria-valuemin="0" aria-valuemax="${m.targets[j]}" aria-valuenow="${Math.min(m.targets[j],e.totals[j])}" aria-valuetext="${e.totals[j]} de ${m.targets[j]} unidades"><i style="width:${Math.min(100,e.totals[j]/m.targets[j]*100)}%"></i></span></span></button>`;}).join('');
 $('#river-objective').hidden=!m.river;$('#river-objective').textContent=e.river.connected?'✓ Ribera conectada de A3 a D3':`Ribera A3 → D3 · ${e.river.reached.length} tramos conectados`;
 $('#river-objective').classList.toggle('is-complete',e.river.connected);
 $('#compare').disabled=evaluating;$('#compare').innerHTML=`${evaluating?'Evaluando…':'Evaluar plan'} ${icon('compare')}`;
 $('#compare').classList.toggle('mission-ready',e.feasible&&view==='player');
 $('#compare-hint').textContent=instruction();
}
function renderLayers(){
 $('#species-layers').innerHTML=`<button class="layer-button" data-layer="all" aria-pressed="${layer==='all'}">${icon('leaf')} Ver todas</button>`;
 $('#layer-description').textContent=layer==='all'?'Pulsa una especie en la barra superior para ver su hábitat. Las figuras ilustran presencia, no número de animales.':`${SPECIES[Number(layer)].name}: los números del mapa son unidades de hábitat. Las parcelas sin presencia se atenúan.`;
 if(mission().river)$('#layer-description').textContent+=' Líneas amarillas: vecindad entre parcelas ribereñas. Líneas azules: ambos extremos tienen una intervención con hábitat de rana.';
}
function valueCards(v){return `<div class="habitat-values">${missionSpecies(mission()).map(j=>`<span class="habitat-value" style="--species-color:${SPECIES[j].color};--species-bg:${SPECIES[j].color}12">${icon(SPECIES[j].key)}<strong>${v[j]}</strong><small>${SPECIES[j].name}</small></span>`).join('')}</div>`;}
function inspect(){
 $('#parcel-details').hidden=inspected<0;if(inspected<0){$('#parcel-details').open=false;return;}
 const c=CELLS[inspected],a=visiblePlan()[inspected];$('#inspect-id').textContent=c.id;$('#inspector-title').textContent=c.name;
 $('#inspect-content').innerHTML=`${valueCards(habitatFor(c,a))}<div class="parcel-facts"><span>${a==='restore'?'Restaurada':a==='protect'?'Protegida':'Sin acuerdo de conservación'} · Proteger: <strong>${c.cost} créditos</strong></span>${c.restore&&mission().level===1?`<span>Restaurar: <strong>${c.restore.cost} créditos</strong>. Resultado a diez años:</span>${valueCards(c.restore.v)}`:''}<small>Las contribuciones son hábitat asegurado por el plan. No representan abundancias ni garantizan persistencia poblacional.</small></div>`;
}
function render(){
 const m=mission();$('#level-title').textContent=`${state.mission+1}. ${m.name}`;$('#level-title').title=m.story;$('#level-description').textContent=m.story;
 $('#mission-nav').innerHTML=MISSIONS.map((item,i)=>`<button class="${completed()[i]?'mission-complete':''}" data-mission="${i}" aria-label="Misión ${i+1}: ${item.short}${i>unlocked()?'. Completa la anterior para desbloquear':''}" title="${item.name}" aria-pressed="${i===state.mission}" ${i>unlocked()||evaluating?'disabled':''}><span class="mission-number">${i+1}</span><span class="mission-name">${item.short}</span></button>`).join('');
 $('#map-title').textContent=m.name;$('#potential-label').hidden=m.level===0;$('#show-potential').checked=potential;
 $('#show-data').checked=showData;$('#show-costs').checked=showCosts;
 $('#views').hidden=!reference[state.mission];$('#view-player').setAttribute('aria-pressed',String(view==='player'));$('#view-optimal').setAttribute('aria-pressed',String(view==='optimal'));
 $('#undo').disabled=!history[state.mission].length||view!=='player';$('#reset').disabled=!ownPlan().some(Boolean)||view!=='player';
 $('#map-guidance').textContent=instruction();renderLayers();renderMap();renderTrackers();inspect();save();
}
function showBrief(){const m=mission();openModal(`MISIÓN ${state.mission+1} / ${MISSIONS.length} · ${m.time}`,`<div class="brief-illustration">${icon(m.river?'frog':m.level?'sprout':'shield')}</div><h2 class="modal-title">${m.name}</h2><p class="modal-intro">${m.story}</p><div class="brief-facts"><span><strong>${m.budget}</strong> créditos</span><span><strong>${m.active.length}</strong> parcelas</span><span><strong>${missionSpecies(m).length}</strong> especies${m.river?' + conexión':''}</span></div><p class="brief-instruction">Arrastra <strong>Proteger</strong>${m.level?' o <strong>Restaurar</strong>':''} a una parcela. Verás el coste y el aporte antes de soltar. Puedes retirar y recuperar el presupuesto mientras planificas.</p><div class="modal-actions"><button class="primary" id="start-mission">${state.seen[state.mission]?'Volver al valle':'Entrar al valle'}</button></div>`);$('#start-mission').addEventListener('click',()=>{state.seen[state.mission]=true;save();closeModal();});}
function setMission(i){if(i>unlocked()||evaluating)return;directActions?.cancel();state.mission=i;view='player';layer='all';potential=false;inspected=-1;zoom=1;lastChange=null;goalPops=[];render();showBrief();}
function setLayer(value){layer=String(layer)===String(value)&&value!=='all'?'all':value;render();}
function selectParcel(i){if(!mission().active.includes(i)){toast('En esta misión solo intervienes en las seis parcelas iluminadas.');return;}inspected=i;render();$('#map').querySelector(`[data-cell="${i}"]`)?.focus({preventScroll:true});}
function applyAction(action,index){
 const result=assessMissionAction(context(),action,index);if(!result.allowed){toast(result.reason);return;}
 const before=evaluateMission(ownPlan(),mission());history[state.mission].push([...ownPlan()]);ownPlan()[index]=action==='erase'?null:action;
 inspected=index;$('#parcel-details').open=false;goalPops=result.completed;lastChange={cell:index,action:ownPlan()[index],mission:state.mission};render();
 const after=evaluateMission(ownPlan(),mission());
 toast(after.feasible&&!before.feasible?'¡Metas listas! Evalúa tu plan y descubre si puedes ahorrar.':result.completed.length?`¡Hábitat asegurado para ${result.completed.map(j=>SPECIES[j].name).join(' y ')}!`:`${CELLS[index].id} · ${result.benefits} · quedan ${result.remaining} créditos`);
 clearTimeout(effectTimer);effectTimer=setTimeout(()=>{lastChange=null;goalPops=[];renderMap();renderTrackers();},2300);
}

async function optimize(i){
 if(reference[i])return reference[i];const m=MISSIONS[i];
 try{const g=await Promise.race([engine(),new Promise((_,reject)=>setTimeout(()=>reject(Error('Solver timeout')),12000))]);const start=performance.now(),solved=await g.solve(buildMissionMIP(g,m),{msglev:g.GLP_MSG_OFF,presol:true,mipgap:0,tmlim:15});
  if(solved.result.status!==g.GLP_OPT)throw Error('Optimalidad no certificada');
  const plan=CELLS.map((c,j)=>missionOptions(m,j).find(o=>solved.result.vars[`${o.action}_${j}`]>.5)?.action||null),e=evaluateMission(plan,m);
  if(!e.feasible||Math.abs(e.cost-solved.result.z)>.001)throw Error('Resultado inconsistente');
  reference[i]={plan,cost:e.cost,method:'MIP',status:'optimal',time:performance.now()-start};
 }catch(error){console.warn('GLPK no disponible; referencia exacta alternativa.',error);reference[i]=solveMissionExact(m);}
 return reference[i];
}
function mini(plan,m){return mapMarkup(plan,m,{mini:true});}
function incomplete(e){
 const m=mission(),missing=missionSpecies(m).filter(j=>e.totals[j]<m.targets[j]),hint=missing[0];
 openModal('TODAVÍA PUEDES MEJORARLO',`<h2 class="modal-title">${e.met===e.totalGoals?'Falta unir la ribera.':'Aún faltan refugios.'}</h2><p class="modal-intro">Te quedan <strong>${e.remaining} créditos</strong>. Puedes retirar una intervención para recuperar presupuesto y probar otra combinación.</p><div class="missing-goals">${missing.map(j=>`<span>${icon(SPECIES[j].key)} ${SPECIES[j].name}: faltan <strong>${m.targets[j]-e.totals[j]}</strong></span>`).join('')}${m.river&&!e.river.connected?'<span>Conecta A3 con D3 mediante parcelas ribereñas con hábitat de rana.</span>':''}</div><div class="modal-callout">${m.lesson}</div><div class="modal-actions"><button class="secondary" id="result-hint">${hint===undefined?'Ver la ribera':`Ver hábitat de ${SPECIES[hint].name}`}</button><button class="primary" id="result-back">Seguir jugando</button></div>`);
 $('#result-back').addEventListener('click',closeModal);$('#result-hint').addEventListener('click',()=>{layer=String(hint??1);render();closeModal();});
}
function attachReplay(player,ref,m){
 const steps=comparisonSteps(player,ref.plan,m);let position=0;
 const paint=()=>{const step=steps[position],e=evaluateMission(step.plan,m);$('#replay-map').innerHTML=mini(step.plan,m);$('#replay-caption').textContent=`${step.text} · coste ${step.cost} · ${e.met}/${e.totalGoals} metas${m.river?(e.river.connected?' · ribera conectada':' · ribera sin conectar'):''}`;$('#replay-range').value=String(position);$('#replay-range').setAttribute('aria-valuetext',`${position} de ${steps.length-1}. ${step.text}`);};
 $('#replay-range').max=String(steps.length-1);$('#replay-play').disabled=steps.length===1;
 $('#replay-range').addEventListener('input',e=>{stopReplay();$('#replay-play').textContent='Ver intercambio';position=Number(e.target.value);paint();});
 $('#replay-play').addEventListener('click',()=>{if(replayTimer){stopReplay();$('#replay-play').textContent='Continuar';return;}if(position===steps.length-1)position=0;paint();$('#replay-play').textContent='Pausar';replayTimer=setInterval(()=>{position++;paint();if(position===steps.length-1){stopReplay();$('#replay-play').textContent='Volver a ver';}},850);});paint();
}
async function compare(){
 const i=state.mission,m=mission(),player=[...ownPlan()],e=evaluateMission(player,m);
 if(!e.feasible){incomplete(e);return;}evaluating=true;renderTrackers();
 try{const ref=await optimize(i);if(!evaluateMission(bestPlans[i],m).feasible||e.cost<evaluateMission(bestPlans[i],m).cost)bestPlans[i]=[...player];save();render();
  const saving=e.cost-ref.cost,rank=saving===0?'Plan óptimo':e.cost<=Math.ceil(ref.cost*1.12)?'Muy buen plan':'Misión cumplida',stars=saving===0?'★★★':e.cost<=Math.ceil(ref.cost*1.12)?'★★':'★';
  openModal(`MISIÓN ${i+1} COMPLETADA · ${ref.method==='MIP'?'ÓPTIMO MIP CERTIFICADO':'REFERENCIA EXACTA ALTERNATIVA'}`,`<div class="mission-medal"><span>${stars}</span>${rank}</div><h2 class="modal-title">${saving===0?'¡Lo has conseguido al mínimo coste!':`Puedes liberar ${saving} ${saving===1?'crédito':'créditos'}.`}</h2><p class="modal-intro">${saving===0?'Tu combinación alcanza el coste mínimo. Puede haber otros planes igual de buenos.':`Tu plan cuesta ${e.cost}; el óptimo cuesta ${ref.cost}. Ambos cumplen las mismas metas, presupuesto y reglas${m.river?' de conexión':''}.`}</p><div class="comparison"><div class="comparison-card"><div class="comparison-head"><span>Tu plan</span><strong>${e.cost} <small>créditos</small></strong></div>${mini(player,m)}<p>✓ ${e.totalGoals} metas · quedan ${e.remaining} créditos${m.river?' · ribera conectada':''}</p></div><div class="comparison-card optimal"><div class="comparison-head"><span>El intercambio</span><strong>${ref.cost} <small>coste final</small></strong></div><div id="replay-map"></div><p id="replay-caption" aria-live="polite"></p></div></div><div class="replay-controls"><button class="secondary" id="replay-play">Ver intercambio</button><input id="replay-range" type="range" min="0" value="0" aria-label="Paso del intercambio con el óptimo"></div><p class="replay-note">El intercambio completo conserva las metas. Los pasos intermedios pueden dejarlas temporalmente sin cumplir.</p><div class="modal-callout">${m.lesson}</div><p class="solver-proof">${ref.method==='MIP'?'GLPK certifica el coste mínimo del modelo.':'GLPK no está disponible. Se ha calculado una referencia exacta mediante enumeración con poda.'} Datos ficticios; no es una simulación de persistencia poblacional.</p><div class="modal-actions"><button class="secondary" id="explore-optimal">Explorar el óptimo</button><button class="secondary" id="retry">Mejorar mi plan</button>${i<MISSIONS.length-1?'<button class="primary" id="next-mission">Siguiente misión</button>':'<button class="primary" id="finish-campaign">Campaña completada</button>'}</div>`);
  attachReplay(player,ref,m);$('#retry').addEventListener('click',()=>{view='player';render();closeModal();});$('#explore-optimal').addEventListener('click',()=>{view='optimal';render();closeModal();});
  $('#next-mission')?.addEventListener('click',()=>{closeModal();setMission(i+1);});$('#finish-campaign')?.addEventListener('click',()=>{closeModal();toast('¡Valle asegurado! Puedes repetir las misiones e intentar mejorar tus planes.');});
 }catch(error){console.error(error);toast('No se pudo completar la comparación. Tu plan sigue guardado.');}finally{evaluating=false;render();}
}

function help(){openModal('CÓMO JUGAR',`<h2 class="modal-title">Elige, comprueba, mejora.</h2><div class="steps"><div><span class="step-no">1</span><h3>Lee el encargo</h3><p>Tienes un presupuesto y unas metas de hábitat. Las parcelas iluminadas son las disponibles en esta misión.</p></div><div><span class="step-no">2</span><h3>Prueba una combinación</h3><p>Arrastra una ficha al mapa. Antes de soltar verás el aporte y cuánto dinero quedaría. Retirar devuelve su coste completo mientras planificas.</p></div><div><span class="step-no">3</span><h3>Evalúa tu plan</h3><p>Completa las metas y descubre un intercambio hacia el coste mínimo. Tu siguiente misión añade un nuevo dilema.</p></div></div><p class="modal-intro">Pulsa una especie para ver sus cantidades. «Ajustes» muestra datos y costes. También puedes pulsar una ficha y después una parcela. Atajos: 1 proteger, 2 restaurar, 3 retirar; Enter coloca la acción y Escape cancela.</p><div class="modal-actions"><button class="primary" id="help-back">Volver al valle</button></div>`);$('#help-back').addEventListener('click',closeModal);}
function modelInfo(){openModal('MODELO Y REGLAS',`<h2 class="modal-title">El mismo reto para ti y el optimizador.</h2><div class="model-copy"><p>Cada parcela permite una intervención o ninguna. El objetivo es minimizar el gasto cumpliendo las metas de hábitat, el presupuesto y las reglas de la misión. Una intervención solo cuenta una vez.</p><div class="formula">Minimizar ∑ costeᵢₐ · xᵢₐ<br>∑ hábitatᵢₐₛ · xᵢₐ ≥ metaₛ<br>∑ₐ xᵢₐ ≤ 1 por parcela<br>∑ costeᵢₐ · xᵢₐ ≤ presupuesto<br>xᵢₐ ∈ {0, 1}</div><p>En la misión del río, un flujo de una unidad conecta A3 con D3. Solo pasa entre parcelas ribereñas vecinas con una acción que aporte hábitat de rana. La turbera D3 requiere restauración. Esto modela una cadena de unidades intervenidas; no garantiza conectividad funcional para poblaciones reales.</p><p>Los datos son ficticios. Las figuras muestran presencia, no abundancia. Proteger asegura hábitat existente; restaurar incluye asegurar la parcela y aporta el hábitat indicado a diez años, sustituyendo su contribución anterior. Las decisiones son un plan reversible: retirar devuelve el presupuesto. No hay costes hundidos, azar ni dinámica poblacional.</p><p>GLPK / glpk.js resuelve un MIP real en el navegador; solo llamamos óptimo a un resultado certificado. Si no está disponible, se usa una referencia exacta independiente y se identifica. Este prototipo no ejecuta R ni multiscape. <a href="./vendor/LICENSE" target="_blank" rel="noopener">Licencia del solver</a> · <a href="./missions.js" target="_blank" rel="noopener">Datos y formulación</a>.</p></div><div class="modal-actions"><button class="primary" id="model-back">Volver al juego</button></div>`);$('#model-back').addEventListener('click',closeModal);}

$('#mission-nav').addEventListener('click',e=>{const b=e.target.closest('[data-mission]');if(b)setMission(Number(b.dataset.mission));});
$('#brief').addEventListener('click',showBrief);$('#help').addEventListener('click',help);$('#model-info').addEventListener('click',modelInfo);
$('#species-layers').addEventListener('click',e=>{const b=e.target.closest('[data-layer]');if(b)setLayer(b.dataset.layer);});$('#species-trackers').addEventListener('click',e=>{const b=e.target.closest('[data-layer]');if(b)setLayer(b.dataset.layer);});
$('#close-parcel').addEventListener('click',()=>{inspected=-1;render();});
$('#map').addEventListener('click',e=>{if(dragged){dragged=false;return;}if(directActions.handleMapClick(e))return;const b=e.target.closest('[data-cell]');if(b)selectParcel(Number(b.dataset.cell));});
$('#map').addEventListener('keydown',e=>{if(directActions.handleMapKey(e))return;if(['Enter',' '].includes(e.key)){const b=e.target.closest('[data-cell]');if(b){e.preventDefault();selectParcel(Number(b.dataset.cell));}}});
$('#view-player').addEventListener('click',()=>{view='player';render();});$('#view-optimal').addEventListener('click',()=>{view='optimal';render();});
$('#undo').addEventListener('click',()=>{if(history[state.mission].length&&view==='player'){state.plans[state.mission]=history[state.mission].pop();goalPops=[];lastChange=null;render();}});
$('#reset').addEventListener('click',()=>{if(ownPlan().some(Boolean)&&view==='player'){history[state.mission].push([...ownPlan()]);state.plans[state.mission]=empty();inspected=-1;lastChange=null;render();toast('Presupuesto recuperado. Prueba otra combinación.');}});
$('#show-data').addEventListener('change',e=>{showData=e.target.checked;renderMap();});$('#show-costs').addEventListener('change',e=>{showCosts=e.target.checked;renderMap();});$('#show-borders').addEventListener('change',e=>{showBorders=e.target.checked;renderMap();});$('#show-potential').addEventListener('change',e=>{potential=e.target.checked;renderMap();});
function changeZoom(delta){zoom=Math.max(1,Math.min(2.2,Math.round((zoom+delta)*10)/10));renderMap();}
$('#zoom-in').addEventListener('click',()=>changeZoom(.2));$('#zoom-out').addEventListener('click',()=>changeZoom(-.2));$('#zoom-fit').addEventListener('click',()=>{zoom=1;renderMap();});
$('#map-viewport').addEventListener('pointerdown',e=>{dragged=false;if(e.pointerType==='mouse'&&e.button===0)dragStart={x:e.clientX,y:e.clientY,left:e.currentTarget.scrollLeft,top:e.currentTarget.scrollTop};});
$('#map-viewport').addEventListener('pointermove',e=>{if(!dragStart)return;const dx=e.clientX-dragStart.x,dy=e.clientY-dragStart.y;if(Math.abs(dx)+Math.abs(dy)>7){dragged=true;e.currentTarget.scrollLeft=dragStart.left-dx;e.currentTarget.scrollTop=dragStart.top-dy;}});window.addEventListener('pointerup',()=>{dragStart=null;});
document.addEventListener('keydown',e=>{if($('#modal').open||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,textarea,select'))return;const action={'1':'protect','2':'restore','3':'erase'}[e.key];if(action){e.preventDefault();directActions.arm(action);}});
$('#compare').addEventListener('click',compare);
directActions=createDirectActions({dock:$('#action-dock'),map:$('#map'),viewport:$('#map-viewport'),status:$('#drag-status'),getContext:context,onApply:applyAction,onMessage:toast,icon});
render();const mapSize=new ResizeObserver(fitMapSize);mapSize.observe($('#map-viewport'));if(!state.seen[state.mission])showBrief();
