// B1921: the same traffic on the screens of players near each other (shared-cars-rules.js). Before the traffic moves this
// page looks at the cars others have told it about and lets road-art.js drive those by the leader's word (car.led);
// after it has moved it tells the others near by, ten times a second at most, where the cars it leads are, only those
// that did something the last word on them did not foretell. Alone in a part of the city nothing is sent.
import {BEAT,AGAIN,KEEP,QUIET,HID,LEFT,RIGHT,REACH,LEAD,claim,leads,yields,due,pack,unpack,hears,phaseAt,MOST} from './shared-cars-rules.js'
import {seatOf} from './seats.js'
import {viewNow} from './view-clock.js'
import {G,p,w,net,town,onFrame,onSetup,testApi} from './game.js'

// Counts for the measurement (dev/traffic-sync.mjs): cars led here, cars that follow another's word, rows sent and had.
export const shared={leading:0,following:0,sent:0,got:0,unknown:0,hushed:0}
const heard=new Map(),met=new Map() // by player id: when a message last came from them, and when they were first a rival
const state={next:0,seat:0,since:0,index:null,at:-1}
const city=()=>!w.game&&p.room==='city'
const cars=function*(){for(const t of town.tiles.values())yield* t.cars}
const plain=car=>!!car.way&&!car.stolen&&!car.crash&&!car.pursuit // way: a car of the street (road-art.js), none sent out by a chase
const byId=()=>{
  if(state.at!==G.elapsed){state.at=G.elapsed;state.index=new Map();for(const car of cars())state.index.set(car.id,car)}
  return state.index
}
const player=id=>id===net.id?p:w.others.find(q=>q.id===id)
const free=q=>!seatOf(q)&&q.room==='city'
const place=(car,time)=>car.on===false||car.actor.position.y<-50?car.way.spot(time):car.actor.position

function hear(m){
  if(!city()||m.by===net.id)return
  const q=player(m.by);if(!q)return
  if(m.h)net.onTalk?.(q,m) // B2136
  if(!m.g.length)return
  heard.set(m.by,G.elapsed)
  const index=byId(),mine=!p.seat
  for(const row of unpack(m)){
    const car=index.get(row.id)
    shared.got++
    if(!car){shared.unknown++;continue}
    if(!plain(car))continue
    if(mine&&car.leads){
      // Each at the place it has the car itself: the two may be streets apart, and both pages must come to the same verdict.
      const s=place(car,row.t),o=car.way.at(phaseAt(row,row.t,car.way.seconds,car.way.pace))
      if(!yields(net.id,claim(p,s.x,s.z),m.by,claim(q,o.x,o.z),true))continue
    }
    car.leads=false;car.sent=null
    any=true
    const led=car.led??={by:0,rows:[],row:null,on:false,since:row.t,show:false,last:null,falls:0}
    if(led.hush){led.hush=false;led.row=null}
    led.by=m.by
    const end=led.rows.at(-1)||led.row
    if(end&&row.t<=end.t)continue
    led.rows.push(row);if(led.rows.length>12)led.rows.shift()
    led.row??=led.rows.shift()
  }
}
onSetup(()=>{net.onCars=hear})

// The word on a car is too old, or its leader is gone: from here on its own waiting goes on from where it is.
function drop(car){car.led=null}
// B1982: whether any car may be led by another page now, and when all were last looked through: with none, and no driver beside
// one, the hook below has nothing to do, and going through some 300 cars for it was among the dearest of the small hooks.
let any=true,through=-1
onFrame(99,()=>{
  if(!city())return
  const time=viewNow()/1000,seat=p.seat?.with||0
  if(seat!==state.seat){state.seat=seat;state.since=time}
  let following=0,hushed=0,left=false
  // Beside a driver whose word has come for a while: a car near by it has never mentioned is not on its street.
  const told=seat&&G.elapsed-(heard.get(seat)??-99)<1&&time-state.since>AGAIN*2+1
  if(!any&&!told&&G.elapsed-through<1){shared.following=shared.hushed=0;return}
  through=G.elapsed
  for(const car of cars()){
    let led=car.led
    if(!plain(car)){if(led)drop(car);continue}
    if(!led&&told&&car.on!==false&&Math.hypot(car.actor.position.x-p.x,car.actor.position.z-p.z)<LEAD-60&&car.actor.position.y>-50){
      led=car.led={by:seat,rows:[],row:{t:time,u:0,v:0,l:0,f:HID},on:false,since:time,show:false,hush:true}
    }
    if(!led)continue
    while(led.rows.length&&led.rows[0].t<=time)led.row=led.rows.shift()
    const row=led.row
    if(led.hush){if(seat&&seat===led.by)row.t=time;hushed++}
    if(time-row.t>KEEP||!player(led.by)){drop(car);continue}
    following++;left=true
    led.aboard=!!seat;led.hid=!!(row.f&HID)
    // Off and on the road as its leader has it: seen only where it is not in the picture, or beside the driver at once.
    if(led.hid===(car.on!==false)){
      led.turn??=time
      const at=led.hid?car.actor.position:car.way.at(phaseAt(row,time,car.way.seconds,car.way.pace))
      if(seat||time-led.turn>8||!town.seen(at)){car.on=!led.hid;led.show=!led.hid;led.turn=null}
    }else led.turn=null
  }
  any=left;shared.following=following;shared.hushed=hushed
})

const rivals=[]
onFrame(101,()=>{
  const now=net.now()
  if(now<state.next)return
  state.next=now+BEAT
  if(!city()||!net.online)return
  const time=viewNow()/1000,me=net.id
  const near=p.seat?[]:w.others.filter(q=>hears(p,q))
  if(!near.length){if(shared.leading){shared.leading=0;for(const car of cars())car.leads=false,car.sent=null}return}
  rivals.length=0
  for(const q of near)if(free(q)){
    if(!met.has(q.id))met.set(q.id,G.elapsed)
    if(G.elapsed-Math.max(met.get(q.id),heard.get(q.id)??-99)<QUIET)rivals.push(q)
  }
  const rows=[];let leading=0,claims=[]
  for(const car of cars()){
    if(!plain(car)){car.leads=false;car.sent=null;continue}
    const s=place(car,time),mine=claim(p,s.x,s.z)
    if(Math.hypot(s.x-p.x,s.z-p.z)>LEAD){car.leads=false;car.sent=null;continue}
    rivals.forEach((q,i)=>{const c=claims[i]??={id:0,claim:0};c.id=q.id;c.claim=claim(q,s.x,s.z)})
    const boss=car.led&&player(car.led.by),have=boss?{by:car.led.by,claim:claim(boss,s.x,s.z)}:car.leads?{by:me}:null
    // A copy not yet where its leader has it is nobody's to take over: it would bring its own place along.
    if(boss&&!car.led.on&&!car.led.hid||!leads(me,mine,have,claims)){car.leads=false;car.sent=null;continue}
    if(car.led)drop(car)
    car.leads=true;leading++
    let d=Infinity
    for(const q of near)d=Math.min(d,seatOf(q)?.with===me?Math.hypot(s.x-p.x,s.z-p.z):Math.hypot(s.x-q.x,s.z-q.z))
    if(d>REACH)continue
    const row=car.way.now(time);row.id=car.id
    if(due(car.sent,row,car.way.seconds,car.way.pace,d)&&rows.length<MOST){rows.push(row);car.sent=row}
  }
  shared.leading=leading
  if(rows.length){shared.sent+=rows.length;net.send({cars:pack(time*1000,rows)})}
  for(const id of heard.keys())if(!player(id)){heard.delete(id);met.delete(id)}
})
testApi({sharedCars:shared})
