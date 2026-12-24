// B910: Toompuiestee 35, whose floors one reaches by its lift and stairs since B1968 (office-core.js). go(to) puts the
// player on one of stops() at once, for the test scripts and pictures. Numbers are in office-rules.js, the art in
// office-art.js.
import {local} from './city.js'
import {door,level,stops,roofDoor} from './office-rules.js'
import {landing as lobby} from './office-core-rules.js'
import {G,testApi,w,net,p,town,floor} from './game.js'
import * as sound from './sound.js'

const entry=local(door.u-2.2,door.v),landing=local(lobby.u,lobby.v)
// B1510: the roof's height (office-lot.js), 0 until tile 0,0 is built.
const roofTop=()=>town.current(0,0)?.officeTop||0,hatch=local(roofDoor.u,roofDoor.v)
export function go(to){
  const a=local(to.u,to.v),b=local(to.u+to.face[0],to.v+to.face[1])
  w.warp(a.x,a.z,Math.atan2(a.x-b.x,a.z-b.z))
  p.y=to.y||floor(a.x,a.z)+.05;G.vy=0;net.update();sound.blip()
}
testApi({office:{go,stops,roofTop,hatch,landing,entry,level,set pitch(v){G.pitch=v}}})
