// B874: a cotton field below the Toompark garden and a spinning-weaving shed. Pure rules for
// the stores kept per player name ('varud', a sibling of the pantry): picked cotton, woven fabric
// and when each plant has bolls again.

export const goods={puuvill:{name:'puuvill',unit:'kupar'},kangas:{name:'Kangas',unit:'rull'},palk:{name:'Palk',unit:'tk'},
  vill:{name:'Vill',unit:'kott'},hein:{name:'Hein',unit:'pall'}} // palk: B926; vill: B1562, shorn at Lapitalu, sold at the market or a farm stall (B1564, farm-trade-rules.js)
// hein: B1563, round bales from the Lapitalu meadow, fed to the animals
// What the loom makes from what; one press makes one roll.
export const weaves={kangas:{name:'Kangas',need:{puuvill:5}}}
export const most=99,plants=12,regrow=90000 // a picked plant has new bolls after 90 s
// The open grass south of the garden (no paths, trees or buildings in 16 × 14 m), see README.
export const field={x:83,z:222,a:0,place:'Toompark'}
export const plantAt=i=>({x:(i%4-1.5)*2.4,z:(Math.floor(i/4)-1)*2.6})
export const loom={x:0,z:-11} // the Ketrus shed, between the garden and the field
export const fresh=()=>({have:{},ready:Array(plants).fill(0)})
const count=n=>Number.isInteger(n)&&n>0?Math.min(n,most):0
// Clean copy of saved stores: unknown goods and bad numbers are dropped.
export function revive(o){
  const s=fresh()
  if(!o||typeof o!=='object')return s
  for(const [k,n] of Object.entries(o.have||{}))if(Object.hasOwn(goods,k)&&count(n))s.have[k]=count(n)
  if(Array.isArray(o.ready))o.ready.slice(0,plants).forEach((t,i)=>{if(Number.isFinite(t))s.ready[i]=t})
  return s
}
export const ripe=(s,i,now)=>i>=0&&i<plants&&now>=s.ready[i]
// One boll per pick; the plant grows new ones in regrow ms.
export function pick(s,i,now){
  if(!ripe(s,i,now)||(s.have.puuvill||0)>=most)return false
  s.have.puuvill=(s.have.puuvill||0)+1;s.ready[i]=now+regrow;return true
}
export const rows=(s,k)=>Object.entries(weaves[k].need).map(([g,need])=>({k:g,name:goods[g].name,need,have:s.have[g]||0,ok:(s.have[g]||0)>=need}))
export const canMake=(s,k)=>!!weaves[k]&&rows(s,k).every(r=>r.ok)&&(s.have[k]||0)<most
// Takes the cotton and adds the fabric in one step, so a double click cannot take it twice for one roll.
export function make(s,k){
  if(!canMake(s,k))return false
  for(const [g,n] of Object.entries(weaves[k].need)){s.have[g]-=n;if(!s.have[g])delete s.have[g]}
  s.have[k]=(s.have[k]||0)+1;return true
}
// "Kangas: vaja 5 puuvilla (sul on 3)"
export const label=(s,k)=>weaves[k].name+': '+rows(s,k).map(r=>'vaja '+r.need+' '+r.name+'a (sul on '+r.have+')').join(', ')
export const near=(q,o,r)=>Math.hypot(q.x-o.x,q.z-o.z)<r
export function plantNear(q){
  let best=-1,d=1.3
  for(let i=0;i<plants;i++){const e=Math.hypot(q.x-plantAt(i).x,q.z-plantAt(i).z);if(e<d){d=e;best=i}}
  return best
}
