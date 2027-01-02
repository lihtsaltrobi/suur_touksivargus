// B1260: raindrops splash on the ground and on roofs and canopies around the camera (splash-rules.js): a small
// soft ring and a few droplets for each hit, as many as the rain is heavy; nothing on grass, earth and sand. None in snow, indoors, under a roof (they follow
// the rain's own fade, weather.js falling) or in the minigames.
import {T} from './art.js'
import {sendUsed} from './effect-view.js'
import {most,droplets,rate,spot,surface,pool,fill,filled,shine,meets,HARD,WATER} from './splash-rules.js'
import {today,falling} from './weather.js'
import {level} from './quality.js'
import {roofAt} from './view.js'
import {inside} from './shapes.js'
import {hard} from './surface.js'
import {texture} from './lamps.js'
import {onFrame,testApi,G,w,town,scene,camera} from './game.js'

// It brightens what lies behind it by a share, so it has the light of that place, a lamp's as well as the night's. And it has a mark for the TAA as the
// drops themselves have (weather-paint.js): a splash is there for some pictures only.
const glow={transparent:true,opacity:.35,fog:false,toneMapped:false,blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,depthWrite:false}
// The ring: a flat band that fades out to both its edges; its middle stands up a little (ring() h).
function band(n=18){
  const g=new T.BufferGeometry(),at=[],tone=[],index=[]
  for(let i=0;i<=n;i++)for(const [r,y] of [[.5,0],[.78,1],[1,0]]){const a=i/n*Math.PI*2;at.push(Math.cos(a)*r,y,Math.sin(a)*r);tone.push(y,y,y)}
  for(let i=0;i<n;i++)for(const k of [0,1]){const a=i*3+k;index.push(a,a+3,a+1,a+1,a+3,a+4)}
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(at),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(tone),3));g.setIndex(index)
  return g
}
const rings=new T.InstancedMesh(band(),new T.MeshBasicMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,...glow}),most)
rings.setColorAt(0,new T.Color(0,0,0));rings.count=0;rings.frustumCulled=false;rings.name='splashes'
const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(most*droplets*3),3).setUsage(T.DynamicDrawUsage)
const col=new T.BufferAttribute(new Float32Array(most*droplets*3),3).setUsage(T.DynamicDrawUsage)
geo.setAttribute('position',pos);geo.setAttribute('color',col)
// B1965: round and soft; without a picture each was a hard white square.
const round=typeof document==='undefined'?null:texture(32,32,(x,y)=>{const r=Math.hypot(x,y);return r>=1?0:(1-r*r)**1.5})
const drops=new T.Points(geo,new T.PointsMaterial({size:.016,vertexColors:true,map:round,...glow}))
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
// What the ground is at a spot, by half metres, kept: it was asked of every road of the tile for each drop. Hard only where the whole half metre is, so
// no ring lies over the edge of a lawn.
const MANY=4096,asked=new Int32Array(MANY*2).fill(1<<30),kinds=new Int8Array(MANY)
let town0=-1
function groundAt(x,z){
  const i=Math.floor(x*2),j=Math.floor(z*2),k=(i&63)|(j&63)<<6
  if(town.changes!==town0){town0=town.changes;asked.fill(1<<30)}
  if(asked[k*2]!==i||asked[k*2+1]!==j){asked[k*2]=i;asked[k*2+1]=j;kinds[k]=meets({water:town.waterUnder(x,z)?.level>town.height(x,z)+.02,paved:hard((i+.5)/2,(j+.5)/2,.35)})}
  return kinds[k]
}
export const splashes={get live(){return live.count},made:0,shine:0,on:true}
onFrame(509,dt=>{
  if(!scene||!camera||!town)return
  if(!rings.parent)scene.add(rings,drops)
  const bright=splashes.on&&!w.game&&!today.snow&&falling.seen>0?shine(falling.seen):0
  splashes.shine=bright
  owed+=bright>.02?rate(today.rain,level())*dt:0
  const {x:cx,z:cz}=camera.position,heading=(camera.getWorldDirection(look),Math.atan2(look.z,look.x))
  for(;owed>=1;owed--){
    if(live.count>=most){owed=0;break}
    const s=spot(Math.random,cx,cz,heading)
    if(!town.current(s.x,s.z))continue
    const car=carTop(s.x,s.z);if(car===Infinity)continue
    const land=town.height(s.x,s.z),y=surface(land,Math.max(car,roofAt(s.x,s.z))),kind=y>land?HARD:groundAt(s.x,s.z);if(!kind)continue
    // (The asphalt, its markings and the pavements lie a hand over the land.)
    live.add(s.x,kind===WATER?town.waterUnder(s.x,s.z)?.level??y:y>land?y:y+.09,s.z,Math.random,kind);splashes.made++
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
