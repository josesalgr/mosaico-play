import {SPECIES,roundSpecies,formatCoverage} from './reserve-model.js?v=atlas18';
import {portrait,gold,crest} from './field-icons.js?v=alegria21';

const credits=n=>`${n} ${n===1?'crédito':'créditos'}`;
const back=label=>`<button class="primary" id="check-back">${label}</button>`;

export function missingReport(r,e){
 const missing=roundSpecies(r).filter(j=>e.totals[j]<r.targets[j]);
 const title=missing.length===1?'Te falta una meta':`Te faltan ${missing.length} metas`;
 const rows=missing.map(j=>{
  const amount=formatCoverage(r,r.targets[j]-e.totals[j]);
  const unit=r.uncertainty?'':amount==='1'?' zona':' zonas';
  const count=`${formatCoverage(r,e.totals[j])} / ${formatCoverage(r,r.targets[j])}`;
  return `<button class="check-species" data-find="${j}" style="--tint:${SPECIES[j].color}">
   ${portrait(j)}<span><b>${SPECIES[j].name}</b><span class="check-track"><i style="width:${100*e.totals[j]/r.targets[j]}%"></i></span></span>
   <span class="check-deficit"><b>Falta${r.targets[j]-e.totals[j]>(r.valueScale??1)?'n':''} ${amount}${unit}</b><small>${count}</small></span><span aria-hidden="true">›</span>
  </button>`;
 }).join('');
 return `<section class="check-sheet">
  <h2 id="check-title">${title}</h2>
  <p>${e.met} de ${e.totalGoals} metas cumplidas${r.uncertainty?' en la previsión':''} · Coste de tu plan <b>${credits(e.cost)}</b></p>
  <div class="check-list">${rows}</div>
  <p class="check-advice">${r.uncertainty?'Las cantidades son zonas esperadas. ':''}Pulsa una especie para verla en el mapa. Completa todas las metas para comparar costes.</p>
  <div class="check-buttons">${back('Volver al mapa')}</div>
 </section>`;
}

function progressLine(p){
 const basis=p.fromStarter?'la red inicial':'tu intento anterior';
 if(p.saving===null)return p.previousCost===null?'Primer intento válido. Este será tu punto de partida.':'Tu intento anterior no cubría todas las metas. Ahora sí.';
 if(p.saving===0)return p.fromStarter?'Tu plan cuesta lo mismo que la red inicial.':`Tu plan cuesta lo mismo que el anterior (${credits(p.currentCost)}).`;
 const change=p.saving>0?`Has ahorrado ${credits(p.saving)}`:`Gastas ${credits(-p.saving)} más`;
 return `<b>${change}</b> frente a ${basis} (${p.previousCost} → ${p.currentCost} cr).`;
}

// This report only receives totals and costs, never the reference selection.
export function costReport(r,e,p,method){
 const optimal=p.gap===0,min=e.cost-p.gap,forecast=r.uncertainty;
 const benchmark=method==='MILP'?'Óptimo MILP':'Mínimo exacto';
 const title=optimal?'¡Has alcanzado el óptimo!':`<span>Estás a <em>${credits(p.gap)}</em></span> del óptimo`;
 const medal=optimal?`<svg viewBox="0 0 48 48" aria-hidden="true">${crest(24,24,46)}</svg>`:`<svg viewBox="0 0 32 32" aria-hidden="true">${gold}</svg>`;
 const status=optimal?'Ninguna red que cumpla las metas cuesta menos.':`Puedes gastar un <b>${Math.round(100*p.gap/e.cost)} % menos</b> y mantener todas las metas.`;
 const comparison=`<div class="check-costs">
  <div><span>Tu plan</span><strong>${e.cost} cr</strong><span class="check-track"><i style="width:${100*min/e.cost}%"></i></span></div>
  <div><span>${benchmark}</span><strong>${min} cr</strong><span class="check-track"><i style="width:${100*min/e.cost}%"></i></span></div>
 </div>`;
 const challenge=r.challenge?.costGoal;
 const passed=challenge&&e.cost<=challenge;
 const note=challenge?(passed?`✓ Reto cumplido · ${challenge} créditos o menos`:`Para superar el reto de ${challenge} créditos aún debes ahorrar ${credits(e.cost-challenge)}.`):forecast?'El óptimo usa las probabilidades. El censo sigue oculto.':'';
 const next=forecast?'<button id="check-survey">Cerrar plan y revelar censo</button>':'<button id="check-next">Siguiente misión →</button>';
 const actions=optimal?back('Volver al mapa')+next:(!challenge||passed?next:'')+back('Mejorar mi plan');
 return `<section class="check-sheet ${optimal?'check-win':''}">
  <div class="check-heading">${medal}<h2 id="check-title">${title}</h2></div>
  <div class="check-covered">${roundSpecies(r).map(j=>portrait(j)).join('')}<b>${e.met} de ${e.totalGoals} metas cumplidas${forecast?' en la previsión':''}</b></div>
  ${comparison}
  <p class="check-verdict">${status}</p>
  ${optimal&&p.previousCost===null?'':`<p class="check-history">${progressLine(p)}</p>`}
  ${note?`<p class="check-note">${note}</p>`:''}
  <div class="check-buttons">${actions}</div>
 </section>`;
}
