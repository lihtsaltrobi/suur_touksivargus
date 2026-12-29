// B1337: the player's footsteps come as the heels of the figure come down. Once a frame, after the player has
// moved, the walk clock (footfall-rules.js) goes on by the ground covered; sync.js poses the figure by it, and
// each landing plays a step (sound.js, which no longer counts the steps by distance itself).
import {advance} from './footfall-rules.js'
import * as sound from './sound.js'
import {onFrame,testApi,G,p} from './game.js'

export const walk={clock:0,x:NaN,z:NaN,steps:0,matched:false,landed:false,pace:0}
sound.timeSteps(true)
onFrame(251,dt=>{
  const at=G.inCabin||p,moved=Number.isFinite(walk.x)&&walk.aboard===!!G.inCabin?Math.hypot(at.x-walk.x,at.z-walk.z):0 // B2261: along the aisle, not along the railway
  walk.x=at.x;walk.z=at.z;walk.aboard=!!G.inCabin
  if(walk.matched)return // B1090: below
  if(advance(walk,moved,dt,G.grounded&&p.moving&&!p.ride)){walk.steps++;sound.footstep(dt>0&&moved/dt>6)}
})
// B1090: while the legs are matched to how the body moves (motion-match.js) the clip says when a foot lands.
onFrame(475,()=>{
  if(!walk.landed)return
  walk.landed=false
  if(G.grounded&&p.moving&&!p.ride){walk.steps++;sound.footstep(walk.pace>6)}
})
testApi({footfall:walk})
