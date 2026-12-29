// B2079: who may be aboard a yacht of somebody's (public/yacht.js). {yacht:{board:id}} asks for oneself; {yacht:{invite: connection id, id}}
// and {yacht:{shut:id}} are the owner's: asking somebody aboard, and taking all invitations back; {yacht:{go:id}} takes one aboard.
// Aboard may be: the owner, whoever they asked, and anybody while the owner is aboard. The same ones may take the wheel; the ship is not stolen.
import {craftKey,kindOf} from '../../public/autod-rules.js'
import {toWorld,gangway,goReach} from '../../public/yacht-rules.js'

const guests=new Map() // ship → the identities asked aboard, until the server restarts, the ship is sold or the owner takes it back
export const forget=id=>guests.delete(id)
const steering=(w,id)=>{for(const q of w.peers.values())if(q.yacht?.id===id)return q;return null}
// Where a ship is now: as its captain says, else where the city has it.
export function shipAt(w,id){
  const v=w.room('city').values[craftKey(id)];if(!v||kindOf(v.type)!=='yacht')return null
  const y=v.owner!=null&&steering(w,id)?.yacht
  return y?{x:y.x,y:v.y,z:y.z,a:y.a}:v
}
// Where a thing of the city's state is: one that stands on a ship goes with it.
export const whereIs=(w,v)=>{const s=v.on&&shipAt(w,v.on.id);return s?{...v,...toWorld(s,v.on)}:v}
export const ownerAboard=(w,own)=>{for(const q of w.peers.values())if(q.uid===own.who&&q.deck?.id===own.id)return true;return false}
export function mayBoard(w,p,id){
  const own=w.autod.craft(id)
  return !!own&&!!p.uid&&(own.who===p.uid||!!guests.get(id)?.has(p.uid)||ownerAboard(w,own))
}
// The captain's page is gone: the ship stays where it was last (server.mjs on close).
export function parkShip(w,p){
  const y=p.yacht;p.yacht=undefined
  if(!y)return
  const state=w.room('city'),key=craftKey(y.id),v=state.values[key]
  if(!v||v.owner!==p.id)return
  const {owner,...rest}=v,left={...rest,x:y.x,z:y.z,a:Math.atan2(Math.sin(y.a),Math.cos(y.a))}
  state.values={...state.values,[key]:left};state.rev++;w.autod?.place(y.id,left)
  w.inRoom('city',{key:'city',state})
}
export const yacht={
  yacht(m,{s,p,now,c,w}){
    const o=m.yacht,say=q=>w.send(s,{yacht:q})
    if(!o||typeof o!=='object'||!w.autod||!p.uid||now<(c.nextYacht||0))return
    c.nextYacht=now+250
    const id=[o.board,o.shut,o.go,o.id].find(v=>typeof v==='string'),own=w.autod.craft(id);if(!own||kindOf(own.type)!=='yacht')return
    const mine=own.who===p.uid,at=shipAt(w,id)
    if(o.board)return say({board:id,ok:mayBoard(w,p,id)})
    if(o.go){
      if(!at)return say({go:id,error:'Jahti pole praegu vees'})
      if(!mayBoard(w,p,id))return say({go:id,error:'Sul pole sellele jahile kutset'})
      if(p.room!=='city'||p.ride||p.heli||p.boat||p.dead)return say({go:id,error:'Tule enne sõidukist välja ja mine õue'})
      if(p.stars>0)return say({go:id,error:'Politsei on kannul · raputa ta enne maha'})
      if(mine&&Math.hypot(at.x-p.x,at.z-p.z)>goReach)return say({go:id,error:'Jaht on liiga kaugel · too see enne siia'})
      const q=toWorld(at,gangway);(c.leap??={}).lift={x:q.x,z:q.z,until:now+15000}
      return say({go:id,x:at.x,z:at.z})
    }
    if(!mine)return say({error:'See pole sinu jaht'})
    if(o.shut){guests.delete(id);for(const [e,q] of w.peers)if(q.deck?.id===id&&!mayBoard(w,q,id))w.send(e,{yacht:{board:id,ok:false}});return say({shut:id})}
    if(Number.isSafeInteger(o.invite)){
      const e=[...w.peers].find(([,q])=>q.id===o.invite&&q.uid&&q.uid!==p.uid)
      if(!e)return say({error:'Seda mängijat enam pole'})
      if(!at)return say({error:'Too jaht enne vette'})
      const list=guests.get(id)||guests.set(id,new Set()).get(id);if(list.size<40)list.add(e[1].uid)
      w.send(e[0],{yacht:{asked:id,by:p.name||'Mängija'}})
      return say({invited:o.invite,name:e[1].name||'mängija'})
    }
  }
}
