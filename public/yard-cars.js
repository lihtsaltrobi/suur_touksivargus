// B2434: puts the cars into the yards of a tile, once its streets and yards are laid (road-mesh.js yardCars): the same light shapes as in the
// car parks (parked-cars.js), which become real beside the player and are driven off like any other.
import {carsOf} from './yard-cars-rules.js'
import {colorsOf} from './car-parks-rules.js'
import {HOMES} from './country-yard-job.js'
import {placing,leaning,park} from './parked-cars.js'
import {settle} from './parked-hours.js'
import {late} from './build-steps.js'

export function* yardCars(t){
  const slots=t.yardCars;delete t.yardCars
  if(!slots?.length)return
  const list=carsOf(slots,t,HOMES,colorsOf).filter(q=>!t.rides.some(v=>Math.hypot(v.x-q.x,v.z-q.z)<4))
  if(!list.length)return
  for(const q of list)q.y=t.height(q.x,q.z)+.05
  settle(t,list)
  yield* leaning(list,(x,z)=>t.height(x,z));if(late())yield
  const placed=yield* placing(t.g,list);yield
  park(t,placed)
}
