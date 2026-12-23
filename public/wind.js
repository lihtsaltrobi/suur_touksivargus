// B1259: the trees of the parks and streets sway in the wind. The trunk stands still, the crown moves and the
// outer leaves flutter. All trees share one shader, so it costs nothing per tree on the processor; the same
// weather for everybody makes the wind stronger in rain, snowfall and storms. B1258: the way it blows turns slowly and
// its gusts run over the city (wind-rules.js); here they are worked out once a frame for all that ask.
import {T} from './art.js'
import {forecast} from './weather.js'
import {now} from './season.js'
import {citySeconds} from './clock.js'
import {wind} from './grove.js'
import {strength,air,setAir} from './wind-rules.js'
import {G,onFrame,testApi,net} from './game.js'

// Plain objects: three.js hands them on as they are when it copies a material's uniforms, so one write reaches every
// shader that reads them (grove.js's trees through wind-rules.js gust, sea.js's water).
const way={value:{x:air.x,y:air.z,z:0,w:0}},gusts={value:{x:0,y:0,z:0,w:0}}
export const windUniforms={windWay:way,windGusts:gusts}
for(const s of Object.values(T.ShaderLib))if(s.uniforms)Object.assign(s.uniforms,windUniforms)

const still=matchMedia('(prefers-reduced-motion:reduce)')
onFrame(312,dt=>{
  const seconds=citySeconds(net.now(),net.epoch)
  // The same moment of the same gust on every screen; the period is far longer than a glance.
  wind.time.value=seconds%3600
  setAir(seconds)
  way.value.x=air.x;way.value.y=air.z
  gusts.value.x=air.phases[0];gusts.value.y=air.phases[1];gusts.value.z=air.phases[2]
  // G.wind: how hard it blows, also for the ears (whoosh.js) of those who asked for less motion.
  G.wind=strength(forecast(seconds,now.season),G.minutes)
  const to=still.matches?0:G.wind
  wind.power.value+=(to-wind.power.value)*(1-Math.exp(-dt*.8))
  way.value.z=wind.power.value
})
testApi({wind,air})
