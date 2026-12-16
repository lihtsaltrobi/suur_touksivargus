import {T} from './art.js'

// Shared six minute cycle. Fade between forecasts over twelve seconds.
const cycle=[['Selge',0,0],['Pilves',.65,0],['Vihm',.8,.66],['Äike',1,1],['Vihm',.75,.5],['Selgineb',.28,0]]
export function forecast(seconds){
  const minute=Math.floor(seconds/60),phase=seconds%60
  const i=minute%cycle.length,[name,cloud,rain]=cycle[i],next=cycle[(i+1)%cycle.length]
  const mix=T.MathUtils.smoothstep(phase,48,60)
  const age=i===3?(phase+8)%13:Infinity
  return {name,cloud:cloud+(next[1]-cloud)*mix,rain:rain+(next[2]-rain)*mix,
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
    // Re-centre by a cloud-grid period on long journeys.
    const drift=time*.55%340
    clouds.position.set(680+340*Math.round((p.x-drift)/340)+drift,0,340*Math.round(p.z/340))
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