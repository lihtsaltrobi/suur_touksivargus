// B871: home doors, visits and break-ins ({door:…}), checked here against the server's own copy of the player.
//   {door:{view:true}}              the identity's locks ({door:{locks}}; a home missing there is locked)
//   {door:{enter:id}}               the owner went into its own home (Korter 62 'korter' or a Maakler home id): p.home
//                                   becomes that home's public tag, p.open says whether a visitor may knock now
//   {door:{lock:{id, locked}}}      only the owner, and unlocking only from inside that home; locking works from
//                                   anywhere (the Lahku dialog's "lukusta kõik"). Locking puts every visitor out.
//   {door:{visit:peerId}}           a visitor at that home's door, in the city, asks into the owner's home: only while
//                                   the owner is inside and the door is open. The answer brings the owner's furniture
//                                   to look at; the visitor can save nothing and take nothing.
//   {door:{furniture:{id, layout}}} from the server: the owner has changed the home one is in.
//   {door:{pick:{id}}}              starts a lock pick at an NPC flat's door (public/burglary-rules.js), never a
//                                   player's home; {door:{picked:{id, ok}}} ends it: the server picks the loot and pays
//                                   it (money.earn 'burglary'), or the alarm goes off (a seen burglary, wanted.mjs).
//   A home for sale that the broker shows (showing.mjs: show:true, its own tag) is as open as one with its owner in it:
//                                   a friend at the door may come along, and leaves with the one it is shown to.
// The owner leaving the home (another room, a disconnect) puts its visitors out too; not while the owner's seat at a game table waits (B2184). Answers go to the sender; a lock
// change to every tab of the identity.
import {createHash} from 'node:crypto'
import {tell} from './money.mjs'
import {crewDeed} from './crew.mjs'
import {posted} from '../../public/plugins/home/layout.js'
import {keysOf} from '../../public/plugins/home/use-rules.js'
import {GRACE} from '../../public/home-poker/rules.js'
import {homeBays} from '../../public/autod-rules.js' // B2074
import {homeRooms,korter,validHome,nearDoor} from '../../public/homelock-rules.js'
import {flatOf,reach,slack,cooldown,failCooldown,game,lootOf,findOf,restText} from '../../public/burglary-rules.js'

// p -> {id, tag, guestOf: the owner's identity for a visitor, owner: Korter 62's key hash for its owner}
const inside=new WeakMap()
export const here=p=>inside.get(p)||null
const tagOf=(uid,id,flat)=>id===korter?'k:'+flat:'e:'+id+':'+createHash('sha256').update(uid+'\n'+id).digest('base64url').slice(0,10)
const owns=(w,p,c,id)=>id===korter?!!(c.owner&&w.flats?.get(c.owner)):!!w.homes?.owned(p.uid).includes(id)&&!w.rents?.tenant(p.uid,id) // B2089: whose home it is while it is let is the tenant's

