import {assessMissionAction} from './missions.js';
import {CELLS,options,evaluate} from './model.js';

export function assessDrop({plan,level,view='player',mission},action,index){
 if(mission)return assessMissionAction({plan,mission,view},action,index);
 if(view!=='player')return {allowed:false,reason:'Vuelve a «Tu plan» para intervenir.'};
 if(!['protect','restore','erase'].includes(action))return {allowed:false,reason:'Elige una acción.'};
 if(!Number.isInteger(index)||index<0||index>=CELLS.length)return {allowed:false,reason:'Suéltala sobre una parcela del mapa.'};
 const cell=CELLS[index],previous=options(cell,level).find(o=>o.action===plan[index]);
 if(action==='restore'&&level===0)return {allowed:false,reason:'Restauración disponible en el reto 2.'};
 const next=action==='erase'?null:options(cell,level).find(o=>o.action===action);
 if(action!=='erase'&&!next)return {allowed:false,reason:'Solo se pueden restaurar las zonas degradadas.',cell};
 if(action==='erase'&&!previous)return {allowed:false,reason:'Esta parcela no tiene una intervención.',cell};
 if(previous?.action===action)return {allowed:false,reason:`${cell.id} ya está ${action==='restore'?'restaurada':'protegida'}.`,cell};
 const total=evaluate(plan,level).cost,delta=(next?.cost??0)-(previous?.cost??0);
 return {allowed:true,cell,cost:next?.cost??0,delta,totalBefore:total,totalAfter:total+delta,habitat:next?.v??[0,0,0,0],replaces:previous?.action??null};
}
