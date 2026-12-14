import {animateFauna} from './roaming.js?v=rutas20';
import {portrait,gold,tool} from './field-icons.js?v=alegria21';
import {SPECIES,ROUNDS,roundSpecies,emptyPlan,startingPlan,combinationCount,evaluateReserve,assessReserveAction,buildReserveMILP,solveReserveExact,reserveComparison,revealSurvey,formatCoverage,zoneValue} from './reserve-model.js?v=atlas18';
import {reserveWorld} from './reserve-world.js?v=alegria21';
import {icon} from './icons.js';
import {newCoach,planKey,checkReserve,recordCheck,checkProgress,reserveHint,advanceClock,formatTime} from './reserve-coach.js?v=atlas18';
import {campaignStorageKey,restoreCampaign,serializeCampaign} from './campaign-state.js?v=atlas18';
import {targetChips,habitatTable,surveyResult,surveyProgress,personalSurveyResult,comparisonCopy} from './reserve-results.js?v=atlas18';

const $=s=>document.querySelector(s);
for(const el of document.querySelectorAll('[data-tool]'))el.innerHTML=tool(el.dataset.tool);
$('.total-coin').innerHTML=gold;
$('#numeric').addEventListener('change',render);
document.addEventListener('click',event=>{
 for(const panel of document.querySelectorAll('details[open]')){
  if(!panel.contains(event.target))panel.open=false;
 }
});
document.addEventListener('keydown',event=>{
 if(event.key==='Escape')for(const panel of document.querySelectorAll('details[open]'))panel.open=false;
});
function stored(key){try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}}
// Short-lived visual feedback only. Never persisted with a plan or census.
const celebrations=new Map();
const motion=$('#map-motion'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
function syncMotion(){
 celebrations.clear();
 document.querySelectorAll('#map [data-reaction]').forEach(el=>el.removeAttribute('data-reaction'));
 // Re-enabling ambient motion should never replay the last purchase.
 document.querySelectorAll('#map .reserve-burst,#map .purchase-feedback').forEach(el=>el.remove());
 document.querySelectorAll('#map .just-protect,.goal-pop').forEach(el=>el.classList.remove('just-protect','goal-pop'));
 document.body.classList.toggle('still-map',!motion.checked);
 animateFauna($('#map'),motion.checked);
}
function updateMotion(){
 motion.disabled=reduced.matches;
 motion.checked=!reduced.matches&&stored('mosaico-motion')!==false;
 syncMotion();
}
motion.addEventListener('change',()=>{
 try{localStorage.setItem('mosaico-motion',JSON.stringify(motion.checked));}catch{}
 syncMotion();
});
reduced.addEventListener('change',updateMotion);
updateMotion();
const restored=restoreCampaign(stored(campaignStorageKey)??stored('mosaico-reserves-v3')??stored('mosaico-reserves-v2'));
const bestPlans=restored.bestPlans;
const state={round:restored.round,plans:restored.plans,seen:restored.seen,surveys:restored.surveys,coaches:restored.coaches,timerEnabled:restored.timerEnabled};
function missionComplete(index) {
 const r=ROUNDS[index];
 if(r.uncertainty)return Boolean(state.surveys[index]);
 const best=evaluateReserve(bestPlans[index],r);
 return best.feasible&&best.cost<=(r.challenge?.costGoal??Infinity);
}
let dataBasis=state.surveys[state.round]?'survey':'forecast';
let view='player',layer='all',inspected=-1,zoom=1,showData=true,showCosts=true,showBorders=true;
let lastChange=null,goalPops=[],toastTimer,dragged=false,dragStart=null,replayTimer=null,evaluating=false;
const history=ROUNDS.map(()=>[]),reference=state.surveys.map(s=>s?.reference??null);
const round=()=>ROUNDS[state.round],ownPlan=()=>state.plans[state.round],visiblePlan=()=>view==='player'||!reference[state.round]?ownPlan():reference[state.round].plan;
let glpkPromise;
const coach=()=>state.coaches[state.round];
let hintShown=null,lastClockTick=performance.now(),lastClockSave=0;
function startAttempt(){if(!coach().started){coach().started=true;coach().timed=state.timerEnabled;}}
const checkedCurrent=()=>coach().lastCheck?.key===planKey(ownPlan());
function engine(){return glpkPromise??=(async()=>{const {default:GLPK}=await import('./vendor/index.js');return GLPK();})();}engine().catch(()=>{});
function save(){try{localStorage.setItem(campaignStorageKey,JSON.stringify(serializeCampaign(state,bestPlans)));}catch{}}
const decisionClosed=()=>Boolean(round().uncertainty&&state.surveys[state.round]);
const viewingCensus=()=>decisionClosed()&&dataBasis==='survey';
function displayRound(){const s=state.surveys[state.round];return s&&dataBasis==='survey'?revealSurvey(round(),s.seed):round();}
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3500);}
function stopReplay(){clearInterval(replayTimer);replayTimer=null;}
function openModal(label,html){stopReplay();$('#modal-eyebrow').textContent=label;$('#modal-body').innerHTML=html;if(!$('#modal').open)$('#modal').showModal();}
function closeModal(){stopReplay();$('#modal').close();}
$('#close-modal').addEventListener('click',closeModal);$('#modal').addEventListener('close',stopReplay);
$('#modal').addEventListener('click',e=>{if(e.target!==$('#modal'))return;const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();});

