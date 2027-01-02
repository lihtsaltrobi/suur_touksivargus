// B2432: the stars (stars-rules.js): one still list of small squares, turned and dimmed in the vertex shader, drawn after the sky dome and at its depth, so
// houses, trees and clouds stand before them. Drawn only at night.
import {T} from './art.js'
import {starMaterial,starUniforms as u} from './weather-paint.js'
import {stars,sizeOf,lightOf,turnAt,showAt,washAt} from './stars-rules.js'
import {overcastAt,MOON} from './sky-rules.js'
import {citySeconds,moonDisc,moonPhase,phaseLight} from './clock.js'
import {today} from './weather.js'
import {lightNow} from './light-now.js'
import {nearLamps} from './night.js'
import {now} from './season.js'
import {onFrame,testApi,G,w,net,scene,camera,renderer} from './game.js'
import {zoom} from './quality.js' // B2447

function build(){
  const list=stars(),n=list.length,pos=new Float32Array(n*12),spark=new Float32Array(n*16),tint=new Float32Array(n*4),index=new Uint16Array(n*6),corners=[-1,-1,1,-1,1,1,-1,1]
  list.forEach((s,i)=>{
    const r=sizeOf(s.mag)*1.5,l=lightOf(s.mag) // (half again: the light falls off within it)
    for(let k=0;k<4;k++){const v=i*4+k;pos.set([s.x,s.y,s.z],v*3);spark.set([corners[k*2],corners[k*2+1],r,l],v*4);tint[v]=s.tint}
    index.set([0,1,2,0,2,3].map(k=>i*4+k),i*6)
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('spark',new T.BufferAttribute(spark,4));g.setAttribute('tint',new T.BufferAttribute(tint,1));g.setIndex(new T.BufferAttribute(index,1))
  const m=new T.Mesh(g,starMaterial);m.name='stars';m.frustumCulled=false;m.renderOrder=-4;m.matrixAutoUpdate=false
  return m
}
const rows=[[0,0,0],[0,0,0],[0,0,0]],size=new T.Vector2()
let mesh=null,wash=null
export const starry={on:true,show:0,get wash(){return wash}}
onFrame(526,dt=>{
  if(!scene||!camera)return
  const seconds=citySeconds(net.now(),net.epoch),show=starry.show=starry.on?showAt({day:lightNow.sky,grey:overcastAt(today.cloud),room:!!w.game||G.indoor?.lit>.9}):0
  if(show<=.01){if(mesh)mesh.visible=false;return}
  if(!mesh)scene.add(mesh=build())
  mesh.visible=true
  const phase=moonPhase(net.now(),net.epoch),moon=moonDisc(G.minutes),to=washAt(nearLamps.length,moon.y>0?phaseLight(phase)/phaseLight(0):0)
  wash=wash==null?to:wash+(to-wash)*(1-Math.exp(-dt*.7))
  turnAt(G.minutes,now.season,rows)
  u.starX.value.fromArray(rows[0]);u.starY.value.fromArray(rows[1]);u.starZ.value.fromArray(rows[2])
  u.starMoon.value.set(moon.x,moon.y,moon.z,MOON.size*.98);u.starLook.value.set(show,wash,seconds%3600,0)
  renderer.getDrawingBufferSize(size);u.starPixel.value.set(2*zoom.by/size.x,2*zoom.by/size.y)
})
testApi({starry})
