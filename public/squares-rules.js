// B1982: what stands or runs close by, by squares. Building a tile asks some ten thousand times whether a point is clear of its
// houses and ways, and went through all of them each time. A square of SIDE metres keeps, the first time a point in it is asked for,
// those of a list that can matter anywhere in it, in the list's order: the same answers from a few instead of a hundred.
// For lists that only grow while they are in use (what was added is looked at when the square is next asked); one that
// was cut (a part that broke: tile-guard.js) is looked through anew. What is in them must not move. Pure, for the tile's build and the tests.
import {distance,frameOf} from './shapes.js'

export const SIDE=8
// How far out it holds: ROUND metres from a house or post, BESIDE metres from the edge of a way's asphalt.
export const ROUND=10,BESIDE=14
const FEW=12,half=SIDE/2,corner=SIDE*Math.SQRT1_2+1e-6
// boxOf(thing,box,i): how far it reaches, x0 x1 z0 z1 at box[i]; exact(thing,x,z): whether it does from the middle of a square.
const keeper=(boxOf,exact)=>{
  const known=new WeakMap()
  function measured(list){
    let q=known.get(list)
    if(q&&q.n===list.length&&q.last===list[q.n-1])return q
    if(!q||q.n>list.length||q.last!==list[q.n-1])known.set(list,q={n:0,last:undefined,box:new Float64Array(4*list.length+64),squares:new Map()})
    if(q.box.length<4*list.length){const more=new Float64Array(8*list.length);more.set(q.box);q.box=more}
    for(let i=q.n;i<list.length;i++)boxOf(list[i],q.box,4*i)
    q.n=list.length;q.last=list[q.n-1]
    return q
  }
  function look(s,list,box,x,z){
    for(let i=s.seen,k=4*i;i<list.length;i++,k+=4)
      if(!(x<box[k]||x>box[k+1]||z<box[k+2]||z>box[k+3])&&(!exact||exact(list[i],x,z)))s.near.push(list[i])
    s.seen=list.length
  }
  return (list,x,z)=>{
    if(list.length<FEW)return list
    const q=measured(list),i=Math.floor(x/SIDE),j=Math.floor(z/SIDE),k=i*4194304+j
    let s=q.squares.get(k);if(!s)q.squares.set(k,s={seen:0,near:[]})
    if(s.seen<list.length)look(s,list,q.box,i*SIDE+half,j*SIDE+half)
    return s.near
  }
}
const put=(box,i,x0,x1,z0,z1,r)=>{box[i]=x0-r;box[i+1]=x1+r;box[i+2]=z0-r;box[i+3]=z1+r}
// The solids (shapes.js) that lie within ROUND metres of x,z: for anyAt(solidsBy(list,x,z),x,z,r) with r up to that.
export const solidsBy=keeper((b,box,i)=>{
  if(b.line)return put(box,i,b.minX,b.maxX,b.minZ,b.maxZ,ROUND+half)
  const w=b.w/2+ROUND,d=b.d/2+ROUND
  put(box,i,b.x,b.x,b.z,b.z,Math.sqrt(w*w+d*d)+half)
})
// The ways ({line, width, flare}) whose asphalt, widened where it is (street-edge-rules.js halfAt), comes within BESIDE metres.
const edge=w=>{let more=0;if(w.flare)for(const f of w.flare)more=Math.max(more,f.r,f.l);return w.width/2+more+BESIDE}
export const waysBy=keeper((w,box,i)=>{const f=frameOf(w.line);put(box,i,f[0],f[1],f[2],f[3],edge(w)+half)},(w,x,z)=>!(distance(w.line,x,z)>edge(w)+corner))
