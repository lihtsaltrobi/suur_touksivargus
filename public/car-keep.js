// B2127: which car models (sport-model.js) are in: those of the kinds that stand and drive about the player and where he is heading, and
// what else is asked for. What nobody has needed for KEEP ms and no car in the city wears goes again, with the shapes made of it.
// So with any number of kinds some fifteen are in at a time. Apart from car-models.js, for the tests without the game.
import {carRows,kindsBy} from './car-mix-rules.js'
import {need,letGo,isSome,present} from './sport-model.js'

export const SIGHT=700,AHEAD=[12,25] // metres about the player; seconds on the way
export const KEEP=180e3,SHORT=20e3,MOST=20 // ms unneeded until one goes, and with more than MOST of them in
// used(): the types some car in the city has. gone(type): it was let go.
export function keeper(used,gone=()=>{}){
  let kinds=new Set(),at=null
  return {
    get kinds(){return kinds},
    // Asked now and then: x, z, the way there in m/s, and the types of what else is near.
    look(x,z,vx,vz,others,now){
      if(!at||Math.abs(at.x-x)+Math.abs(at.z-z)>40||at.rows!==carRows()){
        at={x,z,rows:carRows()};kinds=kindsBy(x,z,SIGHT,350)
        if(vx*vx+vz*vz>9)for(const s of AHEAD)for(const type of kindsBy(x+vx*s,z+vz*s,SIGHT,350))kinds.add(type)
      }
      for(const type of kinds)need(type,false,now)
      for(const type of others)if(isSome(type))need(type,false,now)
    },
    // One a time goes; one somebody still has is asked about again later.
    tidy(now){
      const list=present(),old=list.filter(q=>now-q.at>(list.length>MOST?SHORT:KEEP)).sort((a,b)=>a.at-b.at);if(!old.length)return
      const held=used()
      for(const q of old){
        if(held.has(q.type)){q.at=now;continue}
        letGo(q.type);gone(q.type);return
      }
    }
  }
}
