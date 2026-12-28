import {Sphere} from './vendor/three.module.min.js'

// B1348: these layers rebuild world-space unit planes every frame and
// cast no shadows. Keep the order of the surviving transparent planes.
const layers=[],bounds=new Sphere()
export function registerEffects(mesh,...extra){
  const layer={mesh,attributes:[mesh.instanceMatrix,mesh.instanceColor,...extra],fill:null}
  layers.push(layer);return layer
}
// B1982: three quarters of the night's pools, glows and streaks lie outside the picture, and all of each was worked out and
// written before it was left out. A layer with a fill(view) set for this picture writes its planes itself once the view is
// known, only those that are in it, and answers how many: the same ones in the same order as visiblePlanes would leave.
// Whether a plane is in it: its middle, and the squares of its two edges together.
export function seen(view,x,y,z,edges){
  bounds.center.set(x,y,z);bounds.radius=.5*Math.sqrt(edges)+.01
  return view.intersectsSphere(bounds)
}
export const seenAs=(view,e)=>seen(view,e[12],e[13],e[14],e[0]*e[0]+e[1]*e[1]+e[2]*e[2]+e[4]*e[4]+e[5]*e[5]+e[6]*e[6])
function used({mesh,attributes},n){
  mesh.count=n
  mesh.visible=n>0
  for(const attr of attributes){
    attr.ranged=true;attr.clearUpdateRanges()
    if(n)attr.addUpdateRange(0,n*attr.itemSize)
  }
}
// Pools on the ground (lamps.js layer): each its matrix, the rises of its corners and what is added to them, and its colour;
// the first two are only pointed at, so they stay as they are until the picture is drawn.
export function poolsLater(layer,most,lies){
  const at=new Array(most).fill(null),rises=new Array(most).fill(null),more=new Float64Array(most),tint=new Float32Array(most*3),{mesh}=layer
  let n=0
  const fill=view=>{
    const M=mesh.instanceMatrix.array,C=mesh.instanceColor.array
    let k=0,was=false
    for(let i=0;i<n;i++){
      const e=at[i]
      if(!i||e!==at[i-1])was=seenAs(view,e) // else the twin of the one before: seen with it
      if(!was)continue
      for(let j=0,to=k*16;j<16;j++)M[to+j]=e[j]
      C[k*3]=tint[i*3];C[k*3+1]=tint[i*3+1];C[k*3+2]=tint[i*3+2]
      const r=rises[i],add=more[i],N=lies.length
      for(let j=0;j<N;j++){const a=lies[j].array;for(let q=0;q<N;q++)a[k*4+q]=r?r[j*N+q]+add:0}
      k++
    }
    return k
  }
  return {
    clear(){n=0},
    get n(){return n},
    put(e,r,add,c){at[n]=e;rises[n]=r;more[n]=add;tint[n*3]=c.r;tint[n*3+1]=c.g;tint[n*3+2]=c.b;n++},
    // How many there may be, for whoever asks before the picture is drawn.
    done(){layer.fill=fill;mesh.count=n;mesh.visible=n>0}
  }
}
// Glows turned to the camera (billboard-rules.js): each its place, its size and its colour.
export function glowsLater(layer,most,facers){
  const at=new Float64Array(most*4),tint=new Float32Array(most*3),{mesh}=layer
  let n=0
  const fill=view=>{
    const M=mesh.instanceMatrix.array,C=mesh.instanceColor.array
    let k=0
    for(let i=0;i<n;i++){
      const x=at[i*4],y=at[i*4+1],z=at[i*4+2],s=at[i*4+3]
      if(!seen(view,x,y,z,2*s*s))continue
      facers.put(M,k,x,y,z,s)
      C[k*3]=tint[i*3];C[k*3+1]=tint[i*3+1];C[k*3+2]=tint[i*3+2]
      k++
    }
    return k
  }
  return {
    clear(){n=0},
    get n(){return n},
    put(x,y,z,s,c){const j=n*4;at[j]=x;at[j+1]=y;at[j+2]=z;at[j+3]=s;tint[n*3]=c.r;tint[n*3+1]=c.g;tint[n*3+2]=c.b;n++},
    done(){layer.fill=fill;mesh.count=n;mesh.visible=n>0}
  }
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
  used({mesh,attributes},n)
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
  for(const layer of layers){
    // Filled once: a second look in the same picture leaves out of what is there, as for the other layers.
    if(layer.fill){const fill=layer.fill;layer.fill=null;if(layer.mesh.visible)used(layer,fill(view))}
    else if(layer.mesh.visible)visiblePlanes(view,layer.mesh,layer.attributes)
  }
}
