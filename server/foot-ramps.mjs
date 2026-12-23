// B1892: the pavement or path that goes on from the end of a footbridge standing over the ground there: a bridge on a
// viaduct ends in the air (its OSM way does, the pavement goes on along the ramp), beside a road's embankment, or was
// raised over the road under it. The path comes down as a narrow deck of its own (grades.js kind deck, foot): along the
// viaduct at the height of its road for as long as it runs beside it, else on a slope, until it meets the ground. Pure:
// what is known of the map comes in as functions.
const long=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]),same=(p,q)=>Math.abs(p[0]-q[0])<.06&&Math.abs(p[1]-q[1])<.06
const STEP=2
// The slopes tried, the gentlest first; one a wheelchair manages, then a steep path, then a stair's.
export const slopes=[1/14,1/10,1/8,1/6,1/4,1/2.5],gentle=1/8,most=220
export const isPath=w=>!w.bridge&&!w.passage&&w.width<4&&w.line?.length>1

// The way down from p at height top (metres above sea) on every path that goes on from it, at a slope no steeper than
// `slope`. ways(p): the ways with a point at p, each once. base(x,z): the ground. own(way,p): the height of a way that
// rides a measured deck at p, or null. deck(x,z): the height of the road deck the bridge came along, or null away from
// it. Returns [{way, width, line:[[x,z,h],…]}], [] where the paths are at that height already, or null: it would come to a
// carriageway, or to its last point, still in the air.
export async function descend(p,top,slope,{ways,base,own=()=>null,deck=()=>null}){
  const out=[],used=new Set(),todo=[{p,h:top,gone:0}]
  while(todo.length){
    const {p:from,h:start,gone}=todo.pop(),here=await ways(from),arms=[]
    for(const w of here){
      if(w.bridge||w.passage)continue
      const h=await own(w,from)
      if(w.width>=4){if(Math.abs((h??await base(...from))-start)>.3)return null;continue}
      if(h!=null||!isPath(w))continue
      w.line.forEach((q,k)=>{if(same(q,from))for(const line of [w.line.slice(k),w.line.slice(0,k+1).reverse()])if(line.length>1)arms.push({w,line})})
    }
    for(const {w,line} of arms){
      const id=[line[0],line[1]].map(q=>q.map(v=>v.toFixed(1)).join()).sort().join(' ')
      if(used.has(id))continue
      // Down along it to where it lands, meets another way or ends: {pts, k the point it got to, h, s, landed}.
      const lay=async slope=>{
        const pts=[[...from,start]]
        let h=start,s=gone
        for(let k=1;k<line.length;k++){
          const [a,b]=[line[k-1],line[k]],l=long(a,b),n=Math.max(1,Math.ceil(l/STEP))
          for(let e=1;e<=n;e++){
            const x=a[0]+(b[0]-a[0])*e/n,z=a[1]+(b[1]-a[1])*e/n,g=await base(x,z),d=await deck(x,z)
            s+=l/n
            h=Math.max(h-slope*l/n,d==null?-Infinity:Math.min(d,h))
            pts.push([x,z,h<=g+.03?g:h])
            if(h<=g+.03)return {pts,k,h:g,s,landed:true,flat:await even(line,k,pts,w.width,base)}
          }
          if(s>most)return null
          const met=(await ways(b)).filter(o=>o!==w&&!o.passage)
          if(met.length||k===line.length-1)return {pts,k,h,s,met}
        }
      }
      let r=await lay(slope)
      if(!r)return null
      // One that lands by itself takes the gentlest slope on which it still does, however steep another has to be.
      if(r.landed)for(const v of slopes){if(v>=slope)break;const q=await lay(v);if(q?.landed){r=q;break}}
      for(let k=1;k<=r.k;k++)used.add([line[k-1],line[k]].map(q=>q.map(v=>v.toFixed(1)).join()).sort().join(' '))
      if(!r.landed){
        // Where other ways meet it they go down from there too; a carriageway has to be at this height.
        const b=line[r.k]
        if(r.k===line.length-1&&!r.met.some(o=>!o.bridge))return null
        // Another bridge that begins on the ground here.
        for(const o of r.met)if(o.bridge&&r.h-await base(...b)>.3&&await own(o,b)==null)return null
        todo.push({p:b,h:r.h,gone:r.s})
      }
      out.push({way:w,width:w.width,line:[...r.pts,...r.flat?.pts||[]],flat:r.flat?.long})
    }
  }
  return out
}
// B1927: a ramp is level across, the path beyond it leans with the ground: where that is a step of over 15 cm at an edge,
// the path lay folded there. The ramp goes on along the ground for up to 2.5 m, over which it eases into the ground's lean.
async function even(line,k,pts,width,base){
  if(line.length<2)return null
  const [x,z,h]=pts.at(-1),[a,b]=[line[k-1],line[k]],l=long(a,b)||1,r=width/2
  let lean=0
  for(const e of [r,-r])lean=Math.max(lean,Math.abs(await base(x+(b[1]-a[1])/l*e,z-(b[0]-a[0])/l*e)-h))
  if(lean<.15)return null
  const out=[];let left=2.5
  for(let j=k,at=[x,z];j<line.length&&left>.1;j++){
    const n=long(at,line[j]),m=Math.min(n,left)
    if(m>.1){const q=[at[0]+(line[j][0]-at[0])*m/n,at[1]+(line[j][1]-at[1])*m/n];out.push([...q,await base(...q)]);left-=m;at=q}
  }
  return left<2?{pts:out,long:+(2.5-left).toFixed(2)}:null
}
// The way down on the slope that does it on the fewest paths, the gentlest of those, at most `steepest`; the steep ones
// only where no gentle one gets down. Or null.
export async function wayDown(p,top,map,steepest=slopes.at(-1)){
  let best=null
  // Along the road deck first; where the path comes to a road before the deck is down, straight down.
  if(map.deck){
    const {deck,...plain}=map
    for(const slope of slopes.filter(v=>v<=steepest)){const found=await descend(p,top,slope,map);if(found)return found}
    map=plain
  }
  for(const slope of slopes){
    if(slope>steepest||best&&slope>gentle)break
    const found=await descend(p,top,slope,map)
    if(found&&(!best||found.length<best.length))best=found
    if(best?.length<2)break
  }
  return best
}
// B1901: the stretches past a footbridge's end that no one walks over: a path that leaves the edge of the road deck it
// rode, or goes over a wall or down the side of an embankment, stepped down by up to 0.7 m, and one that came to ground
// over the deck went under it. Every path that goes on from p, where the bridge is at height `top`, is looked at from one
// meeting of ways to the next, those that begin within `reach` metres. Where it is steeper than `sheer` it gets a line
// over the ground (a fill) that falls no steeper than the gentlest of `evens` that is down at its end; where paths alone
// meet there it may come to it higher and go down on over those. Only where the ground stands over the deck the path
// comes from is it cut down to the line (`cut`). Returns the pieces that differ from the page's heights as descend()
// does. found: the ways down already laid from there (descend()): the path has their heights.
export const evens=[1/8,.25,.4,.5],sheer=.52,reach=30
const near=.04
export async function evened(p,top,{ways,base,own=()=>null},found=[]){
  const high=async(w,q)=>{for(const r of found)if(r.way===w){const h=onLine(r.line,q);if(h!=null)return h}return own(w,q)}
  const out=[],used=new Set(),todo=[{p,h:top,gone:0}],pair=(a,b)=>[a,b].map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).sort().join(' ')
  while(todo.length){
    const {p:from,h:start,gone}=todo.shift()
    for(const w of await ways(from))if(isPath(w))for(let i=0;i<w.line.length;i++)if(same(w.line[i],from))for(const line of [w.line.slice(i),w.line.slice(0,i+1).reverse()]){
      if(line.length<2||used.has(pair(line[0],line[1])))continue
      // The page's heights along it, every 25 cm, up to where other ways meet it or it is far enough.
      const pts=[]
      let s=0,met=null
      for(let k=1;k<line.length&&!met;k++){
        const [a,b]=[line[k-1],line[k]],l=long(a,b),n=Math.max(1,Math.ceil(l*4))
        used.add(pair(a,b))
        for(let e=pts.length?1:0;e<=n;e++){
          const x=a[0]+(b[0]-a[0])*e/n,z=a[1]+(b[1]-a[1])*e/n,ground=await base(x,z),deck=await high(w,[x,z])
          pts.push({x,z,s:s+l*e/n,ground,deck,y:deck??ground})
          if(gone+s+l*e/n>reach+4&&deck==null){met=[];break}
        }
        s+=l
        if(!met){const others=(await ways(b)).filter(o=>o!==w&&!o.passage);if(others.length||k===line.length-1)met=others}
      }
      const end=pts.at(-1),open=met.length>0&&met.every(o=>!o.bridge&&o.width<4)
      const steep=k=>Math.abs(pts[k].y-pts[k-1].y)>((pts[k].deck==null)!==(pts[k-1].deck==null)?.12:Math.max(.1,sheer*(pts[k].s-pts[k-1].s)))
      let last=end.y
      if(Math.abs(start-pts[0].y)>.1||pts.some((q,k)=>k&&steep(k))){
        const lines=evens.map(k=>laid(pts,start,k,!gone)).filter(Boolean),h=lines.find(l=>l.at(-1)<end.y+near)??(open?lines.at(-1):null)
        if(h){last=h.at(-1);out.push(...await pieces(w,pts,h,own,base))}
      }
      if(met.length&&gone+end.s<reach)todo.push({p:[end.x,end.z],h:last,gone:gone+end.s})
    }
  }
  return out
}
// The heights of one stretch from `start`: over the ground and the decks it rides, and falling no steeper than `slope`
// either way from any of it. Null where that comes higher than the start, but for a path cut into the ground (cut).
function laid(pts,start,slope,cut){
  const n=pts.length,up=pts.map((q,k)=>k?q.y:start),d=k=>slope*(pts[k].s-pts[k-1].s)
  for(let k=1;k<n;k++)up[k]=Math.max(up[k],up[k-1]-d(k))
  for(let k=n-1;k>0;k--)up[k-1]=Math.max(up[k-1],up[k]-d(k))
  if(up[0]<start+near&&pts.every((q,k)=>q.deck==null||q.ground<q.deck+near&&up[k]<q.deck+near))return up
  if(!cut||pts[0].deck==null)return null
  // From the deck, which holds it down, up through the ground over it.
  const low=pts.map((q,k)=>k?q.deck??Infinity:start)
  for(let k=1;k<n;k++)low[k]=Math.min(low[k],low[k-1]+d(k))
  for(let k=n-1;k>0;k--)low[k-1]=Math.min(low[k-1],low[k]+d(k))
  return up.map((h,k)=>Math.min(h,low[k]))
}
// The height of a line [[x,z,h],…] at a point on it, or null off it.
function onLine(line,[x,z]){
  for(let k=1;k<line.length;k++){
    const [a,b]=[line[k-1],line[k]],dx=b[0]-a[0],dz=b[1]-a[1],f=((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)
    if(f>-.001&&f<1.001&&Math.hypot(a[0]+dx*f-x,a[1]+dz*f-z)<.02)return a[2]+(b[2]-a[2])*f
  }
  return null
}
// B1906: a path that leaves a road's deck over its long side at a slant hangs over the edge with one half before its middle
// does, and that half lay folded down to the ground: the piece starts (and ends) where the whole path is on the deck.
const slant=8
async function pieces(w,pts,h,own,base){
  const hangs=async k=>{
    if(pts[k].deck==null)return false
    const a=pts[Math.max(0,k-1)],b=pts[Math.min(pts.length-1,k+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,r=w.width/2
    for(const e of [r,-r])if(await own(w,[pts[k].x+(b.z-a.z)/l*e,pts[k].z-(b.x-a.x)/l*e])==null)return true
    return false
  }
  const n=pts.length,off=k=>Math.abs(h[k]-pts[k].y)>near||pts[k].ground>h[k]+near,out=[]
  for(let k=0;k<n;k++){
    if(!off(k))continue
    let e=k;while(e<n-1&&off(e))e++
    let a=Math.max(0,k-1),b=e
    while(a>0&&pts[k].s-pts[a-1].s<slant&&await hangs(a))a--
    while(b<n-1&&pts[b+1].s-pts[e].s<slant&&await hangs(b))b++
    const run=pts.slice(a,b+1).map((q,i)=>({...q,h:h[a+i]}))
    // A hand's breadth is no step.
    if(run.length>1&&run.some(q=>Math.abs(q.h-q.y)>.1||q.ground>q.h+.1)){
      const cut=run.some(q=>q.ground>q.h+near),line=run.map(q=>[q.x,q.z,q.h]),free=pts.slice(b),stop=free.findIndex(q=>q.deck!=null)
      const on=cut||stop===0||b>=n-1?null:await even(free.slice(0,stop<0?undefined:stop).map(q=>[q.x,q.z]),1,line,w.width,base)
      out.push({way:w,width:w.width,line:[...line,...on?.pts||[]],cut,flat:on?.long})
    }
    k=e
  }
  return out
}
// B1901: how high a footbridge's end has to stand on a steep bank, whose ground at the very end is already half way down
// to the water: as high as a slope of 1 in 4 comes to it from the path within 4 m. ground: the height at the end.
export async function onBank(p,ground,{ways,base}){
  let h=ground
  for(const w of await ways(p)){
    if(w.bridge||w.passage)continue
    if(!isPath(w))return ground
    for(let k=0;k<w.line.length;k++)if(same(w.line[k],p))for(const line of [w.line.slice(k),w.line.slice(0,k+1).reverse()]){
      let s=0
      for(let k=1;k<line.length&&s<4;k++){
        const [a,b]=[line[k-1],line[k]],l=long(a,b)
        for(let e=.5;e<=l&&s+e<=4;e+=.5)h=Math.max(h,await base(a[0]+(b[0]-a[0])*e/l,a[1]+(b[1]-a[1])*e/l)-(s+e)/4)
        s+=l
      }
    }
  }
  return h-ground>.15?h:ground
}
// B1906: how high a footbridge's end has to stand by the water. The elevation model has many a path on the shore of a lake
// lower than the lake itself, and the ground under a path is never carved (water-level-rules.js): the bridge ended under
// the water's surface beside it. The end stands `dry` metres over the highest water within a metre of it, and the path
// comes down from there (evened()). Only where paths alone go on. top: its height so far; water(x,z): the level where
// water stands over the ground, else null.
export const dry=.2
export async function onShore(p,top,width,{ways,water}){
  const on=(await ways(p)).filter(w=>!w.bridge)
  if(on.some(w=>!isPath(w)))return top
  const r=width/2+1,over=on.length?dry:dry/2
  let h=top
  // Where nothing goes on there is no way down: only over the water at the very end, no more than a small step.
  for(let k=-1;k<(on.length?8:0);k++){
    const a=k*Math.PI/4,level=await water(p[0]+(k<0?0:Math.cos(a)*r),p[1]+(k<0?0:Math.sin(a)*r))
    if(level!=null)h=Math.max(h,level+over)
  }
  return h
}
// A piece as a line of the tile's grades: a deck a little wider than the path, which the path rides from its end to its
// end (abut) though it goes on. It starts a hand's breadth back on the bridge, so the point they share is on both.
export function rampLine({width,line,cut,flat},id){
  const keep=[line[0]]
  for(let k=1;k<line.length;k++){
    const a=keep.at(-1),b=line[k],c=line[k+1]
    if(c){
      const l=long(a,b),m=long(a,c),f=m?l/m:0
      if(m<24&&Math.hypot(a[0]+(c[0]-a[0])*f-b[0],a[1]+(c[1]-a[1])*f-b[1])<.03&&Math.abs(a[2]+(c[2]-a[2])*f-b[2])<.02)continue
    }
    keep.push(b)
  }
  const [a,b]=keep,l=long(a,b)||1,total=keep.reduce((s,p,k)=>k?s+long(keep[k-1],p):0,0)
  keep[0]=[a[0]-(b[0]-a[0])*.05/l,a[1]-(b[1]-a[1])*.05/l,a[2]]
  return {kind:'deck',foot:true,default:true,id,name:'path',width:+(width+.6).toFixed(1),blend:[0,flat||0],abut:[Math.ceil(total),Math.ceil(total)],...cut&&{cut:true},line:keep.map(([x,z,h])=>[+x.toFixed(2),+z.toFixed(2),+h.toFixed(2)])}
}
