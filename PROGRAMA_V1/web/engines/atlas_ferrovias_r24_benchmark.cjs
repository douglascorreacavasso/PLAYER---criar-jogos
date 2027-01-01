"use strict";
const A=require("./atlas_ferrovias_r24.js"),crypto=require("node:crypto");
const PIN={summary_sha256:"4f2f58d70467457f0c70ea61f3294739ae90b44f6bfc060510baebcd2991ce74",candidate_commit:"0b56fd3586c71da99869604084cba36524467793",candidate_blob:"6085371dfb8bdc9ae2b57e703815122dfab3fe16",binary:"dc66cb196e0bac1630bfebb7ca6af4cb070be457dd7254212f0a1d003ab30438",script:"ad0de48442e50f1ea4692923b4b6bb353414fa94d4882f77b09b64d323cd4005",traces:{40321:"51e2307c5513c8aca790c42c0993c3311285062a03b27c50a81e16fa9a497c65",57311:"fcaf5b8dd56b751cf9d0fd41dc40c5bc73fa92205d36e6d97048f5695491d101",81273:"a16082a792be4cac08c3af006657882f4f7cd8f75ef4364aa82103ddff74427b"}};
const int=x=>Number.isSafeInteger(x)&&x>=0;
function validate(o){
 if(crypto.createHash("sha256").update(JSON.stringify(o)).digest("hex")!==PIN.summary_sha256)throw Error("summary digest mismatch");
 if(o?.schema!=="player.openttd.observation.summary/1"||o.source.binary_sha256!==PIN.binary||o.source.script_sha256!==PIN.script||o.source.raw_trace_reverification!==true||o.sessions?.length!==3)throw Error("untrusted summary");
 const seen=new Set();for(const s of o.sessions){
  if(seen.has(s.seed)||PIN.traces[s.seed]!==s.trace_sha256||(s.seed===40321?"calibration":"heldout")!==s.role||![s.seed,s.route_tiles,s.initial_cash,s.loan,s.depot_cost,s.vehicle_cost,s.capacity,s.orders,s.after_build_cash,s.max_reported_quarter_cargo,s.max_reported_quarter_income,s.final_balance].every(int)||!Array.isArray(s.station_costs)||s.station_costs.length!==2||!s.station_costs.every(int)||!Array.isArray(s.links_costs)||!s.links_costs.every(int)||s.route_tiles<1||s.capacity<1||s.orders!==2||s.started!==true||s.first_delivery_sample!==null&&(!int(s.first_delivery_sample)||s.first_delivery_sample<1||s.first_delivery_sample>40)||s.first_positive_income!==null&&!int(s.first_positive_income))throw Error("invalid session");
  if((s.first_delivery_sample===null)!==(s.max_reported_quarter_cargo===0)||s.first_delivery_sample===null&&s.max_reported_quarter_income!==0||s.first_positive_income!==null&&s.first_positive_income>s.max_reported_quarter_income)throw Error("inconsistent observed delivery");
  seen.add(s.seed);
 }return o;
}
function validateRaw(o,raw){
 validate(o);if(!Array.isArray(raw)||raw.length!==3)throw Error("trace set missing");const seen=new Set();
 for(const t of raw){const s=o.sessions.find(x=>x.seed===t.seed);if(!s||seen.has(t.seed)||t.returncode!==0||!Array.isArray(t.lines)||crypto.createHash("sha256").update(JSON.stringify(t.lines)).digest("hex")!==s.trace_sha256||t.trace_sha256!==s.trace_sha256)throw Error("trace digest mismatch");seen.add(t.seed);
  const samples=t.lines.filter(x=>x.startsWith("BENCH sample=")).map(line=>Object.fromEntries([...line.matchAll(/([A-Za-z]+)=(-?\d+)/g)].map(m=>[m[1],Number(m[2])])));
  if(samples.length!==40||samples.some((x,i)=>x.sample!==i)||samples.at(-1).balance!==s.final_balance||Math.max(...samples.map(x=>x.delivered))!==s.max_reported_quarter_cargo||Math.max(...samples.map(x=>x.income))!==s.max_reported_quarter_income)throw Error("trace counters mismatch");
  const first=samples.find(x=>x.delivered>0&&x.income>0);if((first?.sample??null)!==s.first_delivery_sample||(first?.income??null)!==s.first_positive_income)throw Error("trace first observed mismatch");
  const capacity=t.lines.find(x=>x.startsWith("BENCH vehicle bought="));if(!capacity?.includes("capacity="+s.capacity))throw Error("trace capacity mismatch");
 }
 return true;
}
function frozenCalibration(o){validate(o);const c=o.sessions.find(x=>x.role==="calibration");if(c.first_delivery_sample===null||c.first_positive_income===null)throw Error("no calibration event");return Object.freeze({seed:c.seed,route:c.route_tiles,sample:c.first_delivery_sample,capacity:c.capacity,vehicleCost:c.vehicle_cost,depotCost:c.depot_cost,firstIncome:c.first_positive_income});}
function baseline(plans){
 const g=A.create("pomar");for(const a of plans.pomar){if(!g.act(a))throw Error("native baseline plan invalid");}
 const v=g.view();return {status:v.status,nativeTime:v.nativeTime,day:v.day,delivered:v.delivered,transferred:v.transferred,roadCapacity:v.vehicles.find(x=>x.type==="road").cap,railCapacity:v.vehicles.find(x=>x.type==="rail").cap,net:v.net,comparability:"HOLD: freight/fruit abstract game, not native OpenTTD passenger bus; day is not a 370-tick sample; units, economics and transfer not comparable"};
}
function compare(o,plans,raw){
 validateRaw(o,raw);const model=frozenCalibration(o),base=baseline(plans);
 const reports=o.sessions.map(s=>{
  const sum=[...s.station_costs,...s.links_costs,s.depot_cost,s.vehicle_cost].reduce((a,b)=>a+b,0); // receipt accounting, not learned price forecast
  const pred={capacity:model.capacity,vehicleCost:model.vehicleCost,depotCost:model.depotCost,firstDeliverySample:Math.ceil(model.sample*s.route_tiles/model.route),deliveredWithin40:Math.ceil(model.sample*s.route_tiles/model.route)<=40,firstFullLoadIncome:model.firstIncome};
  const deliveryObserved=s.first_delivery_sample!==null;
  const observed={firstDeliverySample:s.first_delivery_sample,deliveredWithin40:deliveryObserved,capacity:s.capacity,firstFullLoadIncome:s.first_positive_income,reportedQuarterMaxCargo:s.max_reported_quarter_cargo,reportedQuarterMaxIncome:s.max_reported_quarter_income,finalBalance:s.final_balance};
  const matches={receiptCash:s.initial_cash-sum===s.after_build_cash,capacity:pred.capacity===s.capacity,vehicleCost:pred.vehicleCost===s.vehicle_cost,depotCost:pred.depotCost===s.depot_cost,deliveryOccurrence:pred.deliveredWithin40===deliveryObserved,deliveryTiming:deliveryObserved?pred.firstDeliverySample===s.first_delivery_sample:!pred.deliveredWithin40,firstIncome:s.first_positive_income===null?"NOT_COMPARABLE":pred.firstFullLoadIncome===s.first_positive_income};
  return {seed:s.seed,role:s.role,prediction:pred,observation:observed,checks:matches,timingError:deliveryObserved?Math.abs(pred.firstDeliverySample-s.first_delivery_sample):null};
 });
 const ho=reports.filter(r=>r.role==="heldout"),pass=ho.every(r=>r.checks.deliveryOccurrence&&r.checks.deliveryTiming&&r.checks.capacity&&r.checks.receiptCash);
 return {schema:"player.openttd.benchmark-adapter/1",source:PIN,baseline:base,model,observations:reports,heldoutPassed:pass,learningAdmitted:false,decision:"HOLD",reason:"One calibration and two heldouts; three raw traces reverified, freight/road domains differ, route length alone insufficient, no transfer in original; never infer income/profit or sum quarter maxima.",productionChanged:false};
}
module.exports={PIN,validate,validateRaw,frozenCalibration,baseline,compare};
