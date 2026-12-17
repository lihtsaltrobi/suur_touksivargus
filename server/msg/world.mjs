// B989: things in the shared world: the airlift radio, pickups, the pop, room state and graffiti.
import {pickupAllowed,inReach} from '../../public/air-rules.js'
import {popPoint,caught,recharge} from '../../public/pop-rules.js'
import {validState} from '../state.mjs'

export const world={
  air(m,{s,p,now,c,w}){
    if(m.air==='take'&&!c.hasRadio&&pickupAllowed(p,now,c.nextAir)){
      c.hasRadio=true;w.send(s,{air:{ready:true}})
    }
    if(m.air==='call'&&c.hasRadio&&p.room==='city'&&!p.ride&&!p.seat&&!p.swimming&&!p.carry){
      c.hasRadio=false;c.nextAir=now+60000
      const flight={x:p.x,y:p.y,z:p.z,start:now,owner:p.id}
      w.all({air:{flight}})
      setTimeout(()=>{
        for(const [client,q] of w.peers)if(inReach(q,flight))w.send(client,{air:{heal:50}})
      },5000).unref()
    }
  },
  // B906: the first claim on a pickup wins; the rest hear it is taken.
  pickup(m,{s,p,id,now,c,w}){
    if(m.pickup&&typeof m.pickup==='object'&&!p.venue){
      const {take,drop}=m.pickup
      c.credits-=1
      if(typeof take==='string'&&take.length<24){
        const got=w.loot.take(take,p,now)
        if(got.error)w.send(s,{pickup:{fail:take,error:got.error}})
        else w.all({pickup:{taken:take,by:id,until:got.until,item:got.item}})
      }
      if(drop&&now>=c.nextDrop){
        const item=w.loot.drop(drop,p,now)
        if(item){c.nextDrop=now+1000;w.all({pickup:{dropped:item}})}
      }
    }
  },
  pop(m,{p,now,c,w}){
    if(m.pop===true&&p.room==='city'&&!p.chill&&!p.ride&&!p.seat&&!p.carry&&now>=c.nextPop){
      c.nextPop=now+recharge;p.changing=0
      const at=popPoint(p)
      w.all({pop:{at,from:{x:p.x,z:p.z},start:now}})
      setTimeout(()=>{
        for(const [client,q] of w.peers)if(q!==p&&caught(q,at))w.send(client,{tumble:true})
      },500).unref()
    }
  },
  spray(m,{s,p,now,c,w}){
    if(m.spray&&m.pos){
      if(now<c.nextSpray){w.send(s,{sprayResult:'Spray recharging'});return true}
      c.nextSpray=now+1000
      const error=w.paint.spray(p,m.spray,now)
      if(error){w.send(s,{sprayResult:error});return true}
      c.nextSpray=now+10000
      for(const [client,q] of w.peers)if(Math.hypot(q.x-p.x,q.z-p.z)<860)w.sendTags(client,q,now,true)
      w.send(s,{sprayResult:'Graffiti · 7 game days'})
    }
  },
  // A room's shared values, changed only from the revision the sender saw.
  change(m,{s,p,id,c,w}){
    if(m.change && typeof m.change==='object'){
      const state=w.room(p.room)
      c.credits-=2
      if(!Number.isSafeInteger(m.seq))return true
      const values={...state.values,...m.change}
      if(state.rev===m.rev && validState(p.room,values)){
        state.values=values
        state.rev++
        w.all({key:p.room,state,by:id,seq:m.seq})
      }else w.send(s,{key:p.room,state,retry:m.seq})
    }
  },
}
