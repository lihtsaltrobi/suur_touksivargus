// B1996: the height of the vehicle the player drives: on the ground, over a crest or off an edge, and down again. The
// rules are in airborne-rules.js; movement.js asks once a frame, after drive() has moved it over the ground.
import {G,p,w,town,floor,testApi} from './game.js'
import {aloft,settle,hover,droopOf,steepest,ledge} from './airborne-rules.js'

const s=aloft(),was={ride:'',id:'',room:'',x:0,y:0,z:0,t:-9,ground:-1,grid:false}
// How far over its wheels something stops its way up (a bridge): decks count from climb (streets.js, 1.2 m) over the asked height.
const head=1.5,climb=1.2
// The height to ask the ground for: on the road a deck a step higher is driven onto, in the air one overhead is not.
export const probe=()=>p.ride&&G.grounded===false?p.y-climb+.3:p.y
// ground: the height of the wheels on what is under the vehicle now. Answers the speed (m/s) of a landing this frame, or 0.
export function height(ground,dt){
  const city=!w.game&&p.room==='city',tile=city?town.current(p.x,p.z):null,grid=!!tile?.grid,far=Math.hypot(p.x-was.x,p.z-was.z)
  const fresh=was.ride!==p.ride||was.id!==G.rideId||was.room!==p.room||far>2+100*dt||Math.abs(p.y-was.y)>.5||G.elapsed-was.t>1
  // Out of what is loaded the ground is not known yet, so it goes on level.
  if(city&&!grid&&was.grid&&!fresh)ground=s.ground
  else was.grid=grid
  // Put somewhere else, or the ground itself is another (its data has come): it stands on it, and has not fallen.
  if(fresh||city&&was.ground!==town.ground&&!s.up&&Math.abs(ground-s.ground)>steepest*far+ledge)settle(s,ground)
  if(city)was.ground=town.ground
  let y=hover(s,p.ride,ground,fresh?0:far,dt)
  if(s.up&&city&&s.v>0){
    const deck=floor(p.x,p.z,y+head-climb)+.09
    if(deck>y+.35){s.y-=y-Math.max(ground,Math.min(y,deck-head-.35));s.v=0;y=s.y-droopOf(p.ride)}
  }
  p.y=y;G.grounded=!s.up;G.air=s.up?G.air+dt:0;G.vy=s.up?s.v:0;G.hit=s.hit
  was.ride=p.ride;was.id=G.rideId;was.room=p.room;was.x=p.x;was.y=y;was.z=p.z;was.t=G.elapsed
  return s.hit
}
testApi({airborne:{get state(){return {...s}}}})
