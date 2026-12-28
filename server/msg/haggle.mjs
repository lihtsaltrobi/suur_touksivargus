// B2072: haggling with the broker over a home's price ({haggle:…}). The rules are in public/broker-rules.js; the rows are kept in
// the estate database (server/estate.mjs), one for an identity and home, so neither a new page nor a restart opens a new round.
//   {haggle:{view:true}}            the prices agreed and still held: {haggle:{deals:{id:{price, until}}}}
//   {haggle:{offer:{id, price}}}    an offer, face to face: in the agency or while this home is shown (showing.mjs). The answer,
//                                   {haggle:{id, kind, price, left, until, used, deals}}, goes to every tab of the identity: price is
//                                   what the broker asks now. The purchase ({estate:{buy}}) takes an agreed price from here itself.
import {validId} from '../../public/plugins/maakler/rules.js'
import {here} from './homelock.mjs'

export const haggleField={
  haggle(m,{s,p,now,c,w}){
    const o=m.haggle,{homes}=w
    if(!o||typeof o!=='object'||!p.uid||!homes?.offer)return
    c.credits-=2
    const no=error=>w.send(s,{haggle:{error}})
    if(o.view===true)return w.send(s,{haggle:{deals:homes.deals(p.uid,now)}})
    if(!o.offer||typeof o.offer!=='object')return
    const {id,price}=o.offer
    if(!validId(id))return no('Sellist kuulutust pole')
    if(now<(c.nextHaggle||0))return
    c.nextHaggle=now+300
    const h=here(p)
    if(p.room!=='maakler'||h&&!(h.show&&h.id===id))return no('Hinnast räägi maakleriga silmast silma')
    if(homes.owned(p.uid).includes(id))return no('See kodu on juba sinu')
    const r=homes.offer(p.uid,id,price,now),v={haggle:{id,...r,deals:homes.deals(p.uid,now)}}
    for(const [t,q] of w.peers)if(q.uid===p.uid)w.send(t,v)
  }
}
