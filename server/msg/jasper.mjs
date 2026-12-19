// B1571: Jasper's workshop on Laki (server/jasper.mjs). {jasper:{view:true}} answers the sender with the list as
// this identity has it; {jasper:{sell:'<ride id>'}} sells the car standing in his bay: the server checks it against
// its own copy of the player and the city's shared rides, pays into the purse itself (money.earn), strikes the item
// off the list and drops the ride for everybody, as a null 'ride:' change would (server/msg/world.mjs). An error goes
// only to the sender.
import {tell} from './money.mjs'
import {storyDid} from './story.mjs'

export const jasper={
  jasper(m,{s,p,now,c,w}){
    const o=m.jasper,{garage}=w
    if(!o||typeof o!=='object'||!garage||!p.uid)return
    if(now<(c.nextJasper||0))return
    c.nextJasper=now+400
    if(o.view===true){
      const r=garage.view(p.uid,now)
      if(r.money)tell(w,p.uid,r.money)
      return w.send(s,{jasper:{...r.view,paidBonus:r.paidBonus||undefined}})
    }
    if(typeof o.sell!=='string'||o.sell.length>80)return
    const state=w.room('city'),key='ride:'+o.sell,v=state.values[key]
    const driven=!!v?.owner&&[...w.peers.values()].some(q=>q.id===v.owner)
    const r=garage.sell(p,v,driven,now)
    if(r.error)return w.send(s,{jasper:{...garage.view(p.uid,now).view,error:r.error}})
    const values={...state.values};delete values[key]
    state.values=values;state.rev++
    w.rides?.gone(o.sell) // B1630: a server flow's delete
    w.inRoom('city',{key:'city',state})
    tell(w,p.uid,r.money)
    w.send(s,{jasper:{...r.view,sold:{item:r.item,id:o.sell,paid:r.paid,rare:r.rare,bonus:r.paidBonus||0}}})
    storyDid(w,s,p,'jasper',now) // B1585: the story's first chapter
  }
}
