import {T} from './art.js'
import {now} from './season.js'
import {exposure} from './shelter-rules.js'
import {strength} from './wind-rules.js'
import {rainfall} from './rain.js'
import {forecast} from './weather-rules.js'
import {strikeAt,flicker,nearness,late,sounds} from './thunder-rules.js'

export * from './weather-rules.js'

// B1437: 300 clear metres, then 65 m to hide distant geometry; in a storm the fog begins at 55 m and ends at 160.
// B2422: on a clear day it lies further out (MORE: near, far) and comes in with the first drops: from `gone` of full rain on it is as it was.
// sight.more: how much of that, by the graphics tier (view.js): the far fog shows more of the town, which costs something.
const DRY={near:300,far:365}
export const MORE={near:30,far:275,gone:.33,tiers:[1,1,.5,0,0]}
// LAND: still further out in the country, where the far level (middle.js) stands to some kilometres; sight.land: how much of that, 0 to 1.
export const LAND={near:30,far:360}
export const sight={more:1,land:0}
export const clearFar=DRY.far+MORE.far
// Where the clear day's fog ends here and now, and the furthest it ever does: how far off a ship is drawn, and from where on it is looked at.
export const clearNow=()=>clearFar+LAND.far*sight.land,clearMost=clearFar+LAND.far
export const further=rain=>{const k=Math.max(0,1-rain/MORE.gone);return sight.more*k*k*(3-2*k)}
export function visibility(fog,indoors,rain){
  const more=indoors?0:further(rain)
  fog.far=indoors?365:DRY.far-(DRY.far-160)*rain+(MORE.far+LAND.far*sight.land)*more
  fog.near=indoors?58:DRY.near-245*rain+(MORE.near+LAND.near*sight.land)*more
}
// The haze before the fog (aerial.js) is summed up to the fog's end: thinner by as much as that lies further out, so that what is near keeps its colours.
export const thinner=(rain,clear=40)=>{const was=DRY.far-(DRY.far-160)*rain-clear;return was/(was+(MORE.far+LAND.far*sight.land)*further(rain))}

// What the sky does now, for features that react to it (B891: rain rinses cars).
// B1541: and how cloudy it is and the lightning's flash, which grey the sky, the fog and the clouds (view.js, sky-rules.js).
export const today={rain:0,snow:false,cloud:0,flash:0}
// B2432: how much of the rain one sees, for the splashes (splash.js): it dies away under a roof.
export const falling={seen:0}
// B2432: the last strike of lightning near by: its number, place, distance, seed, whether it came down, how bright it is now; storm: whether there is one at all; eye: where it is seen from; from: where one was when it was chosen.
export const strike={n:NaN,x:0,z:0,d:Infinity,seed:0,ground:false,light:0,storm:false,eye:{x:0,z:0},from:{x:0,z:0}}
export function weather(scene,sun,clouds,rumble){
  const rain=rainfall(scene),cold=new T.Color(0xc8dcff)
  let heard=Infinity,open=1 // heard: when the last strike's thunder comes
  // B1465: drops fall around the camera (eye) and those under a roof (roofs, roof-rules.js) are left out. pixel: the radians of one; hole: metres round the
  // eye with none (B2114: a cab); ground(x, z): its height.
  return (time,indoors,sheltered,dt,eye,roofs,pixel,hole,ground)=>{
    const winter=now.season==='winter',f=forecast(indoors?0:time,now.season)
    today.rain=indoors?0:f.rain;today.snow=!!f.snow;today.cloud=f.cloud;today.flash=f.flash*nearness(strike.d)
    // (Who has travelled far since has another strike near by.)
    if(f.bolt!=null&&(f.bolt!==strike.n||Math.abs(eye.x-strike.from.x)+Math.abs(eye.z-strike.from.z)>2000)){strike.n=f.bolt;strike.from.x=eye.x;strike.from.z=eye.z;strikeAt(f.bolt,eye.x,eye.z,strike);today.flash=f.flash*nearness(strike.d);heard=f.since<3?time-f.since+late(strike.d):Infinity}
    strike.storm=f.bolt!=null;strike.light=f.bolt===strike.n?flicker(f.since,f.bolt):0;strike.eye.x=clouds.position.x;strike.eye.z=clouds.position.z
    // Low winter sun: colder and weaker light.
    if(winter){sun.color.lerp(cold,.24);sun.intensity*=.82}
    clouds.visible=!indoors
    sun.intensity*=1-.76*f.cloud
    // B1207: the sky's fill (clouds and the lightning's flash too) is skylight.js's.
    visibility(scene.fog,indoors,f.rain)
    if(time>=heard){if(time-heard<2)rumble(sounds(strike.d));heard=Infinity}
    // B1055: fades out in half a second under a roof or indoors and back outside.
    open=exposure(open,indoors||sheltered,Math.min(dt,.5))
    falling.seen=f.rain>.01?Math.min(1,1.5*f.rain)*open:0
    rain(time,indoors?0:f.rain,winter,open,strength(f),eye,dt,roofs,pixel,hole,ground)
    return f.name
  }
}
