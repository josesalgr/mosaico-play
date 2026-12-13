import {SPECIES} from './model.js';
export {SPECIES};
export const COUNTRY={name:'Aralia',width:1200,height:800,boundary:[[170,105],[430,45],[750,65],[1030,165],[1140,360],[1040,575],[815,745],[460,745],[220,635],[95,430],[100,255]]};
export const RIVER=[[640,65],[590,180],[740,280],[720,410],[670,505],[790,620],[690,745]];
export function insideCountry([x,y]){let inside=false;const p=COUNTRY.boundary;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
function random(seed){let n=seed>>>0;return ()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296;};}
function clipHalfPlane(poly,a,b,c){const out=[];for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],dp=a*p[0]+b*p[1]-c,dq=a*q[0]+b*q[1]-c;if(dp<=1e-8)out.push(p);if(dp<0&&dq>0||dp>0&&dq<0){const t=dp/(dp-dq);out.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);}}return out;}
export function partition(points){return points.map((p,i)=>{let polygon=COUNTRY.boundary.map(p=>[...p]);points.forEach((q,j)=>{if(i!==j)polygon=clipHalfPlane(polygon,2*(q[0]-p[0]),2*(q[1]-p[1]),q[0]**2+q[1]**2-p[0]**2-p[1]**2);});return polygon;});}
function makeUnits(points, data) {
 const polygons = partition(points);
 return data.map(([cost, v], i) => ({
  id: `Z${i + 1}`, name: 'Zona', cost, v, center: points[i], polygon: polygons[i]
 }));
}

const introPoints = [[300,205],[565,180],[885,235],[330,505],[645,475],[900,565]];
const intro = makeUnits(introPoints, [
 [6, [1,0,0,1]],
 [5, [1,1,0,0]],
 [3, [0,0,1,0]],
 [4, [1,0,0,1]],
 [5, [0,1,1,0]],
 [2, [0,0,0,1]],
]);

const mainlandPoints = [
 [250,188],[465,145],[693,163],[934,222],
 [206,402],[438,377],[694,378],[980,420],
 [330,601],[535,632],[752,646],[924,578],
];
const mainland = makeUnits(mainlandPoints, [
 [6, [1,0,0,1]],
 [5, [1,1,0,0]],
 [4, [0,1,1,0]],
 [5, [0,0,1,0]],
 [4, [1,0,0,1]],
 [6, [1,0,1,1]],
 [5, [0,1,0,1]],
 [3, [0,0,1,0]],
 [3, [1,0,0,0]],
 [4, [0,0,1,1]],
 [5, [0,1,1,0]],
 [2, [0,1,0,0]],
]);
// Probability coefficients are integer tenths of a zone.
const probabilities = [
 [9,0,2,9],
 [9,5,0,3],
 [2,9,5,0],
 [0,0,9,2],
 [9,0,0,5],
 [5,2,9,9],
 [0,9,2,9],
 [0,0,9,3],
 [5,0,2,0],
 [3,0,5,9],
 [0,9,9,0],
 [0,5,3,0],
];
const uncertain = mainland.map((unit, i) => ({...unit, v: probabilities[i]}));
export const ROUNDS = [
 {
  id: 'aralia-presence-6', name: 'Primeras reservas', short: 'Inicio', units: intro,
  targets: [1,1,1,1],
  news: 'Cuatro especies, seis zonas. Un 1 indica presencia y un 0, ausencia. Protege al menos una zona con presencia de cada especie.',
  change: 'Una zona con presencia por especie · consigue la red al menor coste',
  lesson: 'Una misma reserva cuenta para todas las especies que están presentes en ella.',
 },
 {
  id: 'aralia-presence-12', name: 'Recupera cuatro créditos', short: 'Ahorrar', units: mainland,
  targets: [2,2,2,2], challenge: {starterZones: [0,1,2,3,4], costGoal: 20},
  news: 'Recibes una red de 24 créditos que ya protege dos zonas con presencia de cada especie. Reorganízala para gastar 20 o menos y conservar las cuatro metas.',
  change: 'Tu red inicial cumple las cuatro metas. Recupera 4 créditos con un intercambio.',
  lesson: 'En la red inicial, cada reserva cubre una meta que se perdería al retirarla por sí sola. Un intercambio de varias reservas permite cumplir las mismas metas con menos coste.',
 },
 {
  id: 'aralia-occurrence-12', name: 'Lo que revela el censo', short: 'Censo', units: uncertain,
  targets: [20,20,20,20], valueScale: 10, uncertainty: true,
  news: 'Ahora solo tienes probabilidades de presencia. Para cada especie, busca dos zonas ocupadas en promedio. Suma las probabilidades de sus zonas elegidas. Por ejemplo, 90 % + 90 % + 50 % equivale a 2,3 zonas esperadas.',
  change: 'Suma las probabilidades por especie · cierra tu plan para revelar presencias',
  lesson: 'El MILP minimiza el coste bajo las metas esperadas. La presencia observada puede variar de un censo a otro.',
 },
];

// Draw each zone-species pair once using a common seed, after the player commits.
export function revealSurvey(round, seed) {
 if (!round.uncertainty) throw Error('Esta misión no tiene incertidumbre');
 if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw Error('Semilla de censo inválida');
 const rng = random(seed);
 return {
  ...round, uncertainty: false, revealed: true, valueScale: 1,
  targets: round.targets.map(target => target / round.valueScale),
  forecast: round.units.map(unit => unit.v.map(value => 100 * value / round.valueScale)),
  units: round.units.map(unit => ({
   ...unit, v: unit.v.map(value => Number(rng() < value / round.valueScale))
  })),
 };
}

