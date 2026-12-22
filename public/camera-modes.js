// B1126, B1116: the camera's distance, height and width of view by walking, running, aiming and driving
// (camera-modes-rules.js), eased each frame into G.camMode, which view.js adds to its own.
import {target,ease} from './camera-modes-rules.js'
import {aiming} from './weapons-play.js'
import {skiing} from './ski.js'
import {G,onFrame,p,testApi} from './game.js'

const calm=matchMedia('(prefers-reduced-motion:reduce)')
G.camMode={d:0,h:0,fov:0}
onFrame(476,dt=>{
  const ski=skiing(p.ride),seated=G.passenger||p.seat||ski&&calm.matches // B1887: a skier feels speed sooner, or with less motion asked for not at all
  const want=seated?target():target({ride:!!p.ride,speed:(p.speed||0)*(ski?1.5:1),sprint:!!G.sprint,moving:!!p.moving,aiming:!p.ride&&aiming()})
  G.camMode=ease(G.camMode,want,dt)
})
testApi({camMode:()=>({...G.camMode})})
