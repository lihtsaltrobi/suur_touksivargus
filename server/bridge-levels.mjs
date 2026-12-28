// B1890: the deck of an OSM bridge without a measured deck runs level from one end of its way to the other. The page
// knows the ground of a 300 m tile only inside that tile, so for a bridge over a seam each tile took the height at its own
// edge for the end past it: two halves of one bridge at two heights. The server knows every tile: such a bridge carries
// its heights along it, the same in each tile. So does a bridge in several OSM pieces, whose joints hung down to the
// ground under them, and one that goes on from a measured deck.
// B1892: so does a footbridge beside a road bridge on a measured deck (it runs at the deck's height) and one too low over
// the road under it, raised as far as the paths at its ends can come down again. level.ramps(i,j): those paths
// (foot-ramps.mjs), as lines for the tile's grades.
import {prepare,shape,carrier,common,deckLevel,abutment,nearest,level as profile,surface as roadTop} from '../public/grades.js'
import {bridgeLift,wet,flooded,rise} from '../public/water-rules.js'
import {gridHeight} from './rail-defaults.mjs'
import {wayDown,rampLine,gentle,evened,onBank,onShore} from './foot-ramps.mjs'
import {streetRamps,streetLine,least} from './street-ramps.mjs'

const size=300,fine=size/96
const tileOf=(x,z)=>[Math.round(x/size),Math.round(z/size)]
const key=p=>p[0].toFixed(1)+','+p[1].toFixed(1)
const long=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1])
const idOf=w=>w.line.map(key).join(' '),isFoot=w=>w.bridge&&w.width<4
// B1892: a footbridge lower than `low` over a carriageway's surface is raised to `clear` (its slab and 4.5 m under it).
// One under `flat` lies on the road in this ground model: that is the model's fault, not a low bridge.
// webbed: where more paths than this would have to rise with an end, a park's web of them, the bridge stays as it is.
export const low=4.5,clear=4.9,flat=1.5,webbed=8
// B2060: ground under this many metres above the sea at the free end of a bridge: a pier out over the water.
export const shore=1
// Whether a line comes within r of the middle of tile i,j, east or west and north or south.
const reaches=(g,i,j,r)=>g.line.some(([x,z],k)=>{const [a,b]=g.line[k+1]||[x,z];return Math.max(x,a)>i*size-r&&Math.min(x,a)<i*size+r&&Math.max(z,b)>j*size-r&&Math.min(z,b)<j*size+r})
// How far beside a road deck's edge a footbridge still belongs to it.
const aside=8

// B1892: the road deck a footbridge runs beside from end to end, heading along it, or null.
export function besideDeck(lines,way){
  let best=null
  for(const g of lines){
    if(g.kind!=='deck'||g.width<5)continue
    let far=0,ok=true
    for(let k=1;k<way.line.length&&ok;k++){
      const [a,b]=[way.line[k-1],way.line[k]],l=long(a,b),p=nearest(g.line,...a),q=nearest(g.line,...b)
      far=Math.max(far,p.d,q.d)
      if(far>g.half+aside||l>1&&Math.abs(q.s-p.s)<l*.9)ok=false
    }
    if(ok&&(!best||far<best.far))best={g,far}
  }
  return best?.g??null
}
// The point s metres along a line.
function along(line,s){
  let k=1;for(;k<line.length-1&&s>long(line[k-1],line[k]);k++)s-=long(line[k-1],line[k])
  const [a,b]=[line[k-1],line[k]],f=s/(long(a,b)||1)
  return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]
}
// Where two lines cross: [x, z, metres along the first], every time.
export function crossed(a,b){
  const out=[]
  let s=0
  for(let i=1;i<a.length;i++){
    const [ax,az]=a[i-1],rx=a[i][0]-ax,rz=a[i][1]-az,l=Math.hypot(rx,rz)
    for(let k=1;k<b.length;k++){
      const [cx,cz]=b[k-1],sx=b[k][0]-cx,sz=b[k][1]-cz,den=rx*sz-rz*sx
      if(Math.abs(den)<1e-9)continue
      const t=((cx-ax)*sz-(cz-az)*sx)/den,u=((cx-ax)*rz-(cz-az)*rx)/den
      if(t>=0&&t<=1&&u>=0&&u<=1)out.push([ax+rx*t,az+rz*t,s+l*t])
    }
    s+=l
  }
  return out
}

