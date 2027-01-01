// B1001: a bus, trolleybus or tram that touches a player's car shoves it out of its way with a bump instead of driving through it. B2388: it brakes for
// the car first and waits (transit-halt.js); only what it cannot stop for in time, or creeps against after a long wait, is pushed.
import {G,onFrame,testApi,p,w,town,seldom} from './game.js'
import {inside} from './city.js'
import {shove} from './transit-yield.js'
import {footprint} from './rides.js'
import * as sound from './sound.js'
import {keepFor} from './frame-rules.js'

const size=type=>{const f=footprint[type]||[1,2];return [f[1]/2,f[0]/2]}

let thudAt=0
onFrame(222,dt=>{
  if(!p.ride)return seldom
  if(p.seat||w.game||G.heli||G.boat||p.room!=='city')return
  const boxes=town.transit.bodies().filter(b=>Math.abs(b.y-p.y)<2)
  if(!boxes.length)return
  const out=shove(boxes,p.x,p.z,p.a,...size(p.ride))
  if(!out)return
  const x=p.x+out.x,z=p.z+out.z
  if(G.walls.some(b=>inside(b,x,z)&&b.h>p.y+.3))return
  p.x=x;p.z=z
  p.speed*=keepFor(.7,dt) // B1052: 30 % a 60 Hz frame of pushing, the same per second at any frame rate
  if(G.elapsed>thudAt){sound.thud(3);thudAt=G.elapsed+.8}
})
testApi({transitYield:{shove}})
