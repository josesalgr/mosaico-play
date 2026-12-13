import {CELLS,SPECIES,options} from './model.js';

const all=CELLS.map((_,i)=>i);
export const RIVER_NODES=[2,3,6,10,15,11,7,14];
// Every edge joins planning units sharing a boundary in the actual map.
export const RIVER_EDGES=[[2,3],[2,6],[3,6],[3,10],[3,15],[6,10],[10,15],[10,11],[10,7],[15,11],[11,7],[11,14],[7,14]];
export const MISSIONS=[
 {id:'refugios',name:'Los primeros refugios',short:'Aprender',level:0,budget:16,active:[0,1,2,4,6,15],targets:[3,3,0,0],
  story:'La reserva acaba de abrir. Solo puedes negociar con seis parcelas del valle. Consigue hábitat para el búho y la rana antes de gastar tus 16 créditos.',
  lesson:'Una parcela puede aportar a varias metas. Busca lugares que se complementen.',time:'1 minuto'},
 {id:'reservas',name:'El presupuesto no alcanza para todo',short:'Reservas',level:0,budget:40,active:all,targets:[6,6,6,6],
  story:'Ahora decides sobre todo el valle. Tienes 40 créditos para asegurar hábitat de las cuatro especies. Cuanto menos gastes, más recursos quedarán disponibles.',
  lesson:'La parcela con más hábitat no siempre forma parte de la combinación más barata.',time:'2–3 minutos'},
 {id:'restaurar',name:'Una segunda oportunidad',short:'Restaurar',level:1,budget:25,active:all,targets:[6,6,6,6],
  story:'El presupuesto baja a 25 créditos. Puedes recuperar cuatro zonas degradadas. Restaurar incluye asegurar la parcela; su resultado se evalúa dentro de diez años.',
  lesson:'Ahora eliges dónde actuar y qué acción realizar. Restaurar sustituye a proteger, sin pagar ambas.',time:'2–3 minutos'},
 {id:'rio',name:'Que el río siga conectado',short:'Conectar',level:1,budget:36,active:all,targets:[6,6,6,6],river:true,
  story:'Tienes 36 créditos. Además de las cuatro metas, asegura una cadena de parcelas ribereñas desde la laguna A3 hasta la turbera D3. Los tramos sin hábitat de rana necesitan restauración.',
  lesson:'La cantidad de hábitat no basta para cumplir esta misión: también importa cómo se conectan sus parcelas.',time:'3 minutos'}
];
export const missionSpecies=m=>m.targets.flatMap((t,j)=>t>0?[j]:[]);
export function missionOptions(m,i){return m.active.includes(i)?options(CELLS[i],m.level):[];}
export function riverEligible(plan,m,i){return RIVER_NODES.includes(i)&&missionOptions(m,i).some(o=>o.action===plan[i]&&o.v[1]>0);}
export function riverStatus(plan,m){
 if(!m.river)return {connected:true,reached:[],eligible:[]};
 const eligible=RIVER_NODES.filter(i=>riverEligible(plan,m,i)),reached=new Set();
 if(eligible.includes(2)){
  reached.add(2);let changed=true;
  while(changed){changed=false;for(const [a,b] of RIVER_EDGES){if(eligible.includes(a)&&eligible.includes(b)){
   if(reached.has(a)&&!reached.has(b)){reached.add(b);changed=true;}
   if(reached.has(b)&&!reached.has(a)){reached.add(a);changed=true;}
  }}}
 }
 return {connected:reached.has(14),reached:[...reached],eligible};
}
export function evaluateMission(plan,m){
 let cost=0,totals=[0,0,0,0],count=0,restored=0,valid=true;
 CELLS.forEach((c,i)=>{if(!plan[i])return;const o=missionOptions(m,i).find(o=>o.action===plan[i]);if(!o){valid=false;return;}
  cost+=o.cost;count++;restored+=Number(o.action==='restore');o.v.forEach((v,j)=>totals[j]+=v);
 });
 const species=missionSpecies(m),met=species.filter(j=>totals[j]>=m.targets[j]).length,river=riverStatus(plan,m);
 return {cost,totals,count,restored,met,totalGoals:species.length,remaining:m.budget-cost,withinBudget:cost<=m.budget,valid,river,
  feasible:valid&&cost<=m.budget&&met===species.length&&river.connected};
}
export function assessMissionAction({plan,mission:m,view='player'},action,index){
 if(view!=='player')return {allowed:false,reason:'Vuelve a «Tu plan» para intervenir.'};
 if(!['protect','restore','erase'].includes(action))return {allowed:false,reason:'Elige una acción.'};
 if(!Number.isInteger(index)||index<0||index>=CELLS.length)return {allowed:false,reason:'Suéltala sobre una parcela del mapa.'};
 if(!m.active.includes(index))return {allowed:false,reason:'Esta parcela queda fuera de esta misión.'};
 const cell=CELLS[index],previous=missionOptions(m,index).find(o=>o.action===plan[index]);
 if(action==='restore'&&m.level===0)return {allowed:false,reason:'Restauración disponible desde la misión 3.'};
 const next=action==='erase'?null:missionOptions(m,index).find(o=>o.action===action);
 if(action!=='erase'&&!next)return {allowed:false,reason:'Solo se pueden restaurar las zonas degradadas.',cell};
 if(action==='erase'&&!previous)return {allowed:false,reason:'Esta parcela no tiene una intervención.',cell};
 if(previous?.action===action)return {allowed:false,reason:`${cell.id} ya tiene esa intervención.`,cell};
 const before=evaluateMission(plan,m),candidate=[...plan];candidate[index]=next?.action??null;
 const after=evaluateMission(candidate,m);
 if(after.cost>m.budget)return {allowed:false,reason:`Faltan ${after.cost-m.budget} créditos. Retira otra intervención para liberar presupuesto.`,cell};
 const benefits=missionSpecies(m).flatMap(j=>{const delta=after.totals[j]-before.totals[j];return delta?[`${SPECIES[j].name} ${delta>0?'+':''}${delta}`]:[];}).join(' · ');
 return {allowed:true,cell,cost:next?.cost??0,delta:after.cost-before.cost,totalBefore:before.cost,totalAfter:after.cost,
  remaining:after.remaining,benefits,completed:missionSpecies(m).filter(j=>before.totals[j]<m.targets[j]&&after.totals[j]>=m.targets[j]),
  habitat:next?.v??[0,0,0,0],replaces:previous?.action??null};
}
export function buildMissionMIP(g,m){
 const decision=CELLS.flatMap((c,i)=>missionOptions(m,i).map(o=>({name:`${o.action}_${i}`,coef:o.cost})));
 const constraints=missionSpecies(m).map(j=>({name:`habitat_${j}`,vars:CELLS.flatMap((c,i)=>missionOptions(m,i).map(o=>({name:`${o.action}_${i}`,coef:o.v[j]}))).filter(v=>v.coef>0),bnds:{type:g.GLP_LO,lb:m.targets[j],ub:0}}));
 for(const i of m.active)constraints.push({name:`una_accion_${i}`,vars:missionOptions(m,i).map(o=>({name:`${o.action}_${i}`,coef:1})),bnds:{type:g.GLP_UP,lb:0,ub:1}});
 constraints.push({name:'presupuesto',vars:decision,bnds:{type:g.GLP_UP,lb:0,ub:m.budget}});
 const bounds=[];
 if(m.river){
  const arcs=RIVER_EDGES.flatMap(([a,b])=>[[a,b],[b,a]]);
  for(const [a,b] of arcs){
   const name=`flujo_${a}_${b}`;bounds.push({name,type:g.GLP_DB,lb:0,ub:1});
   for(const node of [a,b])constraints.push({name:`cap_${a}_${b}_${node}`,vars:[{name,coef:1},...missionOptions(m,node).filter(o=>o.v[1]>0).map(o=>({name:`${o.action}_${node}`,coef:-1}))],bnds:{type:g.GLP_UP,lb:0,ub:0}});
  }
  for(const node of RIVER_NODES)constraints.push({name:`balance_${node}`,vars:arcs.flatMap(([a,b])=>a===node?[{name:`flujo_${a}_${b}`,coef:1}]:b===node?[{name:`flujo_${a}_${b}`,coef:-1}]:[]),bnds:{type:g.GLP_FX,lb:node===2?1:node===14?-1:0,ub:node===2?1:node===14?-1:0}});
 }
 return {name:`mosaico_${m.id}`,objective:{direction:g.GLP_MIN,name:'coste',vars:decision},binaries:decision.map(v=>v.name),subjectTo:constraints,bounds};
}
// Independent exhaustive reference with positive-cost and budget pruning.
export function solveMissionExact(m){
 let best=null;const plan=CELLS.map(()=>null);
 function visit(k,cost){
  if(cost>m.budget||best&&cost>=best.cost)return;
  if(k===m.active.length){if(evaluateMission(plan,m).feasible)best={plan:[...plan],cost};return;}
  const i=m.active[k];plan[i]=null;visit(k+1,cost);
  for(const o of missionOptions(m,i)){plan[i]=o.action;visit(k+1,cost+o.cost);}plan[i]=null;
 }
 visit(0,0);if(!best)throw Error('Misión sin solución factible');
 return {...best,method:'exact',status:'optimal'};
}
export function comparisonSteps(player,optimal,m){
 const changes=[...CELLS.flatMap((c,i)=>player[i]&&player[i]!==optimal[i]?[{index:i,action:null}]:[]),...CELLS.flatMap((c,i)=>optimal[i]&&player[i]!==optimal[i]?[{index:i,action:optimal[i]}]:[])];
 let plan=[...player];const steps=[{plan:[...plan],cost:evaluateMission(plan,m).cost,text:'Tu plan inicial'}];
 for(const change of changes){plan[change.index]=change.action;steps.push({plan:[...plan],cost:evaluateMission(plan,m).cost,text:`${change.action==='restore'?'Restaurar':change.action==='protect'?'Proteger':'Retirar'} ${CELLS[change.index].id}`});}
 return steps;
}
