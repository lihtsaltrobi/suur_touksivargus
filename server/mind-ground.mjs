// B2012: the ground as the server knows it, for the characters of the missions (minds.mjs, public/mission-foes.js): where a
// body may stand and how it gets round a house. The server has no walls of its own, only the bundled map: the outlines of the
// houses with their courtyards, the ways that lead through or under them, water and the bridges over it. Half-metre cells, a
// tile at a time, made when first asked for and then kept. What only the pages build (fences, stalls, parked cars, posts, a
// hand-made place) it does not know: a mission names such things in `solid` ([x,z,width,depth,turn]),
// and in `bare` where the map still has a house that is no longer there (B2109).
// Until a tile has come its cells are free; a character waits for that (ready()).
import {graph,plan,offset} from '../public/taxi.js'
import {unpack,inOldTown} from '../public/oldtown-rules.js'
const CELL=.5,N=600,BODY=.4 // metres a cell, cells a tile, half a body
const WIN=256,LIMIT=14000   // cells a side of the window a way is looked for in, and how many it may look at
const key=(i,j)=>i+','+j,tile=v=>Math.round(v/300)
export const work={plans:4} // ways that may be looked for in one round of the whole server: refilled by refill()
export const refill=()=>{work.plans=4}

// Fills a ring's inside (even-odd over all its rings, so courtyards stay open) and its outline into cells.
function fill(cells,x0,z0,rings,value){
  let low=Infinity,high=-Infinity
  for(const l of rings)for(const [,z] of l){if(z<low)low=z;if(z>high)high=z}
  const from=Math.max(0,Math.floor((low-z0)/CELL)),to=Math.min(N-1,Math.floor((high-z0)/CELL)),cuts=[]
  for(let r=from;r<=to;r++){
    const z=z0+(r+.5)*CELL;cuts.length=0
    for(const l of rings)for(let k=1;k<l.length;k++){
      const [a,b]=l[k-1],[c,d]=l[k]
      if((b>z)!==(d>z))cuts.push(a+(c-a)*(z-b)/(d-b))
    }
    cuts.sort((a,b)=>a-b)
    for(let k=1;k<cuts.length;k+=2){
      const e=Math.min(N-1,Math.ceil((cuts[k]-x0)/CELL-.5)-1)
      for(let c=Math.max(0,Math.ceil((cuts[k-1]-x0)/CELL-.5));c<=e;c++)cells[r*N+c]=value
    }
  }
}
// Every cell whose middle is within half of a line.
function band(cells,x0,z0,line,half,value){
  for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],[c,d]=line[k],dx=c-a,dz=d-b,l2=dx*dx+dz*dz||1
    const c0=Math.max(0,Math.floor((Math.min(a,c)-half-x0)/CELL)),c1=Math.min(N-1,Math.floor((Math.max(a,c)+half-x0)/CELL))
    const r0=Math.max(0,Math.floor((Math.min(b,d)-half-z0)/CELL)),r1=Math.min(N-1,Math.floor((Math.max(b,d)+half-z0)/CELL))
    for(let r=r0;r<=r1;r++)for(let q=c0;q<=c1;q++){
      const x=x0+(q+.5)*CELL,z=z0+(r+.5)*CELL,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l2))
      if((x-a-dx*f)**2+(z-b-dz*f)**2<=half*half)cells[r*N+q]=value
    }
  }
}
const pairs=flat=>{const l=[];for(let i=0;i<flat.length;i+=2)l.push([flat[i],flat[i+1]]);if(l.length)l.push(l[0]);return l}
const middle=line=>[0,1].map(i=>(Math.min(...line.map(p=>p[i]))+Math.max(...line.map(p=>p[i])))/2)
// The cells of one tile: 1 where nobody stands. blocks and ways also of the tiles round it, whose houses reach over the edge.
export function raster(i,j,{blocks=[],ways=[],sea=[],ponds=[],old=[]}){
  const cells=new Uint8Array(N*N),x0=i*300-150,z0=j*300-150
  for(const [a,b,c,d] of sea)fill(cells,x0,z0,[[[i*300+a,c],[i*300+b,c],[i*300+b,d],[i*300+a,d],[i*300+a,c]]],1)
  for(const p of ponds)fill(cells,x0,z0,p.map(pairs),1)
  for(const w of ways)if(w.bridge&&!w.off)band(cells,x0,z0,w.line,w.width/2,0)
  // The old town's houses come from their own archive there, as on the page (oldtown-rules.js).
  const houses=[...blocks.filter(b=>b.line?.length>3&&b.h>0&&!(old.length&&inOldTown(...middle(b.line)))),...old.flatMap(h=>h.blocks)]
  const mark=new Uint8Array(N*N)
  for(const b of houses){fill(mark,x0,z0,[b.line,...b.holes||[]],1);for(const l of [b.line,...b.holes||[]])band(mark,x0,z0,l,BODY,1)}
  // A street wins over a house, a passage leads through it: open as wide as it is, less a body.
  for(const w of ways)if(!w.off&&!w.bridge)band(mark,x0,z0,w.line,Math.max(.5,w.width/2-BODY),0)
  for(let k=0;k<cells.length;k++)if(mark[k])cells[k]=1
  return cells
}
// source: {blocks(i,j), ways(i,j), old(i,j), water(i,j), roads(i,j)}, all but water promises (server/geo.mjs).
export function groundKeeper(source,{most=40}={}){
  const tiles=new Map(),nets=new Map()
  function ask(i,j){
    const k=key(i,j);let t=tiles.get(k)
    if(t){tiles.delete(k);tiles.set(k,t);return t}
    tiles.set(k,t={cells:null,done:false})
    while(tiles.size>most)tiles.delete(tiles.keys().next().value)
    ;(async()=>{
      const near=[];for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)near.push([u,v])
      const many=async f=>(await Promise.all(near.map(q=>f(...q)))).flat()
      const [blocks,ways,old]=[await many(source.blocks),await many(source.ways),await source.old(i,j)]
      t.cells=raster(i,j,{blocks,ways,old:(old||[]).map(unpack),...source.water(i,j)})
    })().catch(()=>{}).then(()=>{t.done=true}) // nothing known: open ground
    return t
  }
  let at=null,ai=NaN,aj=NaN
  const blocked=(x,z)=>{
    const i=tile(x),j=tile(z)
    if(i!==ai||j!==aj||!at||!tiles.has(key(i,j))){at=ask(i,j);ai=i;aj=j}
    if(!at.cells)return false
    const c=Math.min(N-1,Math.max(0,Math.floor((x-i*300+150)/CELL))),r=Math.min(N-1,Math.max(0,Math.floor((z-j*300+150)/CELL)))
    return at.cells[r*N+c]===1
  }
  // One for each run, with the mission's own solid things.
  return (solid=[],bare=[])=>{
    const boxes=(l,more)=>l.map(([x,z,w,d,a=0])=>({x,z,w:w/2+more,d:d/2+more,c:Math.cos(a),s:Math.sin(a)})),own=boxes(solid,BODY),open=boxes(bare,0)
    const on=(l,x,z)=>{for(let k=0;k<l.length;k++){const b=l[k],dx=x-b.x,dz=z-b.z;if(Math.abs(dx*b.c-dz*b.s)<b.w&&Math.abs(dz*b.c+dx*b.s)<b.d)return true}return false}
    const shut=(x,z)=>{
      return on(own,x,z)||blocked(x,z)&&!on(open,x,z)
    }
    const g={
      free:(x,z)=>!shut(x,z),
      ready:list=>{let ok=true;for(const q of list)if(!ask(tile(q.x),tile(q.z)).done)ok=false;return ok},
      // Whether one can go, or look, straight from a to b.
      clear(ax,az,bx,bz){
        const l=Math.hypot(bx-ax,bz-az),n=Math.ceil(l/.3)
        for(let k=1;k<=n;k++)if(shut(ax+(bx-ax)*k/n,az+(bz-az)*k/n))return false
        return true
      },
      // The nearest free place to one that is not, within r metres; null when there is none.
      open(x,z,r=4){
        if(!shut(x,z))return {x,z}
        for(let d=.5;d<=r;d+=.5)for(let k=0;k<16;k++){const u=x+Math.cos(k*Math.PI/8)*d,v=z+Math.sin(k*Math.PI/8)*d;if(!shut(u,v))return {x:u,z:v}}
        return null
      },
      way:(a,b)=>way(g,a,b),
      // Along the car streets from a to b, in the right-hand lane: [[x,z],…]. null while they are not here or there is no way.
      drive(a,b){
        const net=roads(a);if(!net||work.plans<=0)return null
        work.plans--
        const r=plan(net,a,b)
        return r?.points.length>1?offset(r.points,1.6):null
      }
    }
    return g
  }
  // The streets within REACH of where they were first asked for; asked anew once one is far from its middle.
  function roads(q){
    for(const [k,n] of nets)if(Math.hypot(n.x-q.x,n.z-q.z)<450){if(!n.net)return null;nets.delete(k);nets.set(k,n);return n.net}
    const n={x:q.x,z:q.z,net:null};nets.set(key(Math.round(q.x),Math.round(q.z)),n)
    while(nets.size>10)nets.delete(nets.keys().next().value)
    source.roads(tile(q.x),tile(q.z)).then(list=>{
      const R=900,ways=(list||[]).map(([width,oneway,...flat])=>({width,oneway:false,line:pairs(flat).slice(0,-1)})) // who chases does not mind a one-way sign
        .filter(w=>w.line.some(([x,z])=>Math.abs(x-q.x)<R&&Math.abs(z-q.z)<R))
      n.net=graph(ways)
    }).catch(()=>{nets.delete(key(Math.round(q.x),Math.round(q.z)))})
    return null
  }
}
// ---- A* over the cells of a window round both ends. One search at a time, so its arrays are made once.
const cost=new Float32Array(WIN*WIN),from=new Int32Array(WIN*WIN),seen=new Uint32Array(WIN*WIN),shutAt=new Uint8Array(WIN*WIN)
let turn=0
const heapF=new Float32Array(WIN*WIN*2),heapC=new Int32Array(WIN*WIN*2);let size=0
function push(f,c){
  let i=size++
  while(i){const up=(i-1)>>1;if(heapF[up]<=f)break;heapF[i]=heapF[up];heapC[i]=heapC[up];i=up}
  heapF[i]=f;heapC[i]=c
}
function pop(){
  const top=heapC[0],f=heapF[--size],c=heapC[size];let i=0
  for(;;){let l=i*2+1;if(l>=size)break;if(l+1<size&&heapF[l+1]<heapF[l])l++;if(heapF[l]>=f)break;heapF[i]=heapF[l];heapC[i]=heapC[l];i=l}
  heapF[i]=f;heapC[i]=c;return top
}
const STEP=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]]
// The way from a to b as corners [[x,z],…] with b last, or null: none, further than the window, or no search left this round.
export function way(g,a,b){
  if(g.clear(a.x,a.z,b.x,b.z))return [[b.x,b.z]]
  const half=WIN*CELL/2
  if(Math.abs(a.x-b.x)>half*1.7||Math.abs(a.z-b.z)>half*1.7||work.plans<=0)return null
  work.plans--
  const e=g.open(b.x,b.z),s=g.open(a.x,a.z)
  if(!e||!s)return null
  const x0=Math.floor(((a.x+b.x)/2-half)/CELL)*CELL,z0=Math.floor(((a.z+b.z)/2-half)/CELL)*CELL
  const cell=q=>Math.floor((q.x-x0)/CELL)+Math.floor((q.z-z0)/CELL)*WIN,goal=cell(e),start=cell(s),gx=goal%WIN,gz=Math.floor(goal/WIN)
  const far=(x,z)=>{const u=Math.abs(x-gx),v=Math.abs(z-gz);return Math.max(u,v)+.414*Math.min(u,v)}
  const shut=c=>{if(seen[c]!==turn){seen[c]=turn;cost[c]=Infinity;shutAt[c]=g.free(x0+(c%WIN+.5)*CELL,z0+(Math.floor(c/WIN)+.5)*CELL)?0:1}return shutAt[c]===1}
  turn++;size=0;shut(start);cost[start]=0;from[start]=-1;push(far(start%WIN,Math.floor(start/WIN)),start)
  let found=false
  for(let n=0;size&&n<LIMIT;n++){
    const c=pop();if(c===goal){found=true;break}
    const x=c%WIN,z=Math.floor(c/WIN),own=cost[c]
    for(const [u,v,l] of STEP){
      const nx=x+u,nz=z+v
      if(nx<0||nz<0||nx>=WIN||nz>=WIN)continue
      const q=nx+nz*WIN
      if(q!==goal&&shut(q)||q===goal&&(shut(q),false)||u&&v&&(shut(x+u+z*WIN)||shut(x+nz*WIN)))continue
      if(own+l>=cost[q]-1e-4)continue
      cost[q]=own+l;from[q]=c;push(own+l+far(nx,nz)*1.001,q)
    }
  }
  if(!found)return null
  const cells=[];for(let c=goal;c>=0;c=from[c])cells.push([x0+(c%WIN+.5)*CELL,z0+(Math.floor(c/WIN)+.5)*CELL])
  cells.reverse();cells[cells.length-1]=[e.x,e.z]
  // Straight wherever one can go straight.
  const out=[];let at=[s.x,s.z]
  for(let k=0;k<cells.length-1;){
    let n=cells.length-1
    if(!g.clear(...at,...cells[n])){let lo=k,hi=n;while(hi-lo>1){const m=(lo+hi)>>1;if(g.clear(...at,...cells[m]))lo=m;else hi=m}n=Math.max(k+1,lo)}
    out.push(at=cells[n]);k=n
  }
  return out.length?out:[[e.x,e.z]]
}
// Open ground without a wall, for tests and a server without a map.
export const openGround=()=>()=>({free:()=>true,ready:()=>true,clear:()=>true,open:(x,z)=>({x,z}),way:(a,b)=>[[b.x,b.z]],drive:(a,b)=>[[a.x,a.z],[b.x,b.z]]})