function instruction(){const r=round(),e=evaluateReserve(ownPlan(),r);if(evaluating)return 'Resolviendo el mismo problema con el MILP…';if(decisionClosed())return 'Decisión cerrada. Alterna la previsión y el censo de tu red.';if(view!=='player')return 'Mismas metas y datos. Vuelve a «Tu plan» para cambiar tus reservas.';if(r.challenge&&e.feasible)return checkedCurrent()?coachMessage():'Mantén las cuatro metas y comprueba cuánto puedes ahorrar.';if(e.feasible)return checkedCurrent()?coachMessage():'¡Red conseguida! Pulsa Comprobar para saber cuánto puedes mejorar.';return `Pulsa zonas para comprar: faltan ${roundSpecies(r).filter(j=>e.totals[j]<r.targets[j]).map(j=>`${formatCoverage(r,r.targets[j]-e.totals[j])} de ${SPECIES[j].name}`).join(' · ')}.`;}
function context(){return {plan:ownPlan(),round:round(),mission:round(),level:0,view:evaluating?'evaluating':decisionClosed()?'closed':view,instruction:instruction()};}
function fitMapSize(){const viewport=$('#map-viewport'),r=viewport.getBoundingClientRect();$('#map').style.width=`${Math.max(1,Math.floor(Math.min(r.width,r.height*1105/774)*zoom))}px`;viewport.classList.toggle('is-zoomed',zoom>1);if(zoom===1){viewport.scrollLeft=0;viewport.scrollTop=0;}}
function renderMap(){
 const focused=document.activeElement?.closest?.('[data-cell]'),restoreFocus=focused&&$('#map').contains(focused)?focused.dataset.cell:null;
 // The SVG is replaced on each click. Keep the start time of any nearby
 // purchase so rapid edits neither replay nor cut short an earlier gesture.
 const now=performance.now();
 if(!lastChange||!motion.checked||view!=='player'||decisionClosed())celebrations.clear();
 else if(lastChange.action==='protect')celebrations.set(lastChange.cell,now);
 else celebrations.delete(lastChange.cell);
 const reactions=new Map();
 for(const [cell,start] of celebrations){
  if(now-start>=1900)celebrations.delete(cell);
  else reactions.set(cell,Math.round(now-start));
 }
 $('#map').innerHTML=reserveWorld({round:displayRound(),plan:visiblePlan(),layer,selected:inspected,showCosts,illustrated:!$('#numeric').checked,showData:$('#numeric').checked||showData,borders:showBorders,referencePlan:view==='changes'?ownPlan():null,lastChange:lastChange?.round===state.round?lastChange:null,focusSurvey:viewingCensus(),reactions});
 // The map is rebuilt on edits. Keep idle animations on the same timeline.
 $('#map').style.setProperty('--elapsed',`-${performance.now()}ms`);
 animateFauna($('#map'),motion.checked);
 lastChange=null;
 if(hintShown?.round===round().id&&hintShown.key===planKey(ownPlan()))for(const i of hintShown.focus)$('#map').querySelector(`[data-cell="${i}"]`)?.classList.add('hint-focus');
 if(restoreFocus!==null)$('#map').querySelector(`[data-cell="${restoreFocus}"]`)?.focus({preventScroll:true});
 $('#difference-key').hidden=view!=='changes';fitMapSize();$('#zoom-out').disabled=zoom<=1;$('#zoom-in').disabled=zoom>=2.2;
}
function renderScenario(){
 const closed=decisionClosed();$('#map-viewport').setAttribute('aria-label',closed||view!=='player'?'Mapa de Aralia. Pulsa una zona para consultar sus aportes.':'Mapa de Aralia. Pulsa una zona para comprarla y vuelve a pulsarla para retirarla.');$('#map').classList.toggle('is-readonly',closed||view!=='player'||evaluating);$('#show-data').parentElement.hidden=!round().uncertainty||$('#numeric').checked||viewingCensus();
 $('#numeric').parentElement.hidden=$('#show-costs').parentElement.hidden=viewingCensus();
 $('#click-hint').textContent=closed?'Decisión cerrada · pulsa para consultar':view!=='player'?'Comparación · pulsa para consultar':'Pulsa para comprar o retirar';
 if(viewingCensus()){
  $('#click-hint').textContent='Presencias en tus zonas compradas';
  const {species,met}=surveyProgress(ownPlan(),round(),displayRound());
  $('#scenario-status').textContent=`${met} de ${species.length} metas cumplidas en el censo`;
 }else{
  $('#scenario-status').textContent=closed?'Decisión cerrada · datos previstos':round().change;
 }
 $('#basis-switch').hidden=!closed;
 $('#basis-forecast').setAttribute('aria-pressed',String(dataBasis==='forecast'));$('#basis-survey').setAttribute('aria-pressed',String(dataBasis==='survey'));
}
function renderSurveyTrackers(progress) {
 $('#species-trackers').innerHTML = progress.species.map(({index, expected, observed, target, fellShort}) => {
  const species = SPECIES[index];
  const met = observed >= target;
  const status = met ? '✓ Cumplida' : `↓ Falta${target-observed===1?'':'n'} ${target-observed}`;
  const summary = `${species.name}. Previsión ${expected}, censo ${observed}, meta ${target}. ${fellShort ? 'Dejó de cumplirse.' : status}`;
  return `<button class="species-row survey-goal ${met?'goal-met':'survey-goal-lost'}" data-layer="${index}" aria-pressed="${String(layer)===String(index)}" aria-label="${summary} Pulsa para resaltar." style="--species-color:${species.color};--species-bg:${species.color}14"><span class="species-avatar">${portrait(index)}</span><span class="survey-goal-body"><strong>${species.name}</strong><span class="survey-count">${expected} → <b>${observed}</b></span><span class="survey-goal-status">${status}</span></span></button>`;
 }).join('');
}
function renderTrackers(){
 const r=displayRound(),e=evaluateReserve(visiblePlan(),r),species=roundSpecies(r);
 $('#cost-label').textContent=view==='player'?'Coste de tu plan':dataBasis==='survey'?(reference[state.round]?.method==='exact'?'Coste plan exacto':'Coste plan MILP'):reference[state.round]?.method==='MILP'?'Coste óptimo MILP':'Coste óptimo exacto';$('#cost').innerHTML=`${e.cost} <small>créditos</small>`;
 $('#round-scale').textContent=`${e.count} de ${r.units.length} protegidas`;$('#goals-target').textContent=r.uncertainty?'Zonas esperadas':r.revealed?'Zonas ocupadas':formatCoverage(r,r.targets[species[0]])+' por especie';
 const goalReached=r.challenge&&checkedCurrent()&&coach().lastCheck.kind!=='missing'&&coach().lastCheck.cost<=r.challenge.costGoal;
 $('#round-scale').classList.toggle('cost-goal',Boolean(r.challenge));
 $('#round-scale').classList.toggle('cost-goal-met',Boolean(goalReached));
 if(r.challenge)$('#round-scale').textContent=goalReached?'✓ Reto cumplido':`Reto · ${r.challenge.costGoal} cr o menos`;
 $('#met-count').textContent=`${e.met} / ${e.totalGoals}`;
 if(viewingCensus()){
  $('#goals-target').textContent=`Previsión → censo · meta ${r.targets[species[0]]}`;
  renderSurveyTrackers(surveyProgress(ownPlan(),round(),r));
  $('#compare').disabled=evaluating;
  $('#compare').innerHTML=`Detalle del censo ${icon('compare')}`;
  $('#compare-hint').textContent='Compara la previsión con las presencias en tu red.';
  return;
 }
 $('#species-trackers').innerHTML=species.map(j=>{const s=SPECIES[j],met=e.totals[j]>=r.targets[j];return `<button class="species-row ${met?'goal-met':''} ${goalPops.includes(j)?'goal-pop':''}" data-layer="${j}" aria-pressed="${String(layer)===String(j)}" aria-label="Ver distribución de ${s.name}. Zonas: ${formatCoverage(r,e.totals[j])} de ${formatCoverage(r,r.targets[j])}" style="--species-color:${s.color};--species-bg:${s.color}14"><span class="species-avatar">${portrait(j)}</span><span><span class="species-meta"><strong>${s.name}</strong><span>${formatCoverage(r,e.totals[j])} / ${formatCoverage(r,r.targets[j])} ${met?'✓':''}</span></span><span class="progress" role="progressbar" aria-label="Zonas para ${s.name}" aria-valuemin="0" aria-valuemax="${r.targets[j]/(r.valueScale??1)}" aria-valuenow="${Math.min(r.targets[j],e.totals[j])/(r.valueScale??1)}" aria-valuetext="${formatCoverage(r,e.totals[j])} de ${formatCoverage(r,r.targets[j])} unidades"><i style="width:${Math.min(100,e.totals[j]/r.targets[j]*100)}%"></i></span></span></button>`;}).join('');
 $('#compare').disabled=evaluating;$('#compare').innerHTML=`${evaluating?'Resolviendo…':decisionClosed()?'Ver censo':'Comprobar'} ${icon('compare')}`;$('#compare').classList.toggle('mission-ready',e.feasible&&view==='player');$('#compare-hint').textContent=instruction();
}
function renderLayers(){
 $('#species-layers').hidden=layer==='all';$('#species-layers').innerHTML=`<button class="layer-button" data-layer="all" aria-pressed="${layer==='all'}">${icon('leaf')} Todas</button>`;
 $('#layer-description').textContent=(round().uncertainty?'La previsión muestra probabilidades. El censo resalta las especies observadas en tus reservas. ':'')+'Cada zona muestra el coste y los datos de presencia. Las figuras indican especies presentes o posibles, según la misión. El mapa y los datos de Aralia son ficticios. La localización no impone conectividad en este modelo.';
}
function inspect(){
 const details=$('#parcel-details');details.hidden=inspected<0;if(inspected<0){details.open=false;return;}
 const r=displayRound(),unit=r.units[inspected],forecast=r.forecast?.[inspected];
 $('#inspect-id').textContent='';$('#inspector-title').textContent=r.revealed?'Censo revelado':'Datos de la zona';
 if(viewingCensus()&&!ownPlan()[inspected]){
  $('#inspector-title').textContent='Fuera de tu red';
  $('#inspect-content').textContent='Esta zona no cuenta para tus metas.';
  return;
 }
 const values=roundSpecies(r).map(j=>{
  const species=SPECIES[j], value=zoneValue(r,unit.v[j]);
  const label=forecast?`${forecast[j]}% → ${value}`:value;
  return `<span class="habitat-value" style="--species-color:${species.color};--species-bg:${species.color}12">${portrait(j)}<strong>${label}</strong><small>${species.name}</small></span>`;
 }).join('');
 $('#inspect-content').innerHTML=`<div class="habitat-values">${values}</div><div class="parcel-facts"><span>Coste de la reserva <strong>${unit.cost} créditos</strong>.</span><small>${r.uncertainty?'Probabilidad de presencia por especie.':'1 = presencia · 0 = ausencia.'}</small></div>`;
}
function render(){
 const r=round();$('#level-title').textContent=r.name;$('#mission-id').textContent=`Aralia  ·  Misión 0${state.round+1}`;$('#level-description').textContent=decisionClosed()
  ? (viewingCensus()?'Compara la previsión con las presencias observadas en las zonas compradas.':'Tu red está cerrada. Estos eran los porcentajes de presencia al comprar.')
  : [
  'Protege a las cuatro especies al menor coste. Cada dibujo indica una presencia.',
  'Baja de 24 a 20 créditos o menos y mantén las cuatro metas.',
  'Suma las probabilidades de cada especie hasta llegar a 2 zonas esperadas. Después, revela el censo.'
 ][state.round];
 $('#mission-nav').innerHTML=ROUNDS.map((item,i)=>`<button class="${missionComplete(i)?'mission-complete':''}" data-round="${i}" aria-label="Misión ${i+1}: ${item.name}" title="${item.name}" aria-pressed="${i===state.round}" ${evaluating?'disabled':''}><span class="mission-number">${i+1}</span><span class="mission-name">${item.short}</span></button>`).join('');
 $('#map-title').textContent=`Aralia · ${r.units.length} unidades de planificación`;$('#show-data').checked=showData;$('#show-costs').checked=showCosts;
 $('#views').hidden=viewingCensus()||!reference[state.round]||!coach().revealed;$('#view-optimal').setAttribute('aria-label',reference[state.round]?.method==='exact'?'Ver referencia exacta':round().uncertainty?'Ver red del MILP calculada con las estimaciones':'Ver solución óptima MILP');$('#view-optimal').textContent=reference[state.round]?.method==='exact'?'Exacto':'MILP';for(const name of ['player','optimal','changes'])$('#view-'+name).setAttribute('aria-pressed',String(view===name));
 $('#undo').disabled=evaluating||decisionClosed()||!history[state.round].length||view!=='player';$('#reset').disabled=evaluating||decisionClosed()||!ownPlan().some(Boolean)||view!=='player';$('#map-guidance').textContent=instruction();$('#drag-status').textContent=instruction();
 renderLayers();renderMap();renderTrackers();renderScenario();renderCoach();inspect();save();
}
function showBrief(){
 const useStarter=round().challenge&&planKey(ownPlan())!==planKey(startingPlan(round()));
 const r=round(),canCopy=state.round>=2&&!decisionClosed()&&!ownPlan().some(Boolean)&&state.plans[state.round-1].some(Boolean);
 openModal(`MISIÓN ${state.round+1} / ${ROUNDS.length} · RESERVAS DE ARALIA`,`<div class="brief-art"></div><h2 class="modal-title">${r.name}</h2><p class="modal-intro">${state.round===0?'Compra zonas hasta cubrir las cuatro especies al menor coste. Cada especie dibujada en una zona aporta una presencia.':r.news}</p>${targetChips(r)}<p class="brief-instruction">${r.challenge?'Puedes perder metas durante el intercambio. Recupéralas antes de comprobar.':r.uncertainty?'Al cerrar tu plan descubrirás qué especies aparecieron en las zonas compradas.':'Pulsa una zona para comprarla y vuelve a pulsar para retirarla.'}</p><p class="scale-note">Al comprobar verás cuánto te separa del mínimo del MILP. La solución queda oculta.</p><div class="modal-actions"> ${useStarter?'<button class="secondary" id="use-starter">Cargar red inicial de 24 cr</button>':''}${canCopy?'<button class="secondary" id="copy-plan">Probar mi red anterior</button>':''}<button class="primary" id="start-round">${decisionClosed()?'Volver al resultado':state.seen[state.round]?'Volver al mapa':'Empezar misión'}</button></div>`);
 const start=()=>{state.seen[state.round]=true;if(state.timerEnabled||ownPlan().some(Boolean))startAttempt();render();closeModal();};$('#start-round').addEventListener('click',start);$('#use-starter')?.addEventListener('click',restartMission);$('#copy-plan')?.addEventListener('click',()=>{state.plans[state.round]=[...state.plans[state.round-1]];start();});
}
function setRound(i){if(evaluating)return;settleClock();hintShown=null;state.round=i;dataBasis=state.surveys[i]?'survey':'forecast';view='player';layer='all';inspected=-1;zoom=1;lastChange=null;goalPops=[];render();showBrief();}
function setLayer(value){layer=String(layer)===String(value)&&value!=='all'?'all':value;render();}
function selectUnit(i){if(!Number.isInteger(i)||i<0||i>=round().units.length)return;inspected=i;render();$('#map').querySelector(`[data-cell="${i}"]`)?.focus({preventScroll:true});}
function toggleUnit(index){
 if(!Number.isInteger(index)||index<0||index>=round().units.length)return;
 if(context().view!=='player'){selectUnit(index);return;}
 applyAction(ownPlan()[index]?'erase':'protect',index);
 $('#map').querySelector(`[data-cell="${index}"]`)?.focus({preventScroll:true});
}
function applyAction(action,index){
 const result=assessReserveAction(context(),action,index);if(!result.allowed){toast(result.reason);return;}
 settleClock();state.seen[state.round]=true;startAttempt();coach().optimalReached=false;hintShown=null;history[state.round].push([...ownPlan()]);ownPlan()[index]=action==='erase'?null:'protect';inspected=index;$('#parcel-details').open=false;goalPops=result.completed;lastChange={cell:index,round:state.round,action};render();
 const now=evaluateReserve(ownPlan(),round());if(!round().challenge&&now.feasible&&(!evaluateReserve(bestPlans[state.round],round()).feasible||now.cost<evaluateReserve(bestPlans[state.round],round()).cost)){bestPlans[state.round]=[...ownPlan()];save();}
 const activity=action==='protect'?'Zona protegida':'Reserva retirada';
 const progress=now.feasible&&result.completed.length?'¡Metas cumplidas! Comprueba tu coste.':result.completed.length?`Meta alcanzada para ${result.completed.map(j=>SPECIES[j].name).join(' y ')}.`:`${result.benefits} · coste total ${result.totalAfter}`;
 toast(`${activity} · ${round().uncertainty?'Previsión · ':''}${progress}`);
 goalPops=[];
}
async function optimize(i){
 if(reference[i])return reference[i];const r=ROUNDS[i];
 try{const g=await Promise.race([engine(),new Promise((_,reject)=>setTimeout(()=>reject(Error('Solver timeout')),12000))]);const start=performance.now(),solved=await g.solve(buildReserveMILP(g,r),{msglev:g.GLP_MSG_OFF,presol:true,mipgap:0,tmlim:15});
  if(solved.result.status!==g.GLP_OPT)throw Error('Optimalidad no certificada');
  const plan=r.units.map((_,j)=>solved.result.vars[`protect_${j}`]>.5?'protect':null),e=evaluateReserve(plan,r);
  if(!e.feasible||Math.abs(e.cost-solved.result.z)>.001)throw Error('Resultado inconsistente');
  reference[i]={plan,cost:e.cost,method:'MILP',status:'optimal',time:performance.now()-start};
 }catch(error){console.warn('GLPK no disponible; referencia exacta alternativa.',error);reference[i]=solveReserveExact(r);}return reference[i];
}
function mini(plan,r,referencePlan=null){return reserveWorld({round:r,plan,mini:true,referencePlan});}
function incomplete(e){const r=round(),missing=roundSpecies(r).filter(j=>e.totals[j]<r.targets[j]);openModal('PRIMERO: UNA RED QUE CUMPLA LAS METAS',`<h2 class="modal-title">Tu plan todavía está incompleto.</h2><p class="modal-intro">Cuesta ${e.cost} créditos, pero aún no cumple todas las metas. La comparación de costes se hará entre dos soluciones factibles.</p><div class="missing-goals">${missing.map(j=>`<span>${icon(SPECIES[j].key)} ${SPECIES[j].name}: faltan <strong>${formatCoverage(r,r.targets[j]-e.totals[j])}</strong></span>`).join('')}</div><div class="modal-actions"><button class="secondary" id="result-hint">Ver ${SPECIES[missing[0]].name}</button><button class="primary" id="result-back">Seguir planificando</button></div>`);$('#result-back').addEventListener('click',closeModal);$('#result-hint').addEventListener('click',()=>{layer=String(missing[0]);render();closeModal();});}
function attachReplay(player,ref,r,comparison){
 const steps=comparison.steps;let position=steps.length-1;
 const paint=()=>{const step=steps[position],e=evaluateReserve(step.plan,r);$('#replay-map').innerHTML=mini(step.plan,r,player);$('#replay-caption').textContent=position===steps.length-1?`Plan final: coste ${e.cost} · ${e.met}/${e.totalGoals} metas cumplidas`:`Demostración ${position}/${steps.length-1}: ${step.text} · coste ${step.cost} · ${e.met}/${e.totalGoals} metas`;$('#replay-range').value=String(position);$('#replay-range').setAttribute('aria-valuetext',`${position} de ${steps.length-1}. ${step.text}`);};
 $('#replay-range').max=String(steps.length-1);$('#replay-play').disabled=steps.length===1;
 $('#replay-range').addEventListener('input',e=>{stopReplay();$('#replay-play').textContent='Ver intercambio';position=Number(e.target.value);paint();});
 $('#replay-play').addEventListener('click',()=>{if(replayTimer){stopReplay();$('#replay-play').textContent='Continuar';return;}if(position===steps.length-1)position=0;paint();$('#replay-play').textContent='Pausar';replayTimer=setInterval(()=>{position++;paint();if(position===steps.length-1){stopReplay();$('#replay-play').textContent='Volver a ver';}},750);});paint();
}
async function showSolution(){
 const i=state.round,r=round(),player=[...(state.surveys[i]?.plan??ownPlan())],e=evaluateReserve(player,r);if(!e.feasible){incomplete(e);return;}evaluating=true;lastChange=null;goalPops=[];renderTrackers();
 try{const ref=await optimize(i),optimal=evaluateReserve(ref.plan,r),comparison=reserveComparison(player,ref.plan,r),saving=e.cost-ref.cost;
  coach().revealed=true;
  if(!r.challenge&&(!evaluateReserve(bestPlans[i],r).feasible||e.cost<evaluateReserve(bestPlans[i],r).cost))bestPlans[i]=[...player];save();render();
  const isMILP=ref.method==='MILP',resultCopy=comparisonCopy(r,saving,isMILP);
  openModal(`MISIÓN ${i+1} · ${isMILP?'MILP: OPTIMALIDAD CERTIFICADA':'REFERENCIA EXACTA ALTERNATIVA'}`,`<div class="result-tag">${r.uncertainty?'✓ Con las estimaciones: ambos planes cumplen':'✓ Tu plan cumple las metas'}</div><h2 class="modal-title">${resultCopy.title}</h2><p class="modal-intro">${resultCopy.intro}</p><div class="result-costs"><div><span>Tu plan</span><strong>${e.cost}</strong></div><div><span>${r.uncertainty?'Óptimo previsto':'Óptimo'} ${isMILP?'MILP':'exacto'}</span><strong>${ref.cost}</strong></div><div><span>Ahorro</span><strong>${saving} <small>(${Math.round(100*saving/e.cost)}%)</small></strong></div></div><div class="comparison"><div class="comparison-card"><div class="comparison-head"><span>Tu red · ${e.count} reservas</span></div>${mini(player,r)}</div><div class="comparison-card optimal"><div class="comparison-head"><span>Cambio conjunto · ${optimal.count} reservas finales</span></div><div id="replay-map"></div><p id="replay-caption" aria-live="polite"></p></div></div><div class="difference-legend"><span class="kept">✓ Se mantiene</span><span class="removed">− Se retira</span><span class="added">+ Se incorpora</span></div><div class="exchange-balance"><span>Retirar ${comparison.removed.length}: <strong>−${comparison.removedCost}</strong></span><span>Incorporar ${comparison.added.length}: <strong>+${comparison.addedCost}</strong></span><span>Ahorro: <strong>${comparison.saving}</strong></span></div>${habitatTable(player,ref.plan,r)}${r.uncertainty&&state.surveys[i]?surveyResult(player,ref.plan,r,state.surveys[i].seed,isMILP):''}<p class="comparison-explanation">${r.uncertainty?'El ahorro compara redes factibles con las estimaciones. El cumplimiento con el censo revelado se evalúa por separado.':saving===0?'Igual coste no exige seleccionar exactamente las mismas unidades.':'Lo que mejora es la combinación completa de reservas. El objetivo exige alcanzar las metas; el hábitat por encima de ellas no tiene una recompensa adicional en este modelo.'}</p><div class="replay-controls"><button class="secondary" id="replay-play">Ver intercambio</button><input id="replay-range" type="range" min="0" aria-label="Paso del intercambio con el óptimo"></div><p class="replay-note">La animación descompone el cambio para explicarlo. Sus pasos intermedios pueden incumplir metas; los dos planes completos cumplen las metas${r.uncertainty?' previstas':''}.</p><div class="modal-callout">${r.lesson}</div><p class="solver-proof">${r.units.length} decisiones binarias · ${combinationCount(r)} subconjuntos posibles. ${isMILP?`GLPK certifica el mínimo; resolución en ${(ref.time/1000).toFixed(3)} s, excluida la carga del solver.`:'GLPK no está disponible. Referencia exacta mediante programación dinámica independiente.'} Mismos datos, costes y metas para el jugador y el optimizador.</p><div class="modal-actions"><button class="secondary" id="explore-difference">Ver cambios en el mapa</button><button class="secondary" id="retry">${r.uncertainty?'Ver mi red':'Mejorar mi plan'}</button>${r.uncertainty&&state.surveys[i]?'<button class="secondary" id="explore-survey">Ver censo en el mapa</button>':''}<button class="secondary" id="new-attempt">Repetir misión</button>${i<ROUNDS.length-1?'<button class="primary" id="next-round">Siguiente ronda</button>':'<button class="primary" id="finish-rounds">Volver al mapa</button>'}</div>`);
  attachReplay(player,ref,r,comparison);$('#retry').addEventListener('click',()=>{view='player';render();closeModal();});$('#explore-survey')?.addEventListener('click',()=>{view='player';dataBasis='survey';layer='all';render();closeModal();});$('#new-attempt')?.addEventListener('click',restartMission);$('#explore-difference').addEventListener('click',()=>{view='changes';dataBasis='forecast';render();closeModal();});$('#next-round')?.addEventListener('click',()=>{closeModal();setRound(i+1);});$('#finish-rounds')?.addEventListener('click',closeModal);
 }catch(error){console.error(error);toast('No se pudo completar la comparación. Tu plan sigue guardado.');}finally{evaluating=false;render();}
}
function help(){openModal('TRES MISIONES EN ARALIA',`<h2 class="modal-title">Construye tu red y compárala con el MILP.</h2><div class="steps"><div><span class="step-no">1</span><h3>Lee las distribuciones</h3><p>Lee los datos dentro de cada zona del mapa: la moneda indica el coste. Cada especie dibujada aporta una presencia. Las que no aparecen aportan cero. En Ajustes puedes ver todos los valores. En la última misión verás porcentajes. Pulsa una especie para resaltar su distribución.</p></div><div><span class="step-no">2</span><h3>Selecciona reservas</h3><p>Pulsa una zona para comprarla y vuelve a pulsarla para retirarla. Un escudo con borde dorado marca cada zona protegida. Tu objetivo es cumplir todas las metas al menor coste; Deshacer recupera la selección anterior.</p></div><div><span class="step-no">3</span><h3>Mejora tu intento</h3><p>Comprobar muestra cuánto has ahorrado desde tu intento anterior y cuánto falta para el mínimo, sin enseñar la red del MILP. Las dos redes deben cumplir las mismas metas para comparar costes.</p></div></div><p class="modal-intro">Tres misiones: inicio, combinación e incertidumbre. Tras el tutorial se juega con 12 zonas. Comprobar muestra la distancia al mínimo y mantiene la solución oculta; puedes pedir pistas o revelarla voluntariamente. El cronómetro personal es opcional, con comprobaciones libres. La última misión revela un censo después de cerrar la decisión. Aralia y sus datos son ficticios. Las figuras muestran presencia, no número de animales. Puedes usar el teclado: Tab cambia de zona y Enter o Espacio compra o retira.</p><div class="modal-actions"><button class="primary" id="help-back">Volver al mapa</button></div>`);$('#help-back').addEventListener('click',closeModal);}
function modelInfo(){openModal('SELECCIÓN DE RESERVAS',`<h2 class="modal-title">Minimizar el coste cumpliendo las metas.</h2><div class="model-copy"><p>Cada unidad i puede seleccionarse (xᵢ = 1) o dejarse fuera (xᵢ = 0). Cada zona comprada contribuye a la meta de cada especie. En las dos primeras misiones, su aporte es 1 si la especie está presente y 0 si está ausente. En la tercera, el aporte es la probabilidad de presencia.</p><div class="formula">Minimizar ∑ costeᵢ · xᵢ<br>∑ aporteᵢₛ · xᵢ ≥ metaₛ, para cada especie s<br>xᵢ ∈ {0, 1}</div><p>Es un modelo binario de selección de reservas, dentro de la programación lineal entera mixta (MILP). Las tres misiones mantienen esta formulación. La suma de probabilidades por especie da el número esperado de zonas ocupadas. La meta de la última misión se formula sobre esa suma.</p><p>GLPK / glpk.js resuelve el modelo real en tu navegador. Solo se muestra un óptimo MILP cuando GLPK devuelve un certificado GLP_OPT. Si falla, se identifica una referencia por programación dinámica exacta independiente.</p><p>El país, los costes y las contribuciones de hábitat son ficticios y didácticos. La última misión usa probabilidades ficticias de ocupación. El censo simula un resultado binario por cada par de zona y especie, con sorteos independientes y detección perfecta. El solver solo conoce las probabilidades. Comprobar no revela la red de referencia ni el censo. Tras cerrar explícitamente la decisión se genera un censo compartido y se evalúan ambas redes. No se resuelve un modelo robusto ni se garantiza cumplir las metas bajo todos los escenarios. El tutorial de 6 zonas es independiente del mapa de 12. Las metas son de representación, no una garantía de persistencia poblacional. El juego no ejecuta R ni multiscape.</p><p><a href="./vendor/LICENSE" target="_blank" rel="noopener">Licencia del solver</a> · <a href="./reserve-model.js" target="_blank" rel="noopener">Datos y formulación</a>.</p></div><div class="modal-actions"><button class="primary" id="model-back">Volver al juego</button></div>`);$('#model-back').addEventListener('click',closeModal);}

