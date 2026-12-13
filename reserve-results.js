import {SPECIES,roundSpecies,evaluateReserve,revealSurvey} from './reserve-model.js?v=compra12';
import {icon} from './icons.js';
export function comparisonCopy(r,saving,isMILP){
 const method=isMILP?'El MILP':'La referencia exacta';
 return {title:saving===0?(r.uncertainty?'Has encontrado el coste óptimo previsto.':'Has encontrado un plan óptimo.'):`${method} ahorra ${saving} ${saving===1?'crédito':'créditos'}${r.uncertainty?' con las estimaciones':''}.`,intro:r.uncertainty?'Las dos redes se eligieron con las mismas estimaciones. Ahora se revela un censo compartido y se comprueba el cumplimiento real de las metas.':saving===0?'Tu coste coincide con el mínimo certificado. Puede haber varias combinaciones óptimas.':'Tu solución es factible. El optimizador encuentra otra combinación que cumple las mismas metas a menor coste.'};
}
export function targetChips(r){return `<div class="brief-targets">${roundSpecies(r).map(j=>`<span style="color:${SPECIES[j].color}">${icon(SPECIES[j].key)} ${SPECIES[j].name} <b>≥ ${r.targets[j]}</b></span>`).join('')}</div>`;}
export function habitatTable(player,optimal,r,{actual=false,method='MILP'}={}){
 const a=evaluateReserve(player,r),b=evaluateReserve(optimal,r),cell=(value,target)=>`<td class="${value>=target?'met':'unmet'}">${value} ${value>=target?'✓':'✗'}</td>`;
 return `<table class="habitat-check ${actual?'survey-table':''}"><caption>${actual?'Con el censo revelado: ¿qué metas se cumplen?':r.uncertainty?'Con las estimaciones: ambos planes cumplen las metas':'El intercambio completo mantiene todas las metas'}</caption><thead><tr><th>Especie</th><th>Tu plan</th><th>${actual?'Plan '+method:'Óptimo'}</th><th>Meta</th></tr></thead><tbody>${roundSpecies(r).map(j=>`<tr data-species="${j}"><th>${SPECIES[j].name}</th>${cell(a.totals[j],r.targets[j])}${cell(b.totals[j],r.targets[j])}<td>≥ ${r.targets[j]}</td></tr>`).join('')}</tbody></table>`;
}
export function surveyResult(player,optimal,r,seed,isMILP=true){
 const actual=revealSurvey(r,seed),a=evaluateReserve(player,actual),b=evaluateReserve(optimal,actual);
 return `<section class="survey-result"><h3>El censo ya está revelado</h3><p>Una misma evaluación del hábitat para las dos redes. Las reservas se eligieron antes de conocer estos valores.</p><div class="survey-scores"><div><span>Tu red</span><strong>${a.met} / ${a.totalGoals}</strong><small>metas cumplidas</small></div><div><span>${isMILP?'Red del MILP':'Referencia exacta'}</span><strong>${b.met} / ${b.totalGoals}</strong><small>metas cumplidas</small></div></div>${habitatTable(player,optimal,actual,{actual:true,method:isMILP?'MILP':'exacto'})}<p>El coste no cambia. El mínimo ${isMILP?'del MILP':'de la referencia exacta'} está certificado para las estimaciones, no para el censo revelado. Un resultado favorable en este censo puede deberse al azar; ninguno de estos planes garantiza cumplir las metas bajo todos los valores posibles.</p></section>`;
}
