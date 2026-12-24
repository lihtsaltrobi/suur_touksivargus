// B1260: raindrops splash on the ground and on roofs and canopies around the camera (splash-rules.js): a widening
// ring and a few droplets for each hit, as many as the rain is heavy. None in snow, indoors, under a roof (they follow
// the rain's own fade, weather.js) or in the minigames.
import {T} from './art.js'
import {sendUsed} from './effect-view.js'
import {life,most,droplets,rate,spot,surface,ring,droplet,fly,shine} from './splash-rules.js'
import {daylightAt} from './clock.js'
import {today} from './weather.js'
import {level} from './quality.js'
import {roofAt} from './view.js'
import {texture} from './lamps.js'
import {onFrame,testApi,G,w,town,scene,camera} from './game.js'

const glow={transparent:true,blending:T.AdditiveBlending,depthWrite:false}
const rings=new T.InstancedMesh(new T.RingGeometry(.7,1,20).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffffff,...glow}),most)
rings.setColorAt(0,new T.Color(0,0,0));rings.count=0;rings.frustumCulled=false;rings.name='splashes'
const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(most*droplets*3),3).setUsage(T.DynamicDrawUsage)
const col=new T.BufferAttribute(new Float32Array(most*droplets*3),3).setUsage(T.DynamicDrawUsage)
geo.setAttribute('position',pos);geo.setAttribute('color',col)
// B1965: round and soft; without a picture each was a hard white square.
const round=typeof document==='undefined'?null:texture(32,32,(x,y)=>{const r=Math.hypot(x,y);return r>=1?0:(1-r*r)**1.5})
const drops=new T.Points(geo,new T.PointsMaterial({size:.035,vertexColors:true,map:round,...glow}))
drops.frustumCulled=false;drops.name='splash drops'
const live=[],m=new T.Matrix4(),c=new T.Color(),tint=new T.Color(.72,.84,1),look=new T.Vector3()
let rain,owed=0
export const splashes={live,made:0,shine:0,on:true}
onFrame(509,dt=>{
  if(!scene||!camera||!town)return
  if(!rings.parent)scene.add(rings,drops)
  rain??=scene.getObjectByName('rain')
  const bright=splashes.on&&!w.game&&!today.snow&&rain?.visible?shine(rain.material.opacity,daylightAt(G.minutes)):0
  splashes.shine=bright
  owed+=bright>.02?rate(today.rain,level())*dt:0
  const {x:cx,z:cz}=camera.position,heading=(camera.getWorldDirection(look),Math.atan2(look.z,look.x))
  for(;owed>=1;owed--){
    if(live.length>=most){owed=0;break}
    const s=spot(Math.random,cx,cz,heading)
    if(!town.current(s.x,s.z))continue
    s.y=surface(town.height(s.x,s.z),roofAt(s.x,s.z))
    s.age=0;s.drops=Array.from({length:droplets},()=>droplet(Math.random))
    live.push(s);splashes.made++
  }
  let n=0,k=0
  for(let i=live.length-1;i>=0;i--){
    const s=live[i];s.age+=dt
    if(s.age>=life){live.splice(i,1);continue}
    const {r,a}=ring(s.age)
    m.makeScale(r,1,r).setPosition(s.x,s.y+.02,s.z);rings.setMatrixAt(n,m)
    rings.setColorAt(n++,c.copy(tint).multiplyScalar(a*bright*.6))
    for(const d of s.drops){
      const q=fly(d,s.age)
      if(!q)continue
      pos.setXYZ(k,s.x+q.x,s.y+.02+q.y,s.z+q.z);col.setXYZ(k++,tint.r*bright,tint.g*bright,tint.b*bright)
    }
  }
  rings.count=n;if(n)sendUsed(n,rings.instanceMatrix,rings.instanceColor)
  geo.setDrawRange(0,k);pos.needsUpdate=col.needsUpdate=true
  rings.visible=n>0;drops.visible=k>0
})
testApi({splashes})