// Everyone visiting tag goes back out (why: 'locked' or 'left').
function sendOut(w,tag,why,owner){
  for(const [t,q] of w.peers){
    const h=inside.get(q)
    if(q===owner||!h?.guestOf||h.tag!==tag)continue
    leave(w,q)
    w.send(t,{door:{out:why}})
  }
}
// p is out of any home: its tag goes, and an owner's visitors go out with it.
export const guestIn=p=>!!inside.get(p)?.guestOf // B2184
export function leave(w,p){
  const h=inside.get(p)
  if(!h)return
  inside.delete(p)
  p.home=p.open=undefined
  w.homeUse?.left(p,h.tag) // B2077: nobody sits on there
  for(const k in w.homeGames)w.homeGames[k].left(p,h.tag) // B2184
  if(h.guestOf)return
  // B2184: the owner's line is lost in the middle of a game at the table: as long as their seat waits for them, the others stay and play on.
  if(![...w.peers.values()].includes(p)&&Object.values(w.homeGames||{}).some(q=>q.holds(p,h.tag))){
    setTimeout(()=>{for(const q of w.peers.values()){const o=inside.get(q);if(o&&!o.guestOf&&o.tag===h.tag)return}sendOut(w,h.tag,'left',p)},GRACE+1000).unref()
    return
  }
  sendOut(w,h.tag,'left',p)
}
// The snapshot's room (position.mjs): out of the home rooms is out of the home, after a visitor's few seconds of grace
// between the server's yes and its page going in.
export function moved(w,p,room,now){
  const h=inside.get(p)
  if(h&&!homeRooms.includes(room)&&!(h.until>now))leave(w,p)
}
// B2068: p has changed the furniture of its home id: everybody else who is in it gets the new one, and so do p's other pages.
// Only the one who owns the home comes here (the stores ask), and a visitor's page can save nothing into it.
export function homeChanged(w,p,id,layout){
  const tag=tagOf(p.uid,id,p.flat)
  w.homeUse?.changed(tag,layout) // B2077
  if(w.homeGames){const keys=keysOf(layout);for(const k in w.homeGames)w.homeGames[k].changed(tag,keys)} // B2184
  for(const [t,q] of w.peers){
    if(q===p)continue
    const h=inside.get(q)
    if(h?.tag===tag&&!h.show||id!==korter&&q.uid===p.uid)w.send(t,{door:{furniture:{id,layout}}})
  }
}
// B2074: the cars in the garage of a luxury home. garaged: the home of theirs this car stands in, or '': only while they own it, and in a
// bay it has. carsAt: what those inside see; homeCars: tells them when it has changed (the owner's own pages have the list of all).
export const garaged=(w,uid,c)=>c.bay==null&&c.place&&homeBays(c.place)&&(w.homes?.owned(uid)||[]).includes(c.place)?c.place:''
const carsAt=(w,uid,id)=>homeBays(id)?(w.autod?.list(uid)||[]).filter(c=>c.slot<homeBays(id)&&garaged(w,uid,c)===id&&!w.room('city').values['ride:'+c.id]).map(c=>({type:c.type,color:c.color,slot:c.slot})):undefined
export function homeCars(w,uid,id){
  const tag=tagOf(uid,id),cars=carsAt(w,uid,id)
  for(const [t,q] of w.peers){const h=inside.get(q);if(h?.tag===tag&&h.guestOf)w.send(t,{door:{cars}})}
}
// The broker lets p into a home for sale until `ends` (showing.mjs).
export function show(w,p,id,tag,now,ends){
  leave(w,p)
  const h={id,tag,show:true,ends,owner:null,until:now+5000}
  inside.set(p,h);p.home=tag;p.open=true
  return h
}
function sayLocks(w,p){
  const locks=w.locks.locks(p.uid)
  for(const [t,q] of w.peers)if(q.uid===p.uid)w.send(t,{door:{locks}})
}

