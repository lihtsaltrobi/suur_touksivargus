// B989: things in the shared world: the airlift radio, pickups, the pop, room state and graffiti.
import {movesFair} from '../thing-check.mjs'
import {clear} from '../../public/riding-rules.js'
import {pickupAllowed,inReach} from '../../public/air-rules.js'
import {popPoint,caught,recharge} from '../../public/pop-rules.js'
import {validState} from '../state.mjs'
import {advance,role,withBot,prize,botPrize} from '../../public/plugins/diamond/rules.js'
import {craftChange,craftLeft} from './autod.mjs' // B2069
import {stamp} from './tyres.mjs' // B2291
import {costsLeft,costsMend} from './costs.mjs'
import {crewDeed} from './crew.mjs'
import {items} from '../../public/pickup-rules.js'
import {judge as busFair,spent} from '../../public/bus-take-rules.js' // B2443

// A disconnect or a trip back to the city releases both slots immediately.
export function leaveDiamond(w,p){
  if(p.room!=='diamond')return
  const state=w.room('diamond')
  if(state.values.won||role(state.values,p.id)<0)return
  state.values={};state.rev++
  w.inRoom('diamond',{key:'diamond',state})
}

// B1568: a city ride set to null is gone for good (a car taken apart at Kapajev's); a parked car of the map stands
// at its own place again. B1193: an accident set to null is cleared. B2426: so is a car nobody is being pulled out of any more. B2152: a plane of the airport back at its stand. B2387: a ferry's car that is where the clock has it again. Other null values stay invalid, as before.
function gone(values,room){
  if(room!=='city')return values
  for(const [key,v] of Object.entries(values))if(v===null&&(key.startsWith('ride:')||key.startsWith('crash:')||key.startsWith('jack:')||key.startsWith('bus:')||key.startsWith('getin:')||key.startsWith('air:')||key.startsWith('fc:')))delete values[key]
  return values
}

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
        for(const [client,q] of w.peers)if(inReach(q,flight)){w.send(client,{air:{heal:50}});w.health?.heal(q,50,Date.now())} // B1627: a heal the server knows
      },5000).unref()
    }
  },
  // B906: the first claim on a pickup wins; the rest hear it is taken.
  pickup(m,{s,p,id,now,c,w}){
    if(m.pickup&&typeof m.pickup==='object'&&!p.venue){
      const {take,drop}=m.pickup
      c.credits-=1
      if(typeof take==='string'&&take.length<24){
        const got=w.leaps.calm(c.leap,now)?{error:'far'}:w.loot.take(take,p,now) // B1369: not straight after a jump
        if(got.error)w.send(s,{pickup:{fail:take,error:got.error}})
        else{
          w.all({pickup:{taken:take,by:id,until:got.until,item:got.item}})
          if(p.uid)w.gear?.pack(c,p,got.item,now) // B1623: the pack's gear goes into the server's record
          if(items[got.item?.kind]?.heal)w.health?.heal(p,items[got.item.kind].heal,now) // B1627: a medkit or snack the server handed over
        }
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
      crewDeed(w,p,'spray',now) // B1740
      for(const [client,q] of w.peers)if(Math.hypot(q.x-p.x,q.z-p.z)<860)w.sendTags(client,q,now,true)
      w.send(s,{sprayResult:'Graffiti · 7 game days'})
    }
  },
  // A room's shared values, changed only from the revision the sender saw.
  // B2387: words about the ferries' cars, {'fc:<number>': word, or null}. Each is of one car by the one page that tells of it, so the newest holds:
  // no revision is asked for or raised, or two a second would have everybody else's presses refused, and only what is new goes out, not the whole city.
  fc(m,{p,c,w}){
    const keys=m.fc&&typeof m.fc==='object'?Object.keys(m.fc):[];c.credits-=1
    if(p.room!=='city'||!keys.length||keys.length>14||!keys.every(k=>k.startsWith('fc:')))return
    const state=w.room('city'),values=gone({...state.values,...m.fc},'city')
    if(!validState('city',values))return
    state.values=values;w.inRoom('city',{fc:m.fc})
  },
  change(m,{s,p,id,c,w,now}){
    if(m.change && typeof m.change==='object'){
      const state=w.room(p.room)
      c.credits-=2
      if(!Number.isSafeInteger(m.seq))return true
      if(p.room==='city'&&w.salon?.guard(p,state.values,m.change))return void w.send(s,{key:p.room,state,retry:m.seq}) // B2343: a car on a test drive is the salon's, B2344: a helicopter the yard's
      if(p.room==='city')stamp(w,state.values,m.change,now) // B2291: a ride's tyres and its song are the server's
      if(p.room==='city'&&costsMend(w,state.values,m.change,now))return void w.send(s,{key:p.room,state,retry:m.seq}) // B2254
      // B1630: the city's rides by the server's rules (server/rides.mjs): the owner it sets, and in RIDES_SERVER=on a
      // write to someone else's car refused whole, the room's state back to the writer so its page puts the car back.
      const rides=p.room==='city'&&w.rides&&state.rev===m.rev?w.rides.guard(()=>w.rides.judge(p,state.values,m.change,now)):null
      if(rides?.drop)return void w.send(s,{key:p.room,state,retry:m.seq})
      if(p.room==='city'&&!movesFair(m.change,p))return void w.send(s,{key:p.room,state,retry:m.seq}) // B2327
      // B2443: a bus of a line is taken only by one who stands at it, while its trip runs; the record of it goes when that is over.
      if(p.room==='city'){
        if(w.line&&busFair(m.change,state.values,p,now,w.line))return void w.send(s,{key:p.room,state,retry:m.seq})
        if(!(now-w.busesAt<60e3)){w.busesAt=now;for(const k of spent(state.values,now))if(!(k in m.change))m.change[k]=null}
      }
      // B2069: the players' own helicopters and boats by the server's rules (server/msg/autod.mjs); a page's own are none of its keys.
      const craft=p.room==='city'&&w.autod&&state.rev===m.rev&&Object.keys(m.change).some(k=>k.startsWith('craft:'))
      if(craft&&craftChange(w,p,state.values,m.change))return void w.send(s,{key:p.room,state,retry:m.seq})
      // B1633: the money minigames' writes checked against their rules (server/minigames.mjs); in on mode one the rules do not
      // explain is refused whole and the writer gets the room's state back.
      const game=w.games&&state.rev===m.rev&&p.room!=='city'&&p.room!=='diamond'?w.games.guard(()=>w.games.judge(p,p.room,state.values,{...state.values,...m.change},now)):null
      if(game?.drop)return void w.send(s,{key:p.room,state,retry:m.seq})
      const values=p.room==='diamond'?advance(state.values,p,m.change.action,now,w.peers.values()):gone({...state.values,...rides?.change||m.change},p.room)
      if(p.room==='city'&&values&&Object.keys(m.change||{}).some(k=>k.startsWith('horse:')))clear(values,now,id=>{for(const q of w.peers.values())if(q.id===id)return true;return false}) // B1800
      if(values && state.rev===m.rev && validState(p.room,values)){
        const before=state.values
        state.values=values
        state.rev++
        if(p.room==='city')costsLeft(w,p,before,m.change,now) // B2254: what its owner did to a thing of their own
        if(rides)w.rides.guard(()=>w.rides.commit(rides,p))
        if(craft)craftLeft(w,m.change)
        if(game)w.games.guard(()=>w.games.commit(game,p,now)) // B1633: its prizes, paid by the server in on mode
        w.inRoom(p.room,{key:p.room,state,by:id,seq:m.seq})
        if(p.room==='diamond'&&values.won){
          for(const [client,q] of w.peers)if(role(values,q.id)>=0)w.send(client,{diamondWin:withBot(values)?botPrize:prize})
          // B1520: the pair the server let through the gallery.
          const [a,b]=values.crew.map(id=>[...w.peers.values()].find(q=>q.id===id))
          if(a&&b)w.news?.('diamond',{key:a.uid,by:a.name,on:b.name})
          if(a&&b)w.alarm?.('diamond',{key:a.uid,by:a.name,on:b.name}) // B1525
        }
      }else w.send(s,{key:p.room,state,retry:m.seq})
    }
  },
}
