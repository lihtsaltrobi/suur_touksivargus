// B2320: the cars that come to the ferry harbours, wait in their lanes, cross and drive away on the other side. B2387: real ones: near the player each is a
// car of the traffic like any other (in its tile's list: plate, lamps, driver, blows, theft, the others' brakes), driven by its own wheels along the
// ways of ferry-cars-rules.js. Left alone it is where the clock has it and nobody says a word. Blocked, struck or late it goes on from where it is, and the
// page of whoever is nearest tells the room (fc:<number>), so that all see the same, who comes later too. Those further off that stand are one mesh a body.
import {closeUps,wholeShape,styles} from './parked-cars.js'
import {need} from './sport-model.js'
import {vehicle,dispose} from './art.js'
import {hulls} from './thing-rules.js'
import {heavy} from './trucks-rules.js'
import {wornOf,rowOf} from './car-wear-rules.js'
import {noteWorn,seatPeople} from './car-shine.js'
import {glassOf} from './car-people-rules.js'
import {swapShare} from './lod-rules.js'
import {mover} from './overtake-rules.js'
import {wheel} from './traffic-drive.js'
import {put,roll,sliding,about,box,touches,MAN,X,Z,A,V} from './drive-rules.js'
import {nearbyPeople} from './spacing.js'
import {claim} from './shared-cars-rules.js'
import {seatOf} from './seats.js'
import {settle} from './ground-contact-rules.js'
import {honk} from './animal-fear.js'
import {yards,quayFrame} from './ferry-harbour-rules.js'
import {lines,ramp} from './ferry-rules.js'
import {tripOf,tripTimes,planned,poseOf,seen,kept,step,onTo,onPlan,wayFor,madeWay,begins,wordOf,wordOver,stateOf,ofNumber,timeOf,startsAt,H,MOST,KEEP} from './ferry-cars-rules.js'
import {ships,seaLevel} from './ferry.js'
import {raised,queueOf} from './ferry-harbour.js'
import {G,p,w,net,town,outside,camera,floor,onFrame,onEvent,seldom,testApi} from './game.js'

// SEE: m from the camera within which they are there at all, REAL: [nearer, further] m from the player within which each is a car of the traffic (as far as
// one sees them: else they drive through the town's own cars, who would not know of them), BARE: m from
// the camera from which one that stands is drawn with the others of its body, BODY: one that drives. WAYS: how many ways are worked out in one picture.
const SEE=380,REAL=[330,360],BARE=[22,28],BODY=[95,105],WHOLE=[60,70],WAYS=3
const trips=new Map(),gone=new Set()
let whole=null,plain=null,idle=true,ways=0,hosts=0,words=new Set()
const trip=(y,time)=>{const key=y.i+'@'+Math.round(time);let q=trips.get(key);if(!q)trips.set(key,q=tripOf(y,time));q.seen=G.elapsed;return q}
const yardOf=(line,end)=>yards.find(y=>y.berth.line===line&&y.berth.end===end)
// What is kept of a car here goes on the object the rules made: never under a name of theirs (i n id type color lane slot front back row gate due order u v load
// leave ways own).
const clock=()=>net.now()/1000

// ---- How high it stands: on the deck, on the ramp, on the ground.
function rampHeight(y,x,z,deck){
  const {u,v}=quayFrame(y,x,z);if(Math.abs(v)>12||u>ramp+2||u<-4)return floor(x,z)+.09
  if(u<=0)return deck+.05
  const a=y.berth.x-y.berth.d[0]*ramp,b=y.berth.z-y.berth.d[1]*ramp,f=Math.min(1,u/ramp);return deck+.05+(floor(a,b)+.12-deck-.05)*f
}
function lay(c,q,deck,dt){
  const s=Math.sin(q.a),z=Math.cos(q.a),l=c.half*.58,r=c.side*.7
  if(q.deck&&!q.near){c.y=deck+.05;c.pitch=settle(c.pitch,0,dt);c.roll=settle(c.roll,0,dt);return}
  const h=(x,z)=>rampHeight(q.yard,x,z,deck),f=h(q.x-s*l,q.z-z*l),b=h(q.x+s*l,q.z+z*l)
  c.y=(f+b)/2;c.pitch=settle(c.pitch,Math.max(-.3,Math.min(.3,Math.atan2(f-b,2*l))),dt)
  if(!q.deck&&quayFrame(q.yard,q.x,q.z).u>ramp+2)c.roll=settle(c.roll,Math.max(-.3,Math.min(.3,Math.atan2(h(q.x+z*r,q.z-s*r)-h(q.x-z*r,q.z+s*r),2*r))),dt);else c.roll=settle(c.roll,0,dt)
}

