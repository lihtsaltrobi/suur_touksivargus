// B2321: the learning and hiking trails as plain numbers: where each runs, its deck over the bog, the tower and its stairs, the boards and marks, the
// bogs round it, and when one has walked it. Pure: no three.js; the trails are hike-*.js (hike-list.js), their lines hike-lines.js. docs/hikes.md.
import {files} from './hike-list.js'
import lines from './hike-lines.js'
import {project} from './projection.js'

// Deck: how far its top lies over the ground and over water, the step between two heights along it, and how far past its edge it still carries a foot.
export const UP=.3,OVER=.26,STEP=3,LIP=.12
export const SINK=.17 // how deep a foot goes into the bog
export const STAIR={wide:1.3,run:3.4,rise:2.45,land:1.55,tread:.3,rail:1.02}
export const REACH=30,READ=2.7
const nearest=(points,at,x,z)=>{
  let best=null,d=Infinity
  for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],dx=points[i][0]-a,dz=points[i][1]-b,l=Math.hypot(dx,dz)||1,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(l*l))),u=a+dx*f,v=b+dz*f,e=Math.hypot(x-u,z-v)
    if(e<d){d=e;best={i,d:e,x:u,z:v,dx:dx/l,dz:dz/l,at:at[i-1]+l*f}}
  }
  return best
}
const boxOf=ring=>ring.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity])
const inRing=(ring,x,z)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
const turnOf=(dx,dz)=>Math.atan2(-dz,dx) // rotation.y that lays +x along dx,dz

