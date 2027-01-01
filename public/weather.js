import {T} from './art.js'
import {sendUsed} from './effect-view.js'
import {now} from './season.js'
import {exposure} from './shelter-rules.js'
import {air,strength,slant} from './wind-rules.js'
import {forecast,cloudPeriod} from './weather-rules.js'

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
    // B1258: it falls slanting along the wind: a drop has gone the further that way the lower it is. No drift is added up
    // over time, so a turning wind only leans the rain over.
    const lean=slant(strength(f),fall),sx=air.x*lean,sz=air.z*lean
    let k=0
    for(let i=0;i<count;i++){
      const sway=winter?Math.sin(time*.9+i)*.6:0
      const u=i*6.073-time*fall-e.y,v=i*17.14159+sway-e.x,q=i*9.237-e.z // each wrapped into -16…16 round the eye
      const up=u-32*Math.floor((u+16)/32)+10,y=e.y+up
      const x=e.x+(v-32*Math.floor((v+16)/32))-sx*up,z=e.z+(q-32*Math.floor((q+16)/32))-sz*up
      // The streak's foot must be clear of any roof, or it pokes through.
      if(roofAt&&y-len<roofAt(x,z))continue
      const o=k++*6
      data[o]=x;data[o+1]=y;data[o+2]=z;data[o+3]=x+len*sx;data[o+4]=y-len;data[o+5]=z+len*sz
    }
    geo.setDrawRange(0,k*2)
    if(k)sendUsed(k*2,position)
    return f.name
  }
}
