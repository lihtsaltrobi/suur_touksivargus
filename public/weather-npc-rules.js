// B1198 (rob #20009 M133): the people of the street react to the shared weather. Who reacts how is picked from the
// walker's id and the weather of the shared clock (weather.js forecast), so two players see the same umbrellas, the
// same empty street in a downpour and the same refilling once it clears. Pure, for weather-npc.js, road-art.js,
// npc-motion.js, chats.js and the tests.
import {headingOf} from './facing.js'
import {forecast,weatherPeriod} from './weather.js'
import {strength as windOf} from './wind-rules.js'
import {strength as mistOf} from './mist-rules.js'
import {daylightAt,dayMs} from './clock.js'

const clamp=x=>x<0?0:x>1?1:x
// A number 0..1 from a string or number id and a salt: the same on every client.
export function frac(id,salt=''){
  let h=0x811c9dc5
  const s=String(id)+'|'+salt
  for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)}
  h^=h>>>15;h=Math.imul(h,0x85ebca6b);h^=h>>>13
  return (h>>>0)/4294967296
}
// City minutes at a moment of the weather clock (clock.js cityMinutes with the fixed epoch).
export const minutesAt=seconds=>(720+seconds*1000*1440/dayMs)%1440

// What the weather is like for somebody outside, each 0..1. f: forecast(seconds, season).
// rain: rain falling (not snow); snowfall: snow falling; cold: a winter day; wind: past a breeze;
// sun: a clear warm day (spring or summer, daylight); fog: low mist (mist-rules.js); night: 1 in the dark.
export function mood(f,season,minutes,into={}){
  const fall=f.rain||0,snow=!!f.snow||season==='winter'
  into.rain=snow?0:fall
  into.snowfall=snow?fall:0
  into.cold=season==='winter'?1:0
  into.wind=clamp((windOf(f)-.6)/1.2)
  const day=daylightAt(minutes)
  into.night=1-day
  into.sun=(season==='summer'||season==='spring')&&fall<.01?clamp(1-(f.cloud||0)/.35)*day:0
  into.fog=mistOf({minutes,season,cloud:f.cloud||0,rain:fall,snow})
  into.name=f.name
  return into
}
export const moodAt=(seconds,season,into)=>mood(forecast(seconds,season),season,minutesAt(seconds),into)

// How many of the street's people are out now, .3..1, before smoothing. A grey day keeps .92 of them out, a clear
// warm one all; rain and snowfall send more indoors and thick mist some. On top of throng.js (B1475), whose density
// already has the hour (the night empties the city) and a plain rain and snow share, so these are the extra.
export const base=.92,least=.3
export function target(m){
  const d=base+(1-base)*m.sun-.15*clamp(m.rain/.6)-.1*clamp(m.snowfall/.6)-.04*m.cold-.15*m.fog
  return Math.max(least,Math.min(1,d))
}
// The street empties and refills gradually: the mean of the target over the last `span` seconds, the latest weighing
// most. A pure function of the shared clock, so it is the same for every player and never jumps.
export const span=90,step=6
const scratch={}
export function density(seconds,season){
  let sum=0,w=0
  for(let k=0;k<=span;k+=step){
    const weight=span+step-k
    sum+=target(moodAt(Math.max(0,seconds-k),season,scratch))*weight;w+=weight
  }
  return sum/w
}

// What throng.js multiplies its density by: 1 on a grey day, a little more on a clear warm one, less in bad weather.
// Who goes in first is throng.js's (each walker's need), so as the factor rises the same people come out again.
export const factor=d=>d/base
// Riders of bicycles and scooters stay in more in rain and most in snow and winter: their share of the density.
export function riders(m){return clamp(1-.4*clamp(m.rain/.4)-.65*Math.max(m.cold,clamp(m.snowfall/.3)))}

// How fast people walk, as a factor of their own pace: they hurry in rain, go slower and more carefully on winter
// pavements and slower still in falling snow.
export function pace(m){
  return 1+.3*clamp(m.rain/.5)-(m.cold?.1:0)-.08*clamp(m.snowfall/.5)
}
// The walkers' clock runs at pace(): the shift is the extra seconds of walk gained (or lost) since the epoch, the
// integral of pace-1 over the shared weather, from a table of the season's cycle (once a season, 1 s steps).
const tables=new Map()
function table(season){
  let t=tables.get(season)
  if(t)return t
  t=new Float64Array(weatherPeriod+1)
  const m={}
  // The pace hardly changes within a second; the cycle repeats, so does the table (night and mist do not count).
  for(let s=0;s<weatherPeriod;s++)t[s+1]=t[s]+pace(mood(forecast(s+.5,season),season,720,m))-1
  tables.set(season,t);return t
}
export function shift(seconds,season){
  const t=table(season),P=weatherPeriod,n=Math.floor(seconds/P),r=seconds-n*P,i=Math.floor(r)
  return n*t[P]+t[i]+(t[Math.min(P,i+1)]-t[i])*(r-i)
}
// Each walker reacts a bit more or less than the next one: .7..1.3 of the shared shift.
export const keen=id=>.7+.6*frac(id,'pace')

