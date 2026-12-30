// B986: footprint and line tests shared by city.js, road-art.js, office-lot.js and the features (via city.js).
import {clamp} from './plain-math.js'
import {within} from './roadway.js'

export function solid(x,z,w,d,h,a=0){
  return {x,z,w,d,h,a,c:Math.cos(a),s:Math.sin(a)}
}
// B1686: loops, not some() with arrows: the arrows held x and z, so every call (hundreds of thousands a second, for
// the walls, the traffic and the tiles) made a context and boxed numbers for them.
export function inside(b,x,z,r=.32){
  if(b.line){
    if(x<b.minX-r||x>b.maxX+r||z<b.minZ-r||z>b.maxZ+r)return false
    // B1468: a passage through the house is open ground.
    const gaps=b.gaps,holes=b.holes
    if(gaps)for(let i=0;i<gaps.length;i++)if(distance(gaps[i].line,x,z)<gaps[i].half)return false
    // A courtyard (B951) is open ground, its walls still count.
    if(within(b.line,x,z)&&!inHole(holes,x,z))return true
    if(distance(b.line,x,z)<r)return true
    if(holes)for(let i=0;i<holes.length;i++)if(distance(holes[i],x,z)<r)return true
    return false
  }
  const dx=x-b.x,dz=z-b.z
  return Math.abs(dx*b.c-dz*b.s)<b.w/2+r && Math.abs(dz*b.c+dx*b.s)<b.d/2+r
}
// B1982: whether a point is in any of a list, and nearer than limit metres to any of some lines. As `list.some(b=>inside(b,x,z,r))` each
// question made an arrow holding the point, and a number object of every sum on the way: building a tile asks thousands.
export function anyAt(list,x,z,r=.32){
  for(let i=0;i<list.length;i++){
    const b=list[i]
    if(b.line){if(!(x<b.minX-r||x>b.maxX+r||z<b.minZ-r||z>b.maxZ+r)&&inside(b,x,z,r))return true}
    else{const dx=x-b.x,dz=z-b.z;if(Math.abs(dx*b.c-dz*b.s)<b.w/2+r&&Math.abs(dz*b.c+dx*b.s)<b.d/2+r)return true}
  }
  return false
}
export function anyNear(lines,x,z,limit){
  for(let i=0;i<lines.length;i++){
    const f=frames.get(lines[i])||frame(lines[i])
    if(!(x<f[0]-limit||x>f[1]+limit||z<f[2]-limit||z>f[3]+limit)&&nearer(lines[i],x,z,limit))return true
  }
  return false
}
// B2302: whether one of some things {x,z} is nearer than r metres, as list.some(q=>Math.hypot(q.x-x,q.z-z)<r): that made an arrow and
// a number object or two for each thing of the tile at each question. One whose x or z alone is that far off needs no root: it is never the smaller.
export function thingBy(list,x,z,r){
  if(list)for(let i=0;i<list.length;i++){const q=list[i],u=q.x-x,v=q.z-z;if(!(u>=r||u<=-r||v>=r||v<=-r)&&Math.hypot(u,v)<r)return true}
  return false
}
// The same for rows with their place in them: x first, z the k-th number.
export function rowBy(list,x,z,r,k=1){
  if(list)for(let i=0;i<list.length;i++){const q=list[i],u=q[0]-x,v=q[k]-z;if(!(u>=r||u<=-r||v>=r||v<=-r)&&Math.hypot(u,v)<r)return true}
  return false
}
// Whether x,z is in one of some solids other than `own`, by holds(solid,x,z,r).
export function inOther(holds,list,own,x,z,r){
  for(let i=0;i<list.length;i++)if(list[i]!==own&&holds(list[i],x,z,r))return true
  return false
}
function inHole(holes,x,z){
  if(holes)for(let i=0;i<holes.length;i++)if(within(holes[i],x,z))return true
  return false
}
// B1385: whoever only asks whether a line is nearer than some metres gives them as the limit: a line whose outer
// box lies further away is then not measured (Infinity). Building a tile asks this a few hundred thousand times.
const frames=new WeakMap()
// Its outer box [x0,x1,z0,z1], measured once.
export const frameOf=line=>frames.get(line)||frame(line)
function frame(line){
  let [a,b,c,d]=[Infinity,-Infinity,Infinity,-Infinity]
  for(const [x,z] of line){if(x<a)a=x;if(x>b)b=x;if(z<c)c=z;if(z>d)d=z}
  const f=[a,b,c,d];frames.set(line,f);return f
}
// B1982: how far the edge of the nearest of some ways ({line, width}) is, at most `most` metres, as
// Math.min(most,...ways.map(w=>distance(w.line,x,z,most)-w.width/2)), without the lists: a house's walls ask by the hundred.
export function nearestEdge(ways,x,z,most){
  let best=most
  for(let i=0;i<ways.length;i++){const w=ways[i],d=distance(w.line,x,z,Math.min(most,best+w.width/2))-w.width/2;if(d<best)best=d}
  return best
}
export function distance(line,x,z,limit=0){
  if(limit){const f=frames.get(line)||frame(line);if(x<f[0]-limit||x>f[1]+limit||z<f[2]-limit||z>f[3]+limit)return Infinity}
  let best=Infinity,far=Infinity
  for(let i=1;i<line.length;i++){
    const p=line[i-1],a=p[0],b=p[1],dx=line[i][0]-a,dz=line[i][1]-b
    // B1982: a piece whose box is further off than the nearest so far is not measured: of a street's twenty two or three are. The hair
    // more in `far` is for the rounding, so the answer is the same to the bit.
    const u=dx>0?(x<a?a-x:x>a+dx?x-a-dx:0):x>a?x-a:x<a+dx?a+dx-x:0,v=dz>0?(z<b?b-z:z>b+dz?z-b-dz:0):z>b?z-b:z<b+dz?b+dz-z:0
    if(u*u+v*v>far)continue
    const f=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1),d=(x-a-dx*f)**2+(z-b-dz*f)**2
    if(d<best){best=d;far=d*1.000001+1e-9}
  }
  return Math.sqrt(best)
}
// B1982: whether the line is nearer than `limit` metres, as distance(line,x,z,limit)<limit: done at the first piece that is.
export function nearer(line,x,z,limit){
  const f=frames.get(line)||frame(line)
  if(x<f[0]-limit||x>f[1]+limit||z<f[2]-limit||z>f[3]+limit)return false
  const far=limit*limit*1.000001+1e-9
  for(let i=1;i<line.length;i++){
    const p=line[i-1],a=p[0],b=p[1],dx=line[i][0]-a,dz=line[i][1]-b
    const u=dx>0?(x<a?a-x:x>a+dx?x-a-dx:0):x>a?x-a:x<a+dx?a+dx-x:0,v=dz>0?(z<b?b-z:z>b+dz?z-b-dz:0):z>b?z-b:z<b+dz?b+dz-z:0
    if(u*u+v*v>far)continue
    const f=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1)
    if(Math.sqrt((x-a-dx*f)**2+(z-b-dz*f)**2)<limit)return true
  }
  return false
}
