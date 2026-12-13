import {roundSpecies,evaluateReserve,reserveComparison,formatCoverage,SPECIES} from './reserve-model.js?v=presencia15';
export const planKey=p=>p.map(x=>x==='protect'?'1':'0').join('');
export const newCoach=()=>({checks:0,hints:0,revealed:false,lastCheck:null,previousCheck:null,elapsedMs:0,started:false,timed:false,optimalReached:false,bestMs:null});
function restoreCheck(x,r){
 if(!x||typeof x.key!=='string'||x.key.length!==r.units.length||!/^[01]+$/.test(x.key)||!['missing','improve','optimal'].includes(x.kind)||!Number.isFinite(x.cost)||x.cost<0)return null;
 if(x.kind!=='missing'&&(!Number.isFinite(x.gap)||x.gap<0))return null;
 return {key:x.key,kind:x.kind,cost:x.cost,gap:x.kind==='missing'?null:x.gap,method:['MILP','exact'].includes(x.method)?x.method:null};
}
export function restoreCoach(raw,r){
 const c=newCoach();if(!raw||typeof raw!=='object')return c;
 for(const key of ['checks','hints'])c[key]=Number.isSafeInteger(raw[key])&&raw[key]>=0?raw[key]:0;
 for(const key of ['revealed','started','timed','optimalReached'])c[key]=raw[key]===true;
 c.elapsedMs=Number.isFinite(raw.elapsedMs)&&raw.elapsedMs>=0?raw.elapsedMs:0;
 c.bestMs=Number.isFinite(raw.bestMs)&&raw.bestMs>=0?raw.bestMs:null;
 c.lastCheck=restoreCheck(raw.lastCheck,r);c.previousCheck=c.lastCheck?restoreCheck(raw.previousCheck,r):null;
 return c;
}
export function recordCheck(coach,check){
 if(coach.lastCheck?.key===check.key)return false;
 coach.previousCheck=coach.lastCheck?{...coach.lastCheck}:null;
 coach.lastCheck={...check};coach.checks++;return true;
}
export function checkProgress(current,previous){
 const comparable=Boolean(current&&previous&&current.kind!=='missing'&&previous.kind!=='missing');
 return {saving:comparable?previous.cost-current.cost:null,previousCost:previous?.cost??null,currentCost:current?.cost??null,gap:current?.kind==='missing'?null:current?.gap??null,comparable};
}
export function checkReserve(plan,r,reference=null){
 const e=evaluateReserve(plan,r),missing=roundSpecies(r).filter(j=>e.totals[j]<r.targets[j]);
 if(!e.feasible)return {key:planKey(plan),kind:'missing',cost:e.cost,gap:null,method:null,message:'Aún faltan '+missing.map(j=>`${formatCoverage(r,r.targets[j]-e.totals[j])} de ${SPECIES[j].name}`).join(' · ')+'. Completa las metas antes de comparar el coste.'};
 if(!reference||reference.status!=='optimal'||!evaluateReserve(reference.plan,r).feasible||evaluateReserve(reference.plan,r).cost!==reference.cost||reference.cost>e.cost)throw Error('Referencia óptima inconsistente');
 const gap=e.cost-reference.cost;
 return {key:planKey(plan),kind:gap?'improve':'optimal',cost:e.cost,gap,method:reference.method,message:gap?`¡Red conseguida! Estás a ${gap} ${gap===1?'crédito':'créditos'} del mínimo. Puedes reducir tu coste un ${Math.round(100*gap/e.cost)}%.`:`¡Has alcanzado el mínimo ${reference.method==='MILP'?'certificado por el MILP':'exacto'}! No hay una red de menor coste con estas reglas.`};
}
export function reserveHint(plan,r,reference=null){
 const e=evaluateReserve(plan,r),missing=roundSpecies(r).filter(j=>e.totals[j]<r.targets[j]);
 if(missing.length){const j=missing.sort((a,b)=>(r.targets[b]-e.totals[b])-(r.targets[a]-e.totals[a]))[0];return {kind:'coverage',focus:r.units.flatMap((u,i)=>!plan[i]&&u.v[j]>0?[i]:[]),message:`Faltan ${formatCoverage(r,r.targets[j]-e.totals[j])} de ${SPECIES[j].name}. Las zonas resaltadas aportan a esa especie. Busca una que también complemente las demás metas.`};}
 const checked=checkReserve(plan,r,reference);if(checked.gap===0)return {kind:'optimal',focus:[],message:'Tu red ya tiene coste mínimo. Puedes avanzar a la siguiente misión.'};
 const redundant=r.units.flatMap((u,i)=>{if(!plan[i])return [];const candidate=[...plan];candidate[i]=null;return evaluateReserve(candidate,r).feasible?[i]:[];}).sort((a,b)=>r.units[b].cost-r.units[a].cost);
 if(redundant.length){const i=redundant[0];return {kind:'redundant',focus:[i],message:`Esta compra es redundante: retirarla mantiene todas las metas y ahorra ${r.units[i].cost} créditos.`};}
 const removed=reserveComparison(plan,reference.plan,r).removed.sort((a,b)=>r.units[b].cost-r.units[a].cost);
 return {kind:'exchange',focus:removed.slice(0,1),message:'La zona resaltada forma parte de un intercambio de menor coste. ¿Puedes cubrir sus aportes con otra combinación? Quizá tengas que retirar e incorporar varias reservas.'};
}
export function advanceClock(elapsedMs,deltaMs,active){return elapsedMs+(active&&Number.isFinite(deltaMs)?Math.max(0,deltaMs):0);}
export function formatTime(ms){const s=Math.floor(Math.max(0,ms)/1000);return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;}