// One walker's reaction to the weather, written into `into` (no allocation per frame).
// umbrella: wants it open; pockets: hands in the pockets (0..1); lean: forward lean into the wind (radians);
// stride: shorter careful steps; arms: how much the arms swing; ice: an ice cream in hand.
export function react(id,m,into={},mounted=false,officer=false){
  const free=!mounted&&!officer
  const u=frac(id,'umbrella'),wet=m.rain>.06+.25*frac(id,'opens')
  into.umbrella=free&&(wet&&u<.8||m.snowfall>.3&&u<.12)
  into.pockets=free&&!into.umbrella&&(m.cold&&frac(id,'pockets')<.6||m.snowfall>.2&&frac(id,'pockets')<.85)?1:0
  into.lean=mounted?0:.13*m.wind*(.7+.6*frac(id,'lean'))
  into.stride=m.cold||m.snowfall>.1?.86:1
  into.arms=into.pockets?.25:m.cold?.6:1
  into.ice=free&&!into.umbrella&&m.sun>.5&&frac(id,'ice')<.12
  return into
}
// B1962: a walker's umbrella from the hand up: the rim, the tip and the radius of the canopy (10 cm higher than it was, over the
// tallest hat), and how wide it is when open by k: folded until the arm is up (canopy.up), or it came up through the hat.
export const canopy={rim:.89,tip:1.15,radius:.58,up:.3,spread:k=>.15+.85*Math.max(0,(k-.3)/.7)}
// A gust turns the umbrella inside out now and then: every 8 s window each holder may flip once in strong wind, for
// 1.8 s. Returns 0 (open as it should be) .. 1 (fully inside out), the same moment for every player.
export const flipWindow=8,flipFor=1.8
export function flip(id,seconds,wind){
  const chance=Math.max(0,wind-.45)*.5
  if(chance<=0)return 0
  const t=seconds+frac(id,'gust')*flipWindow,n=Math.floor(t/flipWindow),into=t-n*flipWindow
  if(frac(id,'flip'+n)>=chance||into>=flipFor)return 0
  return Math.sin(Math.PI*into/flipFor)
}

// The talking pairs (chats.js): in rain most break up and go, in snowfall some; the rest talk on.
export function chatStays(seed,m){
  const leave=.8*clamp(m.rain/.35)+.45*clamp(m.snowfall/.4)
  return frac(seed,'chat')>=leave
}
// Who sits on a bench (bench: {x,z,r}, r marks a bus shelter's): on a clear warm day some sit on the open benches;
// in rain or snowfall the open benches empty and somebody waits under a shelter instead. In winter, by daylight, a
// child pulls a sledge on the snow beside some open benches. 'sit', 'wait', 'sledge' or null.
export function benchUse(bench,m){
  const key=Math.round(bench.x*2)+','+Math.round(bench.z*2),fall=Math.max(m.rain,m.snowfall)
  if(bench.r)return fall>.08&&frac(key,'wait')<.7*clamp(fall/.3)?'wait':null
  if(fall>.08)return null
  if(m.cold&&m.night<.5&&frac(key,'sledge')<.22)return 'sledge'
  return frac(key,'sit')<.45*m.sun?'sit':null
}
// Whether a pair or a bench sitter may come or go now at (x,z): only out of the camera's sight, so nobody pops in or
// out in front of the player. view: {x,z,fx,fz} the camera and its flat look.
export const unseenFrom=60
export function offView(view,x,z){
  const dx=x-view.x,dz=z-view.z
  return dx*dx+dz*dz>unseenFrom*unseenFrom||dx*view.fx+dz*view.fz<-2
}
// A sledge child's walk: a slow loop of 3.5 m round a spot by the bench. a: the yaw for a figure that faces -z.
export function sledgeLoop(x,z,seed,t,into={}){
  const w=.22*(1+frac(seed,'run')),r=3.5,phase=t*w+frac(seed,'phase')*6.283
  into.x=x+r*Math.cos(phase);into.z=z+r*Math.sin(phase)
  // Moving along +phase: velocity (-sin, cos).
  into.a=headingOf(-Math.sin(phase),Math.cos(phase))
  into.speed=w*r
  return into
}
// What the street goes by this frame, set by weather-npc.js before the traffic moves (throng.js, road-art.js read it):
// density, the mood, the walkers' clock shift and the camera's spot and flat look. Until then: everybody out, no shift.
export const live={density:1,shift:0,seconds:0,version:0,
  mood:{rain:0,snowfall:0,cold:0,wind:0,night:0,sun:0,fog:0,name:''},view:{x:0,z:0,fx:0,fz:-1}}
