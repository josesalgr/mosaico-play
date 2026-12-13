import {ROUNDS,evaluateReserve} from './reserve-model.js?v=progreso14';
import {restoreCoach} from './reserve-coach.js?v=progreso14';
export const campaignStorageKey='mosaico-reserves-v3';
const safePlan=(p,r)=>r.units.map((_,i)=>p?.[i]==='protect'?'protect':null);
export function restoreCampaign(current,legacy){
 const byId=[2,3].includes(current?.version)?current.missions:null;
 const plans=ROUNDS.map((r,i)=>safePlan(byId?.[r.id]?.plan??(i===0?legacy?.plans?.[i]:null),r));
 const bestPlans=ROUNDS.map((r,i)=>safePlan(byId?.[r.id]?.best??(i===0?legacy?.bestPlans?.[i]:null),r));
 const seen=ROUNDS.map((r,i)=>byId?.[r.id]?.seen===true||(!byId&&i===0&&legacy?.seen?.[i]===true));
 const coaches=ROUNDS.map(r=>restoreCoach(byId?.[r.id]?.coach,r));
 const surveys=ROUNDS.map((r,i)=>{
  const s=byId?.[r.id]?.survey;
  if(!r.uncertainty||!s||!Number.isInteger(s.seed)||s.seed<0||s.seed>0xffffffff||!Array.isArray(s.plan)||s.plan.length!==r.units.length)return null;
  const plan=safePlan(s.plan,r);if(!evaluateReserve(plan,r).feasible)return null;
  const ref=s.reference;if(!ref||!['MILP','exact'].includes(ref.method)||!Array.isArray(ref.plan)||ref.plan.length!==r.units.length)return null;
  const referencePlan=safePlan(ref.plan,r),evaluation=evaluateReserve(referencePlan,r);
  if(!evaluation.feasible||evaluation.cost!==ref.cost||ref.status!=='optimal')return null;
  const reference={plan:referencePlan,cost:ref.cost,method:ref.method,status:'optimal',time:Number.isFinite(ref.time)?ref.time:0};
  plans[i]=[...plan];return {seed:s.seed,plan,reference};
 });
 const index=ROUNDS.findIndex(r=>r.id===current?.roundId);
 return {round:index>=0?index:0,plans,bestPlans,seen,surveys,coaches,timerEnabled:current?.timerEnabled===true};
}
export function serializeCampaign(state,bestPlans){
 return {version:3,timerEnabled:state.timerEnabled===true,roundId:ROUNDS[state.round].id,missions:Object.fromEntries(ROUNDS.map((r,i)=>[r.id,{plan:state.plans[i],best:bestPlans[i],seen:state.seen[i],survey:state.surveys[i],coach:state.coaches[i]}]))};
}
