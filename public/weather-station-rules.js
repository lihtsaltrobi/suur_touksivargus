// B1727: the weather stations of Keskkonnaagentuur (weather-station-list.js, from its WFS). At a station a player pays
// a little to set the season or the weather for the whole of Estonia: the server keeps one climate for everyone
// (server/climate.mjs), with a wait between changes, and Tõuksi Tõde writes about each. Pure, so node tests and the
// server use it too.
import {flicker} from './thunder-rules.js'
import {project} from './projection.js'
import {stationList} from './weather-station-list.js'
import {seasons} from './season.js'
import {shownSeason} from './calendar-rules.js'

// [place, lon, lat] > {id, name, x, z}: the id is the index in the list, which the server checks positions against.
export const stations=stationList.map(([name,lon,lat],id)=>{const [x,z]=project([lon,lat]);return {id,name,x,z}})
export const reach=6 // metres from the mast for E (the server allows a little more for lag)
export const serverReach=reach+6
export const nearest=(x,z,list=stations)=>{
  let best=null,d=Infinity
  for(const s of list){const e=Math.hypot(s.x-x,s.z-z);if(e<d){d=e;best=s}}
  return best&&{station:best,distance:d}
}
// What a change costs, and how long the whole country waits before the next one of that kind (ms).
export const price={season:40,weather:15}
export const wait={season:20*60e3,weather:4*60e3}
// How long a chosen weather holds before the shared cycle (weather.js) takes over again, and how long it blends in.
export const hold=12*60e3,blend=30
// B2025: how long a chosen season holds before the game's calendar (calendar-rules.js) takes over again.
export const holdSeason=60*60e3
// The weathers to pick: label, and what the shared cycle's forecast becomes (cloud, rain, thunder). In winter rain is
// snow (weather.js forecast names it).
export const weathers={
  selge:{label:'Selge',cloud:0,rain:0},
  pilves:{label:'Pilves',cloud:.7,rain:0},
  vihm:{label:'Vihm',cloud:.8,rain:.6},
  aike:{label:'Äike',cloud:1,rain:1,storm:true}
}
export const seasonLabel=s=>seasons[s]||''
// A wish from a client: {season:'winter'} or {weather:'vihm'}, with the station's id. Anything else is null.
export function wish(o){
  if(!o||typeof o!=='object'||!Number.isInteger(o.at)||!stations[o.at])return null
  if(typeof o.season==='string'&&Object.hasOwn(seasons,o.season))return {kind:'season',value:o.season,at:o.at}
  if(typeof o.weather==='string'&&Object.hasOwn(weathers,o.weather))return {kind:'weather',value:o.weather,at:o.at}
  return null
}
// The shared climate: {season, chosen:{season, until}|null, weather:{kind, until}|null, next:{season, weather}} (season: the
// one shown; chosen: the one set at a station; next: when each may change again).
export const fresh=season=>({season,chosen:null,weather:null,next:{season:0,weather:0}})
// The climate as it is at a moment: what was chosen and is over falls away, and the season is the calendar's again.
export const current=(state,now)=>({...state,season:shownSeason(state,now),chosen:state.chosen?.until>now?state.chosen:null,weather:state.weather?.until>now?state.weather:null})
// Whether the wish may be done now: '' or why not (for the player).
export function refuse(state,w,now){
  if(!w)return 'Seda ei saa'
  if(w.kind==='season'&&state.season===w.value)return 'Juba on '+seasonLabel(w.value)
  if(w.kind==='weather'&&state.weather?.kind===w.value&&state.weather.until>now)return 'Juba on '+weathers[w.value].label.toLowerCase()
  const left=(state.next[w.kind]||0)-now
  if(left>0)return 'Ilmajaamad puhkavad veel '+Math.ceil(left/60e3)+' min'
  return ''
}
// The climate after the wish.
export function apply(state,w,now){
  const next={...state.next,[w.kind]:now+wait[w.kind]}
  if(w.kind==='season')return {...state,season:w.value,chosen:{season:w.value,until:now+holdSeason},next}
  return {...state,weather:{kind:w.value,until:now+hold},next}
}
// The forecast of weather.js (f, at the shared clock's seconds) steered by a chosen weather: mix (0..1) of the way to it.
// A chosen storm flashes and rumbles every 13 s like the cycle's own (none in winter, which has a blizzard instead).
export function steer(f,kind,mix,season,seconds=0){
  const k=weathers[kind]
  if(!k||mix<=0)return f
  const m=Math.min(1,mix),storm=!!k.storm&&season!=='winter'&&m>=.5
  const age=storm?(seconds+8)%13:Infinity
  return {...f,name:season==='winter'&&k.rain?(k.storm?'Tuisk':'Lumesadu'):k.label,cloud:f.cloud+(k.cloud-f.cloud)*m,rain:f.rain+(k.rain-f.rain)*m,
    since:storm?age:f.since,bolt:storm?Math.floor((seconds-age)/13):m<.5?f.bolt:null,
    flash:storm?Math.max(f.flash,flicker(age,Math.floor((seconds-age)/13))):f.flash*(1-m),thunder:storm?(age>=1&&age<2.8?Math.floor((seconds-age)/13):null):m<.5?f.thunder:null}
}
// The story's words: what was set, at which station.
export const told=w=>w.kind==='season'?seasonLabel(w.value):weathers[w.value].label.toLowerCase()
