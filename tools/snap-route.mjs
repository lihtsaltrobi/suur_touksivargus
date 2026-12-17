// B1022: GTFS shapes cut corners and sit a few metres off the streets the game draws, so a bus
// drove through houses. Match each shape onto the game's own drivable streets (the tiles that
// server/geo.mjs serves): candidates near samples of the shape, the likeliest chain of them by
// Viterbi (close to the shape, street distance close to straight distance), joined by shortest
// paths that respect one-way streets and never turn round mid-street. Points are [x,z] metres.
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const key=p=>Math.round(p[0]*2)+','+Math.round(p[1]*2)
// Drivable ways (service roads and wider) as a directed graph with a 40 m grid of its edges.
export function streetGraph(ways){
  const nodes=new Map(),edges=[],grid=new Map(),seen=new Set()
  const node=p=>{const k=key(p);let n=nodes.get(k);if(!n)nodes.set(k,n={p,out:[],id:nodes.size});return n}
  for(const w of ways){
    if(!(w.width>=4)||w.line.length<2)continue
    const k=w.line.map(key).join(' ')
    if(seen.has(k))continue
    seen.add(k)
    for(let i=1;i<w.line.length;i++){
      const a=node(w.line[i-1]),b=node(w.line[i]),len=gap(a.p,b.p)
      if(a===b)continue
      const e={a,b,len,two:!w.oneway,width:w.width}
      edges.push(e);a.out.push([b,len,e]);if(e.two)b.out.push([a,len,e])
      const [x0,x1]=[a.p[0],b.p[0]].sort((u,v)=>u-v),[z0,z1]=[a.p[1],b.p[1]].sort((u,v)=>u-v)
      for(let i=Math.floor(x0/40);i<=Math.floor(x1/40);i++)for(let j=Math.floor(z0/40);j<=Math.floor(z1/40);j++){
        const c=i+','+j;if(!grid.has(c))grid.set(c,[]);grid.get(c).push(e)
      }
    }
  }
  return {nodes,edges,grid}
}
function foot(e,p){
  const dx=e.b.p[0]-e.a.p[0],dz=e.b.p[1]-e.a.p[1]
  const f=Math.max(0,Math.min(1,((p[0]-e.a.p[0])*dx+(p[1]-e.a.p[1])*dz)/(e.len*e.len)))
  const q=[e.a.p[0]+dx*f,e.a.p[1]+dz*f]
  return {f,q,d:gap(p,q)}
}
// Edges within r metres of p, nearest first.
export function near(g,p,r){
  const out=new Set()
  for(let i=Math.floor((p[0]-r)/40);i<=Math.floor((p[0]+r)/40);i++)for(let j=Math.floor((p[1]-r)/40);j<=Math.floor((p[1]+r)/40);j++)for(const e of g.grid.get(i+','+j)||[])out.add(e)
  return [...out].map(e=>({e,...foot(e,p)})).filter(c=>c.d<r).sort((a,b)=>a.d-b.d)
}
// Distance from p to the nearest drivable centreline, Infinity past r.
export const offroad=(g,p,r=30)=>near(g,p,r)[0]?.d??Infinity
// Small binary heap for Dijkstra.
function heap(){
  const h=[]
  return {get size(){return h.length},push(c,v){h.push([c,v]);let i=h.length-1;while(i){const u=i-1>>1;if(h[u][0]<=h[i][0])break;[h[u],h[i]]=[h[i],h[u]];i=u}},
    pop(){const top=h[0],last=h.pop();if(h.length){h[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<h.length&&h[l][0]<h[m][0])m=l;if(r<h.length&&h[r][0]<h[m][0])m=r;if(m===i)break;[h[m],h[i]]=[h[i],h[m]];i=m}}return top}}
}
// A candidate drives along its edge towards `to` (b forward, a backward); f is the share from a.
const ahead=c=>c.fwd?(1-c.f)*c.e.len:c.f*c.e.len
const behind=c=>c.fwd?c.f*c.e.len:(1-c.f)*c.e.len
// Street distances from candidate c to every target in list, within limit; with the node trail.
function reach(c,list,limit){
  const out=list.map(t=>t.e===c.e&&t.fwd===c.fwd&&behind(t)>=behind(c)-.01?{cost:behind(t)-behind(c),via:null}:null)
  const dist=new Map(),from=new Map(),h=heap(),start=c.fwd?c.e.b:c.e.a
  dist.set(start,ahead(c));h.push(ahead(c),start)
  const want=new Map()
  list.forEach((t,i)=>{const n=t.fwd?t.e.a:t.e.b;if(!want.has(n))want.set(n,[]);want.get(n).push(i)})
  let left=want.size
  while(h.size&&left){
    const [d,n]=h.pop()
    if(d>dist.get(n)||d>limit)continue
    if(want.has(n)){left--;for(const i of want.get(n)){const t=list[i],cost=d+behind(t);if(!out[i]||cost<out[i].cost)out[i]={cost,via:n}}}
    // No turning round at the end of its own edge.
    for(const [m,len,e] of n.out){if(n===start&&e===c.e)continue;const v=d+len;if(v<(dist.get(m)??Infinity)){dist.set(m,v);from.set(m,n);h.push(v,m)}}
  }
  return out.map(o=>o&&{...o,trail:()=>{const t=[];let n=o.via;while(n&&n!==start){t.unshift(n.p);n=from.get(n)}if(o.via)t.unshift(start.p);return t}})
}
// The shape matched onto the streets, or null where it leaves them for good (falls back to GTFS).
export function match(g,line,{step=25,radius=30,sigma=7,beta=12}={}){
  const samples=[],dirs=[]
  let run=0
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],len=gap(a,b)
    for(;run<=len;run+=step){const f=len?run/len:0;samples.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]);dirs.push(len?[(b[0]-a[0])/len,(b[1]-a[1])/len]:[0,0])}
    run-=len
  }
  samples.push(line.at(-1));dirs.push(dirs.at(-1)||[0,0])
  // Up to six candidates each, both ways on a two-way street unless that faces against the shape.
  const cands=samples.map((p,i)=>{
    const out=[]
    for(const c of near(g,p,radius).slice(0,6)){
      const ex=(c.e.b.p[0]-c.e.a.p[0])/c.e.len,ez=(c.e.b.p[1]-c.e.a.p[1])/c.e.len,dot=ex*dirs[i][0]+ez*dirs[i][1]
      if(dot>-.3)out.push({...c,fwd:true})
      if(c.e.two&&dot<.3)out.push({...c,fwd:false})
    }
    return out
  })
  // Viterbi, restarting where no candidate chain gets through.
  const pieces=[]
  let prev=null,chain=[]
  const close=()=>{if(chain.length>1)pieces.push(chain);chain=[];prev=null}
  for(let i=0;i<samples.length;i++){
    const cs=cands[i]
    if(!cs.length){close();continue}
    const emit=c=>(c.d/sigma)**2/2
    if(!prev){prev={i,score:cs.map(emit),back:cs.map(()=>null),links:null};chain=[prev];continue}
    const ps=cands[prev.i],straight=gap(samples[prev.i],samples[i]),limit=straight*2.5+60
    const score=cs.map(()=>Infinity),back=cs.map(()=>null),links=cs.map(()=>null)
    ps.forEach((p,a)=>{
      if(prev.score[a]===Infinity)return
      reach(p,cs,limit).forEach((r,b)=>{
        if(!r)return
        const s=prev.score[a]+Math.abs(r.cost-straight)/beta+emit(cs[b])
        if(s<score[b]){score[b]=s;back[b]=a;links[b]=r}
      })
    })
    if(score.every(s=>s===Infinity)){close();i--;continue}
    prev={i,score,back,links};chain.push(prev)
  }
  close()
  // Walk back the best chain of each piece into a polyline on the streets.
  return pieces.map(chain=>{
    let k=chain.at(-1).score.indexOf(Math.min(...chain.at(-1).score))
    const parts=[]
    for(let n=chain.length-1;n>=0;n--){
      const s=chain[n],c=cands[s.i][k]
      parts.unshift({c,link:s.links?.[k]})
      k=s.back[k]
    }
    const out=[parts[0].c.q]
    for(const {c,link} of parts.slice(1)){if(link)out.push(...link.trail());out.push(c.q)}
    return {from:chain[0].i,to:chain.at(-1).i,line:out.filter((p,i)=>!i||gap(p,out[i-1])>.05)}
  }).map(m=>({...m,fromAt:m.from*step,toAt:m.to*step}))
}
// The whole shape on the streets: matched pieces, with the shape itself across any gap between them.
export function snap(g,line,opts){
  const pieces=match(g,line,opts)
  if(!pieces.length)return line
  const at=d=>{let run=0;for(let i=1;i<line.length;i++){const len=gap(line[i-1],line[i]);if(run+len>=d){const f=len?(d-run)/len:0;return [line[i-1][0]+(line[i][0]-line[i-1][0])*f,line[i-1][1]+(line[i][1]-line[i-1][1])*f]}run+=len}return line.at(-1)}
  const between=(a,b)=>{const out=[];let run=0;for(let i=0;i<line.length;i++){if(i)run+=gap(line[i-1],line[i]);if(run>a&&run<b)out.push(line[i])}return out}
  const out=[]
  let done=0
  for(const p of pieces){
    if(p.fromAt>done+1){out.push(at(done),...between(done,p.fromAt))}
    out.push(...p.line);done=p.toAt
  }
  const total=line.reduce((s,p,i)=>i?s+gap(line[i-1],p):0,0)
  if(total>done+1)out.push(...between(done,total),line.at(-1))
  return out
}
