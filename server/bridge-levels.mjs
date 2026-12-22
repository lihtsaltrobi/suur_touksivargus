// B1890: the deck of an OSM bridge without a measured deck runs level from one end of its way to the other. The page
// knows the ground of a 300 m tile only inside that tile, so for a bridge over a seam each tile took the height at its own
// edge for the end past it: two halves of one bridge at two heights. The server knows every tile: such a bridge carries
// its heights along it, the same in each tile. So does a bridge in several OSM pieces, whose joints hung down to the
// ground under them, and one that goes on from a measured deck.
import {prepare,shape,carrier,deckLevel} from '../public/grades.js'
import {bridgeLift,wet,rise} from '../public/water-rules.js'
import {gridHeight} from './rail-defaults.mjs'

const size=300,fine=size/96
const tileOf=(x,z)=>[Math.round(x/size),Math.round(z/size)]
const key=p=>p[0].toFixed(1)+','+p[1].toFixed(1)
const long=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1])

// The ground as the page draws it (streets.js terrain()), in metres above sea: the elevation model, or in a tile with
// measured lines the finer mesh shaped by them.
export function groundOf(grid,grades,i,j){
  const X=i*size,Z=j*size,model=(x,z)=>gridHeight(grid,X,Z,x,z)
  if(!grades?.length)return model
  const lines=prepare(grades,0),at=(u,v)=>{const x=X-150+u*fine,z=Z-150+v*fine;return shape(lines,x,z,model(x,z))}
  return (x,z)=>{
    const u=Math.max(0,Math.min(96,(x-X+150)/fine)),v=Math.max(0,Math.min(96,(z-Z+150)/fine)),k=Math.min(95,Math.floor(u)),m=Math.min(95,Math.floor(v)),a=u-k,b=v-m
    return a+b<=1?at(k,m)*(1-a-b)+at(k+1,m)*a+at(k,m+1)*b:at(k+1,m+1)*(a+b-1)+at(k+1,m)*(1-b)+at(k,m+1)*(1-a)
  }
}

// The heights at the points of bridges that hang together: fixed (key → height) where one meets the ground, between those
// even along the way. links: [key, key, metres]. Solved as a net of springs, so a fork has one height too.
export function relax(links,fixed){
  const open=[...new Set(links.flatMap(l=>[l[0],l[1]]))].filter(k=>!fixed.has(k)),n=open.length,at=new Map(open.map((k,i)=>[k,i]))
  const M=open.map(()=>new Float64Array(n+1))
  for(const [a,b,l] of links)for(const [p,q] of [[a,b],[b,a]])if(at.has(p)){
    const row=M[at.get(p)],w=1/Math.max(.1,l)
    row[at.get(p)]+=w
    if(at.has(q))row[at.get(q)]-=w;else row[n]+=w*fixed.get(q)
  }
  for(let i=0;i<n;i++){
    let p=i;for(let k=i+1;k<n;k++)if(Math.abs(M[k][i])>Math.abs(M[p][i]))p=k
    if(Math.abs(M[p][i])<1e-9)return null // a piece that nothing holds
    ;[M[i],M[p]]=[M[p],M[i]]
    for(let k=0;k<n;k++){const f=k!==i&&M[k][i]/M[i][i];if(f)for(let c=i;c<=n;c++)M[k][c]-=f*M[i][c]}
  }
  return new Map([...fixed,...open.map((k,i)=>[k,M[i][n]/M[i][i]])])
}

