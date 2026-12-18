// B1534: Tallinn's bridges and viaducts from the city model (gis.tallinn.ee/linnamudel, packed by
// tools/pack-i3s.mjs from tools/i3s-bridges.txt). A tile in /citymodel/index fetches its pieces once and draws
// them at their measured height less the game's datum, the same LiDAR heights the game's decks are built on
// (grades.js). They are looks only: the decks, ramps and walls that cars drive on stay the game's own.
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
// After the tile's own meshes (city.js): the model's pieces of this tile, added to its group.
export function attach(t,datum){
  if(!keys){index().then(()=>attach(t,datum));return}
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
      const n=q.positions.length/3,y=q.base-datum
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
  }).catch(()=>{})
}
