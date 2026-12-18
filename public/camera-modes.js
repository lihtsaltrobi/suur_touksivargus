// B1126, B1116: the camera's distance, height and width of view by walking, running, aiming and driving
// (camera-modes-rules.js), eased each frame into G.camMode, which view.js adds to its own.
import {target,ease} from './camera-modes-rules.js'
import {aiming} from './weapons-play.js'
import {G,onFrame,p,testApi} from './game.js'

G.camMode={d:0,h:0,fov:0}
onFrame(476,dt=>{
  const seated=G.passenger||p.seat
  const want=seated?target():target({ride:!!p.ride,speed:p.speed||0,sprint:!!G.sprint,moving:!!p.moving,aiming:!p.ride&&aiming()})
  G.camMode=ease(G.camMode,want,dt)
})
testApi({camMode:()=>({...G.camMode})})
