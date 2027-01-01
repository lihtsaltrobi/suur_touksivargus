// B1674: whose turn it is among a tile's traffic (city.js), and who of it is on the map. Pure, for the node tests.
// Over half of the traffic of nine tiles is off the map at any time: cars not out at this hour (jams.js), walkers indoors
// (throng.js) or with no room to walk, and the animals with them. Each was still asked in every frame, and going round to
// them all cost more than what they answered. A step (road-art.js) that has nothing to do until something sends it out
// answers true; it is asked again every RESTS-th frame only. It moves by the shared clock, so coming out a few frames
// later it is where it would have been.
import {restTurns,SLOWREST} from './lod-rules.js'
import {coast} from './drive-rules.js'
export const RESTS=4
// B1982: what a step answers that has just moved somebody far from the player: out of the picture it may be left till its turn.
export const AFAR=2
// B1982: and one so far off (DEEP metres) that nobody can tell where it is while it is out of the picture: it moves on once in
// a while (below). In the picture there it decides some five times a second and goes on as it went between (carry()).
export const DEEPLY=3,DEEP=120
// B1982: out of the picture there the longest wait is the player's way to them: at FROM metres from where the player may have come
// meanwhile they move as those nearer do. Between two moves it goes on as it went. A car sees 14 m ahead (spacing.js) and goes
// at the most 5 m in that time; in the queue at a light it waits longer. A walker CALM long, but while it waits at a kerb (signals.js),
// so that it sets off with the light, and on wheels as before. Those less far off but out of the picture: AWAY.
const CAR=.55,NEARER=.3,FAROUT=170,STANDS=.7,WALKER=.5,CALM=1.5,FROM=90,EVEN=.85,AWAY=.15
const LOOK=.2,LOOKS=[4,12] // s between two decisions in the picture there, and how many pictures that is at the least and the most
// OFF: nothing to do till it is sent out, and nothing it waits for: a car or a walker not out at this hour. Asked in the pass in which
// it is sent out (`on`), and in every OFFTURNS-th anyhow: a pet has no word of its own. All players must see it set out at the same time.
export const OFF=4,OFFTURNS=8
// B1982: the turns of those who rest out of the picture (lod-rules.js rests): which picture this is, and how many share them.
// Everybody who may rest has a seat of their own (seat()), one kind's one after another, so each picture moves as many of them.
const beat={frame:0,share:2,turns:1,looks:4,mine:false,odo:0,x:NaN,z:NaN}
const seats={}
export const seat=(kind='')=>seats[kind]=(seats[kind]??-1)+1
export const myTurn=n=>beat.mine||(n+beat.frame)%beat.turns===0
// B1982: a part of the traffic decides in one picture and the others in the next; who does not decide is carried on by the way it went from its last two steps: a car changes its speed by a few centimetres a second in that time.
// note(): after a step at `time` that moved it (go: {actor}); carry(): dt seconds further.
// B2173: till: when the way it goes on ends (one walking beside another: road-art.js); past that it decides, and its way over a corner is none to go on.
export const NEAR=25 // metres: people and animals nearer than this step in every picture, legs and all
const TAU=Math.PI*2,FAST=35*35
export function note(o,time,moved=true){
  const q=o.actor.position,g=o.go??={t:NaN,x:0.5,y:0.5,z:0.5,a:0.5,vx:0.5,vy:0.5,vz:0.5,va:0.5,known:false,till:NaN},turned=g.till<=time;g.till=o.till
  if(!moved){g.known=true;g.vx=g.vy=g.vz=g.va=0;return}
  const a=o.actor.rotation.y,dt=time-g.t
  if(dt===0)return // asked twice of one moment
  g.vx=g.vy=g.vz=g.va=0;g.known=false // known: the way it goes is; else it is asked again in the next picture
  if(dt>0&&dt<2){
    const x=(q.x-g.x)/dt,y=(q.y-g.y)/dt,z=(q.z-g.z)/dt
    // Put somewhere else, or up on a kerb: not a way it goes on.
    if(x*x+z*z<FAST){
      g.known=!turned
      g.vx=x;g.vz=z;if(y*y<9)g.vy=y
      // B2385: who has just turned goes on the way it faces now: one who turned back went on over the kerb at a run, into a car, till it was asked again.
      if(turned){const v=Math.sqrt(x*x+z*z);g.vx=-Math.sin(a)*v;g.vz=-Math.cos(a)*v}
      let turn=a-g.a;turn=(turn-Math.round(turn/TAU)*TAU)/dt;if(turn*turn<9)g.va=turn
    }
  }
  g.t=time;g.x=q.x;g.y=q.y;g.z=q.z;g.a=a
}
export function carry(o,dt){
  const g=o.go;if(!g)return
  const q=o.actor.position,w=o.is?.wheel
  if(w?.on&&g.known&&(g.vx||g.vz)){q.y+=g.vy*dt;o.actor.rotation.y=coast(w.b,w.k,q,o.actor.rotation.y,dt);return} // B2388: a car at the wheel goes on along its arc
  if(g.vx||g.vz){q.x+=g.vx*dt;q.y+=g.vy*dt;q.z+=g.vz*dt}
  if(g.va>.01||g.va<-.01)o.actor.rotation.y+=g.va*dt
}
// What a place in t.rests.idle says: asked in every picture (0), at rest for a reason that may pass any time, till it is sent out, far off,
// and very far off.
const IDLE=1,DEEPS=3,SENT=5
const near=({position:q,userData},x,z)=>userData.unseen!==true&&Math.abs(q.x-x)<NEAR&&Math.abs(q.z-z)<NEAR
// B1982: which part of the work a picture does (next()): all of it, or the way through everybody (LOOKING), and what that has
// left for the one or two pictures after it (REST): the others of those in the picture and near by, and those very far off whose turn has
// come. Going through all five hundred of them, and gathering what the cars see (city.js), is done once for them all. Where the
// pictures come fast (QUICK ms) each decides in every third.
const QUICK=23
export const ALL=0,LOOKING=1,REST=2
const seatsFor=n=>({of:0,end:null,room:n,idle:new Uint8Array(n),seats:new Int32Array(n),moved:new Float64Array(n),shown:new Float64Array(n).fill(-9),waits:new Float64Array(n),till:new Float64Array(n),
  half:new Uint8Array(n),walks:new Uint8Array(n),looks:Array(n).fill(null),who:Array(n).fill(null),hot:new Int32Array(n),hots:0,due:new Int32Array(n),dues:0})
