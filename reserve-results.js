import {SPECIES,roundSpecies,evaluateReserve,revealSurvey,formatCoverage} from './reserve-model.js?v=presencia15';
import {icon} from './icons.js';
export function comparisonCopy(r,saving,isMILP){
 const method=isMILP?'El MILP':'La referencia exacta';
 return {title:saving===0?(r.uncertainty?'Has encontrado el coste óptimo previsto.':'Has encontrado un plan óptimo.'):`${method} ahorra ${saving} ${saving===1?'crédito':'créditos'}${r.uncertainty?' con las estimaciones':''}.`,intro:r.uncertainty?'Las dos redes usan las mismas estimaciones. El cumplimiento con el censo se evalúa por separado.':saving===0?'Tu coste coincide con el mínimo certificado. Puede haber varias combinaciones óptimas.':'Tu solución es factible. El optimizador encuentra otra combinación que cumple las mismas metas a menor coste.'};
}
export function targetChips(r){return `<div class="brief-targets">${roundSpecies(r).map(j=>`<span style="color:${SPECIES[j].color}">${icon(SPECIES[j].key)} ${SPECIES[j].name} <b>≥ ${formatCoverage(r,r.targets[j])}</b></span>`).join('')}</div>`;}
export function surveyProgress(plan, forecastRound, censusRound) {
 const forecast = evaluateReserve(plan, forecastRound);
 const observed = evaluateReserve(plan, censusRound);
 const species = roundSpecies(censusRound).map(index => ({
  index,
  expected: formatCoverage(forecastRound, forecast.totals[index]),
  observed: observed.totals[index],
  target: censusRound.targets[index],
  fellShort: forecast.totals[index] >= forecastRound.targets[index] &&
   observed.totals[index] < censusRound.targets[index],
 }));
 return {species, met: observed.met};
}

export function personalSurveyResult(plan, forecastRound, censusRound) {
 const {species, met} = surveyProgress(plan, forecastRound, censusRound);
 const rows = species.map(({index, expected, observed, target, fellShort}) => {
  const status = fellShort ? 'Dejó de cumplirse' : observed >= target ? 'Cumplida' : 'Pendiente';
  return `<tr class="${fellShort ? 'survey-goal-lost' : ''}"><th scope="row">${SPECIES[index].name}</th><td>${expected}</td><td>${observed}</td><td>${target}</td><td>${status}</td></tr>`;
 }).join('');
 return `<h2 class="modal-title">Tu red en el censo</h2><p class="modal-intro">${met} de ${species.length} metas cumplidas en las zonas que compraste.</p><table class="habitat-check survey-personal-table"><caption>Zonas con presencia por especie</caption><thead><tr><th>Especie</th><th>Previsión</th><th>Censo</th><th>Meta</th><th>Resultado</th></tr></thead><tbody>${rows}</tbody></table>`;
}

export function habitatTable(player,optimal,r,{actual=false,method='MILP'}={}){
 const a=evaluateReserve(player,r),b=evaluateReserve(optimal,r),cell=(value,target)=>`<td class="${value>=target?'met':'unmet'}">${formatCoverage(r,value)} ${value>=target?'✓':'✗'}</td>`;
 const caption=actual?'Zonas con presencia en el censo':r.uncertainty?'Zonas con presencia esperada':'Zonas con presencia tras el intercambio';
 return `<table class="habitat-check ${actual?'survey-table':''}"><caption>${caption}</caption><thead><tr><th>Especie</th><th>Tu plan</th><th>${actual?'Plan '+method:'Óptimo'}</th><th>Meta</th></tr></thead><tbody>${roundSpecies(r).map(j=>`<tr data-species="${j}"><th>${SPECIES[j].name}</th>${cell(a.totals[j],r.targets[j])}${cell(b.totals[j],r.targets[j])}<td>≥ ${formatCoverage(r,r.targets[j])}</td></tr>`).join('')}</tbody></table>`;
}
export function surveyResult(player,optimal,r,seed,isMILP=true){
 const actual=revealSurvey(r,seed),a=evaluateReserve(player,actual),b=evaluateReserve(optimal,actual);
 return `<section class="survey-result"><h3>Presencias reveladas</h3><p>Ambas redes se evalúan con las mismas presencias del censo simulado. Las reservas se eligieron antes de conocerlas.</p><div class="survey-scores"><div><span>Tu red</span><strong>${a.met} / ${a.totalGoals}</strong><small>metas cumplidas</small></div><div><span>${isMILP?'Red del MILP':'Referencia exacta'}</span><strong>${b.met} / ${b.totalGoals}</strong><small>metas cumplidas</small></div></div>${habitatTable(player,optimal,actual,{actual:true,method:isMILP?'MILP':'exacto'})}<p>El coste mínimo se calculó con las probabilidades de presencia. Las metas se pueden cumplir en promedio y quedar cortas en un censo concreto.</p></section>`;
}