// ways(i,j), grid(i,j), grades(i,j), water(i,j): a tile's archived ways, elevation grid (or null), measured lines and
// ponds (or null), each may be a promise. Returns level(way): null when the page finds the deck by itself (or the ground
// is not known), else {at:[part of its length, metres above sea, …], over, lift}: over and lift as bridgeLift() has them,
// from the water of every tile it crosses. wait: how long a tile may wait for water that comes over the network.
// surface(i,j): (x,z) → the water's own level there or null (B1743), or null while the levels are not known.
export function bridgeLevels({ways,grid,grades=()=>[],water=()=>null,surface=()=>null,wait=2500,most=40}){
  const tiles=new Map(),done=new Map()
  const tile=(i,j)=>{
    const k=i+','+j
    if(!tiles.has(k)){
      if(tiles.size>200)tiles.delete(tiles.keys().next().value)
      const t={ways:Promise.resolve(ways(i,j)).then(l=>(l||[]).filter(w=>w.line?.length>1&&!w.passage))}
      t.ground=()=>t.known??=(async()=>{
        const [g,lines]=await Promise.all([grid(i,j),grades(i,j)])
        if(!g)throw Error('no ground')
        const own=prepare(lines,0)
        return {at:groundOf(g,lines,i,j),lines:own,model:(x,z)=>gridHeight(g,i*size,j*size,x,z)}
      })().catch(e=>{t.known=null;throw e})
      tiles.set(k,t)
    }
    return tiles.get(k)
  }
  const at=p=>tile(...tileOf(...p))
  // The ways at a point, a bridge by its line only once.
  const meeting=async p=>(await at(p).ways).filter(w=>w.line.some(q=>key(q)===key(p)))
  async function find(way){
    const first=await at(way.line[0]).ground()
    if(first.lines.length&&carrier(first.lines,way))return null // its measured deck has the heights
    const seam=new Set(way.line.map(p=>tileOf(...p).join())).size>1,group=new Map(),todo=[way],id=w=>w.line.map(key).join(' ')
    // The bridges that hang together with this one.
    while(todo.length&&group.size<most){
      const w=todo.pop()
      if(group.has(id(w)))continue
      group.set(id(w),w)
      for(const p of w.line)for(const o of await meeting(p))if(o.bridge&&!group.has(id(o)))todo.push(o)
    }
    const list=[...group.values()],fixed=new Map(),links=[]
    let deck=false
    for(const w of list){
      for(let k=1;k<w.line.length;k++)links.push([key(w.line[k-1]),key(w.line[k]),long(w.line[k-1],w.line[k])])
      for(const p of [w.line[0],w.line.at(-1)]){
        if(fixed.has(key(p)))continue
        const here=await meeting(p),{at:ground,lines,model}=await at(p).ground()
        // On from a measured deck: at its height. Else the ground, where a way goes on along it or nothing does.
        const g=lines.some(l=>l.kind==='deck')&&here.map(o=>carrier(lines,o)).find(Boolean)
        if(g){fixed.set(key(p),deckLevel(g,...p,model(...p),Infinity));deck=true}
        else if(here.some(o=>!o.bridge)||here.length<2)fixed.set(key(p),ground(...p))
      }
    }
    if(!seam&&list.length<2&&!deck)return null
    if(!fixed.size)for(const w of list)for(const p of [w.line[0],w.line.at(-1)])fixed.set(key(p),(await at(p).ground()).at(...p))
    const heights=relax(links,fixed)
    if(!heights)return null
    const cum=[0];for(let k=1;k<way.line.length;k++)cum.push(cum[k-1]+long(way.line[k-1],way.line[k]))
    const total=cum.at(-1)
    if(!total)return null
    const H=way.line.map(p=>heights.get(key(p))),out={at:way.line.flatMap((p,k)=>[+(cum[k]/total).toFixed(4),+H[k].toFixed(3)])}
    return Object.assign(out,await lifted(way,H))
  }
  // B1500: how far it rises over water, by the ponds of every tile it crosses; nothing while those are not known.
  async function lifted(way,H){
    const keys=new Map()
    for(let k=1;k<way.line.length;k++){
      const [p,q]=[way.line[k-1],way.line[k]],n=Math.ceil(long(p,q)/10)||1
      for(let e=0;e<=n;e++){const t=tileOf(p[0]+(q[0]-p[0])*e/n,p[1]+(q[1]-p[1])*e/n);keys.set(t.join(),t)}
    }
    let timer
    const known=await Promise.race([Promise.all([...keys.values()].map(async t=>[t.join(),await water(...t),(await tile(...t).ground()).at,await surface(...t)])),
      new Promise(r=>{timer=setTimeout(r,wait,null);timer.unref?.()})]).catch(()=>null)
    clearTimeout(timer)
    if(!known||known.some(k=>!k[1]))return null
    const by=new Map(known.map(([k,ponds,ground,lie])=>[k,{ponds,ground:(x,z)=>{const h=lie?.(x,z)??null;return h===null?ground(x,z):h-rise}}])),of=(x,z)=>by.get(tileOf(x,z).join())
    const {over,lift}=bridgeLift(way.line,(s,i,f)=>H[i-1]+(H[i]-H[i-1])*f,(x,z)=>of(x,z).ground(x,z),(x,z)=>wet(of(x,z)?.ponds,x,z))
    return {over,lift:+lift.toFixed(3)}
  }
  return way=>{
    if(!way.bridge||way.passage||!(way.line?.length>1))return Promise.resolve(null)
    const k=way.line.map(key).join(' ')
    if(!done.has(k)){
      if(done.size>2000)done.delete(done.keys().next().value)
      const p=find(way).catch(()=>{done.delete(k);return null})
      // Without the water yet it is asked again next time.
      done.set(k,p);p.then(v=>{if(v&&v.over===undefined)done.delete(k)})
    }
    return done.get(k)
  }
}
