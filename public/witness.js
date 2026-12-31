import {group,box,ink,sign,dispose} from './art.js'
import {lineOfSight} from './police.js'
import {escalate} from './chase.js'

// B875: pedestrians who see a crime that no police saw call the police. The
// call takes a few seconds. Knock the caller down or get out of their sight
// before it is over and nobody comes. Distances are in metres, times in seconds.
export const call={range:30,lose:45,unseen:2.5,seconds:[6,8]}

// The nearest pedestrians who see the spot, at most as many as there are free
// phones. walkers: [{id,x,y,z}], busy: ids that are already calling.
export function callers(at,walkers,walls,busy=new Set()){
  const free=call.seconds.length-busy.size,found=[]
  if(free<=0)return found
  const near=walkers.filter(q=>!busy.has(q.id)&&Math.hypot(q.x-at.x,q.z-at.z)<=call.range)
    .sort((a,b)=>Math.hypot(a.x-at.x,a.z-at.z)-Math.hypot(b.x-at.x,b.z-at.z))
  for(const q of near){
    if(found.length===free)break
    if(lineOfSight(q,at,walls))found.push(q)
  }
  return found
}
// One step of a call. seen tells whether the caller is up and sees the player.
export function advance(c,dt,{up,seen,distance}){
  c.left-=dt;c.blind=seen?0:c.blind+dt
  if(!up)return 'down'
  if(distance>call.lose||c.blind>=call.unseen)return 'lost'
  return c.left<=0?'done':''
}
// The wanted level the police hear about: each kind of crime counts once.
export const report=(wanted,last,crimes)=>crimes.reduce((r,crime)=>({wanted:escalate(r.wanted,crime,r.crime),crime}),{wanted,crime:last})

// The right hand holds a phone to the ear.
export function phonePose({arms,forearms}){
  arms[1].rotation.set(1.5,0,.4);forearms[1].rotation.set(2.3,0,-.1)
}

