// B1695: the page's side of a speeding fine: the server takes it (server/fines.mjs), sized there by the same rules
// (speed-checks-rules.js judge). A request {fine:{seq,kind:'stop'|'camera',kmh,limit,cam?}} is answered {fine:{ack,ok,took,fine,
// over}}; the purse comes by itself (purse.js). Without a server the purse is the page's own and pays here.
import {judge} from './speed-checks-rules.js'

export function makeFines({wait=globalThis.setTimeout,patience=6000}={}){
  let link=null,seq=0
  const waiting=new Map()
  return {
    bind(l){link=l},
    // done({took, fine, over}) once it is paid; nothing when the server lets it pass or does not answer.
    pay(kind,kmh,limit,cam,done){
      const j=judge(kmh,limit)
      if(!j||!link)return false
      if(!link.online()){done({...j,took:link.local(j.fine)});return true}
      const n=++seq
      waiting.set(n,done)
      link.send({fine:{seq:n,kind,kmh:Math.round(kmh),limit,...cam!=null&&{cam}}})
      wait(()=>waiting.delete(n),patience)
      return true
    },
    receive(o){
      const done=o&&waiting.get(o.ack)
      if(!done)return
      waiting.delete(o.ack)
      if(o.ok===true)done({took:o.took,fine:o.fine,over:o.over,...o.warned===true&&{warned:true}})
    }
  }
}
export const fines=makeFines()
export function bindNet(net,stats){
  fines.bind({send:o=>net.send(o),online:()=>!!net.online,local(n){const took=Math.min(n,Math.max(0,stats.money));stats.money-=took;return took}})
  net.onFine=o=>fines.receive(o)
}
