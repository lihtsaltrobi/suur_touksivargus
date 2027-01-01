// B976: what the ordered taxi (taxi.js) keeps clear of: traffic, buses and trams, parked cars,
// other players and their cars, walkers, officers, and the player until they get in.
import {G,w,p,town,cab,onSetup,floor} from './game.js'
import {carTypes} from './car-types.js'
import {inside} from './city.js'
import {chauffeur} from './chauffeur.js'

const cars=new Set([...carTypes,'Van'])
// A scooter or a bike is passed like a person, a car by its box.
const shape=(q,type,a)=>cars.has(type)?{x:q.x,y:q.y,z:q.z,a,type,ride:true}:{x:q.x,y:q.y,z:q.z}
onSetup(()=>{
  cab.drives=(q,a)=>chauffeur(q,a,'Car') // B2388
  cab.walled=(x,z)=>{const y=floor(x,z);return G.walls.some(b=>b.h>y+.6&&!(b.base>y+2)&&inside(b,x,z,1))}
  cab.around=()=>{
    const list=[]
    for(const t of town.tiles.values()){
      for(const {actor} of t.walkers)if(actor.visible)list.push(actor.position)
      for(const {actor,stolen,type} of t.cars)if(!stolen&&actor.visible)list.push(shape(actor.position,type,actor.rotation.y))
    }
    list.push(...town.transit.pieces())
    for(const v of G.rides)list.push(shape(v,v.type,v.a))
    for(const q of w.others)list.push(q.ride?shape(q,q.ride,q.a):q)
    for(const o of G.officers)list.push(o.position)
    if(!cab.riding)list.push(p)
    return list
  }
})
