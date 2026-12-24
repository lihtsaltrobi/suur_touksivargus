// B1534: uncompressed BIM leaves. Keep the feature ID across node boundaries.
import {readFileSync} from 'node:fs'
import {scene} from './pack-i3s.mjs'
import {bridgeFrame} from '../public/i3s-rules.js'
import {project} from '../public/projection.js'

const urls=readFileSync(new URL('./i3s-bridges.txt',import.meta.url),'utf8').trim().split(/\s+/)
export async function source(id,angle=0,keep){
  const {info,nodes,get}=await scene(urls.find(u=>u.includes('/services/'+id+'_')))
  if(info.spatialReference.wkid!==4326)throw Error('expected geographic coordinates')
  const centre=nodes[0].obb.center,frame=bridgeFrame(centre,angle),features=new Map()
  for(const n of nodes){
    if(!n.mesh||n.children?.length)continue
    const {resource,vertexCount,featureCount}=n.mesh.geometry
    const g=await get('nodes/'+resource+'/geometries/0',true)
    const vc=g.readUInt32LE(0),fc=g.readUInt32LE(4),end=g.length-16*fc
    if(vc!==vertexCount||fc!==featureCount||vc%3||end<8+12*vc)throw Error('invalid geometry')
    for(let k=0;k<fc;k++){
      const fid=Number(g.readBigUInt64LE(end+8*k)),o=end+8*(fc+k)
      if(keep&&!keep.has(fid))continue
      const first=g.readUInt32LE(o),last=g.readUInt32LE(o+4)
      if(first>last||last>=vc/3)throw Error('invalid face range')
      if(!features.has(fid))features.set(fid,[])
      const points=features.get(fid)
      for(let i=8+36*first;i<8+36*(last+1);i+=12)
        points.push(frame(n.obb.center,g.readFloatLE(i),g.readFloatLE(i+4),g.readFloatLE(i+8)))
    }
  }
  return {origin:project(centre),features}
}
