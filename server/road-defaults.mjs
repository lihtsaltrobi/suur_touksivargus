// B1425: an OSM road bridge over a car road or a railway that no measured crossing in grades.json covers gets
// a default in the grades format, as B1415 does for rails. The 18.75 m elevation model blurs both the
// embankments and the cut under a bridge, so the game laid most of them at grade. The default: the road
// under it cut down to the line between the model 60 m either side where the model filled the gap, the deck
// level at lift over the highest road under it (or the higher abutment) and on 8 m over each abutment, an
// earth ramp (a ground line) along every road going on from each end, and one up each road joining a ramp.
// Everything but the deck follows the ground, so the joins have no steps.
import {nearest} from '../public/grades.js'
import {gridHeight} from './rail-defaults.mjs'
import {wet} from '../public/water-rules.js'

// B2060: where the model has the real banks at both ends (`bank` over what passes under, or more), room is enough: the deck lies
// on them and makes no hill higher than they are.
export const lift=5.5,railLift=6.5,room=5,railRoom=6,bank=3,tilt=.05,side=60,margin=30,abut=8
const size=300,group=40,grade=1/14
// B2097: a measured deck (tools/pack-viaducts.mjs) counts where it stands this high over what passes under it, or higher.
export const topRoom=c=>c.rail?5:4

const len=line=>line.reduce((s,p,k)=>k?s+Math.hypot(p[0]-line[k-1][0],p[1]-line[k-1][1]):0,0)
const unit=(p,q)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return [(q[0]-p[0])/l,(q[1]-p[1])/l]}
const same=(p,q)=>Math.abs(p[0]-q[0])<.6&&Math.abs(p[1]-q[1])<.6
const car=w=>w.width>=4&&!w.passage
// A way under a bridge: a street or bigger (not a service road or track), tunnels included.
const below=w=>w.width>=5.5&&!w.bridge
// B958: a 4 m way (a track or service road) counts under a bridge a street wide or more that does not cross water: the
// farm and service underpasses of the ring road and the highways, which lay at grade. Over a river such a way is most
// often a track along its bank (roadDefaults() asks the water).
const narrow=w=>w.width>=4&&w.width<5.5&&!w.bridge&&!w.passage
// B958: pavement and cycle bridges mapped beside a car bridge, within `beside` metres of its line and heading along it,
// share its deck: it is made wide enough to carry them, as is each ramp, instead of their own spans lying in the cut.
export const beside=12
const foot=w=>w.bridge&&w.width<4
const sig=line=>line.length+'|'+line[0].map(Math.round)+'|'+line.at(-1).map(Math.round)

// Where segments ab and cd cross: the point and the fraction along ab.
function cross([ax,az],[bx,bz],[cx,cz],[dx,dz]){
  const rx=bx-ax,rz=bz-az,sx=dx-cx,sz=dz-cz,den=rx*sz-rz*sx
  if(Math.abs(den)<1e-9)return null
  const t=((cx-ax)*sz-(cz-az)*sx)/den,u=((cx-ax)*rz-(cz-az)*rx)/den
  return t>=0&&t<=1&&u>=0&&u<=1?[ax+rx*t,az+rz*t]:null
}

// The ways going on from `at`: each with its line from there and how straight on it heads along dir (cosine).
export function branches(ways,at,dir,used){
  const out=[]
  for(const w of ways){
    if(used.has(w))continue
    const k=w.line.findIndex(p=>same(p,at))
    if(k<0)continue
    for(const line of [w.line.slice(k),w.line.slice(0,k+1).reverse()]){
      if(line.length<2)continue
      const [u,v]=unit(at,line[1])
      out.push({c:u*dir[0]+v*dir[1],w,line})
    }
  }
  return out.sort((a,b)=>b.c-a.c)
}