$('#mission-nav').addEventListener('click',e=>{const b=e.target.closest('[data-round]');if(b)setRound(Number(b.dataset.round));});$('#brief').addEventListener('click',showBrief);$('#help').addEventListener('click',help);$('#model-info').addEventListener('click',modelInfo);
$('#species-layers').addEventListener('click',e=>{const b=e.target.closest('[data-layer]');if(b)setLayer(b.dataset.layer);});$('#species-trackers').addEventListener('click',e=>{const b=e.target.closest('[data-layer]');if(b)setLayer(b.dataset.layer);});$('#close-parcel').addEventListener('click',()=>{inspected=-1;render();});
$('#map-shell').addEventListener('click',e=>{if(dragged){dragged=false;return;}const zone=e.target.closest('[data-cell]');if(zone)toggleUnit(Number(zone.dataset.cell));});
$('#map-shell').addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){const zone=e.target.closest('[data-cell]');if(zone){e.preventDefault();if(!e.repeat)toggleUnit(Number(zone.dataset.cell));}}});
$('#map').addEventListener('pointerover',e=>{if($('#parcel-details').open)return;const zone=e.target.closest('[data-cell]');if(e.pointerType==='mouse'&&zone){inspected=Number(zone.dataset.cell);inspect();}});
$('#map').addEventListener('focusin',e=>{const zone=e.target.closest('[data-cell]');if(zone){inspected=Number(zone.dataset.cell);inspect();}});
for(const name of ['player','optimal','changes'])$('#view-'+name).addEventListener('click',()=>{if(name==='player'||coach().revealed){view=name;render();}});
$('#undo').addEventListener('click',()=>{if(!evaluating&&!decisionClosed()&&history[state.round].length&&view==='player'){coach().optimalReached=false;hintShown=null;state.plans[state.round]=history[state.round].pop();goalPops=[];lastChange=null;render();}});$('#reset').addEventListener('click',()=>{if(!evaluating&&!decisionClosed()&&ownPlan().some(Boolean)&&view==='player'){startAttempt();coach().optimalReached=false;hintShown=null;history[state.round].push([...ownPlan()]);state.plans[state.round]=emptyPlan(round());inspected=-1;lastChange=null;render();toast('Red vacía. Puedes deshacer para recuperar tu selección.');}});
$('#show-data').addEventListener('change',e=>{showData=e.target.checked;renderMap();});$('#show-costs').addEventListener('change',e=>{showCosts=e.target.checked;renderMap();});$('#show-borders').addEventListener('change',e=>{showBorders=e.target.checked;renderMap();});
for(const basis of ['forecast','survey'])$('#basis-'+basis).addEventListener('click',()=>{
 if(!decisionClosed())return;
 dataBasis=basis;
 if(basis==='survey'){view='player';layer='all';}
 render();
});
function changeZoom(delta){zoom=Math.max(1,Math.min(2.2,Math.round((zoom+delta)*10)/10));renderMap();}$('#zoom-in').addEventListener('click',()=>changeZoom(.2));$('#zoom-out').addEventListener('click',()=>changeZoom(-.2));$('#zoom-fit').addEventListener('click',()=>{zoom=1;renderMap();});
$('#map-viewport').addEventListener('pointerdown',e=>{dragged=false;if(e.pointerType==='mouse'&&e.button===0)dragStart={x:e.clientX,y:e.clientY,left:e.currentTarget.scrollLeft,top:e.currentTarget.scrollTop};});$('#map-viewport').addEventListener('pointermove',e=>{if(!dragStart)return;const dx=e.clientX-dragStart.x,dy=e.clientY-dragStart.y;if(Math.abs(dx)+Math.abs(dy)>7){dragged=true;e.currentTarget.scrollLeft=dragStart.left-dx;e.currentTarget.scrollTop=dragStart.top-dy;}});window.addEventListener('pointerup',()=>{dragStart=null;});
function attemptProgress() {
 const c=coach(),r=round();
 const fromStarter=Boolean(r.challenge&&!c.previousCheck);
 const previous=fromStarter?{kind:'starter',cost:evaluateReserve(startingPlan(r),r).cost}:c.previousCheck;
 return {...checkProgress(c.lastCheck,previous),fromStarter};
}

