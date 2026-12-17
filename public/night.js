// B1223, B1224, B1269: the city at night. Street lamps come on one after another at dusk and lay a pool of
// light on the pavement, windows go on and off one by one (lit-windows.js) and the sky glows over the towns.
// Lamps are two instanced meshes; the only real light is the one in lamps.js, lent to the nearest lamp.
import {T} from './art.js'
import {local} from './city.js'
import {project} from './projection.js'
import {windows} from './lit-windows.js'
import {layer,texture,simple} from './lamps.js'
import {forecast} from './weather.js'
import {now} from './season.js'
import {cityEpoch,daylightAt} from './clock.js'
import {own,lampLevel,windowsLit,townGlow,rise} from './night-rules.js'
import {G,onFrame,onSetup,testApi,p,w,net,town,scene,camera,floor} from './game.js'

const towns=[['Tallinn',24.75,59.43,9000,1],['Maardu',25.02,59.47,3000,.3],['Tartu',26.72,58.378,5200,.8],['Narva',28.18,59.376,4200,.6],
  ['Pärnu',24.5,58.385,4200,.6],['Kohtla-Järve',27.27,59.4,4200,.45],['Viljandi',25.59,58.364,2600,.4],['Rakvere',26.36,59.346,2400,.4],
  ['Haapsalu',23.54,58.943,2000,.3],['Kuressaare',22.485,58.253,2200,.32],['Võru',27.0,57.834,2000,.32],['Valga',26.05,57.777,2000,.32],
  ['Paide',25.557,58.886,1700,.28],['Rapla',24.79,59.007,1500,.25],['Jõgeva',26.39,58.747,1500,.25],['Otepää',26.5,58.058,1100,.2]
].map(([name,lon,lat,r,power])=>[name,...project([lon,lat]),r,power])
// The lamps of the office street stand outside the map tiles (city.js).
const office=Array.from({length:8},(_,k)=>{const q=local(16.95,-51.61+17*k);return [q.x,5.6,q.z]})
const warm=new T.Color(0xffc37a),paint=new T.Color(),m4=new T.Matrix4(),at=new T.Vector3(),size=new T.Vector3(),turn=new T.Quaternion()
const glowColor=new T.Color(0xffb766),pools=56,bulbs=110,far=230
const laid=new WeakMap()
const under={at:new T.Vector3(),level:0}
let grounds=null,heads=null,sky=null,count=0,lit=0,next=0,strength=0
onSetup(()=>{
  grounds=layer(texture(64,64,(x,y)=>{const r=Math.hypot(x,y);return r>=1?0:(1-r*r)**2.2}),pools,'Laternate valgus',true)
  heads=layer(texture(64,64,(x,y)=>{const r=Math.hypot(x,y);return r>=1?0:Math.min(1,(1-r)**2.8+(r<.16?.6:0))}),bulbs,'Laternad')
  const geo=new T.SphereGeometry(660,40,10,0,Math.PI*2,Math.PI/2-.62,.74)
  geo.setAttribute('color',new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3).setUsage(T.DynamicDrawUsage))
  sky=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false}))
  sky.name='Linna kuma';sky.renderOrder=-1;sky.frustumCulled=false;sky.visible=false;scene.add(sky)
})
function* lamps(){
  for(const t of town.tiles.values())if(t.lamps&&Math.abs(t.x-p.x)<150+far&&Math.abs(t.z-p.z)<150+far)yield* t.lamps
  yield* office
}
function street(minutes){
  count=lit=0;under.level=0
  const list=[],cam=camera.position
  for(const l of lamps()){
    const d=Math.hypot(l[0]-cam.x,l[2]-cam.z)
    if(d<far)list.push([d,l])
  }
  list.sort((a,b)=>a[0]-b[0])
  let nearest=9
  for(const [,l] of list){
    const d=Math.hypot(l[0]-p.x,l[2]-p.z)
    if(d<nearest){nearest=d;under.at.set(...l);under.level=lampLevel(minutes,own(l[0],l[2]))*Math.min(1,(9-d)/3)}
  }
  G.streetLight=under
  const most=simple()?pools/2:pools
  for(const [d,l] of list){
    const [x,y,z]=l,level=lampLevel(minutes,own(x,z))
    if(level<=0||count>=bulbs)continue
    const fade=Math.min(1,(far-d)/60),s=1.5*(1+d*.012)
    m4.compose(at.set(x,y-.02,z),camera.quaternion,size.set(s,s,s))
    heads.setMatrixAt(count,m4);heads.setColorAt(count++,paint.copy(warm).multiplyScalar(level*fade*.9))
    if(lit>=most||d>150)continue
    // Laid on the slope of the ground under the lamp.
    // Asking for the ground is slow, so each lamp remembers it for a few seconds.
    let lay=laid.get(l)
    if(!lay||G.elapsed>lay.until){
      const r=5,ex=(floor(x+r,z)-floor(x-r,z))/(2*r),ez=(floor(x,z+r)-floor(x,z-r))/(2*r)
      size.set(-ex,1,-ez).normalize();turn.setFromUnitVectors(at.set(0,0,1),size)
      lay={m:new T.Matrix4().compose(at.set(x,floor(x,z)+.14,z),turn,size.set(15,15,1)),until:G.elapsed+4+own(z,x)*3};laid.set(l,lay)
    }
    const mine=x===under.at.x&&z===under.at.z&&!simple()?1-.45*under.level:1
    grounds.setMatrixAt(lit,lay.m);grounds.setColorAt(lit++,paint.copy(warm).multiplyScalar(level*Math.min(1,(150-d)/40)*.4*mine))
  }
}
function glow(night){
  const seconds=Math.max(0,net.now()-(net.epoch??cityEpoch))/1000,cloud=forecast(seconds,now.season).cloud
  const {position,color}=sky.geometry.attributes,known=new Map()
  strength=0
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i),flatLength=Math.hypot(x,z)||1,key=Math.round(Math.atan2(x,z)*100)
    if(!known.has(key))known.set(key,townGlow(x/flatLength,z/flatLength,camera.position.x,camera.position.z,towns,cloud))
    const v=known.get(key)*rise(y/660,cloud)*night*.32;strength=Math.max(strength,v)
    color.setXYZ(i,glowColor.r*v,glowColor.g*v,glowColor.b*v)
  }
  color.needsUpdate=true
}
onFrame(504,()=>{
  if(!sky)return
  const city=!w.game&&p.room==='city',night=city?1-daylightAt(G.minutes):0
  const share=city?windowsLit(G.minutes):{home:0,shop:0}
  windows.home.value=share.home;windows.shop.value=share.shop
  if(city)street(G.minutes);else{count=lit=0;under.level=0}
  heads.count=count;grounds.count=lit
  for(const mesh of [heads,grounds]){mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
  sky.visible=night>.02
  if(!sky.visible)return
  sky.position.copy(camera.position)
  // The glow changes slowly: twice a second is enough.
  if(G.elapsed>=next){next=G.elapsed+.5;glow(night)}
})
testApi({night:{get lamps(){return count},get pools(){return lit},get under(){return under.level},get sky(){return sky.visible?strength:0},windows,far:()=>[...lamps()].length}})