// Follow the ways on from `at` heading along dir for up to `want` metres, the straightest way at each joint
// (a way may go on through the joint), or first the given branch. Returns the points past `at`.
export function walk(ways,at,dir,want,used=new Set(),first=null){
  const out=[]
  let d=dir,left=want
  while(left>0){
    const best=first||branches(ways,at,d,used)[0]
    first=null
    if(!best||best.c<.5)break // no way on, or only a turn off
    used.add(best.w)
    for(const p of best.line.slice(1)){
      const l=Math.hypot(p[0]-at[0],p[1]-at[1])
      if(l<1e-3)continue
      if(l>=left){out.push([at[0]+(p[0]-at[0])*left/l,at[1]+(p[1]-at[1])*left/l]);return out}
      d=[(p[0]-at[0])/l,(p[1]-at[1])/l];left-=l;at=p;out.push(p)
    }
  }
  return out
}

// Bridge pieces cut at tile seams joined back where their ends meet and they share a name.
export function chains(pieces){
  const out=[],used=new Set()
  for(const p of pieces){
    if(used.has(p))continue
    used.add(p)
    let line=p.line.slice(),drawn=p.drawn
    for(let grow=true;grow;){
      grow=false
      for(const q of pieces){
        if(used.has(q)||(q.name||'')!==(p.name||''))continue
        if(same(q.line[0],line.at(-1)))line=[...line,...q.line.slice(1)]
        else if(same(q.line.at(-1),line[0]))line=[...q.line,...line.slice(1)]
        else continue
        if(q.drawn)drawn=Math.max(drawn||0,q.drawn)
        used.add(q);grow=true
      }
    }
    out.push({line,width:p.width,name:p.name||'',...drawn&&{drawn}})
  }
  return out
}

// What a bridge crosses: each point where a way or track under it meets its line, at least 2 m in from the ends.
export function crossings(bridge,ways,rails=[],small=false){
  const out=[],b=bridge.line,total=len(b)
  const under=[...ways.filter(w=>below(w)||small&&narrow(w)).map(w=>({line:w.line,width:w.width,rail:false,way:w})),...rails.map(line=>({line,width:3.3,rail:true}))]
  for(const u of under)for(let k=1;k<u.line.length;k++)for(let i=1;i<b.length;i++){
    const p=cross(b[i-1],b[i],u.line[k-1],u.line[k])
    if(!p)continue
    const s=len([...b.slice(0,i),p])
    if(s<2||s>total-2)continue
    // B1939: a way that ends on the bridge joins it, it does not pass under it.
    if(!u.rail&&[u.line[0],u.line.at(-1)].some(e=>same(e,p)&&b.some(q=>same(q,e))))continue
    if(out.some(c=>Math.hypot(c.at[0]-p[0],c.at[1]-p[1])<1&&c.rail===u.rail))continue
    out.push({at:p,k,dir:unit(u.line[k-1],u.line[k]),width:u.width,rail:u.rail,line:u.line,way:u.way})
  }
  return out
}

// The ground under a crossing: the elevation model along the road under it, cut down to the straight line
// between the model `side` metres either side where the model rises over it (a filled gap). ground(x,z) is
// the model in metres above sea. Returns the road's line [[x,z,H]…] and its height at the crossing.
// B2097: streets: those with a measured profile of their own ({w,edge,line}, tools/pack-viaducts.mjs), and the height that has where c crosses.
export function laidAt(streets,c){
  if(c.rail)return null
  for(const s of streets){const p=nearest(s.line.map(q=>[...q,0]),...c.at);if(p?.d<.5)return p.h}
  return null
}
export async function cutLine(c,ways,ground){
  const others=ways.filter(w=>car(w)&&!w.bridge)
  // Along the way itself from the crossing, then on along the ways joining it.
  const along=dir=>{
    const pts=[]
    let at=c.at,left=side
    for(const p of dir>0?c.line.slice(c.k):c.line.slice(0,c.k).reverse()){
      const l=Math.hypot(p[0]-at[0],p[1]-at[1])
      if(l<1e-3)continue
      if(l>=left){pts.push([at[0]+(p[0]-at[0])*left/l,at[1]+(p[1]-at[1])*left/l]);return pts}
      left-=l;at=p;pts.push(p)
    }
    const d=pts.length?unit(pts.length>1?pts.at(-2):c.at,pts.at(-1)):c.dir.map(v=>v*dir)
    if(!c.rail)pts.push(...walk(others,at,d,left,new Set([c.way])))
    return pts
  }
  const path=[...along(-1).reverse(),c.at,...along(1)]
  // Sample every 10 m.
  const pts=[]
  let s=0
  for(let k=0;k<path.length;k++){
    if(k)s+=Math.hypot(path[k][0]-path[k-1][0],path[k][1]-path[k-1][1])
    pts.push([...path[k],s])
  }
  const total=s,at=pts[path.indexOf(c.at)][2],line=[]
  for(let k=0;k<pts.length;k++){
    const [x,z,s0]=pts[k]
    line.push([x,z,s0])
    const next=pts[k+1]
    if(next)for(let t=Math.ceil((s0+1e-6)/10)*10;t<next[2];t+=10){const f=(t-s0)/(next[2]-s0);line.push([x+(next[0]-x)*f,z+(next[1]-z)*f,t])}
  }
  const ha=await ground(...line[0]),hb=await ground(...line.at(-1)),out=[]
  for(const [x,z,s0] of line){
    const m=await ground(x,z),base=total?ha+(hb-ha)*s0/total:m
    out.push([+x.toFixed(1),+z.toFixed(1),+Math.min(m,base).toFixed(2),s0])
  }
  const h=out.reduce((b,p)=>Math.abs(p[3]-at)<Math.abs(b[3]-at)?p:b)[2]
  return {line:out.map(p=>p.slice(0,3)),h,model:await ground(...c.at),length:total}
}

