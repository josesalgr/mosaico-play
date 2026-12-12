export const SPECIES = [
  {name:'Búho',key:'bird',color:'#496952',habitat:'bosque maduro'},
  {name:'Rana',key:'frog',color:'#397e90',habitat:'humedales'},
  {name:'Mariposa',key:'butterfly',color:'#b37a2c',habitat:'praderas'},
  {name:'Orquídea',key:'flower',color:'#9768a4',habitat:'mosaicos de hábitat'}
];
export const TARGETS=[6,6,6,6];
export const CELLS=[
  {id:'A1',name:'Bosque del norte',type:'forest',cost:8,v:[4,0,1,0]},
  {id:'A2',name:'Pinar de la ladera',type:'forest',cost:7,v:[3,0,2,0]},
  {id:'A3',name:'Laguna de los juncos',type:'wetland',cost:6,v:[0,3,0,1]},
  {id:'A4',name:'Marisma degradada',type:'degraded',cost:2,v:[0,1,0,0],restore:{cost:4,v:[0,4,0,2]}},
  {id:'B1',name:'Robledal antiguo',type:'forest',cost:9,v:[3,0,2,1]},
  {id:'B2',name:'Pradera del sol',type:'meadow',cost:5,v:[1,0,3,0]},
  {id:'B3',name:'Vega florida',type:'wetland',cost:7,v:[0,2,0,3]},
  {id:'B4',name:'Ribera degradada',type:'degraded',cost:3,v:[0,0,1,1],restore:{cost:5,v:[0,1,3,3]}},
  {id:'C1',name:'Bosque de las rocas',type:'forest',cost:5,v:[2,0,0,2]},
  {id:'C2',name:'Pradera abandonada',type:'degraded',cost:2,v:[0,0,1,0],restore:{cost:4,v:[2,0,3,2]}},
  {id:'C3',name:'Estanque del valle',type:'wetland',cost:5,v:[0,2,2,0]},
  {id:'C4',name:'Humedal de las flores',type:'wetland',cost:4,v:[0,1,0,2]},
  {id:'D1',name:'Claro de las orquídeas',type:'meadow',cost:7,v:[1,0,1,3]},
  {id:'D2',name:'Pradera de las abejas',type:'meadow',cost:6,v:[0,0,3,2]},
  {id:'D3',name:'Turbera drenada',type:'degraded',cost:2,v:[0,0,0,1],restore:{cost:5,v:[1,3,1,3]}},
  {id:'D4',name:'Soto del río',type:'forest',cost:5,v:[1,2,0,1]}
];
export const LEVELS=[
 {name:'Un lugar para cada especie',short:'Proteger',description:'Protege parcelas hasta reunir 6 unidades de hábitat para cada especie. Busca la combinación de menor coste.',lesson:'Las mejores parcelas funcionan en equipo. Una parcela con pocas especies puede aportar justo el hábitat que falta.'},
 {name:'El poder de restaurar',short:'Proteger + restaurar',description:'Mismo paisaje, mismas metas. Ahora también puedes restaurar las parcelas degradadas. ¿Podrás conservar gastando menos?',lesson:'Al incluir restauración, cambian las prioridades: importa dónde actuar y qué hacer en cada lugar.'}
];
export function options(cell,level){return [{action:'protect',cost:cell.cost,v:cell.v},...(level===1&&cell.restore?[{action:'restore',...cell.restore}]:[])];}
export function evaluate(plan,level){
 let cost=0,totals=[0,0,0,0],count=0,restored=0;
 CELLS.forEach((c,i)=>{const o=options(c,level).find(o=>o.action===plan[i]);if(o){cost+=o.cost;count++;if(o.action==='restore')restored++;o.v.forEach((v,j)=>totals[j]+=v);}});
 return {cost,totals,count,restored,feasible:totals.every((v,j)=>v>=TARGETS[j]),met:totals.filter((v,j)=>v>=TARGETS[j]).length};
}
export function buildMIP(glpk,level){
 const vars=CELLS.flatMap((c,i)=>options(c,level).map(o=>({name:`${o.action}_${i}`,coef:o.cost})));
 return {name:`Mosaico_reto_${level+1}`,objective:{direction:glpk.GLP_MIN,name:'coste',vars},binaries:vars.map(v=>v.name),subjectTo:[
 ...TARGETS.map((t,s)=>({name:`habitat_${s}`,vars:CELLS.flatMap((c,i)=>options(c,level).map(o=>({name:`${o.action}_${i}`,coef:o.v[s]}))).filter(v=>v.coef>0),bnds:{type:glpk.GLP_LO,lb:t,ub:0}})),
 ...CELLS.map((c,i)=>({name:`una_accion_${i}`,vars:options(c,level).map(o=>({name:`${o.action}_${i}`,coef:1})),bnds:{type:glpk.GLP_UP,lb:0,ub:1}}))]};
}
// Independent exact reference: dynamic programming over capped habitat targets.
export function solveExact(level){
 let states=new Map([['0,0,0,0',{cost:0,plan:[]}]]);
 for(const cell of CELLS){const next=new Map();for(const [key,state] of states){const t=key.split(',').map(Number);for(const o of [{action:null,cost:0,v:[0,0,0,0]},...options(cell,level)]){const k=t.map((v,j)=>Math.min(TARGETS[j],v+o.v[j])).join(',');const cost=state.cost+o.cost;if(!next.has(k)||next.get(k).cost>cost)next.set(k,{cost,plan:[...state.plan,o.action]});}}states=next;}
 return {...states.get(TARGETS.join(',')),method:'exact',status:'optimal'};
}
