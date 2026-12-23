import {T} from './art.js'
import {now} from './season.js'
import {exposure} from './shelter-rules.js'
import {steer} from './weather-station-rules.js'
import {air,strength,slant} from './wind-rules.js'

// Shared fourteen minute cycle. B927: the sky changes over half a minute. Rain stops
// well before the clouds have thinned out and starts only under a dark sky.
export const change=32
// The clouds repeat every five cells of 340 m, so moving them by this much is invisible.
export const cloudPeriod=1700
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
export function forecast(seconds,season){
  const f=seasonal(seconds,season)
  return chosenWeather.mix>0?steer(f,chosenWeather.kind,chosenWeather.mix,season,seconds):f
}
function seasonal(seconds,season){
  const f=cycleAt(seconds)
  if(season==='winter')return {...f,name:renamed[f.name]||f.name,cloud:Math.min(1,f.cloud*1.1),flash:0,thunder:null,snow:true}
  if(season==='summer')return {...f,cloud:f.cloud*.7,rain:f.rain*.55}
  if(season==='autumn')return {...f,cloud:Math.min(1,.12+f.cloud),rain:Math.min(1,f.rain*1.3)}
  return f
}
function cycleAt(seconds){
  const phase=seconds%weatherPeriod,i=cycle.findIndex(([end])=>phase<end)
  const [end,name,cloud,rain]=cycle[i],next=cycle[(i+1)%cycle.length]
  const t=Math.max(0,(phase-end+change)/change),mix=T.MathUtils.smootherstep(t,0,1)
  const wet=next[3]<rain?T.MathUtils.smoothstep(t,0,.6):T.MathUtils.smoothstep(t,.4,1)
  const age=name==='Äike'?(phase-cycle[i-1][0]+8)%13:Infinity
  return {name,cloud:cloud+(next[2]-cloud)*mix,rain:rain+(next[3]-rain)*wet,
    flash:Math.max(0,1-age/.48),thunder:age>=1&&age<2.8?Math.floor((seconds-age)/13):null}
}

// B1437: 300 clear metres, then 65 m to hide distant geometry. Keep
// the same storm limits and let ships and aircraft use the full range.
export const clearFar=365
export function visibility(fog,indoors,rain){
  fog.far=indoors?365:clearFar-(clearFar-160)*rain
  fog.near=indoors?58:300-245*rain
}

// What the sky does now, for features that react to it (B891: rain rinses cars).
// B1541: and how cloudy it is and the lightning's flash, which grey the sky, the fog and the clouds (view.js, sky-rules.js).
export const today={rain:0,snow:false,cloud:0,flash:0}
export function weather(scene,sky,sun,clouds,rumble){
  const geo=new T.BufferGeometry(),data=new Float32Array(900*6)
  const position=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',position)
  const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xc2e4ff,transparent:true,depthWrite:false}))
  rain.name='rain';rain.frustumCulled=false;scene.add(rain)
  const cold=new T.Color(0xc8dcff)
  // Snowflakes are short white dashes drifting down slowly instead of streaks. B1727: the season can change in play.
  let winter,fall,len
  const dress=()=>{winter=now.season==='winter';fall=winter?2.2:19;len=winter?.16:.68;rain.material.color.set(winter?0xffffff:0xc2e4ff)}
  dress()
  let last,open=1,dressed=now.season
  // B1465: drops fall around the camera (eye) and those under a roof (roofAt) are left out.
  return (time,p,indoors,sheltered,dt=0,eye=p,roofAt=null)=>{
    if(dressed!==now.season){dressed=now.season;dress()}
    const f=forecast(indoors?0:time,now.season)
    today.rain=indoors?0:f.rain;today.snow=!!f.snow;today.cloud=f.cloud;today.flash=f.flash
    // Low winter sun: colder and weaker light.
    if(winter){sun.color.lerp(cold,.24);sun.intensity*=.82}
    // Re-centre by a whole period on long journeys, so no cloud jumps.
    const drift=time*.55%cloudPeriod,near=v=>cloudPeriod*Math.round(v/cloudPeriod)
    clouds.position.set(680+near(p.x-drift)+drift,0,near(p.z))
    clouds.visible=!indoors
    sun.intensity*=1-.76*f.cloud
    // B1207: the sky's fill (clouds and the lightning's flash too) is skylight.js's.
    visibility(scene.fog,indoors,f.rain)
    const age=f.thunder
    if(age!==null&&age!==last){last=age;rumble()}
    // B1055: fades out in half a second under a roof or indoors and back outside.
    open=exposure(open,indoors||sheltered,Math.min(dt,.5))
    rain.visible=f.rain>.01&&open>0
    if(!rain.visible)return f.name
    rain.material.opacity=f.rain*open*(winter?.95:.65)
    const count=Math.floor(900*f.rain),e=eye
    // Rain is anchored to world space so turning does not drag it along.
    const wrap=v=>v-32*Math.floor((v+16)/32)
    // B1258: it falls slanting along the wind: a drop has gone the further that way the lower it is. No drift is added up
    // over time, so a turning wind only leans the rain over.
    const lean=slant(strength(f),fall),sx=air.x*lean,sz=air.z*lean
    let k=0
    for(let i=0;i<count;i++){
      const sway=winter?Math.sin(time*.9+i)*.6:0
      const up=wrap(i*6.073-time*fall-e.y)+10,y=e.y+up
      const x=e.x+wrap(i*17.14159+sway-e.x)-sx*up,z=e.z+wrap(i*9.237-e.z)-sz*up
      // The streak's foot must be clear of any roof, or it pokes through.
      if(roofAt&&y-len<roofAt(x,z))continue
      position.setXYZ(k*2,x,y,z);position.setXYZ(k*2+1,x+len*sx,y-len,z+len*sz);k++
    }
    geo.setDrawRange(0,k*2)
    position.needsUpdate=true
    return f.name
  }
}
