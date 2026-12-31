// B2123: whether the player stands where one can hide from a search (hideouts-rules.js): under a roof, among trees or people, on a bus,
// under water. Looked at with each look of the police (police-sight.js), never without a chase.
import {G,p,w,town} from './game.js'
import {inside} from './city.js'
import {covered} from './shelter-rules.js'
import {spotOf} from './hideouts-rules.js'
import {boats} from './boat-rules.js'

const s={},near=(x,z,r)=>Math.abs(x-p.x)<r&&Math.abs(z-p.z)<r&&Math.hypot(x-p.x,z-p.z)<r
export function hideout(speed){
  s.room=!!w.game||p.room!=='city';s.bus=!!p.bus;s.sub=!!(p.boat&&boats[p.boat]?.sub&&G.sub?.depthOf(p.boat,p)>1.2);s.speed=speed;s.ride=!!p.ride;s.roof=false;s.trees=s.people=0
  if(s.room||s.bus||s.sub||!(speed<3.4))return spotOf(s)
  s.roof=covered(G.walls,p.x,p.y+2.6,p.z,inside)
  if(!s.roof){
    for(const d of town.current(p.x,p.z)?.details||[])if(d[0]==='tree'&&near(d[1],d[2],9))s.trees++
    if(!s.ride)for(const t of town.tiles.values())for(const o of t.walkers){const q=o.actor.position;if(near(q.x,q.z,7)&&o.actor.visible!==false)s.people++}
  }
  return spotOf(s)
}
