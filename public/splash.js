// B1260: raindrops splash on the ground and on roofs and canopies around the camera (splash-rules.js): a widening
// ring and a few droplets for each hit, as many as the rain is heavy. None in snow, indoors, under a roof (they follow
// the rain's own fade, weather.js falling) or in the minigames.
import {T} from './art.js'
import {sendUsed} from './effect-view.js'
import {most,droplets,rate,spot,surface,pool,fill,filled,shine} from './splash-rules.js'
import {daylightAt} from './clock.js'
import {today,falling} from './weather.js'
import {level} from './quality.js'
import {roofAt} from './view.js'
import {inside} from './shapes.js'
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
const live=pool(),tint=new T.Color(.72,.84,1),look=new T.Vector3()
let owed=0
// B2432: and on the cars, buses and trailers round one who walks: on a car's roof, not where its bonnet is lower. Infinity: none here.
function carTop(x,z){
  const l=G.footCars;if(l)for(let i=0;i<l.length;i++){
    const b=l[i];if(Math.abs(x-b.x)+Math.abs(z-b.z)>20||b.line||!inside(b,x,z,-.08))continue
    return b.d<5.6&&Math.abs((z-b.z)*b.c+(x-b.x)*b.s)>b.d*.17?Infinity:b.h
  }
  return -Infinity
}
export const splashes={get live(){return live.count},made:0,shine:0,on:true}
onFrame(509,dt=>{
  if(!scene||!camera||!town)return
  if(!rings.parent)scene.add(rings,drops)
  const bright=splashes.on&&!w.game&&!today.snow&&falling.seen>0?shine(falling.seen,daylightAt(G.minutes)):0
  splashes.shine=bright
  owed+=bright>.02?rate(today.rain,level())*dt:0
  const {x:cx,z:cz}=camera.position,heading=(camera.getWorldDirection(look),Math.atan2(look.z,look.x))
  for(;owed>=1;owed--){
    if(live.count>=most){owed=0;break}
    const s=spot(Math.random,cx,cz,heading)
    if(!town.current(s.x,s.z))continue
    const car=carTop(s.x,s.z);if(car===Infinity)continue
    live.add(s.x,surface(town.height(s.x,s.z),Math.max(car,roofAt(s.x,s.z))),s.z,Math.random);splashes.made++
  }
  live.grow(dt)
  // B1982: the numbers go straight into the lists that are sent, with no matrix, colour or place made for each.
  fill(live,rings.instanceMatrix.array,rings.instanceColor.array,pos.array,col.array,bright,tint.r,tint.g,tint.b)
  const n=filled.rings,k=filled.drops
  rings.count=n;if(n)sendUsed(n,rings.instanceMatrix,rings.instanceColor)
  geo.setDrawRange(0,k);if(k)sendUsed(k,pos,col)
  rings.visible=n>0;drops.visible=k>0
})
testApi({splashes})
