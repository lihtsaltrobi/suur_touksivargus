// B1937: works out the loop Santa's sleigh drives (public/santa-route.js) on the bundled streets: the shortest drive with
// the traffic through the given points, in the lane a car keeps, as [x, z] every few metres.
//   node tools/santa-route.mjs [--write]
import {writeFileSync} from 'node:fs'
import {data} from '../server/geo.mjs'
import {graphOf} from '../public/couriers-rules.js'
import {field,legsTo,offsetOf,lengthOf} from '../public/callout-rules.js'
import {lanePath,thin} from '../public/lane-path.js'

// By Toompuiestee 35, south past Tõnismägi, Vabaduse väljak, Viru väljak, Mere pst, Rannamäe tee and home by Balti jaam.
const through=[[60,-20],[290,-205],[460,-325],[700,-445],[1000,-400],[1094,0],[1062,165],[740,440],[664,565],[612,594],[430,630],[230,700],[-79,280],[-20,95]]
const ways=[]
for(let i=-2;i<=5;i++)for(let j=-3;j<=4;j++)ways.push(...(await data('tile',i,j))?.ways||[])
const g=graphOf(ways.filter(w=>w.width>=4)),legs=[],points=through.map((q,i)=>{
  // The nearest street that runs the way he goes, so not the other carriageway.
  const a=through.at(i-1),b=through[(i+1)%through.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);let best=null
  for(const e of g.edges){
    const ex=e.b[0]-e.a[0],ez=e.b[1]-e.a[1],l2=ex*ex+ez*ez,c=(ex*dx+ez*dz)/l/Math.sqrt(l2)
    if(e.oneway?c<.3:Math.abs(c)<.3)continue
    const f=Math.max(0,Math.min(1,((q[0]-e.a[0])*ex+(q[1]-e.a[1])*ez)/l2)),x=e.a[0]+ex*f,z=e.a[1]+ez*f,d=Math.hypot(x-q[0],z-q[1])
    if(d<40&&(!best||d<best.d))best={e,f,x,z,d}
  }
  if(!best)throw Error('no street at '+q)
  return best
})
points.forEach((s,i)=>{
  const t=points[(i+1)%points.length],part=legsTo(field(g,t,4000),s)
  if(!part)throw Error('no way from '+through[i])
  const names=[...new Set(part.map(l=>l.way.name))],len=part.reduce((n,l)=>n+l.len,0)
  console.log(through[i].join(),'→',Math.round(len)+' m',names.join(', '),part.some(l=>l.against)?'AGAINST':'')
  // A U-turn at a point is dropped by joining on.
  legs.push(...part)
})
let line=lanePath(legs,offsetOf,true).map(p=>[p[0],p[1]])
line=line.filter((q,i)=>!i||Math.hypot(q[0]-line[i-1][0],q[1]-line[i-1][1])>.05)
// Sixteen metres of sleigh and reindeer want wider bends than a car: every metre the mean of those round it.
const rounded=(pts,half)=>{
  const loop=[...pts,pts[0]],out=[];let i=1,d=0
  for(let s=0;i<loop.length;){
    const l=Math.hypot(loop[i][0]-loop[i-1][0],loop[i][1]-loop[i-1][1])
    if(s-d>l){d+=l;i++;continue}
    const f=l?(s-d)/l:0;out.push([loop[i-1][0]+(loop[i][0]-loop[i-1][0])*f,loop[i-1][1]+(loop[i][1]-loop[i-1][1])*f]);s++
  }
  const n=out.length
  return out.map((q,k)=>{let x=0,z=0,w=0;for(let m=-half;m<=half;m++){const g=half+1-Math.abs(m),r=out[(k+m+n)%n];x+=r[0]*g;z+=r[1]*g;w+=g}return [x/w,z/w]})
}
line=thin(rounded(line,8),undefined,.06)
console.log(line.length+' points, '+Math.round(lengthOf([...line,line[0]]))+' m')
for(let i=0;i<line.length;i++){
  const a=line[i],b=line[(i+1)%line.length],c=line[(i+2)%line.length],t=Math.atan2(c[1]-b[1],c[0]-b[0])-Math.atan2(b[1]-a[1],b[0]-a[0]),d=Math.abs(Math.atan2(Math.sin(t),Math.cos(t)))
  if(d>.35)console.log('turn',d.toFixed(2),'at',b.map(Math.round).join())
}
// Nowhere off the carriageway.
let off=-Infinity
for(const q of rounded(line,0)){
  let near=Infinity
  for(const w of ways)if(w.width>=4)for(let k=1;k<w.line.length;k++){
    const [x,z]=w.line[k-1],[u,v]=w.line[k],l2=(u-x)**2+(v-z)**2||1,f=Math.max(0,Math.min(1,((q[0]-x)*(u-x)+(q[1]-z)*(v-z))/l2))
    near=Math.min(near,Math.hypot(x+(u-x)*f-q[0],z+(v-z)*f-q[1])-w.width/2)
  }
  off=Math.max(off,near)
}
console.log('at most '+off.toFixed(2)+' m beyond the edge of a street (below 0: never)')
if(off>0)throw Error('he leaves the street')
if(process.argv.includes('--write'))writeFileSync(new URL('../public/santa-route.js',import.meta.url),
  '// Made by tools/santa-route.mjs (B1937): the closed loop of Santa’s sleigh round the Old Town, [x, z] in metres.\nexport const line='+JSON.stringify(line.map(p=>p.map(v=>+v.toFixed(1))))+'\n')
process.exit()
