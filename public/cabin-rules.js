// B1330 (rob M273): the vehicle heard from inside and from outside. Pure rules for sound.js and the street sounds.
// One number, the cabin amount (0 = in the open air, 1 = shut in a car with the ears in the cabin), says how much of
// the cabin mix applies: the own engine loses its highs, the street (traffic, sirens, people, music, calls) is
// quieter and duller, the wind and the road come through dull and the rain drums on the roof (whoosh-rules.js).
import {vehicles} from './motion.js'
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const smooth=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
// Rides with a body and doors (physics.js enclosed): a scooter, a motorbike, a bicycle or a quad have no cabin.
export const shut=type=>!!vehicles[type]?.mass
// How much of the cabin the view hears: the ears in the cabin (a window seat, a cockpit, the camera pushed into the
// body) hear all of it; the chase camera behind the car hears the car partly from outside.
export const views={inside:1,chase:.55}
// ride: the player's ride or seat type; aboard: a passenger of a bus, tram, coach, train or plane; door and window:
// how open (0 to 1). An open door lets the street in at once, an open window most of it.
export function amount({ride='',aboard=false,view='chase',door=0,window=0}={}){
  if(!shut(ride)&&!aboard)return 0
  return (views[view]??views.chase)*(1-clamp(Math.max(door,.8*window)))
}
// The way in while getting in (acts.js boarding): the player walks to the door and climbs in through it, and it is
// shut 0.75-0.95 s after the ride changed (a theft drags the driver out first and shuts it 0.8 s later). Until then
// the street comes in as through an open door.
export function door(age,theft=false){
  if(!(age>=0))return 0
  const wait=theft?.8:0
  return 1-smooth(age,.75+wait,.95+wait)
}
// Crossfade: the amount glides to its target with this time constant (s), about 0.3 s to 95 %: no step, no click.
// The audio params then follow at 20 Hz with a 50 ms glide on top.
export const fade=.1,glideParams=.05
export const glide=(now,target,dt,tau=fade)=>dt>0?now+(target-now)*(1-Math.exp(-dt/tau)):now
// Straight between the open and shut values for a level, by octaves for a filter frequency.
export const shade=(a,open,closed)=>open+(closed-open)*clamp(a)
export const tone=(a,open,closed)=>open*(closed/open)**clamp(a)
// The cabin mix for an amount: the own engine's low-pass (Hz) and trim, the street's low-pass and level.
export function mix(a){
  a=clamp(a||0)
  return {amount:a,engineHz:tone(a,20000,1100),engineGain:shade(a,1,.75),streetHz:tone(a,16000,700),streetGain:shade(a,1,.4)}
}
