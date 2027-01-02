// B2433: where a person in need may stand: in a yard, before a shop, by a stop or a small street, never on a carriageway and not on the
// verge of a fast road. All of it from the bundled tile (its ways, houses, rails, ponds, car parks and trees), so every page finds the same
// place. Pure, for chores-rules.js and the node tests. Metres; a heading is the game's: the front looks along −sin a, −cos a.
import {late} from './build-steps.js'
import {still} from './hushed-rules.js'
import {headingOf} from './facing.js'
import {kindAt,gravel,SMALL} from './place-rules.js'
import {grid,near as about} from './props-rules.js'

export const SLOW=70 // km/h: above it a road is fast
// off: metres from the edge of a fast road, in a yard (a house within YARD metres) and elsewhere · pave: a street's pavement
export const off={yard:5,open:16,item:7},YARD=18,pave=2.4,edge=4
const car=w=>w.width>=4&&!w.bike&&!w.ferry
// The limit of a way s metres along it: the mapped one, else that of the kind of place it runs through.
export function speedAt(w,s){
  for(const [a,b,v] of w.limits||[])if(s>=a-.5&&s<=b+.5)return v
  return !car(w)||kindAt(w,s)>=SMALL?50:gravel(w)?SLOW:w.road!==undefined||w.width>=5?90:50
}
// The nearest point of a line: {d, s: metres along it, x, z}.
export function nearestOn(line,x,z){
  let d=Infinity,at=0,run=0,X=0,Z=0
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b,l=Math.hypot(dx,dz),f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(l*l||1))),q=Math.hypot(a+dx*f-x,b+dz*f-z)
    if(q<d){d=q;at=run+f*l;X=a+dx*f;Z=b+dz*f}
    run+=l
  }
  return {d,s:at,x:X,z:Z}
}
const ringed=(ring,x,z)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[u,v]=ring[j];if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c}
const boxed=(line,o)=>{let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;for(const [x,z] of line){if(x<a)a=x;if(x>c)c=x;if(z<b)b=z;if(z>d)d=z}return Object.assign(o,{line,a,b,c,d})}
const close=(o,x,z,r)=>x>o.a-r&&x<o.c+r&&z>o.b-r&&z<o.d+r
const crosses=(p,q,a,b)=>{const side=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return side(p,q,a)>0!==side(p,q,b)>0&&side(a,b,p)>0!==side(a,b,q)>0}
// Steps from a middle outwards, the nearest first: where a place is looked for.
const rings=[];for(let i=-20;i<=20;i++)for(let j=-20;j<=20;j++){const d=Math.hypot(i,j)*4;if(d<=80)rings.push([i*4,j*4,d])}
rings.sort((p,q)=>p[2]-q[2]||p[0]-q[0]||p[1]-q[1])

