// B1259: the trees of the parks and streets sway in the wind. The trunk stands still, the crown moves and the
// outer leaves flutter. All trees share one shader, so it costs nothing per tree on the processor; the same
// weather for everybody makes the wind stronger in rain, snowfall and storms.
import {T} from './art.js'
import {forecast} from './weather.js'
import {now} from './season.js'
import {cityEpoch} from './clock.js'
import {wind} from './grove.js'
import {strength} from './wind-rules.js'
import {G,onFrame,testApi,net} from './game.js'

const still=matchMedia('(prefers-reduced-motion:reduce)')
onFrame(312,dt=>{
  const seconds=Math.max(0,net.now()-(net.epoch??cityEpoch))/1000
  // The same moment of the same gust on every screen; the period is far longer than a glance.
  wind.time.value=seconds%3600
  // G.wind: how hard it blows, also for the ears (whoosh.js) of those who asked for less motion.
  G.wind=strength(forecast(seconds,now.season))
  const to=still.matches?0:G.wind
  wind.power.value+=(to-wind.power.value)*(1-Math.exp(-dt*.8))
})
testApi({wind})
