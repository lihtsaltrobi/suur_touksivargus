// B1441: where the traffic drives. Every car has a round it can drive without ever turning right back: the streets
// of a tile (traffic.js network) become a graph of "driving along this piece this way", in which a U-turn does not
// exist, and the pieces from which a car can come back to the same place the same way are found once for the tile.
// Where no round is possible (a main road through the fields, a cul-de-sac) a car drives from one end of the mapped
// road to the other and starts over out of sight. Pure and the same for every player.
import {seen} from './cycle-ways-rules.js'
import {parkSeen} from './half-parking-rules.js'
import {choose} from './busy-rules.js'
import {late,finish} from './build-steps.js'
const key=([x,z])=>x+','+z
const gap=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const dirOf=(a,b)=>{const l=gap(a,b)||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l]}
// A street as one row, for the way from the server: width, one-way, lanes, turn lanes (B1418) or 0, cycle lanes (B1447) or 0, then its points in
// steps of 0.1 m.
export function pack({line,width,oneway,lanes,turns,cycle}){
  const row=[width,oneway?1:0,lanes||0,turns||0,cycle||0];let u=0,v=0
  for(const p of line){const x=Math.round(p[0]*10),z=Math.round(p[1]*10);if(row.length>5&&x===u&&z===v)continue;row.push(x-u,z-v);u=x;v=z}
  return row
}
export function unpack([width,oneway,lanes,turns,cycle,...steps]){
  const line=[];let u=0,v=0
  for(let i=0;i<steps.length;i+=2)line.push([(u+=steps[i])/10,(v+=steps[i+1])/10])
  return {line,width,oneway:!!oneway,lanes,...turns&&{turns},...cycle&&{cycle}}
}
// Turn rules: at a junction a car may not turn back sharper than about 125°, neither from the piece it came on nor from
// the way it was heading up to 30 m back (`refs`). That stops a turn from one carriageway of a split into the other,
// back into its own turn lane, and a U-turn made of two left turns over a short link inside a junction. Where a street
// only bends (it goes on as one piece) it may bend as it likes.
// din: the way it comes, exits: [{near,far}] with the direction each leaves in at once and 20 m on.
const BACK=30,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]
export const onward=(din,exits,refs=[],bend=false)=>exits.filter(e=>follows(din,e,refs[0],refs[1],bend))
const returns=(r,e)=>!!r&&(dot(r,e.near)<=-.7||dot(r,e.far)<=-.7)
const follows=(din,e,ref,older,bend)=>bend?dot(din,e.near)>-.8:dot(din,e.near)>-.58&&!returns(ref,e)&&!returns(older,e)
// B1418: of the exits those the turn restrictions at the node allow (traffic.js restrictions()). A rule binds a car whose
// heading in is within about 40° of the rule's; it never strands a car with no exit at all.
export function obey(rules,din,exits){
  for(const r of rules||[]){
    if(dot(din,r.in)<.77)continue
    const left=exits.filter(e=>dot(e.far,r.out)>.77===r.only)
    if(left.length)exits=left
  }
  return exits
}
// The reference headings [ref, metres since, older] after driving len metres in direction d: the one at the start of
// this stretch of BACK metres and of the stretch before, so a turn back is caught even where a new stretch starts
// in the middle of it.
export const heading=([ref,run,older],d,len)=>!ref||run+len>BACK?[d,len,ref]:[ref,run+len,older]