// The ground of tile X, Z (its middle). tile: {ways, blocks, reach, over, rails, ponds, parking, details}, as the server sends it;
// props: what the game has put up there of its own, where it is built: fences, glasshouses, trees, posts (props-rules.js).
export function ground(tile,X,Z){
  const house=b=>boxed(b.line,{b}),own=(tile.blocks||[]).filter(b=>b.line?.length>2).map(house),houses=[...own,...(tile.over||[]).filter(b=>b.line?.length>2).map(house)]
  const ways=[...tile.ways||[],...tile.reach||[]].filter(w=>w.line?.length>1&&!w.ferry).map(w=>boxed(w.line,{w,half:(w.width||4)/2}))
  const rails=(tile.rails||[]).map(l=>l.line||l).filter(l=>l?.length>1).map(l=>boxed(l,{})),ponds=(tile.ponds||[]).map(q=>q.line||q).filter(l=>l?.length>2&&Array.isArray(l[0])).map(l=>boxed(l,{}))
  const lots=(tile.parking?.l||[]).map(l=>{const ring=[];for(let i=0;i<l.length;i+=2)ring.push([X+l[i]/10,Z+l[i+1]/10]);return boxed(ring,{})}).filter(o=>o.line.length>2)
  const stuff=tile.props?.length?grid(tile.props):null
  const trees=(tile.details||[]).filter(q=>q[0]==='tree')
  // How far the nearest wall is, up to r metres; below zero inside.
  const wall=(x,z,r)=>{
    let best=r
    for(const h of houses)if(close(h,x,z,r)){if(ringed(h.line,x,z))return -1;best=Math.min(best,nearestOn(h.line,x,z).d)}
    return best
  }
  // Room for something r metres about x, z. item: a thing to pick up, which may lie closer to a street.
  const free=(x,z,r,item=false)=>{
    if(Math.abs(x-X)>150-r-(item?1:edge)||Math.abs(z-Z)>150-r-(item?1:edge)||still(x,z))return false
    for(const o of ways)if(close(o,x,z,o.half+r+off.open)){
      const {w,half}=o,q=nearestOn(w.line,x,z),gap=q.d-half-r
      if(gap<.3)return false
      if(!car(w))continue
      if(gap<.8||!item&&gap<pave&&w.width>=5&&kindAt(w,q.s)>=SMALL)return false
      if(gap<off.open&&speedAt(w,q.s)>SLOW&&gap<(item?off.item:wall(x,z,YARD)<YARD?off.yard:off.open))return false
    }
    if(rails.some(o=>close(o,x,z,r+5)&&nearestOn(o.line,x,z).d<r+5)||wall(x,z,r+.5)<r+.5)return false
    if([...ponds,...lots].some(o=>close(o,x,z,r)&&(ringed(o.line,x,z)||nearestOn(o.line,x,z).d<r)))return false
    if(stuff&&about(stuff,x,z,r+3).some(b=>{const u=x-b.x,v=z-b.z;return Math.hypot(Math.max(0,Math.abs(u*b.c-v*b.s)-b.w/2),Math.max(0,Math.abs(u*b.s+v*b.c)-b.d/2))<r+.15}))return false
    return !trees.some(([,u,v])=>Math.abs(u-x)<r+.5&&Math.abs(v-z)<r+.5)
  }
  // Whether one sees from p to q past the houses.
  const open=(p,q)=>{const a=[p.x,p.z],b=[q.x,q.z],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,r=Math.hypot(a[0]-b[0],a[1]-b[1])/2;return !houses.some(h=>close(h,x,z,r)&&h.line.some((c,i)=>i&&crosses(a,b,h.line[i-1],c)))}
  // The street or path somebody there would come from, within m metres.
  const street=(x,z,m=70)=>{let best=null;for(const o of ways)if(close(o,x,z,best?best.d:m)){const q=nearestOn(o.line,x,z);if(q.d<(best?best.d:m))best=q}return best}
  return {X,Z,own,houses,ways,free,wall,open,street}
}
const round=v=>Math.round(v*10)/10
// A place for a scene r metres about, the nearest to `at` that has room and a house by, its front to the street. yard: in somebody's
// yard; lone: no house is asked for (a stop, a station).
export function* standing(g,at,r,{yard=false,lone=false,most=80}={}){
  const near=yard?YARD:45
  for(const [u,v,d] of rings){
    if(d>most)return null
    if(late())yield
    const x=round(at.x+u),z=round(at.z+v)
    if(!g.free(x,z,r)||!lone&&g.wall(x,z,near)>=near)continue
    const way=g.street(x,z)
    if(!way||!g.open({x,z},way))continue
    return {x,z,a:Math.round(headingOf(way.x-x,way.z-z)*100)/100}
  }
  return null
}
// n places for things about `at`, min to max metres off and apart from each other, seen from there where that can be had.
// ahead: only before it (within 70° of its heading).
export function strewn(g,at,n,min,max,roll,{r=.5,apart=3.5,ahead=false}={}){
  for(const seen of [true,false]){
    const out=[]
    for(let k=0;k<160&&out.length<n;k++){
      const b=roll()*Math.PI*2,d=min+(max-min)*roll(),q={x:round(at.x-Math.sin(b)*d),z:round(at.z-Math.cos(b)*d)}
      if(ahead&&Math.cos(b-at.a)<.35||!g.free(q.x,q.z,r,true)||out.some(o=>Math.hypot(o.x-q.x,o.z-q.z)<apart)||seen&&!g.open(at,q))continue
      out.push(q)
    }
    if(out.length===n)return out
  }
  return null
}
// Before a house: somebody stands r metres about at one of its walls, the back to it.
export function atDoor(g,house,r){
  const {line}=house,order=line.slice(1).map((q,i)=>({a:line[i],b:q,l:Math.hypot(q[0]-line[i][0],q[1]-line[i][1])})).sort((p,q)=>q.l-p.l)
  for(const {a,b,l} of order)for(const side of l>2?[1,-1]:[]){
    const nx=-(b[1]-a[1])/l*side,nz=(b[0]-a[0])/l*side,x=round((a[0]+b[0])/2+nx*(r+1)),z=round((a[1]+b[1])/2+nz*(r+1))
    if(!g.free(x,z,r))continue
    const way=g.street(x,z);if(!way||!g.open({x,z},way))continue
    return {x,z,a:Math.round(headingOf(nx,nz)*100)/100}
  }
  return null
}
