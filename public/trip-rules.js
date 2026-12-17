// B904: routes along Estonia's main roads to a destination picked on the map.
// Pure geometry and search, tested in trip.test.mjs. Metres, world +z points south.

import {plan} from './taxi.js'

// Trunk, primary, secondary, tertiary, ferry: how much longer a metre feels.
export const weights=[1,1.05,1.12,1.3,3]
// Nobody in the game keeps to one-way streets. The way may run against one for a bit when
// the legal way round is much longer, but hardly ever on a trunk road.
const against=e=>e.one?e.c?1.6:6:1
const cell=2000
export const unpack=flat=>{const line=[];let x=0,z=0;for(let i=0;i<flat.length;i+=2)line.push([x+=flat[i],z+=flat[i+1]]);return line}

// data comes from /country, see tools/pack-country.mjs.
export function network(data){
  const links=[],grid=new Map(),edges=data.roads.map(([c,one,a,b,...flat])=>{
    const line=unpack(flat);let len=0
    for(let i=1;i<line.length;i++)len+=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1])
    return {c,one:!!one,a,b,line,len}
  })
  for(const e of edges){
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
export function roadRoute(net,from,to){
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
    const w=weights[q.e.c],own=q.d*2
    const ahead=after(q),back=before(q).reverse()
    push(q.e.b,own+size(ahead)*w,{line:ahead,c:q.e.c});push(q.e.a,own+size(back)*w*against(q.e),{line:back,c:q.e.c})
    for(const g of goals)if(g.e===q.e){
      // Both on one road: straight along it, when its direction allows.
      const forward=g.k>q.k||g.k===q.k&&Math.hypot(g.x-q.e.line[q.k-1][0],g.z-q.e.line[q.k-1][1])>=Math.hypot(q.x-q.e.line[q.k-1][0],q.z-q.e.line[q.k-1][1])
      const [s,t]=forward?[q,g]:[g,q],line=[[s.x,s.z],...q.e.line.slice(s.k,t.k),[t.x,t.z]];if(!forward)line.reverse()
      const d=own+size(line)*w*(forward?1:against(q.e))+g.d*2;if(d<best){best=d;last={line,c:q.e.c}}
    }
  }
  // Goals by the junction that leads to them.
  const ends=new Map(),end=(n,q,line,more=1)=>ends.set(n,[...(ends.get(n)||[]),{cost:size(line)*weights[q.e.c]*more+q.d*2,line,c:q.e.c}])
  for(const g of goals){end(g.e.a,g,before(g));end(g.e.b,g,after(g).reverse(),against(g.e))}
  while(heap.length){
    const [f,d,n]=pop()
    if(f>=best)break
    if(d>dist[n])continue
    for(const o of ends.get(n)||[])if(d+o.cost<best){best=d+o.cost;last={line:o.line,c:o.c,from:n}}
    for(const {e,to:next,ahead,more=1} of net.links[n]||[])push(next,d+e.len*weights[e.c]*more,{e,ahead,from:n})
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
export function wayTo({streets,net,loaded},at,goal){
  if(loaded([goal.x,goal.z])){
    const r=plan(streets,at,goal)
    if(r&&r.points.length>1&&gap(r.end,goal)<150&&r.length<gap(at,goal)*2+500)return {points:r.points,metres:r.length,ferry:false}
  }
  if(!net)return {wait:true}
  const r=roadRoute(net,at,goal)
  if(!r||r.points.length<2)return null
  let n=0,points=r.points
  while(n<points.length&&loaded(points[n]))n++
  // Over the loaded streets up to where the long way leaves them.
  if(n>1){
    const join={x:points[n-1][0],z:points[n-1][1]},near=plan(streets,at,join)
    if(near&&near.points.length>1&&gap(near.end,join)<30&&near.length<gap(at,join)*1.8+400)points=[...near.points,...points.slice(n)]
  }
  return {points,metres:size(points),ferry:r.ferry}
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
export const distanceText=d=>d<995?Math.round(d/10)*10+' m':(d/1000).toFixed(d<19950?1:0).replace('.',',')+' km'

// Search in place names: the start of a name first, then any word, then anywhere.
// Of equal matches the shorter name comes first, so a town stands before its station.
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
export function find(list,text,limit=8){
  const q=plain(text.trim());if(!q)return []
  return list.map((o,i)=>{const n=plain(o.name);return {o,i,rank:n===q?0:n.startsWith(q)?1:n.includes(' '+q)?2:n.includes(q)?3:9}})
    .filter(r=>r.rank<9).sort((a,b)=>a.rank-b.rank||a.o.name.length-b.o.name.length||a.i-b.i).slice(0,limit).map(r=>r.o)
}
// Minimap scales in pixels a metre, from close to far.
export const steps=[2.55,1.4,.75,.4,.2]
export const stepped=(i,d)=>Math.max(0,Math.min(steps.length-1,i+d))