// ---- A car of the traffic. Its tile's own code goes through it with the rest (traffic-turns.js), but it is moved from here.
function host(car){
  const l=town.tiles,t=town.current(p.x,p.z),tile=t?.built&&t.traffic?t:[...l.values()].find(t=>t.built&&t.traffic);if(!tile)return false
  tile.cars.push(car);tile.traffic.push(car.tick);car.tile=tile;return true
}
function leaveTile(car){
  const t=car.tile,i=t?.cars.indexOf(car)??-1;car.tile=null;if(i<0)return
  t.cars.splice(i,1);const k=t.traffic.indexOf(car.tick);if(k>=0)t.traffic.splice(k,1)
}
function make(c){
  const {size:[wide,long]}=hulls[c.type],actor=vehicle(outside,c.type,c.color),tick=()=>{}
  noteWorn(actor,c.type,wornOf(c.id,c.type,c.color));actor.rotation.order='YXZ'
  const car=c.car={actor,type:c.type,police:false,mupo:false,speed:0,color:c.color,pursuit:false,stolen:false,id:c.id,taxi:false,crash:null,need:null,cls:'',home:{x:0,z:0},mv:mover(c.n%10007),wheel:wheel(c.type),bay:null,
    kept:true,tick,tile:null,ferry:c,aboard:false,nearest:()=>0}
  tick.seated={is:car,walks:false,actor,seat:c.i,till:-Infinity};c.half=long/2;c.side=wide/2
}
function drop(c){
  const {car}=c;if(!car)return
  leaveTile(car);if(!car.stolen&&car.actor.parent)dispose(car.actor);c.car=null;c.loose=c.crashed=false
}

// ---- What stands in its way. Everybody and everything the traffic heeds, where it is now, as boxes; who touches it from behind or beside is let be.
const list=[],who=[],q1={},q2={}
// clock: for one that goes by the plan those that do too are no matter: the plan has them clear of each other.
const byPlan=o=>{const c=o.of?.ferry;return !!c&&!c.st&&!c.loose&&!o.of.crash}
function boxes(x,z,y,r,car,clock=false){
  about.n=0;who.length=0
  const add=(o,x,z,a,long,wide)=>{if(about.n<48){who[about.n]=o;box(x,z,a,long,wide)}}
  nearbyPeople(town.about.obstacles||[],x,z,r,list)
  for(const o of list){
    if(o.stop!==undefined||o.claim||o.sweep!==undefined||o.of===car||Math.abs((o.y??y)-y)>1.9||clock&&byPlan(o))continue
    if(!o.ride){add(o,o.x,o.z,0,MAN,MAN);continue}
    const size=hulls[typeof o.ride==='string'?o.ride:o.of?.type||o.type]?.size;add(o,o.x,o.z,o.a??0,size?size[1]/2+.05:o.half??2.35,size?size[0]/2+.05:.95)
  }
  list.length=0
  // Those that others have left standing on a deck.
  for(const v of G.rides)if(v.deck&&hulls[v.type]&&Math.abs(v.x-x)<r+4&&Math.abs(v.z-z)<r+4)add({v:0},v.x,v.z,v.a,hulls[v.type].size[1]/2,hulls[v.type].size[0]/2)
}
// m it can go along its way before it touches anything, no further than `reach`; hit: whom. What goes the same way is as much further off as it needs to stop.
let hit=null
function room(o,c,st,q,t,reach){
  const way=wayFor(o,c,st.l,st.p||st.n?st:null),{car}=c,half=c.half+.1,wide=c.side+(st.o?.08:.16),y=c.y;hit=null
  const fx=-Math.sin(q.a),fz=-Math.cos(q.a);boxes(q.x+fx*reach/2,q.z+fz*reach/2,y,reach/2+c.half+4,car,!c.st)
  if(!about.n)return Infinity
  let but=0
  for(;;){
    const i=touches(q.x,q.z,q.a,half,wide,but);if(!i||i>31)break
    const b=who[i-1];if((b.x-q.x)*fx+(b.z-q.z)*fz>c.half*.55){hit=b;return 0}
    but|=1<<i-1
  }
  for(let m=.6;m<=reach;m+=.6){
    if(st.s+m>way.S+.3)break
    way.pose(st.s+m,q2);seen(o,st,t,q2)
    const i=touches(q2.x,q2.z,q2.a,half,wide,but);if(!i)continue
    hit=who[i-1];const v=(hit.v??hit.speed??0)*Math.cos((hit.a??q.a)-q2.a);
    // On the road it stops as far off as one who may have to steer round that, in the lanes and on board close behind.
    return Math.max(0,m-.6-(st.l%3?0:q.deck?0:1.9)-(v>.3?st.v*.45:0))+(v>.3?v*v/6.4:0)
  }
  return Infinity
}
const behind=(c,q)=>{
  boxes(q.x,q.z,c.y,c.half+4,c.car);const s=Math.sin(q.a),k=Math.cos(q.a)
  const now=touches(q.x,q.z,q.a,c.half,c.side);return !touches(q.x+s*1.2,q.z+k*1.2,q.a,c.half,c.side,now?1<<now-1:0)?Infinity:0
}

