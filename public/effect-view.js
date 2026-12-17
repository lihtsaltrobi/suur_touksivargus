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
      const size=attr.itemSize
      attr.array.copyWithin(n*size,i*size,(i+1)*size)
    }
    n++
  }
  mesh.count=n
  mesh.visible=n>0
  for(const attr of attributes){
    attr.clearUpdateRanges()
    if(n)attr.addUpdateRange(0,n*attr.itemSize)
  }
}
export function cullEffects(view){
  for(const {mesh,attributes} of layers)if(mesh.visible)visiblePlanes(view,mesh,attributes)
}