export const doorField={
  door(m,{s,p,now,c,w}){
    const o=m.door,{locks}=w
    if(!o||typeof o!=='object'||!locks)return
    c.credits-=2 // the connection's own rate limit (server.mjs); a lock pick has its own pace below
    if(!p.uid)return o.view===true?undefined:w.send(s,{door:{error:'Oota, ühendus alles käib'}})
    const no=error=>w.send(s,{door:{error}})
    if(o.view===true)return w.send(s,{door:{locks:locks.locks(p.uid)}})
    if(typeof o.enter==='string'){
      const id=o.enter
      if(!validHome(id)||!owns(w,p,c,id))return no('See kodu pole sinu')
      leave(w,p)
      const tag=tagOf(p.uid,id,p.flat)
      inside.set(p,{id,tag,owner:id===korter?c.owner:null})
      p.home=tag;p.open=!locks.locked(p.uid,id)||undefined
      return w.send(s,{door:{home:id,tag,locked:locks.locked(p.uid,id)}})
    }
    if(o.lock&&typeof o.lock==='object'){
      const {id,locked}=o.lock
      if(!validHome(id)||typeof locked!=='boolean')return
      // Inside one's own home ownership was checked on the way in. From outside only locking, of a home of one's own
      // (Korter 62's key is known once its owner has opened it on this connection, so a door locked before counts too).
      const h=inside.get(p),home=h&&!h.guestOf&&!h.show&&h.id===id
      if(!locked&&!home)return no('Uks avaneb ainult seestpoolt')
      if(!home&&!owns(w,p,c,id)&&locks.locks(p.uid)[id]===undefined)return no('See uks pole sinu')
      locks.set(p.uid,id,locked,now)
      for(const q of w.peers.values()){const g=inside.get(q);if(q.uid===p.uid&&g&&!g.guestOf&&g.id===id)q.open=!locked||undefined}
      if(locked)for(const q of w.peers.values()){const g=inside.get(q);if(q.uid===p.uid&&g&&!g.guestOf&&g.id===id)sendOut(w,g.tag,'locked',q)}
      return sayLocks(w,p)
    }
    if(Number.isSafeInteger(o.visit)){
      let host=null
      for(const q of w.peers.values())if(q.id===o.visit)host=q
      const h=host&&inside.get(host)
      if(!h||h.guestOf||!homeRooms.includes(host.room))return no('Kedagi pole kodus')
      if(host.uid===p.uid)return no('See on sinu enda kodu')
      if(p.room!=='city'||p.ride||!nearDoor(h.id,p.x,p.z))return no('Mine selle kodu ukse juurde')
      if(!h.show&&locks.locked(host.uid,h.id))return no('Uks on lukus')
      const layout=h.show?null:h.id===korter?posted(w.flats?.get(h.owner)):w.homes?.view(host.uid).layouts[h.id]
      leave(w,p)
      inside.set(p,{id:h.id,tag:h.tag,guestOf:host.uid,until:now+5000})
      p.home=h.tag
      for(const [t,q] of w.peers)if(q===host)w.send(t,{door:{guest:{name:p.name||''}}})
      return w.send(s,{door:{visit:{id:h.id,tag:h.tag,host:host.name||'',hostId:host.id,layout:layout||null,...!h.show&&homeBays(h.id)?{cars:carsAt(w,host.uid,h.id)}:{},...h.show?{show:h.ends}:{}}}})
    }
    if(o.pick&&typeof o.pick==='object'){
      const f=flatOf(o.pick.id)
      if(!f)return no('Siin pole midagi muukida') // a player's home, or anything else, is never picked
      if(p.room!=='city'||p.ride||p.seat||p.dead)return no('Mine jalgsi ukse juurde')
      if(p.chill)return no('Rahurežiimis ei murta')
      if(Math.hypot(p.x-f.door.x,p.z-f.door.z)>reach)return no('Mine ukse juurde')
      const wait=locks.until(p.uid,f.id)-now
      if(wait>0)return no(restText(wait))
      if(now<(c.nextPick||0))return
      c.nextPick=now+500
      const seed=1+Math.floor(Math.random()*2147483646)
      c.pick={id:f.id,at:now}
      return w.send(s,{door:{pick:{id:f.id,seed,pins:game.pins}}})
    }
    if(o.picked&&typeof o.picked==='object'){
      const f=flatOf(o.picked.id),k=c.pick
      if(!f||k?.id!==f.id)return no('Sa ei muugi seda lukku')
      c.pick=null
      const took=now-k.at
      if(p.room!=='city'||Math.hypot(p.x-f.door.x,p.z-f.door.z)>reach+slack||took>game.maxMs)return no('Lukk jäi lahti muukimata')
      if(o.picked.ok===true&&took>=game.minMs){
        const r=Math.random(),n=lootOf(f,r),st=w.money?.earn(p.uid,n,now,'burglary')
        if(st){tell(w,p.uid,st);crewDeed(w,p,'burglary',now)} // B1740
        locks.rest(p.uid,f.id,now+cooldown)
        return w.send(s,{door:{loot:{id:f.id,n:st?n:0,find:findOf(f,r)}}})
      }
      // A failed pick, or one quicker than a hand can do it: the alarm, a burglary the neighbours saw.
      locks.rest(p.uid,f.id,now+failCooldown)
      w.wanted?.guard(()=>w.wanted.seen(p,'burglary',now))
      return w.send(s,{door:{alarm:{id:f.id}}})
    }
  }
}