// Whether a tile's places still fit its list: nobody has left it. While it is built somebody more stands at its end every other
// picture, and all of the tile were asked each time; now only who is new.
const fits=(r,list)=>!!r&&list.length>=r.of&&(!r.of||list[r.of-1]===r.end)
function placesOf(t){
  const list=t.traffic,n=list.length;let r=t.rests
  if(!fits(r,list))r=t.rests=seatsFor(n)
  if(n>r.room){
    const more=t.rests=seatsFor(n+32)
    for(const k of ['idle','seats','moved','shown','waits','till','half','walks','due'])more[k].set(r[k])
    for(let i=0;i<r.of;i++){more.looks[i]=r.looks[i];more.who[i]=r.who[i]}
    more.dues=r.dues;r=more
  }
  if(r.of!==n){r.of=n;r.end=list[n-1]}
  return r
}
// fault(t,e): a step that throws is told of once and never asked again (B1979): it stands still, the rest drive on.
export function turns(fault){
  const broken=new WeakSet();let faults=0,scan=0,half=false,clock=NaN,gone=0,part=ALL,first=true,before=0,passed=0 // gone: s since the last picture; passed: since the last way through
  // Asks one step and keeps what it said. mine: its turn has come (myTurn).
  const ask=(t,i,step,time,x,z,obstacles,horn,boxes,players,mine=false)=>{
    const {idle,seats,moved,looks,who,walks,shown,waits,till,half:near80}=t.rests
    shown[i]=beat.frame
    if(!(faults&&broken.has(step))){
      const o=half?step.seated:null,q=o?.actor.position,X=q?.x,Z=q?.z
      let said
      beat.mine=mine
      try{said=step(time,x,z,obstacles,horn,boxes,players)}
      catch(e){broken.add(step);faults++;fault(t,e)}
      beat.mine=false
      if(o)note(o,time,q.x!==X||q.z!==Z)
      if(said===AFAR||said===DEEPLY){
        const s=step.seated,{x:u,z:v}=s.actor.position,metres=Math.sqrt((u-x)*(u-x)+(v-z)*(v-z))
        idle[i]=said===AFAR?AFAR:DEEPS;seats[i]=s.seat;moved[i]=time;looks[i]=s.actor.userData;who[i]=s.is;walks[i]=s.walks?1:0;near80[i]=metres<80?1:0
        if(said===DEEPLY){waits[i]=!s.is?WALKER:s.walks?s.is.kerb||s.is.mount?WALKER:CALM:s.is.queued&&s.is.speed<.1?STANDS:metres>FAROUT?CAR:NEARER;till[i]=beat.odo+Math.max(0,metres-FROM)}
      }else{idle[i]=said===true?IDLE:said===OFF?SENT:0;if(said===OFF)who[i]=step.seated?.is??null}
    }
  }
  // One that is in the picture or near by, in any picture: it decides, or goes on as it went. People and animals near the
  // player step in every one, legs and all, a car there in every second, and who came into the picture, or has not stepped since the halves began, does so at once.
  const go=(t,i,rest,time,x,z,obstacles,horn,boxes,players)=>{
    const {shown,moved}=t.rests,{frame}=beat,step=t.traffic[i],o=step.seated
    if(half&&o?.go?.known&&!(time>=o.till)){
      if(rest===0){if((i+frame)%(near(o.actor,x,z)?o.is&&!o.walks?2:1:beat.share)){shown[i]=frame;carry(o,gone);return}}
      else if(shown[i]===frame-1&&time>=moved[i]&&time-moved[i]<.4&&(i+frame)%(rest!==AFAR?beat.looks:t.rests.half[i]?beat.share:4)){shown[i]=frame;carry(o,gone);return}
    }
    ask(t,i,step,time,x,z,obstacles,horn,boxes,players)
  }
  return {
    get share(){return beat.share}, // over how many pictures those near by are dealt
    // ms: how long a picture takes now. out: {walkers,cars}, the lists run() fills with who is on the map (below).
    // halves: half of them decide in this picture, by their place in the tile, the other half in the next. time: this one's.
    // of: what this picture does (ALL, LOOKING, REST; first: the first REST after one). x,z: the player.
    next(ms=0,out,halves=false,time,of=ALL,x=0,z=0){
      gone=Math.max(0,Math.min(.1,time-clock))||0;half=halves;clock=time;first=part!==REST;part=of;beat.frame++
      const way=Math.hypot(x-beat.x,z-beat.z);beat.x=x;beat.z=z;if(way>0)beat.odo+=way
      if(of===REST)return
      beat.share=of===LOOKING&&ms>0&&ms<QUICK?3:2
      scan++;passed=Math.max(0,Math.min(.2,time-before))||0;before=time
      beat.turns=ms>0?restTurns(ms,beat.turns):1
      beat.looks=ms>0?Math.max(LOOKS[0],Math.min(LOOKS[1],Math.round(LOOK*1000/ms))):LOOKS[0]
      if(out)out.walkers.length=out.cars.length=0
    },
    // B1982: two thirds of those on the map are far off and out of the picture, and their steps were asked in every frame only
    // to answer that it is not their turn. Who said AFAR is left here, by what its step told when it moved: its seat, when that
    // was, and what the picture's own look at it (unseen.js) is written to. Asked at once when it comes into the picture.
    run(t,time,x,z,obstacles,horn,boxes,players,out){
      const list=t.traffic,n=list.length
      if(part===REST){
        const r=t.rests;if(!fits(r,list))return // somebody went: all are asked in the next picture
        const {hot,due,idle}=r,left=beat.share===3&&first?r.dues>>1:0,dues=r.dues;r.dues=left // two pictures share them
        for(let k=0;k<r.hots;k++){const i=hot[k];if(idle[i]!==IDLE&&idle[i]!==SENT)go(t,i,idle[i],time,x,z,obstacles,horn,boxes,players)}
        for(let k=left;k<dues;k++)ask(t,due[k],list[due[k]],time,x,z,obstacles,horn,boxes,players,true)
        return
      }
      const r=placesOf(t),{idle,seats,moved,looks,who,walks,waits,till,shown,hot,due}=r,{odo}=beat,turns=part===ALL?beat.turns:3
      // Left from a picture that never came.
      const late=r.dues;r.hots=r.dues=0
      for(let k=0;k<late;k++)ask(t,due[k],list[due[k]],time,x,z,obstacles,horn,boxes,players,true)
      for(let i=0;i<n;i++){
        const rest=idle[i]
        let mine=false
        if(rest===IDLE||rest===SENT){if((i+scan)%(rest===SENT?OFFTURNS:part===ALL?RESTS:RESTS*2)&&!(rest===SENT&&who[i]?.on===true))continue;ask(t,i,list[i],time,x,z,obstacles,horn,boxes,players);mine=true}
        else if(rest!==0&&(rest===DEEPS&&((i+scan)&1)&&odo<till[i]&&shown[i]<beat.frame-2||looks[i].unseen===true)){ // of those very far off half are looked at
          const since=time-moved[i],is=who[i],deep=rest===DEEPS&&odo<till[i]
          // How long each waits is a little its own, so that those who came together do not go on together.
          if(since>=0&&(deep?since<waits[i]*(EVEN+(seats[i]&7)*.04):since<(part===ALL?SLOWREST:AWAY)&&(seats[i]+scan)%turns!==0)){
            if(half&&!(deep&&((i+scan)&1))){const s=list[i].seated;if(s.go&&(since<.3||s.walks))carry(s,deep?passed*2:passed)} // so that it is about there when it comes into the picture; a car may have to stop meanwhile
          }else if(deep&&since>=0&&since<2&&part===LOOKING)due[r.dues++]=i
          else{ask(t,i,list[i],time,x,z,obstacles,horn,boxes,players,true);mine=true}
          if(!mine){if(is&&out)(walks[i]?out.walkers:out.cars).push(is);continue} // it is on the map
        }
        if(!mine){hot[r.hots++]=i;go(t,i,rest,time,x,z,obstacles,horn,boxes,players)}
        const o=list[i].seated
        if(out&&o?.is&&onMap(o))(o.walks?out.walkers:out.cars).push(o.is)
      }
    }
  }
}
// The walkers and cars that are on the map, in the tiles' order; what is off it waits far away below the ground (y -60).
// The lists are made anew as the traffic is gone through (run()), for all who would else go through everybody. Who is in
// them may still be hidden (shot down, not placed yet) or stolen: whoever asks looks at that as before. A step (road-art.js)
// has `seated`: {is: the tile's walker or car, walks: which of the two, actor, seat: its turn among those who rest}.
export const BELOW=-50
const onMap=({is,walks,actor})=>(walks?!is.hid:!(is.off&&!is.pursuit&&!is.crash))&&!(actor.position.y<BELOW)
