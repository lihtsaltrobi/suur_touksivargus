// B862: baking in the flat's kitchen. Pure rules for the pantry kept per player name:
// ingredients bought at Toidupood 62, bakes made at the kitchen counter or stove.

export const ingredients={
  jahu:{name:'jahu',unit:'pakk',price:2},suhkur:{name:'suhkur',unit:'pakk',price:2},munad:{name:'munad',unit:'karp',price:3},
  piim:{name:'piim',unit:'pakk',price:2},või:{name:'või',unit:'pakk',price:3},õunad:{name:'õunad',unit:'kott',price:3},
  kaneel:{name:'kaneel',unit:'purk',price:2},pärm:{name:'pärm',unit:'pakk',price:1},mesi:{name:'mesi',unit:'purk',price:4},
  // B864: grown in the Toompark garden (garden-rules.js), not sold at the stand.
  rabarber:{name:'rabarber',unit:'kimp',garden:true},maasikad:{name:'maasikad',unit:'karp',garden:true},
  sõstrad:{name:'sõstrad',unit:'karp',garden:true},viinamarjad:{name:'viinamarjad',unit:'kobar',garden:true},
  // B1561: grown at Lapitalu in Kiili (farm-rules.js), not sold at the stand.
  kartulid:{name:'kartulid',unit:'kilo',farm:true},porgandid:{name:'porgandid',unit:'kimp',farm:true},kapsas:{name:'kapsas',unit:'pea',farm:true},
  tomatid:{name:'tomatid',unit:'karp',farm:true},kurgid:{name:'kurgid',unit:'tükk',farm:true},
}
// heal: health the bake gives back when eaten; ms: time in the oven.
export const recipes={
  kaneelisaiad:{name:'Kaneelisaiad',need:{jahu:2,piim:1,või:1,suhkur:1,kaneel:1,pärm:1},heal:30,ms:4000},
  õunakook:{name:'Õunakook',need:{jahu:1,suhkur:1,munad:1,või:1,õunad:2},heal:35,ms:4500},
  pannkoogid:{name:'Pannkoogid',need:{jahu:1,piim:2,munad:1},heal:20,ms:3000},
  piparkoogid:{name:'Piparkoogid',need:{jahu:2,suhkur:1,või:1,mesi:1,kaneel:1},heal:25,ms:5000},
  rabarberikook:{name:'Rabarberikook',need:{jahu:1,suhkur:2,munad:1,või:1,rabarber:2},heal:35,ms:4500},
  marjapirukas:{name:'Marjapirukas',need:{jahu:2,suhkur:1,või:1,sõstrad:1,maasikad:1,viinamarjad:1},heal:40,ms:5000},
  // B1561: from the Lapitalu harvest.
  köögiviljavorm:{name:'Köögiviljavorm',need:{kartulid:2,porgandid:1,kapsas:1,või:1},heal:35,ms:5000},
  aedviljapirukas:{name:'Aedviljapirukas',need:{jahu:1,munad:1,tomatid:1,kurgid:1},heal:30,ms:4500},
  // B1562: with milk and eggs from the Lapitalu animals (farm-animals-rules.js), or from the stand.
  ahjuomlett:{name:'Ahjuomlett',need:{munad:2,piim:1,tomatid:1},heal:25,ms:3500},
  kartulipuder:{name:'Kartulipuder',need:{kartulid:2,piim:1,või:1},heal:25,ms:3500},
}
export const most=99
export const fresh=()=>({have:{},bakes:{},oven:null})
const count=n=>Number.isInteger(n)&&n>0?Math.min(n,most):0
// Clean copy of a saved pantry: unknown keys and bad numbers are dropped.
export function revive(o){
  const p=fresh()
  if(!o||typeof o!=='object')return p
  for(const [list,known] of [['have',ingredients],['bakes',recipes]])
    for(const [k,n] of Object.entries(o[list]||{}))if(Object.hasOwn(known,k)&&count(n))p[list][k]=count(n)
  const v=o.oven
  if(v&&Object.hasOwn(recipes,v.k)&&Number.isFinite(v.done))p.oven={k:v.k,done:v.done}
  return p
}
// One row per ingredient of the recipe: how many it needs and how many are in the pantry.
export const rows=(p,k)=>Object.entries(recipes[k].need).map(([i,need])=>({k:i,name:ingredients[i].name,need,have:p.have[i]||0,ok:(p.have[i]||0)>=need}))
export const canBake=(p,k)=>!!recipes[k]&&!p.oven&&rows(p,k).every(r=>r.ok)
export function buy(p,stats,k){
  const item=ingredients[k]
  if(!item?.price||stats.money<item.price||(p.have[k]||0)>=most)return false
  stats.money-=item.price;p.have[k]=(p.have[k]||0)+1;return true
}
// Takes the ingredients at once and puts the bake in the oven. A second call while
// it bakes is refused, so a double click never takes them twice.
export function bake(p,k,now){
  if(!canBake(p,k))return false
  for(const [i,n] of Object.entries(recipes[k].need)){p.have[i]-=n;if(!p.have[i])delete p.have[i]}
  p.oven={k,done:now+recipes[k].ms};return true
}
// The finished bake moves from the oven to the pantry; returns its key once.
export function collect(p,now){
  if(!p.oven||now<p.oven.done)return null
  const {k}=p.oven;p.oven=null;p.bakes[k]=Math.min(most,(p.bakes[k]||0)+1);return k
}
export const progress=(p,now)=>p.oven?Math.max(0,Math.min(1,1-(p.oven.done-now)/recipes[p.oven.k].ms)):0
// Eating one returns the health it gives back, or 0 when there is none.
export function eat(p,k,stats){
  if(!p.bakes[k])return 0
  if(!--p.bakes[k])delete p.bakes[k]
  stats.health=Math.min(100,stats.health+recipes[k].heal);return recipes[k].heal
}
// The baking stand in Toidupood 62, in the shop's frame (errand-rules.js shop), and where a buyer stands.
export const stand={x:-2.6,z:-1.7}
export const standSpot={x:stand.x,z:stand.z-1.25}