// host: w, town, net, toast, held (talk.js stops and turns a walker that is
// listed there), reactions, walls(), away() while the player cannot be seen.
// B1628: tell(name, how) tells the server about each crime the call brought in (wanted.js).
// B2122: saw(at, metres) is what of the player can be made out from there, learn(traits, by) tells it to the police (known.js).
export function witnesses({w,town,net,toast,held,reactions,walls,away,tell=()=>{},saw=()=>[],learn=()=>{}}){
  const {p}=w,calls=new Map(),crimes=new Set()
  let clock=0,nextScan=0,nextLook=0
  const all=()=>[...town.tiles.values()].flatMap(t=>t.walkers)
  const find=id=>{for(const t of town.tiles.values())for(const o of t.walkers)if(o.id===id)return o}
  // B1811: a push does not end a call, only a blow that knocks the caller down.
  const up=o=>!!o?.route&&o.actor.visible&&!reactions.get(o.id)?.hard
  const chest=q=>({x:q.x,y:q.y,z:q.z})
  function begin(id,left,mine,face){
    calls.set(id,{left,mine,blind:0,seen:true,face});stay(id,left,face)
  }
  function stay(id,left,face){
    const now=net.now()/1000
    // The walker stops, faces the crime and catches up with its route afterwards.
    if(!held.has(id))held.set(id,{since:now,back:0,lag:0,rate:1.3,until:now+left+.4,last:now,angle:find(id)?.actor.rotation.y||0,face})
  }
  function finish(id,c){
    if(c.phone)dispose(c.phone)
    if(c.label)dispose(c.label)
    const h=held.get(id)
    if(h?.face)h.until=Math.min(h.until,net.now()/1000+.4)
    calls.delete(id)
  }
  const stop=()=>{for(const [id,c] of calls)if(c.mine){net.emit({witness:{id}});finish(id,c)}crimes.clear()}
  function draw(id,c,o){
    if(!c.phone){c.phone=group(o.actor.userData.joints.forearms[1],0,-.36,-.06);box(c.phone,ink,0,0,0,.07,.2,.1);box(c.phone,0x7fd8ff,-.04,0,0,.01,.16,.08)}
    phonePose(o.actor.userData.joints)
    const text='☎ '+(c.mine?Math.max(1,Math.ceil(c.left)):'')
    if(c.text===text)return
    if(c.label)dispose(c.label)
    c.text=text;c.label=sign(o.actor,text,0,2.45,0,c.mine?1.15:.7,.5,'#d5262b','#ffffff',true)
  }
  return {
    calls,
    // An unseen crime of this player. Whoever sees it reaches for the phone.
    crime(kind){
      if(w.game||clock<nextScan&&crimes.has(kind))return
      nextScan=clock+.4
      const seen=callers(p,all().filter(up).map(o=>({id:o.id,...chest(o.actor.position)})),walls(),new Set([...calls.keys()]))
      const mine=()=>[...calls.values()].some(c=>c.mine)
      if(!seen.length&&!mine())return
      if(!mine()){crimes.clear();toast('Tunnistaja helistab politseisse')}
      crimes.add(kind)
      const face={x:p.x,z:p.z}
      for(const q of seen){
        const left=call.seconds[Math.min(calls.size,call.seconds.length-1)]
        begin(q.id,left,true,face);calls.get(q.id).saw=saw(q,Math.hypot(q.x-p.x,q.z-p.z)) // what they saw at the deed, and only that
        net.emit({witness:{id:q.id,left,...face}})
      }
    },
    // Another player's client tells which walker is calling, or has stopped.
    receive(e){
      if(typeof e?.id!=='string'||calls.get(e.id)?.mine)return
      const c=calls.get(e.id)
      if(c)finish(e.id,c)
      if([e.left,e.x,e.z].every(Number.isFinite)&&e.left>0&&e.left<=10&&calls.size<12&&find(e.id))begin(e.id,e.left,false,{x:e.x,z:e.z})
    },
    // Called after talk.js has moved the held walkers this frame.
    update(dt){
      clock+=dt
      if(!calls.size)return
      const look=clock>=nextLook
      if(look)nextLook=clock+.2
      if(w.game||w.wanted>0||away())stop()
      for(const [id,c] of calls){
        const o=find(id),q=o?.actor.position
        if(o&&!held.has(id)&&!reactions.has(id)&&c.left>.5)stay(id,c.left,c.face) // pushed aside: stops again
        if(!c.mine){
          c.left-=dt
          if(c.left<=0||!up(o))finish(id,c);else draw(id,c,o)
          continue
        }
        if(look&&q)c.seen=lineOfSight(chest(q),p,walls())
        c.far=q?Math.hypot(q.x-p.x,q.z-p.z):Infinity
        const result=advance(c,dt,{up:up(o),seen:c.seen,distance:c.far})
        if(!result){draw(id,c,o);continue}
        if(result==='done'){
          const r=report(w.wanted,w.crime,[...crimes])
          for(const crime of crimes)tell(crime,'call')
          w.wanted=r.wanted;w.crime=r.crime;learn(c.saw||[],'tunnistaja')
          toast('Tunnistaja kutsus politsei');stop()
          return
        }
        net.emit({witness:{id}});finish(id,c)
        if(![...calls.values()].some(c=>c.mine)){crimes.clear();toast(result==='down'?'Tunnistaja ei jõudnud helistada':'Tunnistaja kaotas su silmist')}
      }
    },
    status(){
      let first=null
      for(const c of calls.values())if(c.mine&&(!first||c.left<first.left))first=c
      return first?'Peata tunnistaja, enne kui ta politsei kutsub · '+Math.max(1,Math.ceil(first.left))+' s'+(Number.isFinite(first.far)?' · '+Math.round(first.far)+' m':''):''
    }
  }
}
