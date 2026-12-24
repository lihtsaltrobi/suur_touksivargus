// B1968: the shared lifts (public/lift-rules.js) as the server keeps them, by id. Who is inside is read from the players'
// own places a few times a second, so somebody who leaves the game, dies or is taken away needs no care: they are not
// there any more. In memory: after a restart every car stands at its lowest floor and the pages step out of the shaft.
import {lifts,liftKeeper} from '../public/lift-rules.js'
import {along} from '../public/venues.js'
import {inCar,core,wall,liftDoor} from '../public/office-core-rules.js'

// Where a player is at a lift: 'in' the car, 'by' its doors, or ''.
const places={
  t35(p){
    if(p.room!=='city'||p.ride)return ''
    const [u,v]=along(p.x,p.z)
    if(inCar(u,v))return 'in'
    return u>wall-.6&&u<wall+4.5&&Math.abs(v-liftDoor.v)<3.5?'by':u>core.u0&&u<wall+.1&&v>core.v0&&v<core.v1?'in':''
  }
}
export function liftDesk(){
  const all=new Map(Object.entries(lifts).map(([id,spec])=>[id,{spec,keep:liftKeeper(spec)}]))
  return {
    view:()=>Object.fromEntries([...all].map(([id,o])=>[id,o.keep.state])),
    // m: {id, call:n} from outside or inside, {id, open:true} from inside. True when it changed.
    press(p,m,now){
      const o=typeof m?.id==='string'&&all.get(m.id),at=o&&places[m.id](p)
      if(!at)return false
      return m.open===true?at==='in'&&o.keep.open(now):o.keep.call(m.call,now)
    },
    // Ids of those that changed.
    tick(players,now){
      const out=[]
      for(const [id,o] of all){
        let n=0
        for(const p of players)if(places[id](p)==='in')n++
        if(o.keep.tick(now,n))out.push(id)
      }
      return out
    }
  }
}
