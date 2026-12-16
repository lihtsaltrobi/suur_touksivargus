import {T} from './art.js'

// Shared six minute cycle. B927: the sky changes over half a minute. Rain stops
// well before the clouds have thinned out and starts only under a dark sky.
export const change=32
// The clouds repeat every five cells of 340 m, so moving them by this much is invisible.
export const cloudPeriod=1700
const cycle=[['Selge',0,0],['Pilves',.65,0],['Vihm',.8,.66],['Äike',1,1],['Vihm',.75,.5],['Selgineb',.28,0]]
export function forecast(seconds){
  const minute=Math.floor(seconds/60),phase=seconds%60
  const i=minute%cycle.length,[name,cloud,rain]=cycle[i],next=cycle[(i+1)%cycle.length]
  const t=Math.max(0,(phase-60+change)/change),mix=T.MathUtils.smootherstep(t,0,1)
  const wet=next[2]<rain?T.MathUtils.smoothstep(t,0,.6):T.MathUtils.smoothstep(t,.4,1)
  const age=i===3?(phase+8)%13:Infinity
  return {name,cloud:cloud+(next[1]-cloud)*mix,rain:rain+(next[2]-rain)*wet,
    flash:Math.max(0,1-age/.48),thunder:age>=1&&age<2.8?Math.floor((seconds-age)/13):null}
}

export function weather(scene,sky,sun,dome,clouds,rumble){
  const geo=new T.BufferGeometry(),data=new Float32Array(900*6)
  const position=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',position)
  const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xc2e4ff,transparent:true,depthWrite:false}))
  rain.name='rain';rain.frustumCulled=false;scene.add(rain)
  const grey=new T.Color(0x9ca7b6),lightning=new T.Color(0xddeaff)
  let last
  return (time,p,indoors,sheltered)=>{
    const f=forecast(indoors?0:time)
    // Re-centre by a whole period on long journeys, so no cloud jumps.
    const drift=time*.55%cloudPeriod,near=v=>cloudPeriod*Math.round(v/cloudPeriod)
    clouds.position.set(680+near(p.x-drift)+drift,0,near(p.z))
    clouds.visible=!indoors
    sun.intensity*=1-.76*f.cloud
    sky.intensity=sky.intensity*(1-.23*f.cloud)+f.flash*1.6
    dome.material.color.lerp(grey,.48*f.cloud).lerp(lightning,f.flash*.52)
    scene.fog.color.lerp(grey,.42*f.cloud).lerp(lightning,f.flash*.42)
    scene.fog.far=365-170*f.rain
    const age=f.thunder
    if(age!==null&&age!==last){last=age;rumble()}
    rain.visible=f.rain>.01&&!sheltered
    if(!rain.visible)return f.name
    rain.material.opacity=f.rain*.65
    const count=Math.floor(900*f.rain)
    geo.setDrawRange(0,count*2)
    // Rain is anchored to world space so turning does not drag it along.
    const wrap=v=>v-32*Math.floor((v+16)/32)
    for(let i=0;i<count;i++){
      const x=p.x+wrap(i*17.14159+time*2-p.x),z=p.z+wrap(i*9.237-p.z)
      const y=p.y+wrap(i*6.073-time*19-p.y)+10
      position.setXYZ(i*2,x,y,z);position.setXYZ(i*2+1,x+.072,y-.68,z)
    }
    position.needsUpdate=true
    return f.name
  }
}