// B2060: the streets under a railway bridge (rail-defaults.mjs), each with its cut: line, height and width.
export async function underRails(line,ways,ground,streets=[]){
  return Promise.all(crossings({line},ways,[],true).map(async c=>{
    const h=laidAt(streets,c)
    return {at:c.at,width:c.width,...h==null?await cutLine(c,ways,ground):{h,model:h}} // B2097: such a one needs no cut
  }))
}

// One bridge's own default: the deck it needs and the lines that carry it, or null when the model already
// gives the road under it room (both abutments high enough) or nothing passes under it.
// B2097: top: its measured deck (topOf()), or null: that one it gets, where it stands high enough over all that passes under it.
export async function ownDefault(bridge,ways,rails,ground,small=false,top=null,streets=[]){
  const list=crossings(bridge,ways,rails,small)
  if(!list.length)return null
  // The abutments of this bridge and of the bridges beside it over the same road.
  const b=bridge.line,ends=ways.filter(w=>w.bridge&&car(w)).flatMap(w=>[w.line[0],w.line.at(-1)]).concat([b[0],b.at(-1)]),cuts=[],filled=[]
  let need=-Infinity,least=-Infinity,deep=-Infinity,fits=!!top
  for(const c of list){
    const cut=await cutLine(c,ways,ground),laid=laidAt(streets,c)
    if(laid!=null)cut.h=laid
    // Always a cut, also where the model leaves the road be: it wins over the ramps' side slopes, so the road
    // under keeps its height. Its shoulder ends 1 m short of the nearer abutment, so the road on the bridge
    // end keeps the deck's.
    const half=(c.width+1)/2,end=Math.min(...ends.map(e=>nearest(cut.line.map(p=>[...p,0]),...e).d))
    need=Math.max(need,cut.h+(c.rail?railLift:lift));least=Math.max(least,cut.h+(c.rail?railRoom:room));deep=Math.max(deep,cut.h)
    fits&&=nearest(top,...c.at).h-cut.h>=topRoom(c)
    if(laid==null)filled.push(cut.model-cut.h)
    if(laid==null)cuts.push({kind:'road',name:c.rail?'rail cut':'cut',width:c.width+1,shoulder:+Math.max(.5,Math.min(4.5,end-half-1)).toFixed(1),blend:10,line:cut.line,default:true})
  }
  // The ground at each end, and over the abutment the deck runs on across (none of it may stand over the deck).
  const high=await Promise.all([[b[0],b[1]],[b.at(-1),b.at(-2)]].map(async([e,n])=>{
    const d=unit(n,e)
    return Math.max(...await Promise.all([0,abut/2,abut].map(t=>ground(e[0]+d[0]*t,e[1]+d[1]*t))))
  }))
  if(Math.min(...high)>=deep+bank)need=least
  // B2097: nor may the measured deck end over the coarse ground's banks or under them.
  const lies=!fits||(await Promise.all([[b[0],top[0]],[b.at(-1),top.at(-1)]].map(async([p,t])=>Math.abs(await ground(...p)-t[2])))).every(d=>d<.7)
  if(lies&&Math.min(...high)>=need){
    // B1939: room enough by its ends, but the model may still fill the gap between them: then the road under it is cut free.
    // B2060: now that the banks are where they are, most bridges have them, and the cut's side slopes took the ground from
    // under the ends of a short one: it keeps a deck and ramps on its banks, which hold them.
    const full=cuts.filter((c,k)=>filled[k]>.3)
    // Not a bridge whose own ends the model lays lower than its banks: that one hangs too low without a deck.
    if(!full.length&&Math.min(...await Promise.all([b[0],b.at(-1)].map(p=>ground(...p))))>=need-.5)return null
  }
  const under=list.map(c=>c.way).filter(Boolean)
  if(fits){const ends=[top[0][2],top.at(-1)[2]];return {need:Math.min(...ends),high:ends,cuts,under,top}}
  return {need,high,cuts,under}
}
// B2097: the measured deck a bridge lies on (tops: the lines of server/viaducts.json.gz), from the end where the bridge begins to
// the other, each over its abutment, as [[x,z,H,s]…]; null where none is known.
export function topOf(tops,bridge){
  const b=bridge.line,on=t=>t.every(p=>nearest(b.map(q=>[...q,0,0]),p[0],p[1]).d<abut+1)&&b.every(p=>nearest(t.map(q=>[...q,0]),...p)?.d<1)
  const t=tops.find(t=>Math.abs(t[0][0]-b[0][0])+Math.abs(t[0][1]-b[0][1])<2*abut&&on(t)||Math.abs(t.at(-1)[0]-b[0][0])+Math.abs(t.at(-1)[1]-b[0][1])<2*abut&&on(t))
  if(!t)return null
  const far=p=>Math.hypot(p[0]-b[0][0],p[1]-b[0][1]);let s=0
  return (far(t[0])<=far(t.at(-1))?t:t.toReversed()).map(([x,z,h],k,l)=>[x,z,h,k?s+=Math.hypot(x-l[k-1][0],z-l[k-1][1]):0])
}

