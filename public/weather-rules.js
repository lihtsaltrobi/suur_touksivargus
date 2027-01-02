// The shared weather without the drawing (weather.js draws it): pure, so that the server can ask what the sky did at a
// moment too (favours-rules.js, B1795).
import {steer} from './weather-station-rules.js'

const step=(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const softer=(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*t*(t*(t*6-15)+10)}
// Shared fourteen minute cycle. B927: the sky changes over half a minute. Rain stops
// well before the clouds have thinned out and starts only under a dark sky.
import {flicker} from './thunder-rules.js'
export const change=32
// End second, label, cloud and precipitation. A short storm and a separate passing shower.
const cycle=[
  [60,'Selge',0,0],[120,'Pilves',.65,0],[180,'Vihm',.8,.57],
  [216,'Äike',1,1],[258,'Vihm',.74,.44],[300,'Selgineb',.28,0],
  [405,'Selge',0,0],[506,'Poolpilves',.24,0],[568,'Pilves',.68,0],
  [614,'Vihm',.78,.41],[660,'Selgineb',.32,0],[748,'Poolpilves',.22,0],
  [840,'Selge',0,0]
]
export const weatherPeriod=cycle.at(-1)[0]
// B891: the same shared cycle, shaded by Tallinn's season. Winter snows instead of raining and
// has no thunder, summer is drier and brighter, autumn wetter and greyer. Spring is the plain cycle.
const renamed={Selge:'Selge pakane',Vihm:'Lumesadu',Äike:'Tuisk'}
// B1727: a weather chosen at a weather station (climate.js sets it from the server): its kind and how far it has blended
// in, 0..1. Everything that asks forecast() sees it.
export const chosenWeather={kind:null,mix:0}
// B2111: the weather of a mission's step (mission-hour.js), on the screens of those who are in it only; climate.js blends it in.
export const ownSky={kind:null}
export function forecast(seconds,season){
  const f=seasonal(seconds,season)
  return chosenWeather.mix>0?steer(f,chosenWeather.kind,chosenWeather.mix,season,seconds):f
}
export function seasonal(seconds,season){
  const f=cycleAt(seconds)
  if(season==='winter')return {...f,name:renamed[f.name]||f.name,cloud:Math.min(1,f.cloud*1.1),flash:0,thunder:null,bolt:null,snow:true}
  if(season==='summer')return {...f,cloud:f.cloud*(.7+.3*Math.min(1,f.rain*1.6)),rain:f.rain*.55} // B2432: brighter, but its rainclouds are as dark as any
  if(season==='autumn')return {...f,cloud:Math.min(1,.12+f.cloud),rain:Math.min(1,f.rain*1.3)}
  return f
}
const part=phase=>{for(let i=0;i<cycle.length;i++)if(phase<cycle[i][0])return i;return -1}
function cycleAt(seconds){
  const phase=seconds%weatherPeriod,i=part(phase)
  const now=cycle[i],end=now[0],name=now[1],cloud=now[2],rain=now[3],next=cycle[(i+1)%cycle.length]
  const t=Math.max(0,(phase-end+change)/change),mix=softer(t,0,1)
  const wet=next[3]<rain?step(t,0,.6):step(t,.4,1)
  const age=name==='Äike'?(phase-cycle[i-1][0]+8)%13:Infinity
  return {name,cloud:cloud+(next[2]-cloud)*mix,rain:rain+(next[3]-rain)*wet,
    flash:flicker(age,Math.floor((seconds-age)/13)),since:age,bolt:age<13?Math.floor((seconds-age)/13):null,thunder:age>=1&&age<2.8?Math.floor((seconds-age)/13):null}
}
