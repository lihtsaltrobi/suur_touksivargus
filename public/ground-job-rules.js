// B1672: the part of a tile's ground that takes the page's thread longest, as one job of plain data: the painted map
// (ground-paint-rules.js) and, for the fine ground of a tile with a measured crossing, its normals. The tile worker
// (tile-worker.js) does it while the page builds the houses and streets (tile-pool.js ground()); without workers the
// page does it itself.
// B1982: with a worker the heights of a fine ground are its work too (field). The page asked for all 9409 of them before anything
// else, up to 90 ms of a console's time, though the rest of a build needs some 3000 to 5000: those it still works out itself,
// one by one as they are asked for (streets.js terrain()).
import {terrain} from './streets.js'
import {groundPaint} from './ground-paint-rules.js'
import {shoreField,softField} from './shore-rules.js'

// job: {cover, x0, z0, roads, heights?, side, shore?}: heights of the (side + 1)² points of a square grid `side` cells of
// 300/side m, row by row from the north-west corner (T.PlaneGeometry's order once laid flat). B1728: the tile's sea
// shore for the sand along it: shore, the field already worked out (shore-rules.js shoreField), or sea, the strips
// to work it out from ({rects,near}, sea.js seaOf), and then the field and its softness come back with the paint, so
// the sand and the water go by one shore and neither is worked out on the page's thread.
// B1276: stone: an old town's outline and houses, for its stone ground (stone-ground-rules.js).
// bog: the pools of a bog by a trail (B2321). bare: patches of other ground (B2378).
// field: the tile {x, z, grid, grades, lie} and at, the corners of its ground mesh (x, y, z each), whose y are filled in: they come back
// as `at`, with `fine`, the heights terrain() keeps.
export function groundJob({cover,x0,z0,roads,heights,side,shore=null,sea=null,stone=null,field=null,bog=null,bare=null}){
  const at=field&&{...field}
  if(field){raise(at,at.at);heights=yOf(at.at)}
  const made=!shore&&sea?shoreField(sea.rects,x0,z0,{near:sea.near}):null
  const {size,data}=groundPaint(cover,x0,z0,roads,shore||made,stone,bog,bare)
  return {size,data,normals:heights?gridNormals(heights,side,300/side):null,shore:made,soft:made&&softField(made),...at&&{at:at.at,fine:at.fine}}
}
function raise(t,at){for(let i=0;i<at.length;i+=3)at[i+1]=terrain(t,t.x+at[i],t.z+at[i+2])}
export function yOf(at){
  const out=new Float32Array(at.length/3)
  for(let i=0;i<out.length;i++)out[i]=at[3*i+1]
  return out
}
// What BufferGeometry.computeVertexNormals() gives for that grid: each corner sums the cross products of the
// triangles that meet in it, cut from the north-east to the south-west corner of every cell.
export function gridNormals(y,side,step){
  const N=side+1,out=new Float32Array(N*N*3)
  const add=(n,a,b)=>{out[n*3]+=a;out[n*3+1]+=step;out[n*3+2]+=b}
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
    const a=j*N+i,b=a+N,c=b+1,d=a+1
    // The slopes of the two triangles a, b, d and b, c, d.
    const u=y[a]-y[d],v=y[a]-y[b],p=y[b]-y[c],q=y[d]-y[c]
    add(a,u,v);add(b,u,v);add(d,u,v)
    add(b,p,q);add(c,p,q);add(d,p,q)
  }
  for(let n=0;n<out.length;n+=3){
    const len=Math.hypot(out[n],out[n+1],out[n+2])
    out[n]/=len;out[n+1]/=len;out[n+2]/=len
  }
  return out
}