// The direction of a line's piece closest to x,z.
function heading(line,x,z){
  let best=Infinity,u=[1,0]
  for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1],[bx,bz]=line[i],dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz
    if(l2<1e-4)continue
    const f=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l2)),d=Math.hypot(x-ax-dx*f,z-az-dz*f)
    if(d<best){best=d;u=unit(line[i-1],line[i])}
  }
  return u
}
// B958: the half width a bridge's deck needs: its carriageway (B1927: as wide as the page draws it, drawn) and a metre each side, or out to the far edge of the
// pavement and cycle bridges beside it (every point within `beside` metres of its line, every piece heading along it).
export function deckHalf(bridge,ways){
  let half=(bridge.drawn||bridge.width)/2+1
  const b=bridge.line.map(p=>[...p,0,0])
  for(const w of ways){
    if(!foot(w)||w.line.length<2)continue
    const d=w.line.map(p=>nearest(b,...p)?.d??Infinity)
    if(d.some(v=>v>beside))continue
    const runs=w.line.slice(1).every((q,i)=>{
      const p=w.line[i],l=Math.hypot(q[0]-p[0],q[1]-p[1])
      if(l<1)return true
      const u=heading(bridge.line,(p[0]+q[0])/2,(p[1]+q[1])/2)
      return Math.abs((q[0]-p[0])*u[0]+(q[1]-p[1])*u[1])/l>.9
    })
    if(runs)half=Math.max(half,Math.max(...d)+w.width/2+.5)
  }
  return +half.toFixed(1)
}