// ---- Who tells of a car: the page of whoever is nearest, a driver 40 m nearer; who has it keeps it over a few metres.
function leading(c,x,z){
  let mine=claim(p,x,z)-(c.lead?10:0),lead=!p.seat
  if(lead)for(const q of w.others)if(q.room==='city'&&!seatOf(q)&&Math.abs(q.x-x)<400&&Math.abs(q.z-z)<400){const d=claim(q,x,z);if(d<mine||d===mine&&q.id<net.id){lead=false;break}}
  return c.lead=lead
}
// Words to send: twice a second at most, by a message of their own (server/msg/world.mjs fc): as changes of the room's state they had other players'
// presses refused.
const due=new Map();let sentAt=-9
function flush(){
  if(!due.size||G.elapsed-sentAt<.45&&G.elapsed>=sentAt||!net.online)return
  const change={};for(const [k,v] of [...due].slice(0,14)){due.delete(k);change[k]=v}
  sentAt=G.elapsed;net.send({fc:change})
}
function tell(o,c,t){
  const {key}=c,g=c.go,a=c.told,st=c.st&&{...c.st,c:c.cap||0}
  if(st){
    let other=!a
    if(a){onTo(o,c,a.st,t,a.g);other=a.st.l!==st.l||a.st.n!==st.n||a.st.m!==st.m||String(a.st.p)!==String(st.p)||String(a.st.o)!==String(st.o)||Math.abs(a.st.s-st.s)>.7||a.g!==g&&t-c.goAt>.3||t-a.said>(words.has(key)?KEEP/3:3)}
    if(!other||t<(c.tellAt||0))return
    if(!words.has(key)&&words.size>=MOST-5)return
    c.tellAt=t+.5;c.told={st,g,said:t};c.mine=wordOf(st,g);due.set(key,c.mine)
  }
}
function drops(c){c.st=c.told=null;c.go=true;if(words.has(c.key)||due.has(c.key))due.set(c.key,null);c.mine=null}
// What others say of it.
function hear(o,c,t){
  const q=net.state[c.key];if(q===c.word)return
  const was=c.word;c.word=q
  if(!q){if(was&&!c.lead&&c.st){c.st=null;c.go=true}return}
  if(q.e){lost(c);return}
  if(c.mine&&q.t===c.mine.t&&q.s===c.mine.s&&q.l===c.mine.l)return // one's own, come back
  if(c.lead&&c.st&&c.mine&&q.t<c.st.t-1.5)return
  c.st=onTo(o,c,stateOf(q),t,!!q.g);c.go=!!q.g;c.goAt=t;c.told={st:{...c.st},g:c.go,said:q.t};c.mine=null;c.loose=false
}
// Taken or a wreck: it is somebody's ride now, and no more of this queue.
function lost(c){gone.add(c.id);c.gone=true;c.is=null;drop(c)}
const taken=c=>gone.has(c.id)||!!net.state[c.ride]
onEvent(130.5,e=>{if(typeof e.stolen==='string'&&/,\d{6,}$/.test(e.stolen))gone.add(e.stolen)})
// The state it has from here on: the plan's, till something holds it up.
const own=(o,c,t,is=planned(o,c,t,{}))=>{c.st={l:is.l,n:0,m:0,p:null,o:null,s:is.s,v:is.v,t};c.go=true;c.goAt=t;return c.st}