function build(f){
  const raw=lines[f.id];if(!raw)throw Error('no line for '+f.id+': node tools/fetch-hikes.mjs '+f.id)
  const points=raw.line.map(project),at=[0];for(let i=1;i<points.length;i++)at.push(at[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
  const t={...f,points,at,box:boxOf(points),length:at.at(-1)},near=(x,z)=>nearest(points,at,x,z)
  t.near=near;t.round=Math.hypot(points[0][0]-points.at(-1)[0],points[0][1]-points.at(-1)[1])<25
  t.place=d=>{d=Math.max(0,Math.min(t.length,d));let i=1;while(i<points.length-1&&at[i]<d)i++;const [a,b]=points[i-1],l=at[i]-at[i-1]||1,f=(d-at[i-1])/l,dx=points[i][0]-a,dz=points[i][1]-b;return {x:a+dx*f,z:b+dz*f,dx:dx/l,dz:dz/l,at:d}}
  t.spans=raw.kinds.map(([i,kind],k)=>({kind,a:at[i],b:k+1<raw.kinds.length?at[raw.kinds[k+1][0]]:t.length}))
  t.kindAt=d=>(t.spans.find(s=>d<=s.b)||t.spans.at(-1)).kind
  t.bogs=raw.bogs.map(r=>{const ring=r.map(project);return {ring,box:boxOf(ring)}})
  t.pools=raw.pools||[]
  // The way the deck is laid changes where the data file says so.
  const changes=(f.deck.then||[]).map(([p,o])=>[near(...p).at,o]);t.deckAt=d=>changes.reduce((o,[from,n])=>d>=from?{...o,...n}:o,{wide:f.deck.wide,lay:f.deck.lay})
  t.sideOf=(q,x,z)=>(x-q.x)*-q.dz+(z-q.z)*q.dx>=0?1:-1
  if(f.tower)t.tower=towerOf(t,f.tower)
  t.boards=f.boards.map((b,i)=>{
    const q=near(...b.at),s=t.sideOf(q,...b.at),off=(t.kindAt(q.at)==='boards'?t.deckAt(q.at).wide/2:1.1)+.55
    // Its face to the trail.
    return {...b,i,id:f.id+'.'+i,x:q.x-q.dz*s*off,z:q.z+q.dx*s*off,a:Math.atan2(q.dz*s,-q.dx*s),on:q.at}
  })
  t.marks=[];for(let d=f.mark.every/2;d<t.length-20;d+=f.mark.every){const s=t.marks.length%2?1:-1,q=t.place(d),o=(t.kindAt(d)==='boards'?t.deckAt(d).wide/2:1.1)+.35;if(!t.boards.some(b=>Math.hypot(b.x-q.x,b.z-q.z)<6)&&!(t.tower&&Math.hypot(t.tower.x-q.x,t.tower.z-q.z)<12))t.marks.push({x:q.x-q.dz*s*o,z:q.z+q.dx*s*o,a:turnOf(q.dx,q.dz)})}
  // The board at the head, along the way and clear of every bend of it.
  find:for(let d=4;;d+=1)for(const s of [1,-1]){
    const q=t.place(d),x=q.x-q.dz*2.1*s,z=q.z+q.dx*2.1*s
    if(d<30&&[-1.4,-.7,0,.7,1.4].some(u=>near(x+q.dx*u,z+q.dz*u).d<1.7))continue
    t.head={x,z,a:Math.atan2(q.dz*s,-q.dx*s)};break find
  }
  // What carries one: pieces no longer than STEP, the same from whichever tile one asks.
  t.pieces=[];for(const s of t.spans)if(s.kind==='boards'||s.kind==='steps')for(const [a,b] of cuts(t,s.a,s.b))t.pieces.push(pieceOf(t.place(a),t.place(b),t.deckAt((a+b)/2),t.id))
  // The map's other boardwalks beside it (fetch-hikes.mjs spurs).
  for(const l of raw.more||[]){const P=l.map(project);for(let i=1;i<P.length;i++){const [a,b]=P[i-1],[u,v]=P[i],n=Math.max(1,Math.ceil(Math.hypot(u-a,v-b)/STEP)),at=f=>({x:a+(u-a)*f,z:b+(v-b)*f});for(let k=0;k<n;k++)t.pieces.push(pieceOf(at(k/n),at((k+1)/n),{wide:Math.min(1.2,f.deck.wide),lay:f.deck.lay},t.id))}}
  if(t.tower)for(const l of t.tower.link)t.pieces.push(l)
  return t
}
// Stations along the way from a to b: its corners and every STEP metres between.
function cuts(t,a,b){
  const all=[a,...t.at.filter(d=>d>a+.01&&d<b-.01),b],out=[]
  for(let i=1;i<all.length;i++){const n=Math.max(1,Math.ceil((all[i]-all[i-1])/STEP));for(let k=0;k<n;k++)out.push([all[i-1]+(all[i]-all[i-1])*k/n,all[i-1]+(all[i]-all[i-1])*(k+1)/n])}
  return out
}
function pieceOf(p,q,{wide,lay},id){const l=Math.hypot(q.x-p.x,q.z-p.z)||.01;return {id,x:p.x,z:p.z,u:q.x,v:q.z,dx:(q.x-p.x)/l,dz:(q.z-p.z)/l,l,half:wide/2,lay}}

// ---- The tower: a deck beside the trail, over it a platform on posts, and stairs in flights that turn back on each other on the trail's side.
// Its own frame: u along the trail, v towards it; x = X + u·ux − v·uz·… (to, from below).
function towerOf(t,o){
  const q=t.near(...o.at),s=t.sideOf(q,...o.at),n=Math.max(1,Math.ceil((o.floor-.01)/STAIR.rise)),L=STAIR.run+2*STAIR.land,half=L/2
  const lanes=n>1?2:1,front=o.size/2+lanes*STAIR.wide,gap=t.deckAt(q.at).wide/2+.9
  // Its front stands `gap` off the middle of the trail, or where the map has it when that is farther.
  const d=Math.max(q.d,front+gap),vx=q.dz*s,vz=-q.dx*s // v: from the tower to the trail
  const w={...o,n,rise:o.floor/n,half,lanes,front,back:-o.size/2,x:q.x-vx*d,z:q.z-vz*d,vx,vz,ux:vz,uz:-vx,a:Math.atan2(vx,vz),on:q.at}
  w.to=(u,v)=>[w.x+u*w.ux+v*w.vx,w.z+u*w.uz+v*w.vz]
  w.local=(x,z)=>[(x-w.x)*w.ux+(z-w.z)*w.uz,(x-w.x)*w.vx+(z-w.z)*w.vz]
  // Flight k: the lane it lies in and which way it climbs. The last one ends at the platform's own end.
  w.flights=Array.from({length:n},(_,k)=>({k,lane:lanes>1?k%2?0:1:0,dir:k%2?-1:1,y0:k*w.rise,y1:(k+1)*w.rise}))
  w.laneAt=i=>[o.size/2+i*STAIR.wide,o.size/2+(i+1)*STAIR.wide]
  // The way in: to the foot of the stairs, past the open end of the lowest flight.
  const [ex,ez]=w.to(-(STAIR.run+STAIR.land)/2,front+.1),a=t.near(ex,ez),wide=t.deckAt(q.at).wide
  w.link=[pieceOf({x:a.x,z:a.z},{x:ex,z:ez},{wide:Math.max(Math.min(wide,1.5),1.1),lay:'across'},t.id)]
  w.reach=Math.hypot(half,Math.max(front,-w.back))+.5
  return w
}
// The heights that carry one in the tower at u,v over its base, lowest first.
export function towerHeights(w,u,v,out=[]){
  out.length=0
  if(Math.abs(u)>w.half+LIP||v<w.back-LIP||v>w.front+LIP)return out
  out.push(0)
  const r=STAIR.run/2
  for(const f of w.flights){
    const [a,b]=w.laneAt(f.lane)
    if(Math.abs(u)<=r){if(v>=a&&v<=b)out.push(f.y0+(u*f.dir+r)/STAIR.run*w.rise)}
    else if(u*f.dir>0&&v>=w.front-w.lanes*STAIR.wide)out.push(f.y1)
  }
  if(v<=w.front-w.lanes*STAIR.wide)out.push(w.floor)
  return out
}

export const trails=files.map(build)
export const trailOf=id=>trails.find(t=>t.id===id)||null
export const pieces=trails.flatMap(t=>t.pieces)
// Whether the bog lies there.
export function bogAt(x,z,list=trails){
  for(const t of list)for(const b of t.bogs)if(x>b.box[0]&&x<b.box[2]&&z>b.box[1]&&z<b.box[3]&&inRing(b.ring,x,z))return true
  return false
}
// What a 300 m tile with its middle at x,z has of the trails, or null: {trails, pieces, towers, bog}.
const SIDE=150
export function hikesAt(x,z){
  const mine=(X,Z,r=0)=>Math.abs(X-x)<=SIDE+r&&Math.abs(Z-z)<=SIDE+r
  const list=trails.filter(t=>t.bogs.some(b=>b.box[0]<x+SIDE&&b.box[2]>x-SIDE&&b.box[1]<z+SIDE&&b.box[3]>z-SIDE)||t.points.some(p=>mine(...p,60)))
  if(!list.length)return null
  return {trails:list,pieces:list.flatMap(t=>t.pieces.filter(p=>mine((p.x+p.u)/2,(p.z+p.v)/2,4))),towers:list.filter(t=>t.tower&&mine(t.tower.x,t.tower.z,t.tower.reach)).map(t=>t.tower),bog:list.some(t=>t.bogs.length)}
}
// The deck's heights on a tile: the ends of every piece, by what the ground and the water are there.
export function raise(h,ground,water){
  const top=(x,z,p)=>{let y=-Infinity;for(const e of [-1,0,1]){const X=x-p.dz*p.half*e,Z=z+p.dx*p.half*e,w=water(X,Z);y=Math.max(y,ground(X,Z)+UP,w===null?-Infinity:w+OVER)}return y}
  const cells=new Map(),put=(x,z,p)=>{const k=Math.floor(x/8)*65536+Math.floor(z/8),l=cells.get(k);if(l){if(!l.includes(p))l.push(p)}else cells.set(k,[p])}
  // A tower's deck is level, on the highest ground under it.
  const bases=h.towers.map(w=>{let y=-Infinity;for(let u=-1;u<=1;u+=.5)for(let v=0;v<=1;v+=.25){const [x,z]=w.to(u*w.half,w.back+v*(w.front-w.back)),l=water(x,z);y=Math.max(y,ground(x,z)+UP,l===null?-Infinity:l+OVER)}return {w,y}})
  const list=h.pieces.map(p=>{
    const q={...p,ya:top(p.x,p.z,p),yb:top(p.u,p.v,p)}
    const own=bases.find(b=>b.w.link.includes(p));if(own)q.yb=own.y
    for(let s=-.9;s<p.l+.9;s+=1.5)for(const e of [-1,1])put(p.x+p.dx*s-p.dz*(p.half+LIP)*e,p.z+p.dz*s+p.dx*(p.half+LIP)*e,q)
    return q
  })
  return {cells,list,bases}
}
const some=[]
// The deck or stair under a foot at height y (null: whoever asks for the ground itself), or null off them. up: how high a step one takes.
export function carries(r,x,z,y=null,up=.6){
  let best=null
  const l=r.cells.get(Math.floor(x/8)*65536+Math.floor(z/8))
  if(l)for(const p of l){
    const a=(x-p.x)*p.dx+(z-p.z)*p.dz,b=-(x-p.x)*p.dz+(z-p.z)*p.dx,e=p.half+LIP
    if(a<-p.half*.8||a>p.l+p.half*.8||Math.abs(b)>e)continue
    const h=p.ya+(p.yb-p.ya)*Math.max(0,Math.min(1,a/p.l));if(best===null||h>best)best=h
  }
  for(const {w,y:base} of r.bases){
    if(Math.abs(x-w.x)>w.reach||Math.abs(z-w.z)>w.reach)continue
    for(const h of towerHeights(w,...w.local(x,z),some))if(h===0?best===null||base>best:y!==null&&base+h<=y+up&&base+h>(best??-Infinity))best=base+h
  }
  return best
}

// ---- Walking it. A trail is walked when one has been along all of it: in pieces of LEG metres, in any order; a leap by car or bus counts none.
export const LEG=60,ALONG=7
export const legs=t=>Math.ceil(t.length/LEG)
// been: a string of 0 and 1, one for each piece. Returns it with what x,z adds.
export function walked(t,been,x,z){
  const n=legs(t);let s=(been||'').padEnd(n,'0').slice(0,n)
  for(let i=1;i<t.points.length;i++){
    const a=t.points[i-1],b=t.points[i],m=ALONG
    if(x<Math.min(a[0],b[0])-m||x>Math.max(a[0],b[0])+m||z<Math.min(a[1],b[1])-m||z>Math.max(a[1],b[1])+m)continue
    const l=t.at[i]-t.at[i-1]||1,f=Math.max(0,Math.min(1,((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/(l*l)));if(Math.hypot(x-a[0]-(b[0]-a[0])*f,z-a[1]-(b[1]-a[1])*f)>m)continue
    const k=Math.min(n-1,Math.floor((t.at[i-1]+l*f)/LEG));if(s[k]==='0')s=s.slice(0,k)+'1'+s.slice(k+1)
  }
  return s
}
export const share=(t,been)=>[...(been||'')].filter(c=>c==='1').length/legs(t)
export const whole=(t,been)=>share(t,been)>=1
// What is kept with the player: {trail: {been, done, read: [board numbers]}}.
export function clean(v){
  const out={}
  if(v&&typeof v==='object')for(const t of trails){
    const o=v[t.id];if(!o||typeof o!=='object')continue
    const been=typeof o.been==='string'&&/^[01]*$/.test(o.been)?o.been.padEnd(legs(t),'0').slice(0,legs(t)):'0'.repeat(legs(t))
    out[t.id]={been,done:o.done===true,read:Array.isArray(o.read)?[...new Set(o.read.filter(i=>Number.isInteger(i)&&i>=0&&i<t.boards.length))]:[]}
  }
  return out
}
// An OSM way of the tile that our deck stands for: it is not drawn as a paved bridge.
export function ours(way,h){
  if(!(way.width<4)||!way.line?.length)return false
  if(way.bridge!==true&&!/laudtee/i.test(way.name||''))return false
  return h.trails.some(t=>way.line.every(([x,z])=>{if(t.tower&&Math.hypot(x-t.tower.x,z-t.tower.z)<t.tower.reach+6)return true
    return t.pieces.some(p=>{const a=(x-p.x)*p.dx+(z-p.z)*p.dz;return a>-2&&a<p.l+2&&Math.abs((z-p.z)*p.dx-(x-p.x)*p.dz)<2})}))
}
// The bog's own class of land cover on a tile's grid (landcover-rules.js): its open ground, not the woods in it.
export function bogCover(grid,h,x0,z0,cls,keep){
  if(!h?.bog||!grid)return grid
  let out='';for(let i=0;i<grid.length;i++)out+=keep.includes(+grid[i])||!bogAt(x0+(i%30)*10+5,z0+Math.floor(i/30)*10+5,h.trails)?grid[i]:cls
  return out
}