// B2060: the deck's height at each end of a bridge: as high as the bank there and as what passes under it needs, not as the
// higher bank all along, which made a hill of the lower one; falling no steeper than `tilt`. beside: the bridges side by side
// with it ([line, own]), whose nearer ends count too, so that they lie as one.
export function deckEnds(line,own,beside=[]){
  const all=[[line,own],...beside],need=Math.max(...all.map(([,o])=>o.need)),far=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
  const [a,b]=[line[0],line.at(-1)].map(e=>Math.max(need,...all.map(([l,o])=>o.high[far(l[0],e)<=far(l.at(-1),e)?0:1])))
  const most=Math.max(a,b)-tilt*len(line)
  return [Math.max(a,most),Math.max(b,most)]
}

// The lines of a bridge at the deck heights D of its ends: the deck over its own way, a ramp on from each low end, and a ramp
// up each road joining a ramp to the height it meets it at. ground(x,z) is the model in metres above sea.
export async function deckLines(bridge,own,D,ways,id,ground){
  const b=bridge.line,width=2*deckHalf(bridge,ways),out=[],roads=ways.filter(car),name=bridge.name||'bridge'
  // The deck runs on over each abutment (grades.js abutment()), where the ground mesh slopes into the cut.
  const [s,e]=[unit(b[1],b[0]),unit(b.at(-2),b.at(-1))],on=[[b[0][0]+s[0]*abut,b[0][1]+s[1]*abut],...b,[b.at(-1)[0]+e[0]*abut,b.at(-1)[1]+e[1]*abut]]
  const run=[0];for(let k=1;k<b.length;k++)run.push(run[k-1]+Math.hypot(b[k][0]-b[k-1][0],b[k][1]-b[k-1][1]))
  const H=own.top?b.map(p=>nearest(own.top,...p).h):run.map(l=>D[0]+(D[1]-D[0])*l/(run.at(-1)||1))
  out.push({kind:'deck',name,width,blend:[0,0],abut:[abut,abut],default:true,id,line:own.top?own.top.map(p=>p.slice(0,3)):on.map(([x,z],k)=>[+x.toFixed(1),+z.toFixed(1),+H[Math.max(0,Math.min(b.length-1,k-1))].toFixed(2)])})
  // No ramp along the bridge itself or the roads under it.
  const taken=new Set([...ways.filter(w=>w.bridge&&w.line.every(p=>nearest(b.map(q=>[...q,0,0]),...p)?.d<1)),...own.under||[]])
  const ramp=async(from,first,dir,top,want,flat,joins)=>{
    let used
    const lay=want=>{
      used=new Set(taken)
      const line=[from,...walk(roads,from,dir,want,used,first)]
      // No way on (the map stops there): the ramp runs straight on.
      if(line.length<2)line.push([from[0]+dir[0]*want,from[1]+dir[1]*want])
      return line
    }
    let line=lay(want)
    // B958: long enough for the ground where it ends, not only at the abutment: a short ramp from a high end (or a
    // ramp up a joining road) that ends where the ground has fallen away would fall steeper than the grade.
    for(let k=0;k<3;k++){
      const l=len(line),g=await ground(...line.at(-1)),fits=flat+(top-g)/grade
      if(fits<=l+2||want>=150)break
      want=Math.min(150,Math.max(want,fits+5))
      line=lay(want)
    }
    for(const w of used)taken.add(w)
    // Level as far as the deck runs on, then down to the ground.
    // B1927: and as wide as the street on it, which is often wider than the bridge's (a turning lane, two ways in one): its
    // edge hung down the ramp's side.
    const l=len(line),fall=Math.max(5,l-flat)
    out.push({kind:'ground',name:name+' ramp',width:Math.max(width,(first?.w.drawn||first?.w.width||0)+2),blend:[0,+fall.toFixed(1)],default:true,id,line:line.map(([x,z])=>[+x.toFixed(1),+z.toFixed(1),+top.toFixed(2)])})
    if(!joins)return
    let at=0
    for(let k=1;k<line.length;k++){
      at+=Math.hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1])
      for(const arm of branches(roads,line[k],[0,0],taken)){
        if(taken.has(arm.w))continue
        const g=await ground(...line[k]),h=g+(top-g)*Math.min(1,(l-at)/fall)
        if(h-g<.5)continue
        taken.add(arm.w)
        await ramp(line[k],{...arm,c:1},unit(line[k],arm.line[1]),h,Math.max(20,Math.min(150,(h-g)/grade)),0,false)
      }
    }
  }
  for(const [end,next,high,top] of [[b[0],b[1],own.high[0],D[0]],[b.at(-1),b.at(-2),own.high[1],D[1]]]){
    const h=own.top?await ground(...end):high // B2097: `high` is the deck's own end there
    // A short one even where the end stands high enough: it holds the abutment against the cut's side slopes.
    // B958: level on past the deck's rounded end (half its width past the line's end), so a car leaving the deck
    // there meets the ramp at the deck's height, not a step lower.
    const flat=abut+width/2+1,want=(top-h<.3?20:Math.max(40,Math.min(150,(top-h)/grade)))+flat-abut,dir=unit(next,end)
    // Every way going on from the end gets a ramp (a fork right at the abutment climbs both arms).
    const arms=branches(roads,end,dir,taken).filter(b=>b.c>=.3)
    for(const a of arms)taken.add(a.w)
    if(!arms.length)await ramp(end,null,dir,top,want,flat,true)
    for(const a of arms)await ramp(end,{...a,c:1},dir,top,want,flat,true)
  }
  // B1939: and every street that joins the bridge between its ends (two bridges that meet are one line here).
  for(let k=1;k<b.length-1;k++)for(const a of branches(roads,b[k],[0,0],taken)){
    if(a.w.bridge||taken.has(a.w)||!same(a.line[0],b[k])||!(same(a.w.line[0],b[k])||same(a.w.line.at(-1),b[k])))continue
    const flat=width/2+1,g=await ground(...a.line.at(-1))
    if(H[k]-g<.5)continue
    taken.add(a.w)
    await ramp(b[k],{...a,c:1},unit(b[k],a.line[1]),H[k],Math.max(20,Math.min(150,(H[k]-g)/grade))+flat,flat,true)
  }
  out.push(...own.cuts.map(c=>({...c,id})))
  return out
}

