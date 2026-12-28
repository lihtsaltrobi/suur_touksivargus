// B2066: cars of one's own (server/autod.mjs). {autod:{view:true}} answers the sender with their cars; {autod:{buy:{type,
// color,card?}}} buys one; {autod:{call:{id,x,z,a}}} brings one of theirs to the spot (within reach of the player, in the
// city), for a fee: the one standing in the city before is taken away for everybody, as a server flow's delete
// (server/msg/jasper.mjs), and the new one is made there whole, nobody driving it. A car someone drives is not taken.
import {tell} from './money.mjs'
import {spotOk,isOwn} from '../../public/autod-rules.js'

const view=(w,uid)=>{
  const state=w.room('city')
  return {cars:w.autod.list(uid).map(c=>{const v=state.values['ride:'+c.id];return {...c,out:!!v,wreck:!!v&&(v.wear>=3||!!v.sank),x:v?.x,z:v?.z,fee:w.autod.fee(c,v)}})}
}
export const autod={
  autod(m,{s,p,now,c,w}){
    const o=m.autod
    if(!o||typeof o!=='object'||!w.autod||!p.uid)return
    if(now<(c.nextAutod||0))return
    c.nextAutod=now+300
    if(o.view===true)return w.send(s,{autod:view(w,p.uid)})
    if(o.buy&&typeof o.buy==='object'){
      const r=w.autod.buy(p.uid,String(o.buy.type||''),Number(o.buy.color),now,o.buy.card===true)
      if(r.error)return w.send(s,{autod:{...view(w,p.uid),error:r.error}})
      tell(w,p.uid,r.money)
      return w.send(s,{autod:{...view(w,p.uid),bought:r.car.id}})
    }
    const q=o.call
    if(q&&typeof q==='object'&&typeof q.id==='string'&&isOwn(q.id)){
      const car=w.autod.get(q.id)
      if(!car||car.who!==p.uid)return w.send(s,{autod:{...view(w,p.uid),error:'See pole sinu auto'}})
      if(p.room!=='city'||p.ride)return w.send(s,{autod:{...view(w,p.uid),error:'Välju enne autost ja mine tänavale'}})
      if(!spotOk(p,q))return w.send(s,{autod:{...view(w,p.uid),error:'Liiga kaugel · auto tuuakse sinu juurde'}})
      const state=w.room('city'),key='ride:'+car.id,left=state.values[key]
      if(left?.owner&&[...w.peers.values()].some(x=>x.id===left.owner))return w.send(s,{autod:{...view(w,p.uid),error:'Keegi sõidab praegu sinu autoga'}})
      const fee=w.autod.fee(car,left)
      const st=w.money.adjust(p.uid,-fee,now)
      if(!st)return w.send(s,{autod:{...view(w,p.uid),error:'Toomine maksab €'+fee}})
      const values={...state.values}
      if(left)w.rides?.gone(car.id)
      values[key]={type:car.type,id:car.id,x:q.x,z:q.z,a:q.a,wear:0,tyres:0,color:car.color,turbo:false}
      state.values=values;state.rev++
      w.inRoom('city',{key:'city',state})
      tell(w,p.uid,st)
      return w.send(s,{autod:{...view(w,p.uid),called:car.id,fee}})
    }
  }
}
