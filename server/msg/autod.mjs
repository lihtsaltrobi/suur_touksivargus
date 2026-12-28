// B2066: cars of one's own (server/autod.mjs). {autod:{view:true}} answers the sender with their cars; {autod:{buy:{type,
// color,card?}}} buys one; {autod:{call:{id,x,z,a}}} brings one of theirs to the spot (within reach of the player, in the
// city), for a fee: the one standing in the city before is taken away for everybody, as a server flow's delete
// (server/msg/jasper.mjs), and the new one is made there whole, nobody driving it. A car someone drives is not taken.
import {tell} from './money.mjs'
import {spotOk,isOwn,atGate,exitSpot} from '../../public/autod-rules.js'

const driving=(w,v)=>!!v?.owner&&[...w.peers.values()].some(x=>x.id===v.owner)
// A ride gone from the city, for everybody (as a server flow's delete, server/msg/jasper.mjs), or made there anew.
function put(w,id,v){
  const state=w.room('city'),values={...state.values},key='ride:'+id
  if(values[key])w.rides?.gone(id)
  if(v)values[key]=v;else delete values[key]
  state.values=values;state.rev++
  w.inRoom('city',{key:'city',state})
}
const fresh=(car,s)=>({type:car.type,id:car.id,x:s.x,z:s.z,a:s.a,wear:0,tyres:0,color:car.color,turbo:false})
const view=(w,uid)=>{
  const state=w.room('city')
  return {bays:w.autod.bays(uid),cars:w.autod.list(uid).map(c=>{const v=c.bay==null?state.values['ride:'+c.id]:null;return {...c,out:!!v,wreck:!!v&&(v.wear>=3||!!v.sank),x:v?.x,z:v?.z,fee:c.bay!=null?0:w.autod.fee(c,v)}})}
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
    // B2073: a garage, or a bigger one.
    if(Number.isSafeInteger(o.garage)){
      const r=w.autod.buyGarage(p.uid,o.garage,now,o.card===true)
      if(r.error)return w.send(s,{autod:{...view(w,p.uid),error:r.error}})
      tell(w,p.uid,r.money)
      return w.send(s,{autod:{...view(w,p.uid),garage:r.bays}})
    }
    // Into the garage: the owner drives the car to the gate; it leaves the city and stands in a bay. (A driven ride's entry
    // keeps where it was got into until its driver gets out: where the driver is counts, as the server has it.)
    if(typeof o.store==='string'&&isOwn(o.store)){
      const car=w.autod.get(o.store),v=w.room('city').values['ride:'+o.store]
      if(!car||car.who!==p.uid)return w.send(s,{autod:{...view(w,p.uid),error:'See pole sinu auto'}})
      if(!v||v.owner!==p.id||!atGate(p))return w.send(s,{autod:{...view(w,p.uid),error:'Sõida oma autoga garaaži väravasse'}})
      const r=w.autod.store(p.uid,car.id)
      if(r.error)return w.send(s,{autod:{...view(w,p.uid),error:r.error}})
      put(w,car.id,null)
      return w.send(s,{autod:{...view(w,p.uid),stored:car.id,bay:r.bay}})
    }
    // Out of the garage: from the garage room, the car stands at the gate, nobody driving it yet (the page then gets in).
    if(typeof o.drive==='string'&&isOwn(o.drive)){
      const car=w.autod.get(o.drive)
      if(!car||car.who!==p.uid||car.bay==null)return w.send(s,{autod:{...view(w,p.uid),error:'Seda autot pole garaažis'}})
      if(p.room!=='garaaz')return w.send(s,{autod:{...view(w,p.uid),error:'Mine garaaži'}})
      w.autod.unstore(p.uid,car.id)
      put(w,car.id,fresh(car,exitSpot))
      return w.send(s,{autod:{...view(w,p.uid),driven:car.id}})
    }
    const q=o.call
    if(q&&typeof q==='object'&&typeof q.id==='string'&&isOwn(q.id)){
      const car=w.autod.get(q.id)
      if(!car||car.who!==p.uid)return w.send(s,{autod:{...view(w,p.uid),error:'See pole sinu auto'}})
      if(p.room!=='city'||p.ride)return w.send(s,{autod:{...view(w,p.uid),error:'Välju enne autost ja mine tänavale'}})
      if(!spotOk(p,q))return w.send(s,{autod:{...view(w,p.uid),error:'Liiga kaugel · auto tuuakse sinu juurde'}})
      const state=w.room('city'),left=car.bay==null?state.values['ride:'+car.id]:null
      if(driving(w,left))return w.send(s,{autod:{...view(w,p.uid),error:'Keegi sõidab praegu sinu autoga'}})
      const fee=car.bay!=null?0:w.autod.fee(car,left)
      const st=w.money.adjust(p.uid,-fee,now)
      if(!st)return w.send(s,{autod:{...view(w,p.uid),error:'Toomine maksab €'+fee}})
      w.autod.unstore(p.uid,car.id)
      put(w,car.id,fresh(car,q))
      tell(w,p.uid,st)
      return w.send(s,{autod:{...view(w,p.uid),called:car.id,fee}})
    }
  }
}
