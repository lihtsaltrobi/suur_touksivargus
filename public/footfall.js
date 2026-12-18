// B1337: the player's footsteps come as the heels of the figure come down. Once a frame, after the player has
// moved, the walk clock (footfall-rules.js) goes on by the ground covered; sync.js poses the figure by it, and
// each landing plays a step (sound.js, which no longer counts the steps by distance itself).
import {advance} from './footfall-rules.js'
import * as sound from './sound.js'
import {onFrame,testApi,G,p} from './game.js'

export const walk={clock:0,x:NaN,z:NaN,steps:0}
sound.timeSteps(true)
onFrame(251,dt=>{
  const moved=Number.isFinite(walk.x)?Math.hypot(p.x-walk.x,p.z-walk.z):0
  walk.x=p.x;walk.z=p.z
  if(advance(walk,moved,dt,G.grounded&&p.moving&&!p.ride)){walk.steps++;sound.footstep(dt>0&&moved/dt>6)}
})
testApi({footfall:walk})