const surveys=new WeakMap()
const angle=d=>d?Math.round(Math.atan2(d[0],d[1])*4/Math.PI)+5:0
// Every way to drive every street at least fit metres wide: states (a piece of street, the direction, where the car was
// heading before) with those that may follow. home marks the ones on a round; far and behind are how many metres of
// road lie ahead and behind. Yields now and then, so that a tile build can spread it over frames.
export function* surveying(nodes,fit){
  let mine=surveys.get(nodes)
  if(!mine)surveys.set(nodes,mine=new Map())
  if(mine.has(fit))return mine.get(fit)
  const ok=typeof fit==='number'?e=>e.width>=fit&&!e.port:fit,number=new Map(),list=[],ids=new Map(),edges=new Map(),byEdge=new Map()
  let work=0
  for(const k of nodes.keys())number.set(k,number.size)
  const rules=[...nodes.keys()].map(k=>nodes.bans?.get(k))
  // The ends of each piece as node numbers, and for each node the pieces that leave it with their directions.
  const all=[...nodes.values()],ends=new Map(),exits=all.map(()=>[])
  for(let n=0;n<all.length;n++)for(const e of all[n]){
    if(!ends.has(e))ends.set(e,[number.get(e.ka),number.get(e.kb)])
    if(++work%1500===0)yield
  }
  yield
  const ahead=(n,e)=>{ // where e leads 20 m on, through nodes that only join two pieces of a street
    let [a,b]=ends.get(e),at=a===n?b:a,run=e.len,edge=e
    while(run<20){
      const here=all[at].filter(x=>x.width>=4)
      if(here.length!==2)break
      const next=here.find(x=>x!==edge);if(!next)break
      [a,b]=ends.get(next);at=a===at?b:a;run+=next.len;edge=next
    }
    const [p,q]=ends.get(edge);return p===at?edge.a:edge.b
  }
  for(let n=0;n<all.length;n++)for(const e of all[n])if(ok(e)){
    const [a,b]=ends.get(e),back=a!==n
    if(e.oneway&&back)continue
    const p=back?e.b:e.a,q=back?e.a:e.b
    if(!edges.has(e))edges.set(e,edges.size)
    const near=dirOf(p,q)
    exits[n].push({e,id:edges.get(e)*2+(back?1:0),p,q,to:back?a:b,near,turn:angle(near),far:dirOf(p,ahead(n,e))})
    if(++work%250===0)yield
  }
  // B1672: a state keeps the angles of its two reference headings (a, b), so they are not worked out again.
  const add=(x,ref,u=0,v=0)=>{
    const h=heading(ref,x.near,x.e.len),fresh=h[0]===x.near&&h[1]===x.e.len,a=fresh?x.turn:u,b=fresh?u:v,id=(x.id*10+a)*10+b
    let i=ids.get(id)
    if(i===undefined){
      i=list.length;ids.set(id,i);list.push({i,e:x.e,p:x.p,q:x.q,to:x.to,din:x.near,h,a,b,next:[],prev:[],comp:-1,home:false,far:x.e.len,behind:x.e.len})
      if(!byEdge.has(x.id))byEdge.set(x.id,[]);byEdge.get(x.id).push(i)
    }
    return i
  }
  for(const here of exits)for(const x of here){add(x,[null,0,null]);if(++work%600===0)yield}
  for(let i=0;i<list.length;i++){
    const s=list[i]
    const bend=all[s.to].length===2,[ref,,older]=s.h
    let open=exits[s.to]
    if(rules[s.to])open=obey(rules[s.to],s.din,open.filter(x=>x.e!==s.e))
    for(const x of open)if(x.e!==s.e&&follows(s.din,x,ref,older,bend)){const j=add(x,s.h,s.a,s.b);s.next.push(j);list[j].prev.push(i)}
    if(i%250===249)yield
  }
  // Tarjan's strongly connected components without recursion. They come out last ones first, so far is known for all
  // that follow.
  // B1672: in typed arrays; open and at are the search's own stack, a state and which of its next comes now.
  const N=list.length,low=new Int32Array(N),num=new Int32Array(N).fill(-1),on=new Uint8Array(N),open=new Int32Array(N),at=new Int32Array(N),stack=[],comps=[]
  let count=0
  for(let root=0;root<list.length;root++){
    if(num[root]>=0)continue
    let depth=0
    open[0]=root;at[0]=0
    while(depth>=0){
      if(++work%2000===0)yield
      const v=open[depth],next=list[v].next
      if(!at[depth]){num[v]=low[v]=count++;stack.push(v);on[v]=1}
      if(at[depth]<next.length){
        const w=next[at[depth]++]
        if(num[w]<0){open[++depth]=w;at[depth]=0}else if(on[w])low[v]=Math.min(low[v],num[w])
        continue
      }
      if(--depth>=0){const u=open[depth];low[u]=Math.min(low[u],low[v])}
      if(low[v]!==num[v])continue
      const comp=[];let x
      do{x=stack.pop();on[x]=0;list[x].comp=comps.length;comp.push(x)}while(x!==v)
      comps.push(comp)
      // A round of its own: more road than a roundabout.
      if(comp.length>1){const road=new Set(comp.map(k=>list[k].e));let sum=0;for(const e of road)sum+=e.len;if(sum>200)for(const k of comp)list[k].home=true}
      for(const k of comp){let best=0;for(const j of list[k].next)if(list[j].comp!==list[k].comp)best=Math.max(best,list[j].far);list[k].far=list[k].e.len+best}
    }
  }
  yield
  for(let c=comps.length-1;c>=0;c--)for(const k of comps[c]){let best=0;for(const j of list[k].prev)if(list[j].comp!==c)best=Math.max(best,list[j].behind);list[k].behind=list[k].e.len+best}
  const out={list,
    // The states of driving edge e from its end `from`.
    along:(e,from)=>(byEdge.get(edges.get(e)*2+(key(e.a)===key(from)?0:1))||[]).map(i=>list[i])}
  mine.set(fit,out);return out
}
export function survey(nodes,fit){
  const work=surveying(nodes,fit);let step
  do step=work.next();while(!step.done)
  return step.value
}
const leg=({e,p,q})=>({from:p,to:q,width:e.width,len:e.len,oneway:e.oneway,lanes:e.lanes,cycle:seen(e,p),park:parkSeen(e,p)}) // B1618
// The cheapest way from state `from` on to one for which done() holds. cost(state) in metres. The state it starts from
// counts as reached only when the car has come round to it.
// B1672: one set of buffers for every search (each car of a tile makes a few): `seenBy` tells which search last wrote
// a state's cost, so nothing is filled anew; the heap is a pair of arrays, the cost and the state.
let best=new Float64Array(0),back=new Int32Array(0),seenBy=new Int32Array(0),search=0
const costs=[],states=[]
// B1982: a search stops now and then when its time is up. Should another one be asked for meanwhile, that one has taken the
// buffers over (search tells), and this one begins again: its answer does not depend on when it was found.
function* way(...a){for(;;){const trip=yield* wayOnce(...a);if(trip!==undefined)return trip}}
function* wayOnce(list,from,done,cost,limit=Infinity,inside){
  if(best.length<list.length){best=new Float64Array(list.length*2);back=new Int32Array(list.length*2);seenBy=new Int32Array(list.length*2);search=0}
  const mine=++search,its=best
  let popped=0
  let size=0
  const push=(c,i)=>{
    let k=size++
    while(k){const u=k-1>>1;if(costs[u]<=c)break;costs[k]=costs[u];states[k]=states[u];k=u}
    costs[k]=c;states[k]=i
  }
  // Takes the top off: the last one sinks from there.
  const drop=()=>{
    const c=costs[--size],i=states[size]
    let k=0
    for(;;){
      const l=2*k+1,r=l+1
      let m=k,least=c
      if(l<size&&costs[l]<least){m=l;least=costs[l]}
      if(r<size&&costs[r]<least)m=r
      if(m===k)break
      costs[k]=costs[m];states[k]=states[m];k=m
    }
    costs[k]=c;states[k]=i
  }
  const go=(c,i)=>{
    for(const j of list[i].next){
      const to=list[j]
      if(inside&&!inside(to))continue
      const v=c+cost(to)
      if(seenBy[j]!==search||v<best[j]){seenBy[j]=search;best[j]=v;back[j]=i;push(v,j)}
    }
  }
  go(0,from)
  while(size){
    if(++popped%64===0&&late()){yield;if(search!==mine||best!==its)return undefined}
    const c=costs[0],i=states[0]
    drop()
    if(c>best[i])continue
    if(c>limit)return null
    if(done(list[i])){const trip=[list[i]];let k=i;do{k=back[k];trip.push(list[k])}while(k!==from);return trip.reverse()}
    go(c,i)
  }
  return null
}
const ends=(first,from,seed)=>{const other=key(first.a)===key(from)?first.b:first.a;return seed*7>>2&1?[other,from]:[from,other]}
// The round of one car from the street `first`, or from the nearest one ahead of it that lies on a round: some way out,
// over streets it has not driven yet where it can, then home by the shortest way over others. The last leg leads back
// into the first. null where the streets allow no round.
export const round=(...a)=>finish(rounding(...a))
export function* rounding(nodes,first,from,seed,fit,length){
  const s=survey(nodes,fit),both=ends(first,from,seed).map(end=>s.along(first,end))
  let start=null
  for(const there of both)start??=there.find(q=>q.home)
  for(const there of both)if(!start&&there.length)start=(yield* way(s.list,there[0].i,q=>q.home,q=>q.e.len,400))?.at(-1)
  if(!start)return null
  // Shorter trips out are tried too, the first round that is not long is taken, and streets far from home count as
  // longer: the cars of a tile stay near it.
  let best=null,low=Infinity
  const [sx,sz]=start.p,far=({q:[x,z]})=>1+Math.max(0,Math.sqrt((x-sx)*(x-sx)+(z-sz)*(z-sz))-220)/120
  for(const out of [length,length*.5,length*.2,0]){
    if(late())yield
    const trip=[start],used=new Set([start.e]);let total=start.e.len,at=start
    while(total<out&&(at!==start||trip.length<2)){
      const on=at.next.map(i=>s.list[i]).filter(q=>q.comp===start.comp),fresh=on.filter(q=>!used.has(q.e)),pick=fresh.length?fresh:on
      at=choose(pick,q=>q.e.way?.noise,seed+trip.length*31) // B1445: the busier street more often
      if(at===start)break
      trip.push(at);used.add(at.e);total+=at.e.len
    }
    const home=at===start&&trip.length>1?[]:yield* way(s.list,at.i,q=>q===start,q=>q.e.len*(used.has(q.e)?2:1)*far(q),Infinity,q=>q.comp===start.comp)
    if(!home)continue
    const all=[...trip,...home.slice(1,-1)],sum=all.reduce((m,q)=>m+q.e.len,0)
    // Not a lap of one roundabout either.
    if(sum>160&&sum<low){best=all;low=sum}
    if(low<1000)break
  }
  // So far round that the car would hardly ever be seen at home: better past it from one end to the other.
  return low<2400?best.map(leg):null
}
// From one end of the road to the other past the street `first`, `most` metres to either side of it.
// B2337: and on from there, as far as the streets here are known (LONGEST m at the most): a car goes from the road only where nobody looks
// (traffic.js onWay), and whoever is still seen at the end of those metres drives on. It used to stand there till one looked away, in
// the middle of a road that goes on, and all behind it with it. Where the road grows too narrow for a lorry it goes on over the
// narrow one. free: the leg from which on it may go.
const LONGEST=2200,ANY=5
export function passage(nodes,first,from,seed,fit,most=700){
  const s=survey(nodes,fit),here=ends(first,from,seed).map(end=>s.along(first,end)).find(l=>l.length)
  if(!here)return null
  const home=here.reduce((a,b)=>b.far+b.behind>a.far+a.behind+1?b:a),trip=[home],seen=new Set([home.e])
  // Of the ways on, one of the longer ones.
  const go=(s,list,by)=>{
    const open=list.map(i=>s.list[i]).filter(q=>!seen.has(q.e)),top=Math.max(...open.map(q=>q[by])),good=open.filter(q=>q[by]>=Math.min(most,top)*.6)
    const q=good[(seed+trip.length*31)%good.length];if(q)seen.add(q.e);return q
  }
  let last=home
  for(let q=home,run=0;run<most&&(q=go(s,q.next,'far'));run+=q.e.len)trip.push(last=q)
  for(let q=home,run=0;run<most&&(q=go(s,q.prev,'behind'));run+=q.e.len)trip.unshift(q)
  const free=trip.length
  let on=s
  for(let q=last,run=most;run<LONGEST;run+=q.e.len){
    let to=go(on,q.next,'far')
    if(!to&&on===s){on=survey(nodes,ANY);for(const o of on.along(q.e,q.p))if(to=go(on,o.next,'far'))break}
    if(!to)break
    trip.push(q=to)
  }
  const legs=trip.map(leg);legs.free=free;return legs
}
