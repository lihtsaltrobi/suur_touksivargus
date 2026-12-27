import {Sphere} from './vendor/three.module.min.js'

// B1348: these layers rebuild world-space unit planes every frame and
// cast no shadows. Keep the order of the surviving transparent planes.
const layers=[],bounds=new Sphere()
export function registerEffects(mesh,...extra){
  layers.push({mesh,attributes:[mesh.instanceMatrix,mesh.instanceColor,...extra]})
}
export function visiblePlanes(view,mesh,attributes){
  const a=mesh.instanceMatrix.array
  let n=0
  for(let i=0;i<mesh.count;i++){
    const j=i*16
    bounds.center.fromArray(a,j+12)
    // The first two columns are the orthogonal edges. Half the diagonal
    // encloses even a tilted pool of light partly inside the picture.
    bounds.radius=.5*Math.sqrt(a[j]**2+a[j+1]**2+a[j+2]**2+a[j+4]**2+a[j+5]**2+a[j+6]**2)+.01
    if(!view.intersectsSphere(bounds))continue
    if(n!==i)for(const attr of attributes){
      // B1982: a few numbers each, moved one by one: a call of copyWithin costs more than what it moves.
      const size=attr.itemSize,b=attr.array
      for(let k=0,to=n*size,from=i*size;k<size;k++)b[to+k]=b[from+k]
    }
    n++
  }
  mesh.count=n
  mesh.visible=n>0
  for(const attr of attributes){
    attr.ranged=true;attr.clearUpdateRanges()
    if(n)attr.addUpdateRange(0,n*attr.itemSize)
  }
}
// B1837: a layer filled anew every picture sends only the n instances in use to the graphics card, not its whole buffer
// (three.js sends all of it without a range: 44 kB a frame for ten blob shadows with room for 700).
// B1982: ranged: whoever writes it says every time what it wrote, so WebGPU too may send no more than that (webgpu-patch.js).
export function sendUsed(n,...attributes){
  for(const attr of attributes){
    const r=attr.updateRanges,count=n*attr.itemSize;attr.ranged=true
    if(r.length===1&&!r[0].start)r[0].count=count
    else{attr.clearUpdateRanges();attr.addUpdateRange(0,count)}
    attr.needsUpdate=true
  }
}
export function cullEffects(view){
  for(const {mesh,attributes} of layers)if(mesh.visible)visiblePlanes(view,mesh,attributes)
}
