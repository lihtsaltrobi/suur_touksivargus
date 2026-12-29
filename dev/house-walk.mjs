// B2074: a way on foot through a luxury home, in its own metres, round its walls and its furniture and up its stairs: for the tests
// (tests/luxury.test.mjs) and for the one who plays it (dev/luxury-check.mjs). Pure.
import {floorAt,solidsAt,poolAt,lidAt} from '../public/luxury-kit.js'
import {catalog,bounds,lift} from '../public/plugins/home/layout.js'
const S=.15
const inside=(q,x,z,by)=>Math.abs(x-q.x)<q.w/2+by&&Math.abs(z-q.z)<q.d/2+by
// from, to: {x, z, y}. Returns the corners of the way [{x,z,y}…], or null. more: what else stands there, {x,z,w,d,y0,y1}.
// R: how far from everything one keeps.
// Without to: every place one gets to, {x,z,y}, 15 cm apart.
export function wayThrough(h,items,from,to,more=[],R=.33){
  const all=to?null:[]
  const things=[...items.filter(o=>catalog[o.t].at==='floor'&&!catalog[o.t].flat&&catalog[o.t].h>.41).map(o=>({x:o.x,z:o.z,...bounds(o),y0:lift(o),y1:lift(o)+catalog[o.t].h})),...more],cache=new Map()
  const at=y=>{const k=Math.round(y*5);if(!cache.has(k))cache.set(k,[...solidsAt(h,y),...things.filter(q=>q.y1>y+.32&&q.y0<y+1.7)]);return cache.get(k)}
  const edge=(s,x,z,y)=>{if(y<=s.y-.4||y>=s.to+.4)return false;const along=s.way==='x',a=along?Math.abs(x-s.x)-s.w/2:Math.abs(z-s.z)-s.d/2,b=along?Math.abs(z-s.z)-s.d/2:Math.abs(x-s.x)-s.w/2;return a<-.3&&b<0&&b>-Math.max(.25,Math.min(R,(along?s.d:s.w)/2-.3))}
  const free=(x,z,y)=>!at(y).some(q=>inside(q,x,z,R))&&lidAt(h,x,z,y-1.2)>y+1.75&&!poolAt(h,x,z,y)&&!h.stairs.some(s=>edge(s,x,z,y)) // not along the outer edge of a flight
  const step=(x,z,y)=>{const v=floorAt(h,x,z,y);return v<y-.6||v>y+.3?null:v}
  const key=(i,j,y)=>i+','+j+','+Math.round(y*2),start={i:0,j:0,y:floorAt(h,from.x,from.z,(from.y||0)+.1),b:null},seen=new Set([key(0,0,start.y)]),list=[start]
  for(let n=0;n<list.length&&n<400000;n++){
    const c=list[n],x=from.x+c.i*S,z=from.z+c.j*S
    if(to&&Math.hypot(x-to.x,z-to.z)<.3&&Math.abs(c.y-(to.y||0))<.4){
      const way=[];for(let q=c;q;q=q.b)way.unshift({x:from.x+q.i*S,z:from.z+q.j*S,y:q.y})
      return corners(way,(x,z,y)=>free(x,z,y)&&Math.abs((floorAt(h,x,z,y+.2)??-9)-y)<.35)
    }
    if(all)all.push({x,z,y:c.y})
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const i=c.i+a,j=c.j+b,u=from.x+i*S,v=from.z+j*S,y=step(u,v,c.y);if(y===null)continue
      const k=key(i,j,y);if(seen.has(k)||!free(u,v,y))continue
      seen.add(k);list.push({i,j,y,b:c})
    }
  }
  return all
}
// Only where one turns: a straight line that stays free and on the same slope needs no points between.
function corners(way,free){
  const out=[way[0]];let k=0
  while(k<way.length-1){
    let far=k+1
    for(let n=way.length-1;n>k+1;n--){
      const a=way[k],b=way[n],len=Math.hypot(b.x-a.x,b.z-a.z);let good=true
      for(let i=k+1;i<n&&good;i++)good=Math.abs(way[i].y-(a.y+(b.y-a.y)*(i-k)/(n-k)))<.25
      for(let d=.1;d<len&&good;d+=.1){const f=d/len;good=free(a.x+(b.x-a.x)*f,a.z+(b.z-a.z)*f,a.y+(b.y-a.y)*f)}
      if(good){far=n;break}
    }
    k=far;out.push(way[k])
  }
  return out
}
