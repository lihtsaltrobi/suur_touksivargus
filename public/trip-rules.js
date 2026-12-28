// B904: routes along Estonia's main roads to a destination picked on the map.
// Pure geometry and search, tested in trip.test.mjs. Metres, world +z points south.

import {planning} from './taxi.js'
import {late,finish} from './build-steps.js'
import {distanceText,farText} from './distance-rules.js'

// Trunk, primary, secondary, tertiary, ferry: how much longer a metre feels.
export const weights=[1,1.05,1.12,1.3,3]
// B1016: the way keeps to one-way streets. It runs against one only where no other road leads there.
// On foot every street goes both ways and the shortest way is the best one.
const against=e=>e.one?50:1
const cell=2000
export const unpack=flat=>{const line=[];let x=0,z=0;for(let i=0;i<flat.length;i+=2)line.push([x+=flat[i],z+=flat[i+1]]);return line}

// data comes from /country, see tools/pack-country.mjs.
export const network=data=>finish(networking(data))
// B1982: in steps (build-steps.js): the whole country's roads took 75 ms in one frame.
export function* networking(data){
  const links=[],grid=new Map(),edges=[]
  for(const [c,one,a,b,...flat] of data.roads){
    const line=unpack(flat);let len=0
    for(let i=1;i<line.length;i++)len+=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1])
    edges.push({c,one:!!one,a,b,line,len})
    if(late())yield
  }
  for(const e of edges){
    if(late())yield
    (links[e.a]||=[]).push({e,to:e.b,ahead:true});(links[e.b]||=[]).push({e,to:e.a,ahead:false,more:against(e)})
    if(e.c===4)continue
    for(let i=1;i<e.line.length;i++){
      const [x,z]=e.line[i-1],[u,v]=e.line[i]
      for(let m=Math.floor(Math.min(x,u)/cell);m<=Math.floor(Math.max(x,u)/cell);m++)for(let n=Math.floor(Math.min(z,v)/cell);n<=Math.floor(Math.max(z,v)/cell);n++){
        const k=m+','+n;if(!grid.has(k))grid.set(k,[]);grid.get(k).push([e,i])
      }
    }
  }
  const place=[];for(const e of edges){place[e.a]=e.line[0];place[e.b]=e.line.at(-1)}
  return {edges,links,grid,place}
}
// Road points near a position: the closest one on every road that is at most 60 m
// further away than the nearest, so both carriageways of a big road are offered.
export function access(net,x,z){
  const best=new Map();let range=Infinity
  for(let ring=0;ring<60;ring++){
    const m=Math.floor(x/cell),n=Math.floor(z/cell)
    for(let i=-ring;i<=ring;i++)for(let j=-ring;j<=ring;j++){
      if(Math.max(Math.abs(i),Math.abs(j))!==ring)continue
      for(const [e,k] of net.grid.get((m+i)+','+(n+j))||[]){
        const [a,b]=e.line[k-1],[u,v]=e.line[k],dx=u-a,dz=v-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
        const X=a+f*dx,Z=b+f*dz,d=Math.hypot(x-X,z-Z)
        if(d<(best.get(e)?.d??Infinity))best.set(e,{e,k,x:X,z:Z,d});range=Math.min(range,d)
      }
    }
    if(range<ring*cell)break
  }
  return [...best.values()].filter(q=>q.d<=range+60)
}
const size=line=>{let s=0;for(let i=1;i<line.length;i++)s+=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);return s}
// The part of a road from its start to an access point, and from there to its end.
const before=q=>[...q.e.line.slice(0,q.k),[q.x,q.z]],after=q=>[[q.x,q.z],...q.e.line.slice(q.k)]

