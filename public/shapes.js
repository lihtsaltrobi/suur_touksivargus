// B986: footprint and line tests shared by city.js, road-art.js, office-lot.js and the features (via city.js).
import {T} from './art.js'
import {within} from './roadway.js'

export function solid(x,z,w,d,h,a=0){
  return {x,z,w,d,h,a,c:Math.cos(a),s:Math.sin(a)}
}
export function inside(b,x,z,r=.32){
  if(b.line){
    if(x<b.minX-r||x>b.maxX+r||z<b.minZ-r||z>b.maxZ+r)return false
    // B1468: a passage through the house is open ground.
    if(b.gaps?.some(g=>distance(g.line,x,z)<g.half))return false
    // A courtyard (B951) is open ground, its walls still count.
    return within(b.line,x,z)&&!b.holes?.some(h=>within(h,x,z))||distance(b.line,x,z)<r||!!b.holes?.some(h=>distance(h,x,z)<r)
  }
  x-=b.x;z-=b.z
  return Math.abs(x*b.c-z*b.s)<b.w/2+r && Math.abs(z*b.c+x*b.s)<b.d/2+r
}
// B1385: whoever only asks whether a line is nearer than some metres gives them as the limit: a line whose outer
// box lies further away is then not measured (Infinity). Building a tile asks this a few hundred thousand times.
const frames=new WeakMap()
function frame(line){
  let [a,b,c,d]=[Infinity,-Infinity,Infinity,-Infinity]
  for(const [x,z] of line){if(x<a)a=x;if(x>b)b=x;if(z<c)c=z;if(z>d)d=z}
  const f=[a,b,c,d];frames.set(line,f);return f
}
export function distance(line,x,z,limit=0){
  if(limit){const f=frames.get(line)||frame(line);if(x<f[0]-limit||x>f[1]+limit||z<f[2]-limit||z>f[3]+limit)return Infinity}
  let best=Infinity
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b
    const f=T.MathUtils.clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1)
    best=Math.min(best,(x-a-dx*f)**2+(z-b-dz*f)**2)
  }
  return Math.sqrt(best)
}
