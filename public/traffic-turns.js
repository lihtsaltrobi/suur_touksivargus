// B1674: whose turn it is among a tile's traffic (city.js), and who of it is on the map. Pure, for the node tests.
// Over half of the traffic of nine tiles is off the map at any time: cars not out at this hour (jams.js), walkers indoors
// (throng.js) or with no room to walk, and the animals with them. Each was still asked in every frame, and going round to
// them all cost more than what they answered. A step (road-art.js) that has nothing to do until something sends it out
// answers true; it is asked again every RESTS-th frame only. It moves by the shared clock, so coming out a few frames
// later it is where it would have been.
import {restTurns,SLOWREST} from './lod-rules.js'
export const RESTS=4
// B1982: what a step answers that has just moved somebody far from the player: out of the picture it may be left till its turn.
export const AFAR=2
// B1982: and one so far off (DEEP metres) that nobody can tell where it is while it is out of the picture: it moves on twice a
// second, a car five times, as others drive by where it is. In the picture there, where a picture takes long, it decides in
// every fourth one and goes on as it went between (carry()).
export const DEEPLY=3,DEEP=120
const DEEPLOOK=4,WAIT=[0,0,.2,.5],LATE=[0,0,.24,.6] // by the pace of its rest below: s between two moves, and at the most
// OFF: nothing to do till it is sent out, and nothing it waits for: a car or a walker not out at this hour. Asked every OFFTURNS-th picture.
export const OFF=4,OFFTURNS=16
// B1982: the turns of those who rest out of the picture (lod-rules.js rests): which picture this is, and how many share them.
// Everybody who may rest has a seat of their own (seat()), one kind's one after another, so each picture moves as many of them.
const beat={frame:0,turns:1,car:1,walker:1}
const seats={}
export const seat=(kind='')=>seats[kind]=(seats[kind]??-1)+1
export const myTurn=n=>(n+beat.frame)%beat.turns===0
// B1982: where a computer cannot hold sixty pictures (game.js turning()), half of the traffic decides in one picture and half in
// the next; who does not decide is carried on by the way it went from its last two steps: a car changes its speed by a few centimetres a second in that time.
// note(): after a step at `time` that moved it (go: {actor}); carry(): dt seconds further.
export const NEAR=25 // metres: people and animals nearer than this step in every picture, legs and all
const TAU=Math.PI*2,FAST=35*35
export function note(o,time,moved=true){
  const q=o.actor.position,g=o.go??={t:NaN,x:0.5,y:0.5,z:0.5,a:0.5,vx:0.5,vy:0.5,vz:0.5,va:0.5}
  if(!moved){g.vx=g.vy=g.vz=g.va=0;return}
  const a=o.actor.rotation.y,dt=time-g.t
  if(dt===0)return // asked twice of one moment
  g.vx=g.vy=g.vz=g.va=0
  if(dt>0&&dt<.6){
    const x=(q.x-g.x)/dt,y=(q.y-g.y)/dt,z=(q.z-g.z)/dt
    // Put somewhere else, or up on a kerb: not a way it goes on.
    if(x*x+z*z<FAST){
      g.vx=x;g.vz=z;if(y*y<9)g.vy=y
      let turn=a-g.a;turn=(turn-Math.round(turn/TAU)*TAU)/dt;if(turn*turn<9)g.va=turn
    }
  }
  g.t=time;g.x=q.x;g.y=q.y;g.z=q.z;g.a=a
}
export function carry(o,dt){
  const g=o.go;if(!g)return
  const q=o.actor.position
  if(g.vx||g.vz){q.x+=g.vx*dt;q.y+=g.vy*dt;q.z+=g.vz*dt}
  if(g.va>.01||g.va<-.01)o.actor.rotation.y+=g.va*dt
}
// What a place in t.rests.idle says: asked in every picture (0), at rest for a reason that may pass any time, till it is sent out, far off,
// and very far off.
const IDLE=1,FARCAR=3,FARWALKER=4,SENT=5
const near=({position:q,userData},x,z)=>userData.unseen!==true&&Math.abs(q.x-x)<NEAR&&Math.abs(q.z-z)<NEAR
// fault(t,e): a step that throws is told of once and never asked again (B1979): it stands still, the rest drive on.
export function turns(fault){
  const broken=new WeakSet();let faults=0,turn=0,half=false,clock=NaN,gone=0 // gone: s since the last picture
  // Asks one step and keeps what it said.
  const ask=(t,i,step,time,x,z,obstacles,horn,boxes,players)=>{
    const {idle,seats,moved,looks,who,shown}=t.rests
    shown[i]=beat.frame
    if(!(faults&&broken.has(step))){
      const o=half?step.seated:null,q=o?.actor.position,X=q?.x,Z=q?.z
      let said
      try{said=step(time,x,z,obstacles,horn,boxes,players)}
      catch(e){broken.add(step);faults++;fault(t,e)}
      if(o)note(o,time,q.x!==X||q.z!==Z)
      if(said===AFAR||said===DEEPLY){const s=step.seated;idle[i]=said===AFAR?AFAR:s.is&&!s.walks?FARCAR:FARWALKER;seats[i]=s.seat;moved[i]=time;looks[i]=s.actor.userData;who[i]=s.is?s:null}
      else idle[i]=said===true?IDLE:said===OFF?SENT:0
    }
  }
  return {
    // ms: how long a picture takes now. out: {walkers,cars}, the lists run() fills with who is on the map (below).
    // halves: half of them decide in this picture, by their place in the tile, the other half in the next. time: this one's.
    next(ms=0,out,halves=false,time){
      gone=Math.max(0,Math.min(.1,time-clock))||0;half=halves;clock=time
      turn=(turn+1)%RESTS;beat.frame++;beat.turns=ms>0?restTurns(ms,beat.turns):1
      beat.car=ms>0?Math.max(beat.turns,Math.floor(WAIT[2]*1000/ms)):1;beat.walker=ms>0?Math.max(beat.turns,Math.floor(WAIT[3]*1000/ms)):1
      if(out)out.walkers.length=out.cars.length=0
    },
    // B1982: two thirds of those on the map are far off and out of the picture, and their steps were asked in every frame only
    // to answer that it is not their turn. Who said AFAR is left here, by what its step told when it moved: its seat, when that
    // was, and what the picture's own look at it (unseen.js) is written to. Asked at once when it comes into the picture.
    run(t,time,x,z,obstacles,horn,boxes,players,out){
      const list=t.traffic,n=list.length
      // Somebody came or went: the places no longer fit, so everybody is asked.
      if(t.rests?.of!==n)t.rests={of:n,idle:new Uint8Array(n),seats:new Int32Array(n),moved:new Float64Array(n),shown:new Float64Array(n).fill(-9),looks:Array(n).fill(null),who:Array(n).fill(null)}
      const {idle,seats,moved,looks,who,shown}=t.rests,{frame}=beat
      for(let i=0;i<n;i++){
        const rest=idle[i]
        if(rest===IDLE){if(i%RESTS!==turn)continue}
        else if(rest===SENT){if((i+frame)%OFFTURNS)continue}
        else if(rest!==0){
          const since=time-moved[i],o=who[i]
          if(looks[i].unseen===true){
            if(since>=0&&since<(rest===AFAR?SLOWREST:rest===FARCAR?LATE[2]:LATE[3])&&(seats[i]+frame)%(rest===AFAR?beat.turns:rest===FARCAR?beat.car:beat.walker)!==0){
              if(o&&out)(o.walks?out.walkers:out.cars).push(o.is)
              continue
            }
          }else if(half&&o&&since>=0&&since<.4&&shown[i]===frame-1&&(rest===AFAR?(i^turn)&1:(i+frame)%DEEPLOOK)){
            shown[i]=frame;carry(o,gone)
            if(out&&onMap(o))(o.walks?out.walkers:out.cars).push(o.is)
            continue
          }
        }
        // Not its picture: it goes on as it went. People and animals near the player step in every one, legs and all, and
        // who came into the picture, or has not stepped since the halves began, does so at once.
        const step=list[i],o=step.seated
        if(half&&rest===0&&((i^turn)&1)&&o?.go&&!(!(o.is&&!o.walks)&&near(o.actor,x,z))){shown[i]=frame;carry(o,gone)}
        else ask(t,i,step,time,x,z,obstacles,horn,boxes,players)
        if(out&&o?.is&&onMap(o))(o.walks?out.walkers:out.cars).push(o.is)
      }
    }
  }
}
// The walkers and cars that are on the map, in the tiles' order; what is off it waits far away below the ground (y -60).
// The lists are made anew once a frame, as the traffic moves (run()), for all who would else go through everybody. Who is in
// them may still be hidden (shot down, not placed yet) or stolen: whoever asks looks at that as before. A step (road-art.js)
// has `seated`: {is: the tile's walker or car, walks: which of the two, actor, seat: its turn among those who rest}.
export const BELOW=-50
const onMap=({is,walks,actor})=>(walks?!is.hid:!(is.off&&!is.pursuit&&!is.crash))&&!(actor.position.y<BELOW)
