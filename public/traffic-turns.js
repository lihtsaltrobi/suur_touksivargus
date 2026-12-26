// B1674: whose turn it is among a tile's traffic (city.js), and who of it is on the map. Pure, for the node tests.
// Over half of the traffic of nine tiles is off the map at any time: cars not out at this hour (jams.js), walkers indoors
// (throng.js) or with no room to walk, and the animals with them. Each was still asked in every frame, and going round to
// them all cost more than what they answered. A step (road-art.js) that has nothing to do until something sends it out
// answers true; it is asked again every RESTS-th frame only. It moves by the shared clock, so coming out a few frames
// later it is where it would have been.
import {restTurns} from './lod-rules.js'
export const RESTS=4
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
    next(ms=0){turn=(turn+1)%RESTS;beat.frame++;beat.turns=ms>0?restTurns(ms,beat.turns):1}, // ms: how long a picture takes now
    run(t,time,x,z,obstacles,horn,boxes,players){
      const list=t.traffic,idle=t.idle??=[]
      // Somebody came or went: the places no longer fit, so everybody is asked.
      if(t.idleOf!==list.length){t.idleOf=list.length;idle.length=0}
      for(let i=0;i<list.length;i++){
        if(idle[i]&&i%RESTS!==turn)continue
        const step=list[i]
        if(faults&&broken.has(step))continue
        try{idle[i]=step(time,x,z,obstacles,horn,boxes,players)===true}
        catch(e){broken.add(step);faults++;idle[i]=false;fault(t,e)}
      }
    }
  }
}
// The walkers and cars that are on the map, in the tiles' order; what is off it waits far away below the ground (y -60).
// The list is made anew once a frame, after the traffic has moved, for all who would else go through everybody. Who is in
// it may still be hidden (shot down, not placed yet) or stolen: whoever asks looks at that as before.
export const BELOW=-50
export function onMap(tiles,out){
  const {walkers,cars}=out;walkers.length=cars.length=0
  for(const t of tiles){
    // B1982: hid, off (road-art.js): put there by their step; over half of them all, not looked up one by one.
    for(let i=0;i<t.walkers.length;i++){const o=t.walkers[i];if(!o.hid&&!(o.actor.position.y<BELOW))walkers.push(o)}
    for(let i=0;i<t.cars.length;i++){const c=t.cars[i];if(!(c.off&&!c.pursuit&&!c.crash)&&!(c.actor.position.y<BELOW))cars.push(c)}
  }
  return out
}
