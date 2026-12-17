// B937: some OSM bus relations miss a few ways or list one out of order, so the line falls into pieces.
// Join them again over streets that any bus line in the same data uses. Points are [x,z] in metres.
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export const measure=line=>line.reduce((s,p,i)=>i?s+gap(line[i-1],p):0,0)
const key=p=>Math.round(p[0]*5)+','+Math.round(p[1]*5)
// Streets as a graph: each vertex knows its neighbours with the distance.
export function graph(ways){
  const nodes=new Map()
  const node=p=>{const k=key(p);let n=nodes.get(k);if(!n)nodes.set(k,n={p,next:[]});return n}
  for(const w of ways)for(let i=1;i<w.length;i++){
    const a=node(w[i-1]),b=node(w[i]),d=gap(w[i-1],w[i])
    if(a!==b){a.next.push([b,d]);b.next.push([a,d])}
  }
  return nodes
}
// The shortest way from a to b no longer than limit, or null.
export function path(nodes,a,b,limit){
  const start=nodes.get(key(a)),goal=nodes.get(key(b))
  if(!start||!goal)return null
  const best=new Map([[start,0]]),from=new Map(),open=new Set([start])
  while(open.size){
    let n,low=Infinity
    for(const o of open){const f=best.get(o)+gap(o.p,goal.p);if(f<low){low=f;n=o}}
    if(low>limit)return null
    if(n===goal){const out=[n.p];while(n=from.get(n))out.unshift(n.p);return out}
    open.delete(n)
    for(const [o,d] of n.next){const c=best.get(n)+d;if(c<(best.get(o)??Infinity)){best.set(o,c);from.set(o,n);open.add(o)}}
  }
  return null
}
export function heal(pieces,nodes){
  // A short piece far off the line's way is a street listed out of order. The graph still knows it.
  const kept=pieces.filter((f,i)=>{
    const p=pieces[i-1]?.at(-1),n=pieces[i+1]?.[0],len=measure(f)
    if(pieces.length<2||len>900)return true
    if(!p)return gap(f.at(-1),n)<150
    if(!n)return gap(p,f[0])<150
    return gap(p,f[0])+gap(f.at(-1),n)<gap(p,n)+2*len+300
  })
  const out=[]
  for(const piece of kept.length?kept:pieces){
    const last=out.at(-1),d=last&&gap(last.at(-1),piece[0])
    const way=last&&d<1700&&path(nodes,last.at(-1),piece[0],d*1.8+60)
    if(way)last.push(...way.slice(1),...piece.slice(1));else out.push([...piece])
  }
  // A stump left over beside the real line would only make a bus appear and vanish.
  const long=out.filter(p=>measure(p)>900)
  return long.length?long:out
}