export function formatCoverage(round, value) {
 return (value / (round.valueScale ?? 1)).toLocaleString('es-ES', { maximumFractionDigits: 1 });
}
export function zoneValue(round, value) {
 return round.uncertainty ? `${100 * value / round.valueScale}%` : String(value);
}

export const roundSpecies=r=>r.targets.flatMap((t,j)=>t>0?[j]:[]);
export const emptyPlan=r=>r.units.map(()=>null);
export function startingPlan(round) {
 const zones = round.challenge?.starterZones ?? [];
 return round.units.map((_, index) => zones.includes(index) ? 'protect' : null);
}
export const combinationCount=r=>(2n**BigInt(r.units.length)).toLocaleString('es-ES');
export function evaluateReserve(plan,r){let cost=0,count=0,valid=plan.length===r.units.length,totals=[0,0,0,0];r.units.forEach((u,i)=>{if(!plan[i])return;if(plan[i]!=='protect'){valid=false;return;}cost+=u.cost;count++;u.v.forEach((v,j)=>totals[j]+=v);});const species=roundSpecies(r),met=species.filter(j=>totals[j]>=r.targets[j]).length;return {cost,count,totals,valid,met,totalGoals:species.length,feasible:valid&&met===species.length};}
export function assessReserveAction({plan,round:r,view='player'},action,index){
 if(view==='closed')return {allowed:false,reason:'La decisión está cerrada. Compara los datos previstos y el censo revelado.'};
 if(view!=='player')return {allowed:false,reason:'Vuelve a «Tu plan» para elegir reservas.'};
 if(!['protect','erase'].includes(action))return {allowed:false,reason:'En estas rondas eliges qué unidades proteger.'};
 if(!Number.isInteger(index)||index<0||index>=r.units.length)return {allowed:false,reason:'Suelta la ficha sobre una unidad del país.'};
 const cell=r.units[index],before=evaluateReserve(plan,r),selected=plan[index]==='protect';
 if(action==='protect'&&selected)return {allowed:false,reason:'Esta zona ya está en tu red de reservas.'};
 if(action==='erase'&&!selected)return {allowed:false,reason:'Esta zona no está seleccionada.'};
 const candidate=[...plan];candidate[index]=action==='protect'?'protect':null;const after=evaluateReserve(candidate,r);
 const benefits=roundSpecies(r).flatMap(j=>{const delta=after.totals[j]-before.totals[j];return delta?[`${SPECIES[j].name} ${delta>0?'+':''}${formatCoverage(r,delta)}`]:[];}).join(' · ');
 return {allowed:true,cell,cost:action==='protect'?cell.cost:0,delta:after.cost-before.cost,totalBefore:before.cost,totalAfter:after.cost,benefits,completed:roundSpecies(r).filter(j=>before.totals[j]<r.targets[j]&&after.totals[j]>=r.targets[j]),habitat:action==='protect'?cell.v:[0,0,0,0],replaces:selected?'protect':null};
}
export function buildReserveMILP(g,r){return {name:r.id,objective:{direction:g.GLP_MIN,name:'coste',vars:r.units.map((u,i)=>({name:`protect_${i}`,coef:u.cost}))},binaries:r.units.map((_,i)=>`protect_${i}`),subjectTo:roundSpecies(r).map(j=>({name:`habitat_${j}`,vars:r.units.flatMap((u,i)=>u.v[j]?[{name:`protect_${i}`,coef:u.v[j]}]:[]),bnds:{type:g.GLP_LO,lb:r.targets[j],ub:0}}))};}
// Independent dynamic program over capped targets, without enumerating subsets.
export function solveReserveExact(r){
 const multipliers=[1];for(let j=1;j<4;j++)multipliers[j]=multipliers[j-1]*(r.targets[j-1]+1);
 const encode=t=>t.reduce((key,v,j)=>key+v*multipliers[j],0),decode=key=>r.targets.map((t,j)=>Math.floor(key/multipliers[j])%(t+1));
 let states=new Map([[0,{cost:0,mask:0n}]]);
 for(let i=0;i<r.units.length;i++){const u=r.units[i],next=new Map(states);for(const [key,state] of states){const t=decode(key),newKey=encode(t.map((v,j)=>Math.min(r.targets[j],v+u.v[j]))),cost=state.cost+u.cost;if(!next.has(newKey)||next.get(newKey).cost>cost)next.set(newKey,{cost,mask:state.mask|(1n<<BigInt(i))});}states=next;}
 const best=states.get(encode(r.targets));if(!best)throw Error('Ronda sin solución factible');
 return {cost:best.cost,plan:r.units.map((_,i)=>best.mask&(1n<<BigInt(i))?'protect':null),method:'exact',status:'optimal'};
}
export function reserveComparison(player,optimal,r){
 const removed=r.units.flatMap((u,i)=>player[i]&&!optimal[i]?[i]:[]),added=r.units.flatMap((u,i)=>optimal[i]&&!player[i]?[i]:[]),kept=r.units.flatMap((u,i)=>optimal[i]&&player[i]?[i]:[]);
 const removedCost=removed.reduce((s,i)=>s+r.units[i].cost,0),addedCost=added.reduce((s,i)=>s+r.units[i].cost,0);
 let plan=[...player];const steps=[{plan:[...plan],cost:evaluateReserve(plan,r).cost,text:'Tu plan inicial',changed:null}];
 for(const i of removed){plan[i]=null;steps.push({plan:[...plan],cost:evaluateReserve(plan,r).cost,text:`Retirar una reserva: −${r.units[i].cost}`,changed:i});}
 for(const i of added){plan[i]='protect';steps.push({plan:[...plan],cost:evaluateReserve(plan,r).cost,text:`Incorporar una reserva: +${r.units[i].cost}`,changed:i});}
 return {removed,added,kept,removedCost,addedCost,saving:removedCost-addedCost,steps};
}
