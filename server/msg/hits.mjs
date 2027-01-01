// B989: player against player: robberies, ramming, fists and the shot/grenade events.
import {thingsFair} from '../thing-check.mjs'
import {moves,judge,reach,lagSlack,parry,special,judgeSpecial,charge,knock,judgeKnockout} from '../../public/fists.js'
import {contact,vehicles,pressed} from '../../public/motion.js'
import {ram,judge as judgeRam,believed,ledger} from '../../public/shoved-rules.js'
import {judgeBoats,went,sails} from '../../public/boat-bump-rules.js' // B2357
import {bounded,validShots,allowGrenade,validParry} from '../state.mjs'
import {weapons} from '../../public/weapons.js'
import {tell} from './money.mjs'
import {crewDeed} from './crew.mjs'
import {blastHurt} from '../../public/health-rules.js'

const CHASE=1000 // B1921: metres round a chased player within which others are told where its police are
export const hits={
  rob(m,{s,p,now,c,w}){
    if(m.rob&&typeof m.rob==='object'){
      const o=m.rob
      if(Number.isSafeInteger(o.on)&&now>=c.nextRob&&!w.leaps.calm(c.leap,now)){
        c.nextRob=now+500
        const [to,q]=[...w.peers].find(([,q])=>q.id===o.on)||[]
        const r=p.uid&&p.uid===q?.uid?{error:'invalid'}:w.robs.start(p,q,now)
        if(r.error)w.send(s,{rob:{error:r.error,on:o.on,left:r.left}})
        else if(s.money&&to.money){
          // B1496: both purses are on the server, so the server moves the money itself, once.
          p.changing=q.changing=0
          const t=w.money.rob(p.uid,q.uid,now),done=w.robs.answer(q.id,r.ask.id,t?.n||0)
          if(t?.n){tell(w,p.uid,t.robber);tell(w,q.uid,t.victim)}
          if(done)w.all({rob:{done:{...done,name:r.ask.name,paid:true,at:now,x:q.x,y:q.y,z:q.z}}})
          if(done&&t?.n&&(!q.crew||q.crew!==p.crew))crewDeed(w,p,'rob',now) // B1740: not within the crew
          if(done&&t?.n)w.wanted?.guard(()=>w.wanted.seen(p,'robbery',now)) // B1628: a robbery the server settled
          // B1520: news with the amount the server itself moved.
          if(done&&t?.n)w.news?.('rob',{key:p.uid,by:p.name,on:q.name,n:t.n})
          if(done&&t?.n)w.alarm?.('rob',{key:p.uid,by:p.name,on:q.name,n:t.n}) // B1525: a big sum sets off the city alert
        }else{p.changing=q.changing=0;w.send(to,{rob:{ask:r.ask}})}
      }
      // The victim's answer: n euros left its pocket. Settled once, then everyone sees it.
      if(typeof o.id==='string'&&o.id.length<40){
        const done=w.robs.answer(p.id,o.id,o.n)
        if(done)w.all({rob:{done:{...done,at:now,x:p.x,y:p.y,z:p.z}}})
        // B1520: the victim's client told the amount, so the news leaves it out; the robber is the one the server matched.
        const robber=done?.n>0&&[...w.peers.values()].find(q=>q.id===done.by)
        if(robber)w.news?.('rob',{key:robber.uid,by:robber.name,on:p.name})
        if(robber)w.wanted?.guard(()=>w.wanted.seen(robber,'robbery',now)) // B1628
      }
    }
  },
  // Derive direction and force from the same position snapshot used for
  // movement. A report cannot select a distant player or override the impulse.
  contact(m,{s,p,now,c,w}){
    // B1996: a car driven into another player's car. The server works out the blow from the two snapshots (shoved-rules.js
    // judge) and tells the one who was hit; that page alone moves the car. Too much of it, and the car stands like a wall.
    if(m.contact?.ram){
      if(!m.pos||p.room!=='city'||w.leaps.calm(c.leap,now))return
      const [to,q]=[...w.peers].find(([,q])=>q.id===m.contact.id&&q!==p&&q.room==='city')||[]
      if(!q)return
      const old=w.connOf?.(q)?.leap
      const a={...p,speed:believed(p.speed||0,c.marked||c.mark,p,now)},sea=p.boat&&q.boat,wentOf=(c,p)=>went(c?.marked||c?.mark,p,now)
      // B2357: two boats: how each went is read from its own two last places.
      const hit=old&&w.leaps.calm(old,now)?{why:'calm'}:sea?sails(p,q)?judgeBoats(p,q,wentOf(c,p),wentOf(w.connOf?.(q),q),m.contact.ram):{why:'closed'}:judgeRam(a,q,m.contact.ram)
      const may=hit.why||(w.rams??=ledger()).may(p.id,q.id,now)
      if(may==='soon')return
      if(may!=='ok')return void w.send(s,{contact:{ram:{by:q.id,no:may}}})
      w.rams.give(p.id,q.id,Math.min(ram.most,Math.hypot(hit.dx,hit.dz)),now)
      w.send(to,{contact:{ram:{by:p.id,at:now,...hit}}})
      return
    }
    // B2238: the police car that chases this player ran a passer-by over (police-care.js). The page drives that car; here only that
    // there is a chase, that the car is near and really meets them, and not again and again.
    if(m.contact?.police){
      const {id,x,y,z,police:o}=m.contact,npc=typeof id==='string'&&/^-?\d+,-?\d+,\d{1,2}$/.test(id)
      if(!npc||p.room!=='city'||p.chill||now<(c.nextRun||0)||![x,y,z,o?.x,o?.y,o?.z,o?.a,o?.v].every(Number.isFinite)||Math.hypot(o.x-p.x,o.z-p.z)>400)return
      if(!((w.wanted?w.wanted.level(p,now).lv:p.wanted)>0))return
      const hit=contact({x:o.x,y:o.y,z:o.z,a:o.a,ride:'Car',speed:Math.max(0,Math.min(20,o.v))},{x,y,z},.8)
      if(!hit)return
      c.nextRun=now+60000
      w.all({contact:{id,...hit,at:now,x,z}})
      return
    }
    if(m.contact&&m.pos&&p.room==='city'&&(m.contact.roll?p.roll:p.ride)&&!p.chill&&now>=c.nextContact&&!w.leaps.calm(c.leap,now)){
      const {id}=m.contact
      const npc=typeof id==='string'&&/^-?\d+,-?\d+,\d{1,2}$/.test(id)
      // B1546: one riding a scooter, a bicycle or a board is knocked off it like one on foot (mass-rules.js).
      const open=r=>!r||Object.hasOwn(vehicles,r)&&!vehicles[r].mass
      const target=npc?m.contact:[...w.peers.values()].find(q=>q.id===id&&q.room==='city'&&!q.chill&&!q.away&&open(q.ride)&&!q.seat&&!q.heli&&now-(q.fall||0)>=1650)
      if(target&&[target.x,target.y,target.z].every(Number.isFinite)){
        // B1809: roll, the car this player jumped out of met somebody.
        const car=m.contact.roll?{...p.roll,ride:p.roll.type,speed:p.roll.v}:{...p,speed:m.pos.speed}
        const hit=contact(car,target,.4)
        if(hit){
          c.nextContact=now+350
          hit.strength=pressed(c.bumped,id,car.ride,hit.strength,now);c.bumped={id,at:now} // B1811
          w.all({contact:{id,...hit,at:now,x:target.x,z:target.z}})
        }
      }
    }
  },
  // B794: a punch or kick is judged here from the same snapshot as the
  // movement, with a cooldown per move, so a client cannot hit from afar or spam.
  strike(m,{s,p,now,c,w}){
    if(m.strike&&m.pos&&typeof m.strike.k==='string'&&Object.hasOwn(moves,m.strike.k)){
      const {id,k}=m.strike,spin=k===special.kind
      if(p.chill||p.room==='city'&&w.leaps.calm(c.leap,now))return true // B1369: no blow straight after a jump
      if(w.health?.ghost(p))return true // B1627: a player the server has dead strikes nobody
      // B869: Nokauthaak, only right after this player's own parry and at the parried fighter.
      // One throw uses the chance; a knockout is kept on the target for every snapshot.
      if(k===knock.kind){
        const target=[...w.peers.values()].find(q=>q.id===id&&q!==p)
        const ruling=judgeKnockout(p,target,now,c.lastStrike,p.counter)
        if(ruling==='unready'){w.send(s,{knock:{error:'unready'}});return true}
        if(ruling==='cooldown'||ruling==='invalid')return true
        c.lastStrike=now;p.counter=null;p.changing=0
        if(ruling==='ko'){target.ko=now;w.news?.('ko',{key:p.uid,by:p.name,on:target.name});w.alarm?.('ko',{key:p.uid,by:p.name})} // B1520, B1525: a streak
        if(ruling==='ko'||ruling==='blocked')target.struck={by:p.id,at:now}
        if(ruling==='ko'||ruling==='blocked')w.health?.guard(()=>w.health.ko(p,target,ruling,now,k)) // B1627
        if(['ko','blocked','shielded','dodged'].includes(ruling))w.wanted?.guard(()=>w.wanted.seen(p,'assault',now)) // B1628: a blow at a player
        if(['ko','blocked','shielded','dodged'].includes(ruling))
          w.all({strike:{by:p.id,id,k,at:now,x:p.x,y:p.y,z:p.z,a:p.a,ko:ruling==='ko'||undefined,shield:ruling==='shielded'||undefined,
            blocked:ruling==='blocked'||undefined,dodged:ruling==='dodged'||undefined}})
        return true
      }
      // B881: the special needs a full meter, kept here per socket; the sender hears its meter.
      if(spin&&c.meter<special.need){w.send(s,{special:{meter:c.meter,error:'empty'}});return true}
      const spend=ruling=>{const was=c.meter;c.meter=charge(c.meter,k,ruling);if(c.meter!==was)w.send(s,{special:{meter:c.meter}})}
      if(typeof id==='string'){
        if(!/^-?\d+,-?\d+,\d{1,2}$/.test(id)||![m.strike.x,m.strike.y,m.strike.z].every(Number.isFinite))return true
        if(p.room!=='city'||p.ride||now-c.lastStrike<moves[k].cooldown*.85||!reach(p,m.strike,k,lagSlack))return true
        c.lastStrike=now;spend('hit')
        w.all({contact:{id,angle:p.a,strength:moves[k].strength,at:now,x:m.strike.x,z:m.strike.z}});return true
      }
      const target=[...w.peers.values()].find(q=>q.id===id&&q!==p)
      // B907: a parried fighter reels and cannot strike for a moment.
      if(target?.chill&&!spin||now<(p.reel||0))return true
      p.changing=0
      if(target&&!target.chill)target.changing=0
      let ruling=spin?judgeSpecial(p,target,now,c.lastStrike,c.meter):judge(p,target,k,now,c.lastStrike)
      if(ruling==='hit'&&target.away)ruling='shielded' // B1081
      if(ruling==='cooldown'||!spin&&ruling==='invalid')return true
      // A special thrown at nobody (an officer, the air) is still used up.
      if(ruling!=='invalid')c.lastStrike=now
      spend(ruling)
      // B881: a calm or protected target sees the special whiff, and so does everyone else.
      if(ruling==='hit'||ruling==='shielded'){
        if(ruling==='hit')target.struck={by:p.id,at:now}
        w.all({strike:{by:p.id,id,k,at:now,x:p.x,y:p.y,z:p.z,a:p.a,shield:ruling==='shielded'||undefined}})
        // B1627: the blow's damage, once the victim has answered (a dodge, a parry) or the answer is late.
        if(ruling==='hit')w.health?.guard(()=>w.health.blow(p,target,k,now))
        if(p.room==='city')w.wanted?.guard(()=>w.wanted.seen(p,'assault',now)) // B1628: a blow at a player, in reach
      }
    }
  },
  // Shots, hits, grenades and the like: they end peace on both sides, a parry sets the
  // Nokauthaak chance, and a valid event goes to everyone.
  event(m,{p,id,now,raw,c,w}){
    // B1627: with HEALTH_SERVER=on the server tells the room who floored whom (server/health.mjs); the victim's page
    // does so only for a death it reported itself (mayTell), and a player the server has dead fires nothing. Its
    // grenade already thrown still bursts.
    if(p.room==='city'&&m.event?.feed&&w.health?.authoritative(p)&&!w.health.mayTell(p,now))return true
    if(p.room==='city'&&w.health?.ghost(p)&&m.event&&(m.event.trace||m.event.hit!=null||m.event.grenade||m.event.bomb||m.event.droneHit||m.event.tyre))return true
    if(p.room==='city'&&m.event&&(m.event.trace||m.event.hit||m.event.grenade||m.event.bomb||m.event.droneHit||m.event.boom||m.event.tyre||m.event.dent)){
      const victim=m.event.hit??m.event.droneHit?.id??m.event.tyre?.to??m.event.dent?.to
      const target=victim!==undefined&&victim!==null&&[...w.peers.values()].find(q=>q.id===victim&&q.room==='city')
      const e=m.event
      // B1626 (doc step 7): the shot looked at in shadow mode (server/shot-check.mjs), before anything below refuses
      // it, since the page has fired it either way. Flags are counted and logged only.
      // TODO(B1626 enforce, see ENFORCE in server/shot-check.mjs): with AUTH_SHOTS=enforce a flagged hit would end here.
      if(w.shots&&!p.chill)w.shots.guard(()=>w.shots.shot(c,p,e,target||null,now,w.leaps.calm(c.leap,now)))
      if(p.chill||target?.chill)return true
      // B1369: no shot lands straight after a jump, nor on a player beyond the weapon's range.
      if((e.hit!=null||e.droneHit||e.tyre||e.dent||e.grenade||e.bomb)&&w.leaps.calm(c.leap,now))return true
      const k=e.dent?e.dent.w:e.w,reach=(Number.isInteger(k)&&weapons[k]?.range||Math.max(...weapons.map(g=>g.range)))+25
      if(target&&!e.droneHit&&Math.hypot(target.x-p.x,target.z-p.z)>reach)return true
      if(p.changing)p.changing=0
      if(target?.changing)target.changing=0
    }
    if(m.event?.parry!==undefined){
      const attacker=[...w.peers.values()].find(q=>q.id===m.event.parry?.to&&q!==p)
      if(!attacker||!validParry(m.event.parry,p.struck,now))return true
      p.struck=null;attacker.reel=now+parry.stagger
      p.counter={on:attacker.id,until:now+knock.window} // B869: the Nokauthaak chance
    }
    if(p.room==='city'&&m.event&&typeof m.event==='object'&&!thingsFair(m.event,p))return true // B2327
    if(m.event && raw.length<2048 && bounded(m.event) && typeof m.event==="object" && validShots(m.event) && allowGrenade(c.thrown,m.event,p,now)){
      // B1921: a chase's cars and officers, ten times a second, only to those who may see them.
      if(p.room==='city'&&Array.isArray(m.event.police))w.some([...w.peers].filter(([,q])=>q.room==='city'&&(q.seat?.with===id||Math.hypot(q.x-p.x,q.z-p.z)<CHASE)).map(([s])=>s),{event:m.event,by:id,key:'city'})
      else w.inRoom(p.room,{event:m.event,by:id,key:p.room},false)
      // B1633: a hit in a minigame room, which a duel's knock by the opponent and a knockout's point follow (server/minigames.mjs).
      if(w.games&&p.room!=='city'&&m.event.hit!=null)w.games.guard(()=>w.games.hit(p,m.event.hit,now))
      // B1627 (doc step 8): the damage of what went out, worked out by the server (server/health.mjs).
      const e=m.event
      if(w.health&&p.room==='city'&&!p.chill){
        if(e.hit!=null){const q=[...w.peers.values()].find(q=>q.id===e.hit&&q.room==='city');if(q&&q!==p)w.health.guard(()=>w.health.shot(p,q,e,now))}
        if(e.boom)w.health.guard(()=>w.health.blast(p,e.boom,w.peers.values(),now))
      }
      // B1628 (doc step 9): a shot that hit another player, or a blast that reached one, raises the shooter's wanted level
      // without waiting for its page (server/wanted.mjs); the victim is the witness. One shot is one crime: only its first
      // message carries the trace (weapons-play.js shoot), the other players a pellet hit come after it without.
      if(w.wanted&&p.room==='city'&&!p.chill){
        const other=id=>[...w.peers.values()].some(q=>q!==p&&q.id===id&&q.room==='city')
        const near=at=>[...w.peers.values()].some(q=>q!==p&&q.room==='city'&&[q.x,q.y,q.z].every(Number.isFinite)&&blastHurt(Math.hypot(q.x-at[0],q.y-at[1],q.z-at[2]),q.ride)>0)
        if(e.hit!=null&&e.trace&&other(e.hit))w.wanted.guard(()=>w.wanted.seen(p,'shooting',now))
        else if(Array.isArray(e.boom)&&e.boom.length>=3&&near(e.boom))w.wanted.guard(()=>w.wanted.seen(p,'explosion',now))
      }
    }
  },
  // B1626: a test server tells the shot and leap counters (tests/shot-check.test.mjs).
  shots(m,{s,w}){
    if(w.testClock&&m.shots?.test==='counts')w.send(s,{shots:{counts:w.shots?.counts||null,leaps:w.leaps.counts}})
  },
}