// The quickest way by road. Returns {points, metres, ferry} or null. The first and last
// straight bits, from the position to the road, are not in points.
export const roadRoute=(...a)=>finish(roading(...a))
function* roading(net,from,to,foot=false){
  const weigh=c=>foot&&c<4?1:weights[c],wrong=e=>foot?1:against(e)
  const starts=access(net,from.x,from.z),goals=access(net,to.x,to.z)
  if(!starts.length||!goals.length)return null
  const dist=[],prev=[],heap=[]
  let best=Infinity,last=null
  const guess=n=>Math.hypot(net.place[n][0]-to.x,net.place[n][1]-to.z)
  const push=(n,d,how)=>{
    if(d>=(dist[n]??Infinity))return
    dist[n]=d;prev[n]=how;heap.push([d+guess(n),d,n])
    for(let i=heap.length-1;i>0;){const up=(i-1)>>1;if(heap[up][0]<=heap[i][0])break;[heap[up],heap[i]]=[heap[i],heap[up]];i=up}
  }
  const pop=()=>{
    const top=heap[0],end=heap.pop()
    if(heap.length){heap[0]=end;for(let i=0;;){const l=i*2+1,r=l+1;let m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}
    return top
  }
  for(const q of starts){
    const w=weigh(q.e.c),own=q.d*2
    const ahead=after(q),back=before(q).reverse()
    push(q.e.b,own+size(ahead)*w,{line:ahead,c:q.e.c});push(q.e.a,own+size(back)*w*wrong(q.e),{line:back,c:q.e.c})
    for(const g of goals)if(g.e===q.e){
      // Both on one road: straight along it, when its direction allows.
      const forward=g.k>q.k||g.k===q.k&&Math.hypot(g.x-q.e.line[q.k-1][0],g.z-q.e.line[q.k-1][1])>=Math.hypot(q.x-q.e.line[q.k-1][0],q.z-q.e.line[q.k-1][1])
      const [s,t]=forward?[q,g]:[g,q],line=[[s.x,s.z],...q.e.line.slice(s.k,t.k),[t.x,t.z]];if(!forward)line.reverse()
      const d=own+size(line)*w*(forward?1:wrong(q.e))+g.d*2;if(d<best){best=d;last={line,c:q.e.c}}
    }
  }
  // Goals by the junction that leads to them.
  const ends=new Map(),end=(n,q,line,more=1)=>ends.set(n,[...(ends.get(n)||[]),{cost:size(line)*weigh(q.e.c)*more+q.d*2,line,c:q.e.c}])
  for(const g of goals){end(g.e.a,g,before(g));end(g.e.b,g,after(g).reverse(),wrong(g.e))}
  for(let i=1;heap.length;i++){
    if(i%64===0&&late())yield
    const [f,d,n]=pop()
    if(f>=best)break
    if(d>dist[n])continue
    for(const o of ends.get(n)||[])if(d+o.cost<best){best=d+o.cost;last={line:o.line,c:o.c,from:n}}
    for(const {e,to:next,ahead,more=1} of net.links[n]||[])push(next,d+e.len*weigh(e.c)*(foot?1:more),{e,ahead,from:n})
  }
  if(!last)return null
  const parts=[];let ferry=false
  for(let how=last;how;how=how.from===undefined?null:prev[how.from]){
    parts.unshift(how.line||(how.ahead?how.e.line:[...how.e.line].reverse()))
    if((how.c??how.e.c)===4)ferry=true
  }
  const points=parts.flat().filter((q,i,all)=>!i||Math.hypot(q[0]-all[i-1][0],q[1]-all[i-1][1])>.5)
  return {points,metres:size(points),ferry}
}

// B948: the one way to a goal, for the blue map line and the ordered taxi alike. Streets in
// the loaded tiles are exact; the country's roads (net, null until loaded) lead on from there.
// loaded([x,z]) says whether that street tile is in. Returns {points,metres,ferry} or
// {wait} while the country is still needed, or null when no road leads there.
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// On foot the streets come with their footpaths and without directions (walks() below); roads, the same
// without the footpaths, help where a path leads nowhere.
export const wayTo=(...a)=>finish(waying(...a))
// B1982: in steps, as taxi.js planning().
export function* waying({streets,net,loaded,foot=false,roads=null},at,goal){
  const over=function*(from,to,reach,slack){
    for(const g of roads?[streets,roads]:[streets]){
      const r=yield* planning(g,from,to)
      if(r&&r.points.length>1&&gap(r.end,to)<reach&&r.length<gap(from,to)*2.5+slack)return r
    }
  }
  if(loaded([goal.x,goal.z])){
    const r=yield* over(at,goal,150,1000)
    if(r)return {points:r.points,metres:r.length,ferry:false}
  }
  if(!net)return {wait:true}
  yield
  const r=yield* roading(net,at,goal,foot)
  if(!r||r.points.length<2)return null
  let n=0,points=r.points
  while(n<points.length&&loaded(points[n]))n++
  // Over the loaded streets up to where the long way leaves them.
  if(n>1){
    const join={x:points[n-1][0],z:points[n-1][1]},near=yield* over(at,join,30,800)
    if(near)points=[...near.points,...points.slice(n)]
  }
  return {points,metres:size(points),ferry:r.ferry}
}

// The streets as someone on foot sees them.
export const walks=ways=>ways.map(w=>w.oneway?{...w,oneway:false}:w)
// The part of a street graph that hangs together: a courtyard path that joins nothing is no place to
// start or end a walk.
export const joined=g=>finish(joining(g))
// B1982: in steps, as taxi.js graphing().
export function* joining(g){
  const part=new Map(),size=[]
  for(const n of g.nodes.values())if(!part.has(n)){
    const id=size.push(0)-1,todo=[n];part.set(n,id)
    while(todo.length){
      if(late())yield
      for(let l=todo.pop().first;l;l=l.next)if(!part.has(l.to)){part.set(l.to,id);todo.push(l.to)}
    }
  }
  yield
  for(const s of g.segments)size[part.get(s.a)]+=s.len
  yield
  let main=0
  for(let i=1;i<size.length;i++)if(size[i]>size[main])main=i
  return {nodes:g.nodes,segments:g.segments.filter(s=>part.get(s.a)===main)}
}

// Follows a route: where along its points a position is, and what is left of it.
// Looks ahead from the last known place first, so a road that crosses itself does not skip.
export function follow(points){
  const left=new Array(points.length).fill(0)
  for(let i=points.length-2;i>=0;i--)left[i]=left[i+1]+Math.hypot(points[i+1][0]-points[i][0],points[i+1][1]-points[i][1])
  let now={i:0,x:points[0][0],z:points[0][1],off:0,left:left[0]}
  const look=(p,a,b)=>{
    let best=null
    for(let i=a;i<b&&i<points.length-1;i++){
      const [x,z]=points[i],dx=points[i+1][0]-x,dz=points[i+1][1]-z,q=dx*dx+dz*dz||1,f=Math.max(0,Math.min(1,((p.x-x)*dx+(p.z-z)*dz)/q))
      const off=Math.hypot(p.x-x-f*dx,p.z-z-f*dz)
      if(!best||off<best.off-1)best={i,x:x+f*dx,z:z+f*dz,off,left:left[i+1]+(1-f)*Math.sqrt(q)}
    }
    return best
  }
  return {points,get now(){return now},at(p){
    let best=look(p,Math.max(0,now.i-2),now.i+40)
    if(!best||best.off>80){const far=look(p,0,points.length);if(far&&(!best||far.off<best.off-30))best=far}
    return now=best||now
  }}
}

// Search in place names: the start of a name first, then any word, then anywhere.
// Of equal matches the shorter name comes first, so a town stands before its station.
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
export function find(list,text,limit=8){
  const q=plain(text.trim());if(!q)return []
  return list.map((o,i)=>{const n=plain(o.name);return {o,i,rank:n===q?0:n.startsWith(q)?1:n.includes(' '+q)?2:n.includes(q)?3:9}})
    .filter(r=>r.rank<9).sort((a,b)=>a.rank-b.rank||a.o.name.length-b.o.name.length||a.i-b.i).slice(0,limit).map(r=>r.o)
}
// B1506: the destination line on the big map and the HUD. First the straight line from the player now, as in the
// map's lists (distance-rules.js); it used to be the way along the streets, so a shop listed at 110 m showed
// 230 m once chosen. The way's length (way metres, or null without one) follows, named, when it reads differently.
export function goalText(name,from,goal,way,ferry){
  const near=farText(from,goal),along=way==null?near:distanceText(way)
  return name+' · '+near+(along!==near?' · teed mööda '+along:'')+(ferry?' · praamiga':'')
}
// Minimap scales in pixels a metre, from close to far. B1882: the speed opens the map from the chosen step, so there are
// two closer ones too (steps -1 and -2) for who wants to see less of it at speed.
export const steps=[2.55,1.4,.75,.4,.2],closer=[3.6,5.1]
export const stepped=(i,d)=>Math.max(-closer.length,Math.min(steps.length-1,i+d))
export const stepScale=i=>i<0?closer[-i-1]:steps[i]
