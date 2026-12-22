// B1820: the lorries, their trailers and the fire engine made in Blender (tools/blender/lorry.py), all with one cab.
import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {T,vehicle} from '../public/art.js'
import '../public/trucks-art.js'
import {blender,looks} from '../public/sport-model.js'
import {liteShape} from '../public/car-lite.js'
import {stands,standIn} from '../public/far-cars-rules.js'
import {spots} from '../public/lamp-rules.js'
import {wheelSpots} from '../public/tyres.js'
import {firm,paints} from '../public/trucks-rules.js'
import {GLASS,HEAD,TAIL,PAINT} from '../public/car-shine-rules.js'

const kinds=['Truck','Rig','Timber','FireEngine','Trailer','LogTrailer'],tris=g=>g.attributes.position.count/3
const mesh=(type,color=0xc8392f)=>{const out=[];vehicle(new T.Group(),type,color).traverse(m=>{if(m.isMesh)out.push(m)});return out}
test('lorry.glb holds the cabs, what stands behind them and two wheels, every part with a known look',()=>{
  assert.ok(statSync(new URL('../public/models/lorry.glb',import.meta.url)).size<250e3)
  const parts=blender.Lorry;assert.ok(parts)
  for(const n of ['paint','head','low_glass','high_glass','crew_glass','crewbar_beacon','box_paint','boxedge_paint','tractor_tail','timber_paint','load_wood','fire_chrome','semi_paint','pole_tail','wheel_tyre','dual_tyre','lod1_head','lod1low_glass','lod1high_glass'])assert.ok(parts.has(n),n)
  for(const n of parts.keys())assert.ok(n.split('_').at(-1) in looks,n)
})
test('each is one mesh with its wheels where the rules have them and its lamps under the glow',()=>{
  for(const type of kinds){
    const list=mesh(type);assert.equal(list.length,1,type)
    const geo=list[0].geometry,c=geo.attributes.color,at=geo.attributes.position,seen=new Set();assert.ok(tris(geo)<6000,type+' '+tris(geo))
    const wheels=geo.userData.pieces.filter(q=>q.kind==='wheel');assert.equal(wheels.length,{Timber:6,Trailer:6,LogTrailer:6}[type]||4,type)
    for(let i=0;i<c.count;i++)seen.add(Math.floor(c.getX(i)/2))
    if(!spots[type])continue
    for(const k of [GLASS,HEAD,TAIL,PAINT])assert.ok(seen.has(k),type+' '+k)
    const front=wheels.map(q=>q.matrix.elements[14]);assert.ok(front.some(z=>Math.abs(z-(wheelSpots[type]||wheelSpots.Truck)[1])<.01),type)
    for(const [k,[x,y,z]] of [[HEAD,spots[type].front],[TAIL,spots[type].rear]]){
      let near=9;for(let i=0;i<c.count;i++)if(Math.floor(c.getX(i)/2)===k)near=Math.min(near,Math.hypot(at.getX(i)-x,at.getY(i)-y,at.getZ(i)-z))
      assert.ok(near<.2,type+' lamp '+near)
    }
  }
})
test('the logs of the trailer lie between its stakes',()=>{
  const wood=new T.Color(0xe0b27a).toArray(),geo=mesh('LogTrailer')[0].geometry,c=geo.attributes.color,at=geo.attributes.position;let from=99,to=-99
  for(let i=0;i<c.count;i++)if(Math.abs(c.getX(i)-wood[0])<1e-4&&Math.abs(c.getY(i)-wood[1])<1e-4){from=Math.min(from,at.getZ(i));to=Math.max(to,at.getZ(i))}
  assert.ok(from>1.5&&from<2.3&&to>8.3&&to<8.75,from+' '+to)
})
test('far off a lorry is a light stand-in, the firm\'s with its teal box',()=>{
  for(const type of ['Truck','TruckTeal','Rig','Timber'])assert.ok(tris(liteShape(type))<1200,type+' '+tris(liteShape(type)))
  assert.ok(paints.Truck.includes(firm));assert.equal(standIn({type:'Truck',color:firm}),'TruckTeal');assert.equal(standIn({type:'Truck',color:0x2f6db3}),'Truck')
  assert.ok(stands({type:'Rig'})&&!stands({type:'Rig',crash:{}})&&!stands({type:'Truck',stolen:true}))
})
test('without the file the hand-built lorries stand in',()=>{
  const kept=blender.Lorry
  try{blender.Lorry=null;for(const type of kinds){const [m]=mesh(type,0x123461);assert.ok(tris(m.geometry)>1500,type)}}finally{blender.Lorry=kept}
})
