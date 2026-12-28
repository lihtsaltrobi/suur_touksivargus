// B2071: seeing a home before one buys it ({showing:…}); the times and rules are in public/showing-rules.js. An agreement is
// kept here per player identity, one at a time, and is gone with a restart or when its half hour at the door is over.
//   {showing:{view:true}}           the identity's agreement, if there is one
//   {showing:{book:id, wait}}       agrees to see a home for sale at once or later (waits), in place of the one before
//   {showing:{cancel:true}}         calls it off
//   {showing:{enter:true}}          at that home's street door, on foot, while the broker waits: lets the player in for `stay`
// Who looks round is "in" the home for the others as its owner would be (homelock.mjs inside, with show:true): a friend at the
// door may come along ({door:{visit}}), nothing can be changed, locked or saved, and when the time is up or the player has
// gone, everybody is out. The home may be bought from inside (estate.mjs), which ends the showing.
import {createHash} from 'node:crypto'
import {book,stateOf,stay} from '../../public/showing-rules.js'
import {validId} from '../../public/plugins/maakler/rules.js'
import {nearDoor} from '../../public/homelock-rules.js'
import {here,show,leave} from './homelock.mjs'

const agreed=new Map(),timers=new WeakMap()
let serial=0
const tabs=(w,p,m)=>{for(const [t,q] of w.peers)if(q.uid===p.uid)w.send(t,{showing:m})}
const current=(p,now)=>{const b=agreed.get(p.uid);if(b&&stateOf(b,now)==='late'){agreed.delete(p.uid);return null}return b||null}
// The end of a look round: why 'time' or 'bought'. Nothing when the player is not in one any more.
export function endShowing(w,p,why){
  const h=here(p);if(!h?.show)return false
  clearTimeout(timers.get(p));leave(w,p)
  for(const [t,q] of w.peers)if(q===p)w.send(t,{showing:{end:why,id:h.id}})
  return true
}
// The identity owns home id now: its agreement and its look round end, in whichever tab.
export function boughtHome(w,p,id){
  if(agreed.get(p.uid)?.id===id){agreed.delete(p.uid);tabs(w,p,{booked:null})}
  for(const q of [...w.peers.values()])if(q.uid===p.uid&&here(q)?.show&&here(q).id===id)endShowing(w,q,'bought')
}
export const showingField={
  showing(m,{s,p,now,c,w}){
    const o=m.showing
    if(!o||typeof o!=='object'||!p.uid)return
    c.credits-=2
    const no=error=>w.send(s,{showing:{error}})
    if(o.view===true)return w.send(s,{showing:{booked:current(p,now)}})
    if(typeof o.book==='string'){
      if(!validId(o.book))return no('Sellist kuulutust pole')
      if(w.homes?.owned(p.uid).includes(o.book))return no('See kodu on juba sinu')
      const b=book(o.book,o.wait,now);if(!b)return no('Vali aeg')
      if(agreed.size>5000)for(const [k,q] of agreed)if(stateOf(q,now)==='late')agreed.delete(k)
      agreed.set(p.uid,b);return tabs(w,p,{booked:b,fresh:true})
    }
    if(o.cancel===true){agreed.delete(p.uid);return tabs(w,p,{booked:null})}
    if(o.enter===true){
      const b=current(p,now)
      if(!b)return no('Maakler läks juba ära · lepi uus aeg')
      if(stateOf(b,now)==='early')return no('Maakler ei ole veel kohal')
      if(p.room!=='city'||p.ride||p.seat||p.dead||!nearDoor(b.id,p.x,p.z))return no('Mine jalgsi selle kodu ukse juurde')
      agreed.delete(p.uid)
      const ends=now+stay,h=show(w,p,b.id,'e:'+b.id+':v'+createHash('sha256').update(p.uid+'\n'+now+'\n'+serial++).digest('base64url').slice(0,10),now,ends)
      const timer=setTimeout(()=>{if(here(p)===h)endShowing(w,p,'time')},stay);timer.unref?.();timers.set(p,timer)
      tabs(w,p,{booked:null})
      return w.send(s,{showing:{in:{id:b.id,tag:h.tag,ends}}})
    }
  }
}