// Per-tile lookup. ways(i,j): a tile's archived ways; rails(i,j): its track runs; grid(i,j): its elevation grid
// or null (then the bridge stays as it was and is asked again next time); measured: the grades.json lines in
// game [x,z,H]. A bridge any measured line comes near is left to it. water(i,j): B958, a tile's ponds and rivers
// (flat [x,z,…] rings in game metres) or null when unknown; without it no 4 m way counts under a bridge.
// tops, streets: B2097, the measured decks and streets (server/viaducts.json.gz); a tile gets the latter as they are.
export function roadDefaults({ways,rails=()=>[],grid,measured=[],water=null,tops=[],streets=[]}){
  const tileWays=new Map(),own=new Map(),done=new Map()
  const waysAt=(i,j)=>{
    const k=i+','+j
    if(!tileWays.has(k)){if(tileWays.size>400)tileWays.delete(tileWays.keys().next().value);tileWays.set(k,Promise.resolve(ways(i,j)).then(w=>w||[]))}
    return tileWays.get(k)
  }
  // The ways and tracks of the tiles around a point, each once.
  const around=async(x,z,r=1)=>{
    const i=Math.round(x/size),j=Math.round(z/size),seen=new Set(),out=[],tracks=[]
    for(let u=i-r;u<=i+r;u++)for(let v=j-r;v<=j+r;v++){
      for(const w of await waysAt(u,v)){const s=sig(w.line)+w.bridge;if(!seen.has(s)){seen.add(s);out.push(w)}}
      for(const t of rails(u,v)||[]){const s='r'+sig(t);if(!seen.has(s)){seen.add(s);tracks.push(t)}}
    }
    return {ways:out,tracks}
  }
  const ground=async(x,z)=>{
    const i=Math.round(x/size),j=Math.round(z/size),g=await grid(i,j)
    if(!g)throw Error('no ground')
    return gridHeight(g,i*size,j*size,x,z)
  }
  const mid=line=>line[Math.floor(line.length/2)]
  // B958: whether 4 m ways count under a bridge: a street-wide one whose middle (its ends' 10 % off) crosses no water
  // the tiles know of. Unknown water counts as water.
  const smalls=new Map()
  // Only a bridge a 4 m way passes under asks (the water may come from the network).
  const smallOf=(bridge,ways,tracks)=>{
    if(!water||bridge.width<5.5||!crossings(bridge,ways,tracks,true).some(c=>c.way&&narrow(c.way)))return false
    const key=sig(bridge.line)
    if(!smalls.has(key))smalls.set(key,(async()=>{
      const b=bridge.line,total=len(b)
      for(let s=0,k=1,at=0;k<b.length;k++){
        const l=Math.hypot(b[k][0]-b[k-1][0],b[k][1]-b[k-1][1])
        for(;s<=at+l;s+=2){
          if(s<total*.1||s>total*.9)continue
          const f=l?(s-at)/l:0,x=b[k-1][0]+(b[k][0]-b[k-1][0])*f,z=b[k-1][1]+(b[k][1]-b[k-1][1])*f
          const ponds=await water(Math.round(x/size),Math.round(z/size))
          if(!ponds||wet(ponds,x,z))return false
        }
        at+=l
      }
      return true
    })().catch(()=>false))
    return smalls.get(key)
  }
  const near=(bridge,list)=>measured.some(g=>list.some(c=>nearest(g.line,...c.at)?.d<=g.width/2+15)||bridge.line.every(p=>nearest(g.line,...p)?.d<=g.width/2))
  // A bridge's own need, cached by its line.
  const ownOf=async bridge=>{
    const key=sig(bridge.line)
    if(!own.has(key))own.set(key,(async()=>{
      const {ways,tracks}=await around(...mid(bridge.line)),small=await smallOf(bridge,ways,tracks)
      if(near(bridge,crossings(bridge,ways,tracks,small)))return null
      return ownDefault(bridge,ways,tracks,ground,small,topOf(tops,bridge),streets)
    })().catch(()=>{own.delete(key);return undefined}))
    return own.get(key)
  }
  // Bridges around a point, joined across tile seams; car bridges only (no footbridges).
  const bridgesAround=async(x,z)=>chains((await around(x,z)).ways.filter(w=>w.bridge&&car(w)))
  // The final lines of a bridge: one deck height for the bridges side by side over the same road.
  const linesOf=async bridge=>{
    const key=sig(bridge.line)
    if(!done.has(key))done.set(key,(async()=>{
      const mine=await ownOf(bridge)
      if(mine===undefined)throw Error('no ground')
      if(!mine)return []
      const {ways,tracks}=await around(...mid(bridge.line)),at=crossings(bridge,ways,tracks,await smallOf(bridge,ways,tracks)).map(c=>c.at)
      const beside=[]
      for(const other of await bridgesAround(...mid(bridge.line))){
        if(sig(other.line)===key)continue
        const theirs=crossings(other,ways,tracks,await smallOf(other,ways,tracks))
        if(!theirs.some(c=>at.some(p=>Math.hypot(p[0]-c.at[0],p[1]-c.at[1])<group)))continue
        const o=await ownOf(other)
        if(o===undefined)throw Error('no ground')
        if(o)beside.push([other.line,o])
      }
      return deckLines(bridge,mine,mine.top?mine.high:deckEnds(bridge.line,mine,beside),ways,'road-default-'+key,ground)
    })().catch(()=>{done.delete(key);return []}))
    return done.get(key)
  }
  const laid=streets.map(s=>({kind:'road',name:'street',width:s.w,shoulder:s.edge,blend:s.blend,line:s.line}))
  const reaches=(g,i,j)=>{
    const r=g.width/2+margin,x0=i*size-size/2-r,x1=i*size+size/2+r,z0=j*size-size/2-r,z1=j*size+size/2+r
    return g.line.some(([x,z],k)=>{
      const [u,v]=g.line[k+1]||[x,z]
      return Math.max(x,u)>=x0&&Math.min(x,u)<=x1&&Math.max(z,v)>=z0&&Math.min(z,v)<=z1
    })
  }
  return async(i,j)=>{
    const lines=(await Promise.all((await bridgesAround(i*size,j*size)).map(linesOf))).flat().concat(laid)
    return lines.filter(g=>reaches(g,i,j))
  }
}
