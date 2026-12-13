import {SPECIES} from './model.js';
export {SPECIES};
export const COUNTRY={name:'Aralia',width:1200,height:800,boundary:[[170,105],[430,45],[750,65],[1030,165],[1140,360],[1040,575],[815,745],[460,745],[220,635],[95,430],[100,255]]};
export const RIVER=[[640,65],[590,180],[740,280],[720,410],[670,505],[790,620],[690,745]];
export function insideCountry([x,y]){let inside=false;const p=COUNTRY.boundary;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
function random(seed){let n=seed>>>0;return ()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296;};}
function clipHalfPlane(poly,a,b,c){const out=[];for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],dp=a*p[0]+b*p[1]-c,dq=a*q[0]+b*q[1]-c;if(dp<=1e-8)out.push(p);if(dp<0&&dq>0||dp>0&&dq<0){const t=dp/(dp-dq);out.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);}}return out;}
export function partition(points){return points.map((p,i)=>{let polygon=COUNTRY.boundary.map(p=>[...p]);points.forEach((q,j)=>{if(i!==j)polygon=clipHalfPlane(polygon,2*(q[0]-p[0]),2*(q[1]-p[1]),q[0]**2+q[1]**2-p[0]**2-p[1]**2);});return polygon;});}
function spreadPoints(n,seed){const rng=random(seed),points=[];for(let k=0;k<n;k++){let best,score=-1;for(let t=0;t<350;t++){const p=[155+rng()*905,125+rng()*560];if(!insideCountry(p))continue;const distance=points.length?Math.min(...points.map(q=>(p[0]-q[0])**2+(p[1]-q[1])**2)):1;const edge=Math.min(p[0]-95,1140-p[0],p[1]-45,745-p[1]);const s=distance*Math.min(1,edge/100);if(s>score){best=p;score=s;}}points.push(best);}return points;}
function gaussian(x,y,cx,cy,rx,ry){return Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2));}
function riverDistance(x,y){let distance=Infinity;for(let i=1;i<RIVER.length;i++){const a=RIVER[i-1],b=RIVER[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));distance=Math.min(distance,Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy));}return distance;}
function generateUnits(n,seed){const rng=random(seed+900),points=spreadPoints(n,seed),polygons=partition(points);return points.map(([x,y],i)=>{
 const habitat=[Math.max(gaussian(x,y,310,220,340,270),gaussian(x,y,320,565,230,200)),Math.exp(-((riverDistance(x,y)/145)**2)),Math.max(gaussian(x,y,920,240,290,230),gaussian(x,y,510,650,300,190)),Math.max(gaussian(x,y,480,425,260,230),gaussian(x,y,920,565,230,210))];
 const v=habitat.map(value=>Math.max(0,Math.min(5,Math.round((value-.18)*5.5+(rng()-.5)*.8))));if(!v.some(Boolean))v[habitat.indexOf(Math.max(...habitat))]=1;
 return {id:`Z${String(i+1).padStart(2,'0')}`,name:`Unidad ${String(i+1).padStart(2,'0')}`,cost:3+Math.floor(rng()*7)+Math.floor(Math.max(...v)/3),v,center:[x,y],polygon:polygons[i]};
});}
const introPoints=[[300,205],[565,180],[885,235],[330,505],[645,475],[900,565]],introPolygons=partition(introPoints);
const intro=[[8,[5,0,0,0]],[7,[2,3,0,0]],[6,[0,4,0,0]],[5,[3,0,0,0]],[6,[2,2,0,0]],[4,[0,2,0,0]]].map(([cost,v],i)=>({id:`Z0${i+1}`,name:`Unidad 0${i+1}`,cost,v,center:introPoints[i],polygon:introPolygons[i]}));
const puzzlePoints=[[290,200],[550,180],[880,230],[275,470],[560,430],[870,470],[510,650],[820,650]],puzzlePolygons=partition(puzzlePoints);
const puzzleData=[[5,[5,0,0,0]],[4,[2,2,0,0]],[5,[0,0,5,0]],[4,[4,0,1,0]],[5,[1,4,1,0]],[4,[0,2,3,0]],[4,[2,1,2,0]],[3,[0,3,1,0]]];
const mainland=puzzleData.map(([cost,v],i)=>({id:`Z${i+1}`,name:'Zona',cost,v,center:puzzlePoints[i],polygon:puzzlePolygons[i]}));
const newPrices=mainland.map(u=>({...u,cost:u.cost+(u.v[1]>=3?4:u.v[0]>=3?-1:0)}));
const estimates=newPrices.map((u,i)=>u.v.map(v=>{const radius=Math.min(v,[0,1,2][i%3]);return [v-radius,v+radius];}));
export const ROUNDS=[
 {id:'aralia-6',name:'Primeras reservas',short:'Inicio',units:intro,targets:[4,4,0,0],news:'Consigue 4 unidades de hábitat para el búho y la rana. Después intenta gastar menos sin perder las metas.',change:'Primer logro: consigue una red · después mejora su coste',lesson:'Dos reservas que se complementan pueden cumplir las metas con menos coste que dos especialistas caros.'},
 {id:'aralia-combine-8',name:'El falso chollo',short:'Combinar',units:mainland,targets:[4,4,4,0],news:'Tres especies, ocho zonas. Una compra barata puede salir cara si obliga a comprar otras para completar la red.',change:'8 zonas · búho, rana y mariposa · busca complementariedad',lesson:'El precio de una zona se entiende dentro de la combinación completa: lo barato por separado puede formar una red cara.'},
 {id:'aralia-prices-8',name:'La red de ayer',short:'Costes',units:newPrices,targets:[4,4,4,0],previousCosts:mainland.map(u=>u.cost),news:'La misma tierra tiene nuevos precios: las zonas que aportan al menos 3 a la rana suben 4 créditos. Entre las demás, las que aportan al menos 3 al búho bajan 1. Prueba tu red anterior y reorganízala.',change:'Mismas 8 zonas y metas · nuevos precios',lesson:'Una red que antes era óptima puede dejar de serlo al cambiar los precios.'},
 {id:'aralia-targets-8',name:'Un poco más de hábitat',short:'Metas',units:newPrices,targets:[6,5,5,0],news:'Ahora hacen falta 6 unidades para el búho y 5 para la rana y la mariposa. Conservamos el mapa y los precios. ¿Te basta con añadir una reserva o conviene reorganizar?',change:'Mismo mapa y precios · metas 6, 5 y 5',lesson:'El MILP comprueba intercambios completos; reorganizar puede ser mejor que añadir compras al plan anterior.'},
 {id:'aralia-uncertainty-8',name:'Lo que revela el censo',short:'Censo',units:newPrices,targets:[6,5,5,0],uncertainty:{bounds:estimates},news:'Los aportes son estimaciones. Algunas zonas se conocen bien y otras tienen rangos más amplios, visibles en el mapa. Comprobar compara las estimaciones sin cerrar tu plan. Cuando decidas, cierra la red y revela el censo.',change:'Estimación [mín–máx] · comprueba antes de cerrar tu decisión',lesson:'El mínimo está certificado para las estimaciones. El censo es el mismo para las dos redes; un resultado favorable aislado puede deberse al azar.'}
];
// One reproducible census shared by both plans, drawn only after the decision.
export function revealSurvey(r,seed){
 if(!r.uncertainty)throw Error('Esta misión no tiene incertidumbre');
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Semilla de censo inválida');
 const rng=random(seed);
 return {...r,uncertainty:null,revealed:true,forecast:r.units.map(u=>u.v),surveyBounds:r.uncertainty.bounds,units:r.units.map((u,i)=>({...u,v:r.uncertainty.bounds[i].map(([lo,hi])=>lo+Math.floor(rng()*(hi-lo+1)))}))};
}
export const roundSpecies=r=>r.targets.flatMap((t,j)=>t>0?[j]:[]);
export const emptyPlan=r=>r.units.map(()=>null);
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
 const benefits=roundSpecies(r).flatMap(j=>{const delta=after.totals[j]-before.totals[j];return delta?[`${SPECIES[j].name} ${delta>0?'+':''}${delta}`]:[];}).join(' · ');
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
