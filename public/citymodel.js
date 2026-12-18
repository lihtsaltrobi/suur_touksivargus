// B1534: Tallinn's city model (gis.tallinn.ee/linnamudel, packed by tools/pack-i3s.mjs) in place of the
// game's own old town houses. A tile in /citymodel/index fetches its pieces once; each piece stands on the
// game's ground, the lowest of it under the piece's corners and middle, and the tile's old town meshes are hidden once it is in. The
// footprints, walls and roofs that players walk on stay the game's own, so collisions do not change.
import {T} from './art.js'
import {decodeTile} from './i3s-rules.js'

let keys=null,asked=null
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0,side:T.DoubleSide})
function index(){
  asked??=fetch('/citymodel/index').then(r=>r.ok?r.json():[]).then(list=>{keys=new Set(list)}).catch(()=>{keys=new Set()})
  return asked
}
index()
export const has=t=>keys?.has(Math.round(t.x/300)+','+Math.round(t.z/300))
// After oldtown.js has added its meshes to t.g (city.js): the meshes it added, and the model in their place.
export function attach(t,ground,replaced){
  if(!keys){index().then(()=>attach(t,ground,replaced));return}
  if(!has(t))return
  const g=t.g
  fetch('/citymodel/'+Math.round(t.x/300)+'/'+Math.round(t.z/300)).then(r=>r.ok?r.arrayBuffer():null).then(buf=>{
    if(!buf||!g.parent&&g.userData.disposed)return
    const pieces=decodeTile(buf)
    let vc=0,ic=0
    for(const q of pieces){vc+=q.positions.length/3;ic+=q.index.length}
    const pos=new Float32Array(vc*3),col=new Float32Array(vc*3),idx=new Uint32Array(ic)
    let v=0,i=0
    for(const q of pieces){
      const n=q.positions.length/3
      let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
      for(let k=0;k<n;k++){const x=q.positions[k*3],z=q.positions[k*3+2];if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
      const y=Math.min(...[[0,0],[x0,z0],[x0,z1],[x1,z0],[x1,z1]].map(([u,w])=>ground(q.cx+u,q.cz+w)))
      for(let k=0;k<n;k++){
        pos[(v+k)*3]=q.cx+q.positions[k*3];pos[(v+k)*3+1]=y+q.positions[k*3+1];pos[(v+k)*3+2]=q.cz+q.positions[k*3+2]
        col[(v+k)*3]=q.colors[k*3]/255;col[(v+k)*3+1]=q.colors[k*3+1]/255;col[(v+k)*3+2]=q.colors[k*3+2]/255
      }
      for(let k=0;k<q.index.length;k++)idx[i+k]=v+q.index[k]
      v+=n;i+=q.index.length
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(col,3))
    geo.setIndex(new T.BufferAttribute(idx,1));geo.computeVertexNormals()
    // Model colours come from photos (sRGB); the game's lights are linear.
    for(let k=0;k<col.length;k++)col[k]=Math.pow(col[k],2.2)
    const mesh=new T.Mesh(geo,material);mesh.castShadow=mesh.receiveShadow=true;mesh.name='Linnamudel'
    g.add(mesh)
    for(const m of replaced)m.visible=false
  }).catch(()=>{})
}
