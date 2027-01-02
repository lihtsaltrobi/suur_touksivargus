// B2432: the street lamps and headlights that light the drops of the rain near the camera (weather-paint.js dropLight): by night the rain is seen where there is light.
import {dropLight,LAMPS,BEAMS} from './weather-paint.js'
import {nearLamps} from './night.js'
import {beams} from './lamps.js'
import {wetness} from './rain.js'
import {onFrame,w} from './game.js'

onFrame(526.5,()=>{
  if(!wetness.drops&&!wetness.drips)return
  const at=wetness.at,lamps=dropLight.rainLamps.value,lights=dropLight.rainBeams.value,ways=dropLight.rainWays.value,city=!w.game
  for(let i=0;i<LAMPS;i++){const l=city&&nearLamps[i];if(l)lamps[i].set(l.x-at.x,l.y-at.y,l.z-at.z,l.level*1.5);else lamps[i].w=0}
  for(let i=0;i<BEAMS;i++){const b=city&&beams[i];if(b){lights[i].set(b.x-at.x,b.y-at.y,b.z-at.z,(b.level||0)*1.3);ways[i].set(b.dx,b.dy,b.dz,0)}else lights[i].w=0}
})