// ---- One car in one picture.
const plan={}
function ready(o,c,l){for(let k=0;k<=l;k++)if(!madeWay(c,k)){if(ways<=0)return false;ways--;wayFor(o,c,k)}return true}
function drive(o,c,t,dt,deck){
  c.key??='fc:'+c.n;c.ride??='ride:traffic:'+c.id;c.half??=hulls[c.type].size[1]/2;c.side??=hulls[c.type].size[0]/2
  if(c.gone)return
  if(taken(c)||c.car?.stolen){const mine=c.lead||G.rideId==='traffic:'+c.id;lost(c);if(mine&&!net.state[c.key]?.e)due.set(c.key,{...wordOf(c.st||{l:0,n:0,m:0,s:0,v:0,t},0),t:Math.round(t*10)/10,e:1});return}
  if(t<o.soon)return
  if(!ready(o,c,t>=c.leave?3:t>=c.load?2:1))return
  hear(o,c,t);if(c.gone)return
  const {car}=c
  let st=c.st,is=null
  if(!st){is=planned(o,c,t,plan);if(!is){if(car)drop(c);return}}
  // In an accident (accident.js) it is where that has it; after it, it finds its way from there.
  if(car){
    if(car.crash){c.crashed=true;const q=car.actor.position;c.x=q.x;c.z=q.z;c.a=car.actor.rotation.y;c.y=q.y;c.rests=false;if(!st)st=own(o,c,t);st.t=t;st.v=0;c.go=false;if(leading(c,c.x,c.z))tell(o,c,t);put(car.wheel.b,q.x,q.z,c.a);car.wheel.on=true;c.loose=false;return show(c,t,true)}
    if(c.crashed){c.crashed=false;car.joins=null;if(!st)st=own(o,c,t);off(o,c,st,t,{x:c.x,z:c.z,a:c.a})}
    const b=car.wheel.b
    if(!c.loose&&car.wheel.on&&(sliding(b)||Math.abs(b[V]-c.pace)>.02)){c.loose=true;if(!st)st=own(o,c,t);put2(b,c)}
    if(c.loose){
      const k=car.wheel.k;for(let left=Math.min(.25,dt);left>0;left-=.05)roll(b,k,Math.min(.05,left),0,0)
      if(c.deck&&c.ship){const s=Math.hypot(b[5],b[6]);if(s>2){b[5]*=2/s;b[6]*=2/s}}
      st.t=t;st.v=0;c.go=false;c.x=b[X];c.z=b[Z];c.a=b[A];c.pace=b[V];leading(c,c.x,c.z)
      if(!sliding(b)&&Math.abs(b[V])<.02&&!(car.hold>t)){c.loose=false;b[V]=c.pace=0;car.hold=0;off(o,c,st,t,{x:b[X],z:b[Z],a:b[A]})}
      c.yard=c.yard||o.y;lay(c,{x:c.x,z:c.z,a:c.a,deck:c.deck,yard:c.yard,near:c.nearRamp},deck,dt)
      if(c.lead)tell(o,c,t);return show(c,t,true)
    }
  }
  const q=poseOf(o,c,st||is,t,q1),near=Math.hypot(q.x-p.x,q.z-p.z),lead=(near<REAL[1]||!!st?.done)&&leading(c,q.x,q.z)
  if(car&&near<REAL[0]){
    // It looks ahead as far as it needs to stop, and before it sets off.
    const v=(st||is).v,sets=st?st.s>0||t>=startsAt(o,c,st):is.v>.05||is.since>-.3&&is.since<1
    if(lead&&!is?.done&&!st?.done&&(sets||v>.05)){
      const reach=v*v/6+v*.5+2.6,free=room(o,c,st||is,q,t,reach)
      if(!st&&free<Infinity&&Math.sqrt(6.4*Math.max(0,free-.35))<Math.max(v-.4,.5)){st=own(o,c,t,is);c.why=hit}
      if(st){
        c.free=free;if(free<Infinity)c.why=hit
        // Something left standing in the road: round it at once if there is room, as anybody would.
        if(free<Infinity&&left(hit)&&!q.deck&&st.s>0&&!(t<(c.tryAt||0))){c.tryAt=t+4;if(around(o,c,st,q,t))c.free=Infinity}
      }
      waits(o,c,st,q,t,dt,free)
    }else if(st)c.free=Infinity
  }else if(st)c.free=c.go||lead?Infinity:0
  if(st){
    if(lead){
      st.c=0;const back=st.l>1&&st.v<.3&&c.car&&near<REAL[0]?behind(c,q):Infinity
      for(let n=0;st.t+H<=t&&n<40;n++)step(o,c,st,H,c.free??Infinity,back)
      if(st.t+H<=t)onTo(o,c,st,t)
      // Behind one that drives it keeps to the speed of that; the others are told how fast it is.
      const by=c.free<Infinity&&c.why?(c.why.v||0):0;c.cap=by>.5?Math.round(by*10)/10:0
      const go=!!c.cap||!(c.free<1.5+st.v*st.v/6.4);if(go!==c.go){c.go=go;c.goAt=t}
      if(onPlan(o,c,st,t)||st.done&&c.hidden){drops(c);st=null}else tell(o,c,t)
    }else onTo(o,c,st,t,c.go)
    if(st){const ahead=Math.max(0,Math.min(H,t-st.t)),s=st.s;st.s=Math.max(0,st.s+st.v*ahead);poseOf(o,c,st,t,q);st.s=s}
    else poseOf(o,c,planned(o,c,t,plan),t,q)
  }
  // Another page's word puts it a little elsewhere: it is there in a moment, not at once.
  if(c.x!==undefined&&!q.ship&&!c.ship){
    const ex=c.x+(-Math.sin(c.a))*c.pace*dt-q.x,ez=c.z+(-Math.cos(c.a))*c.pace*dt-q.z,d=Math.hypot(ex,ez)
    if(d>.25&&d<9&&st){const f=Math.exp(-3.5*dt);q.x+=ex*f;q.z+=ez*f;const da=c.a-q.a;q.a+=(da-Math.round(da/(2*Math.PI))*2*Math.PI)*f}
  }
  c.x=q.x;c.z=q.z;c.a=q.a;c.pace=Math.max(0,q.v);c.deck=q.deck;c.ship=q.ship;c.yard=q.yard;c.rests=(st||is||plan).s<=0||!!(st||is)?.done;c.late=!!st
  // On or near a ramp each end of it is as high as what it stands on.
  const u=Math.abs(quayFrame(q.yard,q.x,q.z).u);q.near=c.nearRamp=!q.ship||q.ship.doing==='kai'&&u<c.half+4
  lay(c,q,deck,dt)
  show(c,t,!c.rests,(st||is)?.done||plan.done&&!st,(st||is||plan).l===0&&(st?st.s:is.s)<40)
}
const put2=(b,c)=>{b[X]=c.x;b[Z]=c.z;b[A]=c.a}
// From where it was pushed to it goes on along the rest of its way.
function off(o,c,st,t,q){
  const way=wayFor(o,c,st.l,st.p||st.n?st:null).pose(st.s,{}),was=seen(o,st,t,way)
  if(Math.hypot(was.x-q.x,was.z-q.z)<.12&&Math.abs(Math.sin(was.a-q.a))<.03)return
  st.p=kept(o,st,t,q);st.s=0;st.v=0;st.o=null;c.go=false;c.goAt=t-1;c.tellAt=0
}
const left=h=>!!h&&!!h.ride&&!(Math.abs(h.v??h.speed??0)>.2)&&!h.of?.ferry&&!(h.of&&!h.of.crash)
// Blocked: it hoots, now and then, and when what stands there stays, it tries to get past it.
function waits(o,c,st,q,t,dt,free){
  if(!st||free>1.6||st.v>.2){c.stuck=0;return}
  c.stuck=(c.stuck||0)+dt
  const queued=hit?.of?.ferry&&!hit.of.ferry.stuck||hit?.queued
  if(c.stuck>1.6&&!queued&&t>(c.honkAt||0)){const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<70)honk(d,c.car.actor.position);c.honkAt=t+3.5+c.i%4}
  // One of the town's that stands on and on may be waiting for this very car: past it then, where there is room.
  if(c.stuck>12&&hit?.ride&&!hit.of?.ferry&&!q.deck&&st.s>0&&!(t<(c.tryAt||0))){c.tryAt=t+5;around(o,c,st,q,t)}
}
const tries=[[-2.6,0],[2.6,0],[-3.4,0],[3.4,0],[-4.4,0],[4.4,0],[-3,1.6],[3,1.6],[-4.2,1.6],[4.2,1.6],[-4.2,3.5],[4.2,3.5]]
function around(o,c,st,q,t){
  const p0=kept(o,st,t,q);c.tried=[];const far=Math.max(12,2*(hulls[hit.type]?.size[1]||5)+8)
  for(const [by,back] of tries){
    const s2={...st,p:p0,o:[by,far,back],s:0,v:0},way=wayFor(o,c,st.l,s2)
    boxes(q.x,q.z,c.y,far+8,c.car);let ok=true;const now=touches(q.x,q.z,q.a,c.half+.05,c.side+.3),but=now?1<<now-1:0
    for(let m=.5;ok&&m<Math.min(way.S,far+back*2+4);m+=.5){
      way.pose(m,q2);const i=touches(q2.x,q2.z,q2.a,c.half+.05,c.side+.25,but);if(i){ok=false;c.tried.push([by,back,m,who[i-1].type||'person'])}
      else for(const b of G.walls)if(b.h>c.y+.4&&!((b.base??-1e9)>c.y+1.6)&&Math.abs(b.x-q2.x)<9&&Math.abs(b.z-q2.z)<9&&against(b,q2,c)){ok=false;c.tried.push([by,back,m,'wall',b.w,b.d,b.h-c.y]);break}
    }
    if(ok){Object.assign(st,{p:s2.p,o:s2.o,s:0,v:Math.min(st.v,3)});c.go=true;c.goAt=t-1;c.tellAt=0;c.stuck=0;return true}
  }
}
// Whether one of its corners or the middle of a side is in the box b (shapes.js solid).
function against(b,q,c){
  const s=Math.sin(q.a),k=Math.cos(q.a)
  for(const [u,v] of [[1,1],[1,-1],[-1,1],[-1,-1],[0,1],[0,-1],[1,0]]){
    const dx=q.x-s*c.half*u+k*c.side*v-b.x,dz=q.z-k*c.half*u-s*c.side*v-b.z,C=b.c??1,S=b.s??0
    if(Math.abs(dx*C-dz*S)<b.w/2+.05&&Math.abs(dx*S+dz*C)<b.d/2+.05)return true
  }
  return false
}

