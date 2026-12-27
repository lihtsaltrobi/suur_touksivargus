// B1266: dust motes (motes-rules.js) in a box around the camera: one cloud of soft specks in added light, lit by the
// sun when the eye looks towards it, by the street lamps close by at night (night-rules.js), a little indoors.
import {T} from './art.js'
import {texture} from './lamps.js'
import {count,seed,wrap,drift,glint,sunlit,lamplit,fade,shine,half,rise,inside,perLamp,lampsNear,lampReach,glow,seedCone,inCone,sight} from './motes-rules.js'
import {daylightAt,sunWay,citySeconds} from './clock.js'
import {golden} from './light-rules.js'
import {forecast,today} from './weather.js'
import {now} from './season.js'
import {lampLevel,own} from './night-rules.js'
import {breeze} from './puffs.js'
import {level} from './quality.js'
import {onSetup,onFrame,testApi,G,w,net,town,scene,camera} from './game.js'
import {fixed3} from './round.js' // B1982

const motes=[],near=[],cones=new Map(),most=inside+perLamp*lampsNear
let points=null,pos=null,col=null,looked=-1
export const dust={motes,near,cones,shown:0,light:0,on:true}
onSetup(()=>{
  const geo=new T.BufferGeometry()
  pos=new T.BufferAttribute(new Float32Array(most*3),3).setUsage(T.DynamicDrawUsage)
  col=new T.BufferAttribute(new Float32Array(most*3),3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',pos);geo.setAttribute('color',col);geo.setDrawRange(0,0)
  const speck=texture(32,32,(x,y)=>{const r=Math.hypot(x,y);return r>=1?0:(1-r*r)**2})
  points=new T.Points(geo,new T.PointsMaterial({size:.045,sizeAttenuation:true,vertexColors:true,map:speck,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}))
  points.name='Tolm';points.frustumCulled=false;points.visible=false;scene.add(points)
})
// Moves the n motes of the box and lights them; day -1: indoors. A function of its own, so that the browser compiles the
// loop well (B1730): how many show and the sum of their light.
const tally={shown:0,sum:.5}
function float(n,dt,t,c,day,cloud,sun,low,levels){
  const P=pos.array,C=col.array
  let shown=0,lit=0
  for(let i=0;i<n;i++){
    const m=motes[i]
    drift(m,dt,t,breeze);m.x=wrap(m.x,c.x,half);m.y=wrap(m.y,c.y,rise);m.z=wrap(m.z,c.z,half)
    const x=m.x-c.x,y=m.y-c.y,z=m.z-c.z
    let light=day<0?.45:sunlit(day,cloud,(x*sun.x+y*sun.y+z*sun.z)/(Math.sqrt(x*x+y*y+z*z)||1),low)
    for(let k=0;k<levels.length;k++)if(levels[k]>0){
      const l=near[k],u=m.x-l[0],w=m.z-l[2]
      light+=lamplit(Math.sqrt(u*u+w*w),l[1]-m.y,levels[k])
    }
    const b=shine(glint(m,t),light,fade(m,c.x,c.y,c.z)),j=i*3
    P[j]=m.x;P[j+1]=m.y;P[j+2]=m.z;C[j]=b;C[j+1]=b*.95;C[j+2]=b*.85
    if(b>.05)shown++
    lit+=light
  }
  tally.shown=shown;tally.sum=lit
  return tally
}
onFrame(508,dt=>{
  if(!points||!camera)return
  const indoors=!!w.game,t=G.elapsed??0,c=camera.position
  const n=dust.on?count({indoors,level:level(),rain:today.rain}):0
  while(motes.length<n)motes.push(seed(Math.random,c.x,c.y,c.z))
  motes.length=Math.min(motes.length,n)
  if(!n){points.visible=false;dust.shown=0;cones.clear();return}
  // The street lamps within reach of the box, looked up twice a second.
  if(!indoors&&t-looked>.5){
    looked=t;near.length=0
    for(const tile of town.tiles.values())if(tile.lamps&&Math.abs(tile.x-c.x)<200&&Math.abs(tile.z-c.z)<200)
      for(const l of tile.lamps)if(Math.abs(l[0]-c.x)<half+6&&Math.abs(l[2]-c.z)<half+6)near.push(l)
  }
  const minutes=G.minutes,day=indoors?0:daylightAt(minutes),sun=sunWay(minutes),low=golden(minutes) // B1712: not by day
  const cloud=indoors?0:forecast(citySeconds(net.now(),net.epoch),now.season).cloud
  const levels=indoors?[]:near.map(l=>lampLevel(minutes,own(l[0],l[2])))
  const lit=float(n,dt,t,c,indoors?-1:day,cloud,sun,low,levels)
  let shown=lit.shown
  // The cones under the nearest lit lamps.
  const under=indoors?[]:near.map((l,k)=>({l,level:levels[k],d:Math.hypot(l[0]-c.x,l[2]-c.z)})).filter(q=>q.level>0&&q.d<lampReach).sort((a,b)=>a.d-b.d).slice(0,lampsNear)
  for(const l of cones.keys())if(!under.some(q=>q.l===l))cones.delete(l)
  const each=Math.round(perLamp*n/(indoors?inside:count({})))
  let j=n
  for(const {l,level} of under){
    let list=cones.get(l)
    if(!list)cones.set(l,list=Array.from({length:each},()=>seedCone(Math.random,l)))
    for(const m of list){
      drift(m,dt,t,breeze)
      if(!inCone(m,l))Object.assign(m,seedCone(Math.random,l),{phase:m.phase})
      const b=shine(glint(m,t),glow*lamplit(Math.hypot(m.x-l[0],m.z-l[2]),l[1]-m.y,level),sight(m,c.x,c.y,c.z))
      pos.setXYZ(j,m.x,m.y,m.z);col.setXYZ(j++,b,b*.95,b*.85)
      if(b>.05)shown++
    }
  }
  dust.shown=shown;dust.light=fixed3(lit.sum/n)
  points.geometry.setDrawRange(0,j);pos.needsUpdate=col.needsUpdate=true;points.visible=true
})
testApi({dust})
