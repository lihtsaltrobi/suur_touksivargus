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
// B1982: the turns of those who rest out of the picture (lod-rules.js rests): which picture this is, and how many share them.
// Everybody who may rest has a seat of their own (seat()), one kind's one after another, so each picture moves as many of them.
const beat={frame:0,turns:1}
const seats={}
export const seat=(kind='')=>seats[kind]=(seats[kind]??-1)+1
export const myTurn=n=>(n+beat.frame)%beat.turns===0
// fault(t,e): a step that throws is told of once and never asked again (B1979): it stands still, the rest drive on.
export function turns(fault){
  const broken=new WeakSet();let faults=0,turn=0
  return {
    // ms: how long a picture takes now. out: {walkers,cars}, the lists run() fills with who is on the map (below).
    next(ms=0,out){turn=(turn+1)%RESTS;beat.frame++;beat.turns=ms>0?restTurns(ms,beat.turns):1;if(out)out.walkers.length=out.cars.length=0},
    // B1982: two thirds of those on the map are far off and out of the picture, and their steps were asked in every frame only
    // to answer that it is not their turn. Who said AFAR is left here, by what its step told when it moved: its seat, when that
    // was, and what the picture's own look at it (unseen.js) is written to. Asked at once when it comes into the picture.
    run(t,time,x,z,obstacles,horn,boxes,players,out){
      const list=t.traffic,{idle,seats,moved,looks,who}=t.rests??={of:-1,idle:[],seats:[],moved:[],looks:[],who:[]}
      // Somebody came or went: the places no longer fit, so everybody is asked.
      if(t.rests.of!==list.length){t.rests.of=list.length;idle.length=0}
      for(let i=0;i<list.length;i++){
        const rest=idle[i]
        if(rest===1&&i%RESTS!==turn)continue
        if(rest===AFAR&&(seats[i]+beat.frame)%beat.turns!==0&&looks[i].unseen===true&&time>=moved[i]&&time-moved[i]<SLOWREST){
          const o=who[i];if(o&&out)(o.walks?out.walkers:out.cars).push(o.is)
          continue
        }
        const step=list[i]
        if(!(faults&&broken.has(step))){
          let said
          try{said=step(time,x,z,obstacles,horn,boxes,players)}
          catch(e){broken.add(step);faults++;fault(t,e)}
          idle[i]=said===true?1:0
          if(said===AFAR){const s=step.seated;idle[i]=AFAR;seats[i]=s.seat;moved[i]=time;looks[i]=s.actor.userData;who[i]=s.is?s:null}
        }
        const o=step.seated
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
