// B2432: the rain and the snow round the camera and the drips from the eaves (rain-rules.js, weather-paint.js). Two still lists, each one draw; a picture
// costs the script a few numbers and no more. weather.js says how much falls.
import {T} from './art.js'
import {drops,ROOMS,SPAN,FALL,HOLD,FASTEST,EASE,MOST,DRIPS,amountOf,dripping,edges} from './rain-rules.js'
import {rainMaterial,rainUniforms as u,dripMaterial,dripUniforms,dropLight,roofsSeen,skyUniforms,falls} from './weather-paint.js'
import {cell,cells,span} from './roof-rules.js'
import {air,slant} from './wind-rules.js'
import {forecast} from './weather-rules.js'
import {now} from './season.js'

const corners=[-1,-1,1,-1,1,1,-1,1],quads=n=>{const i=new Uint16Array(n*6);for(let k=0;k<n;k++)i.set([0,1,2,0,2,3].map(c=>k*4+c),k*6);return new T.BufferAttribute(i,1)}
function rainMesh(){
  const list=drops(),n=list.length,pos=new Float32Array(n*12),drop=new Float32Array(n*16)
  list.forEach((d,i)=>{for(let c=0;c<4;c++){pos.set([d.x,d.y,d.z],(i*4+c)*3);drop.set([corners[c*2],corners[c*2+1],d.room,d.rank],(i*4+c)*4)}})
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('drop',new T.BufferAttribute(drop,4));g.setIndex(quads(n))
  const m=new T.Mesh(g,rainMaterial);m.name='rain';m.frustumCulled=false;m.renderOrder=4;m.visible=false;return m
}
function dripMesh(){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(DRIPS*12),3));g.setAttribute('drip',new T.BufferAttribute(new Float32Array(DRIPS*16),4));g.setIndex(quads(DRIPS))
  const m=new T.Mesh(g,dripMaterial);m.name='drips';m.frustumCulled=false;m.renderOrder=4;m.visible=false;return m
}
// at: where the eye was that the drops are counted from (rain-light.js).
export const wetness={drops:0,drips:0,list:[],at:{x:0,y:0,z:0}}
export function rainfall(scene){
  const rain=rainMesh(),drip=dripMesh(),was={x:0,y:0,z:0},speed={x:0,y:0,z:0};scene.add(rain,drip)
  const rainAt=t=>forecast(t,now.season).rain
  let grid=NaN,dripAt=-9,drips=0,laid=NaN
  return (time,much,snow,open,wind,eye,dt,roofs,pixel,hole,ground)=>{
    const fall=snow?FALL.snow:FALL.rain,amount=amountOf(much,rainfall.level),on=amount>0&&open>0
    // How the eye itself goes: the drops come to meet it.
    const k=dt>.001?1-Math.exp(-dt*8):1
    for(const a of AXES){const v=dt>.001?(eye[a]-was[a])/dt:0;speed[a]+=((Math.abs(v)<FASTEST*2?Math.max(-FASTEST,Math.min(FASTEST,v)):0)-speed[a])*k;was[a]=eye[a]}
    rain.visible=on;wetness.drops=0
    if(!snow&&Math.abs(time-dripAt)>1){dripAt=time;drips=dripping(rainAt,time)}
    const wets=!snow&&drips>.01&&open>0
    drip.visible=wets&&wetness.list.length>0;wetness.drips=wets?drips:0
    falls.value=on||wets?1:0
    if(!on&&!wets)return
    const h=skyUniforms.skyHorizon.value,bright=snow?1.9:1.8
    dropLight.rainLight.value.set(h.r*bright+.035,h.g*bright+.04,h.b*bright+.045);wetness.at.x=eye.x;wetness.at.y=eye.y;wetness.at.z=eye.z
    if(roofs.times!==grid){
      grid=roofs.times
      const to=roofsSeen.image.data,from=roofs.top;for(let i=0;i<to.length;i++)to[i]=from[i]>-1e4?from[i]:-1e4
      roofsSeen.needsUpdate=true
    }
    if(on){
      // (The heights go over as they are: a tower's are still exact to a centimetre.)
      const lean=slant(wind,fall),n=Math.min(1,amount*(1+EASE)),N=rain.geometry.index.count/6
      rain.position.set(eye.x,eye.y,eye.z)
      u.rainEye.value.set(wrap(eye.x),wrap(eye.y),wrap(eye.z),time*fall%(SPAN*1024))
      u.rainLean.value.set(air.x*lean,air.z*lean,amount*(1+EASE),snow?1:0)
      u.rainStreak.value.set((air.x*lean*fall-speed.x)*HOLD,(-fall-speed.y)*HOLD,(air.z*lean*fall-speed.z)*HOLD)
      u.rainLook.value.set(open*(snow?.95:.9),pixel,time%3600,hole)
      u.rainGrid.value.set(eye.x-roofs.x0,eye.z-roofs.z0,span,eye.y)
      wetness.drops=Math.ceil(n*N);rain.geometry.setDrawRange(0,wetness.drops*6)
    }
    if(!wets)return
    if(grid!==laid){
      laid=grid
      const l=edges(roofs,GRID,eye,ground,wetness.list),p=drip.geometry.attributes.position,d=drip.geometry.attributes.drip
      drip.position.set(Math.round(eye.x),0,Math.round(eye.z))
      for(let i=0;i<l.length;i++)for(let c=0;c<4;c++){p.setXYZ(i*4+c,l[i].x-drip.position.x,l[i].top,l[i].z-drip.position.z);d.setXYZW(i*4+c,corners[c*2],corners[c*2+1],l[i].top-l[i].low,l[i].seed)}
      if(l.length)p.needsUpdate=d.needsUpdate=true
      drip.geometry.setDrawRange(0,l.length*6);drip.visible=l.length>0
    }
    dripUniforms.dripLook.value.set(drips,pixel,time%3600,.8*open)
  }
}
rainfall.level=0 // the graphics tier (view.js)
const AXES=['x','y','z'],GRID={cell,cells},wrap=v=>((v%SPAN)+SPAN)%SPAN