// ---- What is drawn. moves: it moves, or is held by something: then it is a body of its own where that is near.
// B2426: who is in it is seen behind its glass. On the crossing they are upstairs: from when it stands on the deck till shortly before it
// drives ashore. Nobody gets in or out before the player's eyes. adrift: its deck moves or is about to, so it is taken at once (carjack.js).
function seat(c,t,near){
  const {car}=c;car.adrift=!!c.deck&&(c.ship?.doing!=='kai'||c.rests&&t<c.leave-20)
  const empty=car.adrift&&(car.empty||near>7)
  if(car.empty===empty)return
  car.empty=empty;seatPeople(car.actor,empty?0:glassOf(car))
}
function show(c,t,moves,done=false,begin=false){
  const d=Math.hypot(c.x-camera.position.x,c.z-camera.position.z),near=Math.hypot(c.x-p.x,c.z-p.z)
  // It comes onto the road where nobody looks, and leaves it so.
  if(begin&&c.first===undefined&&town.seen({x:c.x,z:c.z}))c.hidden=true
  if(done&&c.first===undefined)c.hidden=true
  c.first=false
  if(c.hidden&&!done&&!town.seen({x:c.x,z:c.z}))c.hidden=false
  if(done&&!c.hidden&&!town.seen({x:c.x,z:c.z}))c.hidden=true
  if(c.hidden||d>SEE){if(c.car)drop(c);c.is=null;return}
  const big=heavy(c.type)||!styles.includes(c.type),real=big||near<REAL[c.car?1:0]
  if(real&&!c.car&&made>0){made--;need(c.type);make(c)}else if(!real&&c.car)drop(c)
  const {car}=c
  if(car&&!car.tile)host(car)
  if(car)seat(c,t,near)
  const body=car&&(big||moves&&(d<BODY[c.is==='real'?1:0]||!!car.crash)||near<BARE[c.is==='real'?1:0]||d<BARE[c.is==='real'?1:0]||c.late&&near<60)
  const is=body?'real':big?null:d<WHOLE[c.is==='whole'||c.is==='real'?1:0]?'whole':'plain'
  if(is!==c.is){c.was=c.is==='real'||is==='real'?null:c.is;c.since=G.elapsed;c.is=is}
  if(car){
    const {actor}=car,b=car.wheel.b
    if(!car.crash){
      actor.position.set(c.x,c.y,c.z);actor.rotation.set(c.pitch||0,c.a,c.roll||0,'YXZ');car.speed=c.pace
      if(!c.loose)put(b,c.x,c.z,c.a,c.pace);car.wheel.on=true
    }
    actor.visible=is==='real';car.aboard=!!c.deck||Math.abs(quayFrame(c.yard,c.x,c.z).u)<c.half+ramp+1&&Math.abs(quayFrame(c.yard,c.x,c.z).v)<12
    car.queued=!!c.stuck;car.carried=!!c.ship&&c.ship.doing==='merel'
  }
  if(is==='real'||!is)return
  const m=c.draw??={type:c.type,color:c.color,worn:rowOf(c.type,wornOf(c.id,c.type,c.color)),tilt:0,roll:0}
  m.x=c.x;m.y=c.y;m.z=c.z;m.a=c.a;m.tilt=c.pitch||0;m.roll=c.roll||0
  need(c.type)
  const f=c.was?swapShare(G.elapsed-c.since):1;if(f>=1)c.was=null
  lists[is].push(m);m[is]=f<1?-f:0
  if(c.was){lists[c.was].push(m);m[c.was]=f}
}
let made=0
const lists={whole:[],plain:[]}

