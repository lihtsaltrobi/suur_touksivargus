// B1381: cuts a baked model (art.js bake) into its body and the pieces that move on their own. Each cut is made
// once a model and shared by every vehicle of that look. dry (B1704): the wipers rest, so they stay in the body.
import {T} from './art.js'

const cuts=new WeakMap(),dim=new T.Color(0x444253).lerp(new T.Color(0xdce9f6),.34)
function slice(geo,ranges){
  const out=new T.BufferGeometry()
  for(const name of ['position','normal','color']){
    const from=geo.attributes[name].array,size=ranges.reduce((n,[,count])=>n+count*3,0),to=new Float32Array(size);let at=0
    for(const [first,count] of ranges){to.set(from.subarray(first*3,(first+count)*3),at);at+=count*3}
    out.setAttribute(name,new T.BufferAttribute(to,3))
  }
  return out
}
// The same wheel going fast: its spokes melt into one grey face round a dark hub.
function blur(geo,radius){
  const out=geo.clone(),{position:q,color}=out.attributes
  for(let i=0;i<q.count;i++){
    const r=Math.hypot(q.getY(i),q.getZ(i))/radius
    if(r<.64&&!(r<.4&&color.getX(i)<.03))color.setXYZ(i,dim.r,dim.g,dim.b)
  }
  return out
}
// Whether split() has it already, so it costs nothing.
export const parted=(geo,dry=false)=>!!cuts.get(geo)?.[dry&&geo.userData.pieces.some(q=>q.kind==='wiper')?'dry':'wet']
export function split(geo,dry=false){
  if(!cuts.has(geo)){
    cuts.set(geo,{})
    // B1783: the bent body of a car (dents.js) goes one day, and what was cut from it with it.
    geo.addEventListener('dispose',()=>{
      for(const {rest,pieces} of Object.values(cuts.get(geo)||{})){if(rest!==geo)rest.dispose();for(const q of pieces){q.geometry.dispose();q.blur?.dispose()}}
      cuts.delete(geo)
    })
  }
  const made=cuts.get(geo),name=dry&&geo.userData.pieces.some(q=>q.kind==='wiper')?'dry':'wet'
  return made[name]??=cutUp(geo,geo.userData.pieces.filter(q=>name==='wet'||q.kind!=='wiper'))
}
function cutUp(geo,own){
  const total=geo.attributes.position.count,ranges=[];let at=0
  const pieces=own.flatMap(({from,count,matrix,...part})=>{
    if(from>at)ranges.push([at,from-at])
    at=from+count
    if(part.kind==='stand')return [] // B1822: folded away while one rides
    const geometry=slice(geo,[[from,count]]).applyMatrix4(matrix.clone().invert())
    return {...part,matrix,geometry,...part.kind==='wheel'&&{blur:blur(geometry,part.radius)}}
  })
  if(total>at)ranges.push([at,total-at])
  return {rest:pieces.length?slice(geo,ranges):geo,pieces}
}