// B1939: the lowest line without a dip over points [metres along, height], in order, that keeps to the first and the last: a
// bridge between two ends with the ground higher between them goes over it in one even arch, not up and down with it.
export function arch(points){
  const out=[]
  for(const p of points){
    while(out.length>1){const [a,b]=[out.at(-2),out.at(-1)];if((b[1]-a[1])*(p[0]-a[0])>(p[1]-a[1])*(b[0]-a[0]))break;out.pop()}
    out.push(p)
  }
  return out
}

// The ground as the page draws it (streets.js terrain()), in metres above sea: the elevation model, or in a tile with
// measured lines the finer mesh shaped by them. B1901: bed: the heights the ground has round water there (B1743, 97² with
// NaN where it is as it was), or null.
export function groundOf(grid,grades,i,j,bed=null){
  const X=i*size,Z=j*size,model=(x,z)=>gridHeight(grid,X,Z,x,z)
  if(!grades?.length&&!bed)return model
  const lines=prepare(grades,0),known=new Float64Array(97*97).fill(NaN)
  const at=(u,v)=>{
    const k=v*97+u
    if(known[k]!==known[k]){const x=X-150+u*fine,z=Z-150+v*fine,b=bed?bed[k]:NaN;known[k]=shape(lines,x,z,b===b?b:model(x,z))}
    return known[k]
  }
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
// surface(i,j): (x,z) → the water's own level there or null (B1743), with `bed`, the ground round it (groundOf()); null
// where no water with a level is, undefined while that is not known.
export function bridgeLevels({ways,grid,grades=()=>[],water=()=>null,surface=()=>null,wait=2500,most=40}){
  const tiles=new Map(),done=new Map()
  let late=0 // B1901: grounds given without the levels of the water: what was worked out on one is not kept
  const tile=(i,j)=>{
    const k=i+','+j
    if(!tiles.has(k)){
      if(tiles.size>200)tiles.delete(tiles.keys().next().value)
      const t={ways:Promise.resolve(ways(i,j)).then(l=>(l||[]).filter(w=>w.line?.length>1&&!w.passage))}
      t.ground=()=>t.known??=(async()=>{
        const [g,lines,lie]=await Promise.all([grid(i,j),grades(i,j),t.pause>Date.now()?undefined:surface(i,j)])
        if(!g)throw Error('no ground')
        // Asked again, but not by every bridge while the network is slow.
        if(lie===undefined){late++;t.known=null;if(!(t.pause>Date.now()))t.pause=Date.now()+10000}
        const own=prepare(lines,0)
        const ground=groundOf(g,lines,i,j,lie?.bed),model=(x,z)=>gridHeight(g,i*size,j*size,x,z)
        // top: with the measured surface of a road over it, as ways are laid.
        return {at:ground,lie,lines:own,model,top:(x,z)=>own.length?roadTop(own,'road',x,z,model(x,z),ground(x,z))??ground(x,z):ground(x,z)}
      })().catch(e=>{t.known=null;throw e})
      // B1906: its ponds, asked for once; null while they are not known.
      t.ponds=()=>t.pool??=(async()=>{
        let timer
        const l=await Promise.race([Promise.resolve(water(i,j)).catch(()=>null),new Promise(r=>{timer=setTimeout(r,wait,null);timer.unref?.()})])
        clearTimeout(timer)
        if(!l)t.pool=null
        return l
      })()
      tiles.set(k,t)
    }
    return tiles.get(k)
  }
  const at=p=>tile(...tileOf(...p))
  // The ways at a point, a bridge by its line only once.
  const meeting=async p=>(await at(p).ways).filter(w=>w.line.some(q=>key(q)===key(p)))
  // B1892: the height of a way that rides a measured deck at a point, or null; and what descend() asks of the map.
  const riding=async(w,p)=>{
    const {lines,model}=await at(p).ground(),g=lines.length?carrier(lines,w)??abutment(lines,w,...p):null
    return g?deckLevel(g,...p,model(...p),Infinity):null
  }
  // B1906: the water's level at a point where it stands over the ground, or null; of a pond without a known level, the
  // page's: `rise` over the ground.
  const standing=async(x,z)=>{
    const {at:ground,lie}=await at([x,z]).ground(),h=lie?.(x,z)??null,g=ground(x,z)
    if(h!==null)return flooded(h,g)?h:null
    const ponds=await at([x,z]).ponds()
    if(!ponds){late++;return null}
    return wet(ponds,x,z)?g+rise:null
  }
  const map=g=>({ways:meeting,own:riding,base:async(x,z)=>(await at([x,z]).ground()).top(x,z),
    ...g&&{deck:async(x,z)=>{const q=nearest(g.line,x,z);return q.d<=g.half+aside&&q.s>.01&&q.s<g.length-.01?q.h:null}}})
  // How high the bridge has to be over the carriageways under it, or null where it is high enough: H(s) its height now.
  async function wanted(way,H){
    let need=null,least=Infinity
    const total=way.line.reduce((s,p,k)=>k?s+long(way.line[k-1],p):0,0),seen=new Set()
    for(const t of new Map(way.line.flatMap((p,k)=>k?[p,way.line[k-1],[(p[0]+way.line[k-1][0])/2,(p[1]+way.line[k-1][1])/2]]:[p]).map(p=>[tileOf(...p).join(),p])).values())
      for(const o of await at(t).ways)if(!o.bridge&&o.width>=4&&!seen.has(idOf(o))){
        seen.add(idOf(o))
        for(const [x,z,s] of crossed(way.line,o.line)){
          if(s<1||s>total-1)continue
          // Over its middle, and over its edges: on a slope the upper one is the nearer.
          for(const e of [0,-o.width/2,o.width/2]){
            const r=s+e
            if(r<0||r>total)continue
            const [u,v]=e?along(way.line,r):[x,z],road=await riding(o,[u,v])??(await at([u,v]).ground()).top(u,v),h=H(r)-road
            least=Math.min(least,h)
            if(h<low)need=Math.max(need??-Infinity,road+(e?low+.1:clear))
          }
        }
      }
    return least>flat?need:null
  }
  async function find(way){
    const first=await at(way.line[0]).ground()
    if(first.lines.length&&carrier(first.lines,way))return null // its measured deck has the heights
    // B1892: beside a road deck: its height all along.
    const g=isFoot(way)&&first.lines.length?besideDeck(first.lines,way):null
    if(g){
      const out=[],total=way.line.reduce((s,p,k)=>k?s+long(way.line[k-1],p):0,0)
      let s=0
      for(let k=1;k<way.line.length;k++){
        const [a,b]=[way.line[k-1],way.line[k]],l=long(a,b),n=Math.max(1,Math.ceil(l/10))
        for(let e=k>1?1:0;e<=n;e++)out.push(+((s+l*e/n)/total).toFixed(4),+nearest(g.line,a[0]+(b[0]-a[0])*e/n,a[1]+(b[1]-a[1])*e/n).h.toFixed(3))
        s+=l
      }
      return {at:out,over:false,lift:0,beside:true}
    }
    const seam=new Set(way.line.map(p=>tileOf(...p).join())).size>1,group=new Map(),todo=[way],id=idOf
    // The bridges that hang together with this one.
    while(todo.length&&group.size<most){
      const w=todo.pop()
      if(group.has(id(w)))continue
      group.set(id(w),w)
      for(const p of w.line)for(const o of await meeting(p))if(o.bridge&&!group.has(id(o)))todo.push(o)
    }
    const list=[...group.values()],fixed=new Map(),links=[]
    let deck=false,banked=false
    const out=[] // B2060: the ends of piers, out over the sea: [point, the ground there]
    for(const w of list){
      for(let k=1;k<w.line.length;k++)links.push([key(w.line[k-1]),key(w.line[k]),long(w.line[k-1],w.line[k])])
      for(const p of [w.line[0],w.line.at(-1)]){
        if(fixed.has(key(p)))continue
        const here=await meeting(p),{at:ground,top:street,lines,model}=await at(p).ground()
        // On from a measured deck: at its height. Else the ground, where a way goes on along it or nothing does.
        const g=lines.some(l=>l.kind==='deck')&&here.map(o=>carrier(lines,o)).find(Boolean)
        if(g){fixed.set(key(p),deckLevel(g,...p,model(...p),Infinity));deck=true}
        else if(here.some(o=>!o.bridge)||here.length<2){
          // B1901: on a steep bank as high as the path comes to it.
          // B1927: a road bridge ends at the street as it is laid: over a smoothed profile the ground lies 15 cm lower.
          const h=isFoot(w)?ground(...p):street(...p)
          if(here.length<2&&h<shore){out.push([p,h]);continue}
          let top=isFoot(way)?await onBank(p,h,map(null)):h
          // B1906: and over the water that stands at it.
          if(isFoot(w))top=await onShore(p,top,w.width,{ways:meeting,water:standing})
          if(top>h)banked=true
          fixed.set(key(p),top)
        }
      }
    }
    // B2060: such an end is as high as the pier is where it leaves the land, not down on the water.
    const pier=fixed.size>0&&out.some(([,h])=>Math.max(...fixed.values())-h>.3)
    if(!pier)for(const [p,h] of out)fixed.set(key(p),h)
    if(!fixed.size)for(const w of list)for(const p of [w.line[0],w.line.at(-1)])fixed.set(key(p),(await at(p).ground()).at(...p))
    let heights=relax(links,fixed)
    const higher=heights&&!deck&&list.every(isFoot)&&await raise(list,links,fixed,heights)
    if(higher)heights=higher
    if(!heights)return null
    const cum=[0];for(let k=1;k<way.line.length;k++)cum.push(cum[k-1]+long(way.line[k-1],way.line[k]))
    const total=cum.at(-1)
    if(!total)return null
    const H=way.line.map(p=>heights.get(key(p)))
    // B1939: over the ground between its ends (arch()): one that was not raised over a road, by more than a hand's breadth.
    const rises=higher?null:await over(way,cum,H)
    if(!rises&&!higher&&!seam&&list.length<2&&!deck&&!banked&&!pier)return null
    const found={at:(rises||cum.map((s,k)=>[s,H[k]])).flatMap(([s,h])=>[+(s/total).toFixed(4),+h.toFixed(3)])}
    if(higher)found.raised=true
    if(banked)found.banked=true
    return Object.assign(found,await lifted(way,s=>{const l=rises||cum.map((c,k)=>[c,H[k]]);let k=1;while(k<l.length-1&&l[k][0]<s)k++;const [p,q]=[l[k-1],l[k]];return p[1]+(q[1]-p[1])*(q[0]>p[0]?(s-p[0])/(q[0]-p[0]):0)}))
  }
  // B1939: a bridge's heights H at its points (cum metres along) taken over the ground that stands higher between them:
  // [metres, height] of its arch, or null where none does.
  async function over(way,cum,H){
    const points=[],pins=[0];let most=0
    for(let k=1;k<way.line.length;k++){
      const [a,b]=[way.line[k-1],way.line[k]],l=cum[k]-cum[k-1],n=Math.max(1,Math.ceil(l/2))
      for(let e=k>1?1:0;e<=n;e++){
        const f=e/n,h=H[k-1]+(H[k]-H[k-1])*f,x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f,g=k===1&&!e||k===way.line.length-1&&e===n?h:(await at([x,z]).ground()).top(x,z)
        most=Math.max(most,g-h);points.push([cum[k-1]+l*f,Math.max(h,g)])
      }
      // B2060: where another bridge joins it on the way it keeps that one's height: an arch from joint to joint.
      if(k<way.line.length-1&&(await meeting(b)).some(o=>o!==way&&o.bridge))pins.push(points.length-1)
    }
    pins.push(points.length-1)
    return most>.05?pins.slice(1).flatMap((e,n)=>arch(points.slice(pins[n],e+1)).slice(n?1:0)):null
  }
  // B1892: the heights with the ends that are too low for the road under the bridge raised, or null: high enough, or a path
  // at one of those ends is too short to come down again on a slope one can walk.
  async function raise(list,links,fixed,heights){
    let need=null
    const clears=new Set()
    for(const w of list){
      const cum=[0];for(let k=1;k<w.line.length;k++)cum.push(cum[k-1]+long(w.line[k-1],w.line[k]))
      const h=w.line.map(p=>heights.get(key(p))),v=await wanted(w,s=>{let k=1;while(k<cum.length-1&&cum[k]<s)k++;return h[k-1]+(h[k]-h[k-1])*(s-cum[k-1])/((cum[k]-cum[k-1])||1)})
      if(v!=null)need=Math.max(need??-Infinity,v);else clears.add(w)
    }
    if(need==null)return null
    const up=new Map(fixed)
    for(const [k,h] of fixed)if(h<need){
      up.set(k,need)
      const paths=await wayDown(list.flatMap(w=>w.line).find(p=>key(p)===k),need,map(null),gentle)
      if(!paths||paths.length>webbed)return null
    }
    const out=relax(links,up)
    // B2060: a branch with no road under it, whose end nothing goes on from (the stairs to a stop, say), comes down itself.
    for(const w of clears)for(const [p,q] of [[w.line[0],w.line.at(-1)],[w.line.at(-1),w.line[0]]]){
      const k=key(p),h=fixed.get(k),from=out?.get(key(q)),total=w.line.reduce((s,a,n)=>n?s+long(w.line[n-1],a):0,0)
      if(h==null||fixed.has(key(q))||!(from-h>.3)||total<(from-h)*2.5||(await meeting(p)).length>1)continue
      const line=p===w.line[0]?w.line:w.line.toReversed()
      for(let n=0,s=0;n<line.length;n++){if(n)s+=long(line[n-1],line[n]);out.set(key(line[n]),h+(from-h)*s/total)}
    }
    return out
  }
  // B1892: the paths down from one end of a footbridge that stands over the ground there: lines for the grades.
  const downs=new Map()
  function down(way,p){
    const k=key(p)
    if(!downs.has(k)){
      if(downs.size>2000)downs.delete(downs.keys().next().value)
      const before=late,job=(async()=>{
        const {lines,top:ground,model}=await at(p).ground(),on=lines.length?carrier(lines,way):null
        let top,g=on,air=!!on // air: whether its paths may have to come down
        if(on)top=deckLevel(on,...p,model(...p),Infinity)
        else{
          const l=await level(way)
          top=l?p===way.line[0]?l.at[1]:l.at.at(-1):ground(...p)
          if(l?.beside)g=besideDeck(lines,way)
          air=!!(l?.beside||l?.raised||l?.banked)
        }
        const found=!air||top-ground(...p)<.6?[]:await wayDown(p,top,map(g&&g.width>=5?g:null))||[]
        // B1901: and where a path is steeper than one walks, past the deck it rides or on a bank.
        found.push(...await evened(p,top,map(null),found))
        return found.map((r,n)=>rampLine(r,'foot-ramp-'+k+'-'+n))
      })().catch(()=>{downs.delete(k);return []})
      downs.set(k,job);job.then(()=>{if(late>before)downs.delete(k)})
    }
    return downs.get(k)
  }
  // B1927: the streets that go on from a measured deck, or leave it, at p: lines for the grades (street-ramps.mjs).
  const leaving=new Map(),wide=g=>g.kind==='deck'&&g.width>=5&&!g.steps
  function leave(p){
    const k=key(p)
    if(!leaving.has(k)){
      if(leaving.size>4000)leaving.delete(leaving.keys().next().value)
      const before=late,job=(async()=>{
        const {lines,model,top:ground}=await at(p).ground(),here=await meeting(p),on=here.map(w=>w.width>=4&&carrier(lines,w)).filter(g=>g&&wide(g))
        if(!on.length||here.every(w=>w.bridge||w.width<4||carrier(lines,w)))return []
        const top=Math.max(...on.map(g=>common(lines,g,...p,()=>model(...p),Infinity)))
        if(top-ground(...p)<=least)return []
        // One in a measured cut is where it was measured: a street under this one, however the map joins the two.
        if(lines.some(g=>{if(g.kind!=='road'||g.smooth||g.default)return false;const q=profile(g,...p,0,g.half);return q?.w===1}))return []
        const over=async(x,z,h)=>{
          const {lines,model}=await at([x,z]).ground()
          let best=null
          for(const g of lines)if(wide(g)){
            const q=nearest(g.line,x,z)
            if(q.d>g.half||q.s<.01||q.s>g.length-.01)continue
            const v=common(lines,g,x,z,()=>model(x,z),Infinity)
            if(Math.abs(v-h)<.6&&(best==null||Math.abs(v-h)<Math.abs(best-h)))best=v
          }
          return best
        }
        return (await streetRamps(p,top,{...map(null),over})).map((r,n)=>streetLine(r,'street-ramp-'+k+'-'+n))
      })().catch(()=>{leaving.delete(k);return []})
      leaving.set(k,job);job.then(()=>{if(late>before)leaving.delete(k)})
    }
    return leaving.get(k)
  }
  // Those of a tile, from the bridges of the tiles around it too.
  async function ramps(i,j){
    const ends=new Map(),r=size/2+30,out=[],off=new Map()
    for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
      const {lines}=await tile(u,v).ground().catch(()=>({lines:[]}))
      if(lines.some(g=>wide(g)&&!g.default))for(const w of await tile(u,v).ways)if(w.width>=4&&carrier(lines,w))for(const p of w.line)off.set(key(p),p)
    }
    for(const lines of await Promise.all([...off.values()].map(leave)))for(const g of lines)if(reaches(g,i,j,r)&&!out.some(o=>o.id===g.id))out.push(g)
    for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)for(const w of await tile(u,v).ways)if(isFoot(w))for(const p of [w.line[0],w.line.at(-1)])ends.set(key(p),[w,p])
    for(const lines of await Promise.all([...ends.values()].map(q=>down(...q))))
      for(const g of lines)if(reaches(g,i,j,r))out.push(g)
    return out
  }
  // B1500: how far it rises over water, by the ponds of every tile it crosses; nothing while those are not known.
  async function lifted(way,base){
    const keys=new Map()
    for(let k=1;k<way.line.length;k++){
      const [p,q]=[way.line[k-1],way.line[k]],n=Math.ceil(long(p,q)/10)||1
      for(let e=0;e<=n;e++){const t=tileOf(p[0]+(q[0]-p[0])*e/n,p[1]+(q[1]-p[1])*e/n);keys.set(t.join(),t)}
    }
    let timer
    const known=await Promise.race([Promise.all([...keys.values()].map(async t=>{const [ponds,{at,lie}]=await Promise.all([water(...t),tile(...t).ground()]);return [t.join(),ponds,at,lie]})),
      new Promise(r=>{timer=setTimeout(r,wait,null);timer.unref?.()})]).catch(()=>null)
    clearTimeout(timer)
    if(!known||known.some(k=>!k[1]))return null
    const by=new Map(known.map(([k,ponds,ground,lie])=>[k,{ponds,sheet:(x,z)=>flooded(lie?.(x,z)??null,ground(x,z)),ground:(x,z)=>{const h=lie?.(x,z)??null;return h===null?ground(x,z):h-rise}}])),of=(x,z)=>by.get(tileOf(x,z).join())
    const {over,lift}=bridgeLift(way.line,base,(x,z)=>of(x,z).ground(x,z),(x,z)=>wet(of(x,z)?.ponds,x,z)||of(x,z).sheet(x,z)&&2,way.width<4)
    return {over,lift:+lift.toFixed(3)}
  }
  function level(way){
    if(!way.bridge||way.passage||!(way.line?.length>1))return Promise.resolve(null)
    const k=way.line.map(key).join(' ')
    if(!done.has(k)){
      if(done.size>2000)done.delete(done.keys().next().value)
      const before=late,p=find(way).catch(()=>{done.delete(k);return null})
      // Without the water yet it is asked again next time.
      done.set(k,p);p.then(v=>{if(v&&v.over===undefined||late>before)done.delete(k)})
    }
    return done.get(k)
  }
  return Object.assign(level,{ramps})
}