// ---- All of them. Which departures there is anything to see of is made up twice a second.
const known=new Map(),todo=new Set();let todoAt=-9
function sort(t){
  const cx=camera.position.x,cz=camera.position.z,afloat=ships(),add=(y,time)=>todo.add(trip(y,time));todo.clear()
  // Of a harbour those who will sail from it, and those who have just come.
  for(const {y} of raised()){
    for(const time of tripTimes(y,t))if(time>=t)add(y,time)
    const o=yardOf(y.berth.line,1-y.berth.end);for(const time of tripTimes(o,t))if(t>time+y.q.sail-60&&t<time+y.q.sail+300)add(o,time)
  }
  for(const s of afloat){
    const l=lines[s.line]
    if(Math.hypot(s.x-cx,s.z-cz)>SEE+s.length)continue
    if(s.doing==='merel')add(yardOf(s.line,s.from),s.departs)
    else{add(yardOf(s.line,s.at),s.departs);add(yardOf(s.line,1-s.at),s.departs-l.dock-l.sail)}
  }
  // And those that missed theirs, or are late: whoever there is a word of.
  words=new Set();for(const k in net.state)if(k.startsWith('fc:')){
    const v=net.state[k],of=v&&ofNumber(+k.slice(3));if(!of?.y)continue
    words.add(k);of.time=timeOf(of)
    if(wordOver(v,t,of,of.time)){if(!due.has(k)&&Math.random()<.3)due.set(k,null);known.delete(k)}else if(of.time)known.set(k,of);else known.delete(k)
  }
  for(const k of known.keys())if(!words.has(k))known.delete(k)
  for(const {y,time} of known.values())if([y,yardOf(y.berth.line,1-y.berth.end)].some(y=>Math.hypot(y.at[0]-cx,y.at[1]-cz)<900)||afloat.some(s=>s.line===y.berth.line&&Math.hypot(s.x-cx,s.z-cz)<SEE+s.length))add(y,time)
}
function gather(t,dt){
  if(G.elapsed-todoAt>.5||G.elapsed<todoAt){todoAt=G.elapsed;sort(t)}
  const sea=seaLevel();lists.whole.length=lists.plain.length=0;ways=WAYS;made=1
  if(hosts!==town.changes){hosts=town.changes;const all=new Set(town.tiles.values());for(const o of trips.values())for(const c of o.cars)if(c.car?.tile&&!all.has(c.car.tile))c.car.tile=null}
  for(const o of todo){
    if(o.soon===undefined){if(ways<=0)continue;ways--;o.soon=Math.min(...o.cars.map(c=>begins(o,c)))}
    for(const c of o.cars)drive(o,c,t,dt,sea+o.q.deck)
  }
  for(const [k,o] of trips)if(G.elapsed-o.seen>5||G.elapsed<o.seen){for(const c of o.cars)drop(c);trips.delete(k)}
  for(const o of trips.values())if(!todo.has(o))for(const c of o.cars){drop(c);c.is=null}
}
let was=0
onFrame(206.3,()=>{
  const on=p.room==='city'&&!w.game&&town&&(raised().length||ships().some(s=>Math.hypot(s.x-camera.position.x,s.z-camera.position.z)<SEE+s.length))
  if(!on){if(!idle){idle=true;whole?.fill([]);plain?.fill([]);for(const o of trips.values())for(const c of o.cars)drop(c);trips.clear();todo.clear();todoAt=-9}flush();return seldom}
  whole??=closeUps(outside,40,wholeShape,'Praami autod');plain??=closeUps(outside,40,undefined,'Praami autod kaugel')
  const t=clock(),dt=idle?0:Math.max(0,Math.min(.5,t-was));was=t;idle=false
  gather(t,dt)
  whole.fill(lists.whole,m=>m.whole);plain.fill(lists.plain,m=>m.plain);flush()
})
// For the bars (ferry-harbour.js): what is about to go through: at the booth of which lane, over the ramp.
queueOf(passing)
function passing(y){
  const gates=new Set();let over=false
  for(const o of trips.values())for(const c of o.cars){
    if(c.x===undefined||c.gone||c.hidden||!c.yard)continue
    const st=c.st||planned(o,c,clock(),{});if(!st)continue
    if(st.l===1&&o.y===y&&st.s<16&&(st.s>0||st.since>-1.2))gates.add(c.gate)
    if(st.l>1&&c.yard===y&&!c.ship?.speed){const {u,v}=quayFrame(y,c.x,c.z);if(Math.abs(u-11)<c.half+1.5&&Math.abs(v)<6)over=true}
  }
  return {gates,over}
}
testApi({ferryQueue:{trips,lists,due,tell:()=>words,cars:()=>[...trips.values()].flatMap(o=>o.cars.filter(c=>c.x!==undefined&&c.is).map(c=>({id:c.id,key:c.key,type:c.type,color:c.color,x:c.x,y:c.y,z:c.z,a:c.a,v:c.pace,is:c.is,l:(c.st||{}).l,st:c.st&&{...c.st},lead:c.lead,deck:!!c.deck,real:!!c.car,stuck:c.stuck||0,tried:c.tried,why:c.why&&{...c.why.of?{car:c.why.of.ferry?c.why.of.ferry.i:c.why.of.id}:{},kind:c.why.kind,ride:c.why.ride,x:c.why.x,z:c.why.z,v:c.why.v},i:c.i,trip:o.key,plan:[c.lane,c.slot,c.u,c.v].map(n=>+n.toFixed(1))}))),
  get gone(){return [...gone]},get at(){return was},planned,poseOf,meshes:()=>[whole,plain].map(m=>m?.meshes)}})
