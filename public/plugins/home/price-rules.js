// B2075: the rules of paid furniture, for the page and the server. A bought piece is the player's: it keeps its row on the server
// (server/pieces.mjs) with what was paid, stands in one home at a time or in the store room (Laos), and can go from home to home.
// Where it stands is no money matter: only buying takes money and only selling gives some back, never more than was paid.
import {prices} from './prices.js'
export const classes={vaba:'Tasuta',odav:'Odav',tavaline:'Tavaline',luksus:'Luksus'}
const of=new Map(Object.entries(prices).flatMap(([cls,list])=>Object.entries(list).map(([t,price])=>[t,{cls,price}])))
export const priceOf=t=>of.get(t)?.price||0 // 0: free, as all the furniture from before B2075
export const classOf=t=>of.get(t)?.cls||'vaba'
export const back=10*60000,part=.5 // sold within ten minutes the whole price comes back, later half
export const saleOf=(paid,at,now)=>now-at<back?paid:Math.floor(paid*part)
export const mostPieces=600 // of one player
// How many of each paid kind a layout holds, what is set aside too: {t: n}.
export function countPaid(layout){
  const out={}
  for(const o of [...layout?.items||[],...layout?.aside||[]])if(priceOf(o.t))out[o.t]=(out[o.t]||0)+1
  return out
}
// A layout as it was kept (wire's form), without the paid pieces nobody has bought for this home: have {t: n}. The same object when all are.
export function backed(v,have){
  if(!v?.more)return v
  const left={...have};let cut=false
  const keep=o=>{const t=Array.isArray(o)?o[0]:o?.t;if(!priceOf(t))return true;if(left[t]>0){left[t]--;return true}cut=true;return false}
  const more={i:(Array.isArray(v.more.i)?v.more.i:[]).filter(keep),a:(Array.isArray(v.more.a)?v.more.a:[]).filter(keep)}
  return cut?{...v,more}:v
}
export const eur=n=>n.toLocaleString('et-EE')+'\u00a0€'