function coachMessage(){
 const c=coach(),x=c.lastCheck,compact=matchMedia('(max-width:760px)').matches;
 if(hintShown?.round===round().id&&hintShown.key===planKey(ownPlan()))return 'Pista: '+hintShown.message;
 if(round().challenge&&!x){
  if(planKey(ownPlan())===planKey(startingPlan(round())))return 'La red inicial cumple las cuatro metas. ¿Qué zonas cambiarías?';
  return 'Reorganiza tu red para cumplir las cuatro metas por 20 créditos o menos.';
 }
 if(!checkedCurrent())return x?(compact?'Red modificada · vuelve a comprobar.':'Red modificada · pulsa Comprobar para conocer la nueva distancia.'):evaluateReserve(ownPlan(),round()).feasible?(compact?'¡Metas cumplidas! Comprueba tu coste.':'¡Red conseguida! Comprobar te dice cuánto puedes mejorar sin enseñar la solución.'):(round().uncertainty?'Los porcentajes se suman por especie.':'Pulsa una especie para ver dónde está.');
 if(x.kind==='missing'){const message=checkReserve(ownPlan(),round()).message;return compact?message.replace('Aún faltan','Faltan').replace('. Completa las metas antes de comparar el coste.',''):message;}
 const p=attemptProgress();
 const basis=p.fromStarter?'la red inicial':'tu intento anterior';
 const change=p.saving===null?(c.previousCheck?'La red anterior estaba incompleta. ':'Primer intento válido. '):p.saving>0?`Has ahorrado ${p.saving} créditos frente a ${basis} (${p.previousCost} → ${p.currentCost}). `:p.saving<0?`Este intento cuesta ${-p.saving} créditos más que ${basis} (${p.previousCost} → ${p.currentCost}). `:`Mismo coste que ${basis}. `;
 return change+(x.kind==='optimal'?`¡Mínimo ${x.method==='MILP'?'certificado por el MILP':'exacto'} alcanzado!`:`Te ${x.gap===1?'falta 1 crédito':`faltan ${x.gap} créditos`} para el mínimo${round().uncertainty?' previsto':''}.`);
}
function renderCheckProgress(){
 const c=coach(),x=c.lastCheck,p=attemptProgress(),hintActive=hintShown?.round===round().id&&hintShown.key===planKey(ownPlan());
 const visible=checkedCurrent()&&x.kind!=='missing'&&!decisionClosed()&&view==='player'&&!hintActive;
 $('#check-progress').hidden=!visible;$('#scenario-status').hidden=visible;
 document.body.classList.toggle('has-check-progress',visible);
 if(!visible)return;
 const label=p.saving===null?'Coste comprobado':p.saving<0?'Coste de más':p.fromStarter?'Ahorro desde el inicio':'Ahorro este intento';
 const value=p.saving===null?p.currentCost:Math.abs(p.saving),detail=p.saving===null?(c.previousCheck?'Anterior incompleto':'Primer intento válido'):`${p.previousCost} → ${p.currentCost} cr`;
 const certificate=x.method==='MILP'?'Mínimo certificado por el MILP':'Mínimo exacto alcanzado';
 $('#check-progress').innerHTML=`<div class="check-metric ${p.saving>0?'check-saved':p.saving<0?'check-spent':''}"><span>${label}</span><strong>${value} <small>cr</small></strong><small>${detail}</small></div><div class="check-metric ${p.gap===0?'check-saved':'check-gap'}"><span>Hasta el mínimo${round().uncertainty?' previsto':''}</span><strong>${p.gap} <small>cr</small></strong><small>${p.gap===0?certificate:'Manteniendo todas las metas'}</small></div>`;
}
function renderCoach(){
 const c=coach(),valid=checkedCurrent()&&c.lastCheck.kind!=='missing',closed=decisionClosed();
 if(!closed&&view==='player')$('#scenario-status').textContent=coachMessage();
 $('#scenario-status').classList.toggle('coach-success',!closed&&valid&&c.lastCheck.kind==='optimal');
 $('#scenario-status').classList.toggle('coach-challenge',!closed&&valid&&c.lastCheck.kind==='improve');
 $('#coach-hint').hidden=closed||view!=='player'||(valid&&c.lastCheck.kind==='optimal');$('#coach-hint').disabled=evaluating||(valid&&c.lastCheck.kind==='optimal');
 $('#coach-reveal').hidden=viewingCensus()||(!valid&&!c.revealed);$('#coach-reveal').disabled=evaluating;
 const canAdvance=round().challenge?missionComplete(state.round):valid;
 $('#coach-next').hidden=state.round===ROUNDS.length-1||!canAdvance;$('#coach-next').disabled=evaluating;
 $('#coach-survey').hidden=!round().uncertainty||closed||!valid;$('#coach-survey').disabled=evaluating;
 $('#coach-restart').textContent=round().challenge?'Volver a la red inicial':'Repetir misión desde cero';
 $('#coach-restart').disabled=evaluating||(!round().challenge&&!ownPlan().some(Boolean)&&!c.checks&&!c.hints);
 $('#timer-enabled').checked=state.timerEnabled;$('#timer-display').hidden=!state.timerEnabled;
 $('#timer-display').textContent='⏱ '+formatTime(c.elapsedMs)+(c.bestMs!==null?' · mejor '+formatTime(c.bestMs):'');
 renderCheckProgress();
}
function settleClock(){
 const now=performance.now(),c=coach(),active=state.timerEnabled&&c.started&&!c.optimalReached&&!document.hidden&&!$('#modal').open&&!evaluating&&view==='player'&&!decisionClosed();
 c.elapsedMs=advanceClock(c.elapsedMs,now-lastClockTick,active);lastClockTick=now;
}
function restartMission(){
 settleClock();const best=coach().bestMs;state.coaches[state.round]=newCoach();coach().bestMs=best;
 state.plans[state.round]=startingPlan(round());state.surveys[state.round]=null;history[state.round]=[];hintShown=null;lastChange=null;goalPops=[];view='player';dataBasis='forecast';inspected=-1;render();showBrief();
}
async function compare(){
 if(evaluating)return;if(decisionClosed()){if(!viewingCensus()){view='player';dataBasis='survey';layer='all';render();}else showCensusResults();return;}
 settleClock();const i=state.round,r=round(),plan=[...ownPlan()],c=coach();startAttempt();hintShown=null;view='player';dataBasis='forecast';lastChange=null;goalPops=[];$('#modal-body').textContent='';
 if(checkedCurrent()){render();return;}
 if(!evaluateReserve(plan,r).feasible){recordCheck(c,checkReserve(plan,r));c.optimalReached=false;render();return;}
 const challengeAlreadyComplete=r.challenge&&missionComplete(i);
 evaluating=true;render();
 try{
  const ref=await optimize(i);recordCheck(c,checkReserve(plan,r,ref));c.optimalReached=c.lastCheck.kind==='optimal';
  if(c.optimalReached&&c.timed&&state.timerEnabled&&!c.revealed&&!c.hints)c.bestMs=c.bestMs===null?c.elapsedMs:Math.min(c.bestMs,c.elapsedMs);
  if(!evaluateReserve(bestPlans[i],r).feasible||evaluateReserve(plan,r).cost<evaluateReserve(bestPlans[i],r).cost)bestPlans[i]=[...plan];
  if(r.challenge&&!challengeAlreadyComplete&&missionComplete(i)){
   toast(c.optimalReached?'¡Coste mínimo alcanzado!':`¡Reto cumplido! Te quedan ${c.lastCheck.gap} cr hasta el mínimo.`);
  }
 }catch(error){console.error(error);toast('No se pudo completar la comprobación. Tu red sigue guardada.');}
 finally{evaluating=false;render();}
}
async function requestHint(){
 if(evaluating||decisionClosed()||view!=='player')return;
 settleClock();const r=round(),plan=[...ownPlan()],i=state.round;startAttempt();evaluating=true;render();
 try{const ref=evaluateReserve(plan,r).feasible?await optimize(i):null,hint=reserveHint(plan,r,ref);if(hint.kind!=='optimal')coach().hints++;hintShown={...hint,key:planKey(plan),round:r.id};}
 catch(error){console.error(error);toast('No se pudo preparar la pista.');}
 finally{evaluating=false;render();}
}
function showCensusResults(){
 const r=round(),s=state.surveys[state.round];if(!s)return;
 const census=revealSurvey(r,s.seed);
 openModal('CENSO REVELADO',`${personalSurveyResult(s.plan,r,census)}<div class="modal-actions"><button class="primary" id="survey-map">Volver a mi mapa</button><button class="secondary" id="survey-restart">Repetir misión</button></div>`);
 $('#survey-map').addEventListener('click',()=>{view='player';dataBasis='survey';layer='all';render();closeModal();});
 $('#survey-restart').addEventListener('click',restartMission);
}
async function commitSurvey(){
 if(evaluating||!round().uncertainty||decisionClosed())return;
 if(!evaluateReserve(ownPlan(),round()).feasible){compare();return;}
 settleClock();const i=state.round,r=round(),plan=[...ownPlan()];evaluating=true;render();
 try{const ref=await optimize(i);state.surveys[i]={seed:crypto.getRandomValues(new Uint32Array(1))[0],plan,reference:{...ref,plan:[...ref.plan]}};state.plans[i]=[...plan];dataBasis='survey';view='player';layer='all';inspected=-1;hintShown=null;lastChange=null;save();}
 catch(error){console.error(error);toast('No se pudo cerrar el censo. Tu red sigue guardada.');}
 finally{evaluating=false;render();}
 if(decisionClosed())$('#compare').focus({preventScroll:true});
}
$('#compare').addEventListener('click',compare);
$('#coach-hint').addEventListener('click',requestHint);$('#coach-reveal').addEventListener('click',showSolution);$('#coach-next').addEventListener('click',()=>setRound(state.round+1));$('#coach-survey').addEventListener('click',commitSurvey);$('#coach-restart').addEventListener('click',restartMission);
$('#timer-enabled').addEventListener('change',e=>{settleClock();state.timerEnabled=e.target.checked;if(ownPlan().some(Boolean)&&!coach().started){coach().started=true;coach().timed=false;}lastClockTick=performance.now();renderCoach();save();});
document.addEventListener('visibilitychange',()=>{settleClock();save();});
setInterval(()=>{settleClock();$('#timer-display').textContent='⏱ '+formatTime(coach().elapsedMs)+(coach().bestMs!==null?' · mejor '+formatTime(coach().bestMs):'');if(state.timerEnabled&&performance.now()-lastClockSave>5000){save();lastClockSave=performance.now();}},500);
render();const mapSize=new ResizeObserver(()=>{fitMapSize();renderCoach();});mapSize.observe($('#map-viewport'));
