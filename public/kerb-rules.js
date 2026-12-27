// B1618: the street's edge as it stands. A raised granite kerb (KERB.rise over the carriageway) wherever a street has a
// pavement, the pavement falling back to the ground towards its outer edge (a cross fall of a few percent), so it meets
// the grass and the paths flush. The kerb drops flush where it meets another carriageway (a side street's mouth, a
// drive), at a pedestrian crossing (the B1278 dropped kerb with its warning tiles), at the end of a pavement and at a
// bridge's end, over KERB.ease metres. How wide a pavement is goes by the street's class and district (walkWidth), and
// what fills the strip between the pavement and a house's wall by the house's type (frontage).
// One function, field(), gives the lift at any point: streets.js lays the pavements, kerbs and the kerb's granite face
// with it, so they cost no draw call, and footing() (streets.js) stands everyone on it, so nothing sinks or floats.
// Pure, for streets.js and the tests.
import {roadClass} from './jams-rules.js'
import {late,finish} from './build-steps.js'
import {look} from './road-surface.js'
import {prewar} from './housing-rules.js'
import {flareAt,flared,filledAt,ISLAND} from './street-edge-rules.js'

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}

// Metres. rise: the kerb's face over the carriageway (the asphalt lies .074 over the ground, the kerb's top .067 +
// rise); stone: the granite kerb's width, level at the full rise; ease: how far the kerb takes to drop flush beside
// another carriageway (from in to in+ease metres from its asphalt), cross: past a crossing's dropped kerb, end: before
// a pavement that ends, bridge: off a bridge's or deck's end; inside: how far into a carriageway its edge still counts
// as the kerb (rounding of the strips' corners); parallel: the cosine past which another carriageway runs along the
// street and not into it (a fork, the next way of the same street).
export const KERB={rise:.14,stone:.5,ease:[.3,1.9],cross:1.5,end:1.5,bridge:2.5,inside:.05,parallel:.82}
// The pavement's width (metres from the carriageway): OSM sidewalk:width where a way carries one, else by class.
// min/max bound it; narrow: a side street of under 8.5 m (Kalamaja's 7-8 m streets); street: other streets; town:
// a street in the pre-war stone centre; arterial and main roads, wider in the centre; old: the Old Town's lanes.
export const WALK={min:1.2,max:6,old:1.5,narrow:1.8,street:2,town:2.6,townWide:3,arterial:3,main:4,centre:5}
const OLD=new Set(['Vanalinna asum'])
export function walkWidth(way,labels=[]){
  const own=Number(way?.sidewalk)
  if(own>0)return clamp(own,WALK.min,WALK.max)
  const [,,,quarter='']=labels,cls=roadClass(way),core=prewar.has(quarter)
  if(OLD.has(quarter))return WALK.old
  if(cls==='main')return core?WALK.centre:WALK.main
  if(cls==='arterial')return core?WALK.main:WALK.arterial
  if(core)return way.width>=8?WALK.townWide:WALK.town
  return way.width<8.5?WALK.narrow:WALK.street
}
// The kerb's lift (0..1 of KERB.rise) e metres out from the carriageway on a pavement W metres wide: level over the
// granite, then falling evenly to nothing at the pavement's outer edge (at 2 m for a narrower one).
export function profile(e,W=2){
  if(!(e>=0))return 0
  if(e<=KERB.stone)return 1
  return clamp(1-(e-KERB.stone)/(Math.max(W,2)-KERB.stone))
}
// How much of the kerb stands e2 metres from another carriageway's asphalt.
export const eased=e2=>smooth(KERB.ease[0],KERB.ease[1],e2)

// What fills the strip between a pavement's outer edge and a house's wall `gap` metres further out, by the house's
// type (housing-rules.js TYPES, '' the general look): paving to the wall where a town house stands on the street line,
// a front garden behind a low hedge or fence where a detached house stands back from it, nothing past `far` (a yard,
// a lawn between Soviet blocks). {fill:'paving'|'garden'|null, edge:'hedge'|'fence'|'kerb'|null}.
export const FRONT={least:.15,far:{town:6,tallinnamaja:8,block:3,woodhouse:12,other:4},paveTallinn:2.5,hedge:2}
export function frontage(kind,gap,{town=false}={}){
  const none={fill:null,edge:null}
  if(!(gap>FRONT.least))return none
  if(kind==='farmbuilding')return none
  if(kind==='woodhouse')return gap<=FRONT.far.woodhouse?{fill:'garden',edge:gap>=FRONT.hedge?'hedge':'fence'}:none
  if(kind==='tallinnamaja'){
    if(gap<=FRONT.paveTallinn)return {fill:'paving',edge:null}
    return gap<=FRONT.far.tallinnamaja?{fill:'garden',edge:'fence'}:none
  }
  if(kind==='panel9'||kind==='khrushchovka')return gap<=FRONT.far.block?{fill:'paving',edge:null}:none
  if(kind==='functionalist'||kind==='newbuild'||town)return gap<=FRONT.far.town?{fill:'paving',edge:null}:none
  return gap<=FRONT.far.other?{fill:'paving',edge:null}:none
}
// The first wall a ray from x,z along nx,nz meets within max metres, from the houses' plans: {d, house} or null.
// near(x0,z0,x1,z1): the houses ({line,…}) whose box meets that box.
export function wallAhead(near,x,z,nx,nz,max){
  let best=null
  const ex=x+nx*max,ez=z+nz*max
  for(const b of near(Math.min(x,ex),Math.min(z,ez),Math.max(x,ex),Math.max(z,ez))){
    const L=b.line
    for(let i=0;i<L.length;i++){
      const [ax,az]=L[i],[bx,bz]=L[(i+1)%L.length],sx=bx-ax,sz=bz-az,den=nx*sz-nz*sx
      if(Math.abs(den)<1e-9)continue
      const t=((ax-x)*sz-(az-z)*sx)/den,u=((ax-x)*nz-(az-z)*nx)/den
      if(t>=0&&t<=max&&u>=0&&u<=1&&(!best||t<best.d))best={d:t,house:b}
    }
  }
  return best
}

// A piece of line the other way round: from its end back to its start.
const reverse=seg=>({...seg,ax:seg.ax+seg.dx*seg.len,az:seg.az+seg.dz*seg.len,dx:-seg.dx,dz:-seg.dz,s:seg.s+seg.len,sign:-1})

// The lift of every point near the streets, in metres over the ground. o:
//  ways: the carriageways round the tile; edges(way,s): road-joins.js edges at s metres along it (pavements bits 4 the
//  right, side -1, and 8 the left, +1), as road-art.js asks it at the middle of each piece of about 10 m;
//  width(way): its pavement's width (walkWidth); level(way): drawn without a kerb (a bridge, a way on a measured deck);
//  crossings: [{x,z,dx,dz,half,reach}] a crossing's middle, the street's heading there, half its length along the
//  street with the dropped kerb's margin, and how far across the street its kerbs lie;
//  tips: [x,z] the points of islands (street-edge-rules.js), where the kerb is flush.
// Returns raise(x,z) with .rise(x,z) the same as a share of KERB.rise.
export const field=q=>finish(fielding(q))
// B1982: a way at a time, for the tile build (streets.js madeKerbs()).
export function* fielding({ways=[],edges=()=>31,width=w=>walkWidth(w),level=()=>false,crossings=[],tips=[]}={}){
  const C=12,grid=new Map(),put=(i,j,v)=>{const k=i*65536+j;let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(v)}
  const cover=(x0,z0,x1,z1,v)=>{for(let i=Math.floor(x0/C);i<=Math.floor(x1/C);i++)for(let j=Math.floor(z0/C);j<=Math.floor(z1/C);j++)put(i,j,v)}
  const records=new Map()
  for(const w of ways)if(w?.width>3&&w.line?.length>1&&!w.passage&&!w.tunnel){if(late())yield;record(w)}
  if(late())yield
  function record(w){
    const flat=!!w.bridge||level(w),walk=!flat&&w.width>=6&&look(w).paved,W=walk||flat?width(w):0
    const rec={w,flat,walk,W,half:w.width/2,segs:[],far:Math.max(W+KERB.bridge+.5,2,KERB.ease[1]),near:null}
    rec.near={rec,call:0,e:0,seg:null,f:0,lat:0,corner:false}
    records.set(w,rec)
    let s=0
    for(let k=1;k<w.line.length;k++){
      const [ax,az]=w.line[k-1],[bx,bz]=w.line[k],len=Math.hypot(bx-ax,bz-az)
      if(len<.1){s+=len;continue}
      const seg={rec,k,ax,az,dx:(bx-ax)/len,dz:(bz-az)/len,len,s,count:Math.ceil(len/10),bits:null,first:k===1,last:k===w.line.length-1,prev:rec.segs.at(-1)||null,next:null,sign:1,flare:!!w.flare&&flared(w,s,s+len)}
      if(seg.prev)seg.prev.next=seg
      rec.segs.push(seg)
      const r=rec.half+Math.max(W,2)+KERB.bridge+.5+(seg.flare?Math.max(...w.flare.map(f=>Math.max(f.r,f.l))):0)
      cover(Math.min(ax,bx)-r,Math.min(az,bz)-r,Math.max(ax,bx)+r,Math.max(az,bz)+r,{seg})
      s+=len
    }
    // A bend in its line: the outer corner's mitre belongs to its carriageway and pavement (streets.js bend()).
    for(let i=1;i<rec.segs.length;i++){
      const a=rec.segs[i-1],b=rec.segs[i]
      if(a.k+1===b.k)joint(a,b)
    }
  }
  // And where a way carries on as the next, of any width (B1764; road-bends.js pairs them the same way).
  const ends=new Map()
  for(const rec of records.values()){
    const first=rec.segs[0],last=rec.segs.at(-1)
    if(!first||first.k!==1)continue
    for(const [seg,start] of [[first,true],[last,false]]){
      if(!start&&last.k!==rec.w.line.length-1)continue
      const into=start?reverse(seg):seg,key=(into.ax+into.dx*into.len).toFixed(1)+','+(into.az+into.dz*into.len).toFixed(1)
      if(!ends.has(key))ends.set(key,[])
      ends.get(key).push(into)
    }
  }
  for(const open of ends.values())for(;;){
    let pair=null,straight=-.05
    for(let i=0;i<open.length;i++)for(let j=i+1;j<open.length;j++){
      const dot=open[i].dx*open[j].dx+open[i].dz*open[j].dz
      // Both run into the node: running on straight, they point against each other.
      if(dot<straight){straight=dot;pair=[i,j]}
    }
    if(!pair)break
    joint(open[pair[0]],reverse(open[pair[1]]))
    open.splice(pair[1],1);open.splice(pair[0],1)
  }
  function joint(a,b){
    const x=b.ax,z=b.az,r=Math.max(a.rec.half,b.rec.half)+Math.max(a.rec.W,2)+.5
    cover(x-r,z-r,x+r,z+r,{joint:[a,b]})
  }
  // The pieces of road-art.js: their pavements, asked at each piece's middle, cached.
  // B1746: whether a bend's outer corner has a pavement: only where the pieces on both sides of it have one there
  // (road-bends.js), else along a median the lift jumped up at each bend. Asked once per corner.
  const cornered=item=>item.walk??=item.joint.every((seg,k)=>{
    const [a,b]=item.joint,side=Math.sign(a.dx*b.dz-a.dz*b.dx)*seg.sign
    return !seg.rec.walk||has(seg,k===0===seg.sign>0?seg.count-1:0,side)
  })
  const has=(seg,j,side)=>{
    if(!seg.bits){seg.bits=new Int8Array(seg.count).fill(-1)}
    if(seg.bits[j]<0)seg.bits[j]=edges(seg.rec.w,seg.s+seg.len/seg.count*(j+.5))
    return (seg.bits[j]&(side>0?8:4))!==0
  }
  // Whether the piece before (dir -1) or after (+1) piece j of seg has a pavement on that side; a way's own ends count
  // as going on (the next way carries the pavement on).
  const beyond=(seg,j,dir,side)=>{
    if(j+dir>=0&&j+dir<seg.count)return has(seg,j+dir,side)
    const o=dir<0?seg.prev:seg.next
    if(!o||o.k!==seg.k+dir)return true
    return has(o,dir<0?o.count-1:0,side)
  }
  for(const c of crossings){
    const r=c.half+KERB.cross+.5,R=c.reach+.5
    cover(c.x-r-R,c.z-r-R,c.x+r+R,c.z+r+R,{crossing:c})
  }
  const point=ISLAND.round+ISLAND.ease
  for(const [x,z] of tips)cover(x-point,z-point,x+point,z+point,{tip:[x,z]})
  // Signed: along the segment, to its left (+, side +1 in streets.js add()) and the distance from its carriageway's
  // rectangle (square ends), negative inside.
  // B1720: into one array, not a new one: rise() runs for every walker and car every frame. B1730: of numbers, as a
  // fraction kept in a variable shared between functions makes a new object each time it is set.
  // B1746: a carriageway's half width f metres along a piece, on the side of lat, wider where the street widens.
  const halfAt=(seg,f,lat)=>seg.flare?seg.rec.half+flareAt(seg.rec.w,seg.s+seg.sign*Math.max(0,Math.min(seg.len,f)),lat*seg.sign>0?1:-1):seg.rec.half
  const at=new Float64Array(3)
  // B1982: the point it is asked for lies in an array too (of), and what rise() needs of the answer is read there: each fraction
  // given to a function that is not built into its caller is a new object, some eight of them for each way near each foot and wheel.
  const of=new Float64Array(2)
  const framed=seg=>{
    const ux=of[0]-seg.ax,uz=of[1]-seg.az,f=ux*seg.dx+uz*seg.dz,lat=ux*seg.dz-uz*seg.dx
    at[0]=f;at[1]=lat;at[2]=Math.max(Math.abs(lat)-(seg.flare?halfAt(seg,f,lat):seg.rec.half),-f,f-seg.len)
  }
  const frame=(seg,x,z)=>{of[0]=x;of[1]=z;framed(seg)}
  // Each way's nearest frame, kept in one map and a pool of records reused from call to call (no garbage).
  // B1672: the record lies on the way itself (rec.near), good for the call that stamped it, and a way too far off to
  // lend a pavement, end a bridge or lower a kerb (rec.far) is left out at once.
  const near=[]
  let call=0,used=0
  const offer=(rec,e,seg,f,lat,corner)=>{
    if(e>rec.far)return
    const o=rec.near
    if(o.call!==call){o.call=call;near[used++]=o}
    else if(e>=o.e)return
    o.e=e;o.seg=seg;o.f=f;o.lat=lat;o.corner=corner
  }
  // The same for the frame that framed() has just made, square on to the piece.
  const offered=(rec,seg)=>{
    const e=at[2]
    if(e>rec.far)return
    const o=rec.near
    if(o.call!==call){o.call=call;near[used++]=o}
    else if(e>=o.e)return
    o.e=e;o.seg=seg;o.f=at[0];o.lat=at[1];o.corner=false
  }
  // On the carriageway itself: its strips run a few centimetres past each end of a piece (streets.js add()).
  const on=seg=>{const f=at[0],lat=at[1];return Math.abs(lat)<(seg.flare?halfAt(seg,f,lat):seg.rec.half)-KERB.inside&&f>-.035&&f<seg.len+.035}
  // B1735: rise() runs for every walker, car and wheel every frame and went through all of its cell's items, about 18
  // downtown. A small cell of FINE metres keeps, the first time it is asked, only those that can reach a point of it,
  // in the same order, so the answer is the same to the bit: a distance to an item changes by at most the way moved, so
  // one further from the middle than its reach and the cell's half diagonal cannot matter anywhere in the cell.
  const FINE=3,half=FINE*Math.SQRT1_2+1e-6,small=new Map(),nobody=[]
  function reaches(item,x,z){
    if(item.seg){frame(item.seg,x,z);return at[2]-half*(item.seg.flare?1.6:1)<=item.seg.rec.far}
    if(item.joint){
      const [a,b]=item.joint
      frame(a,x,z);const fa=at[0],la=Math.abs(at[1])
      frame(b,x,z)
      return fa+half>a.len&&at[0]-half<0&&Math.max(la,Math.abs(at[1]))-Math.max(a.rec.half,b.rec.half)-half<=a.rec.far
    }
    if(item.tip)return Math.hypot(x-item.tip[0],z-item.tip[1])-half<point
    const c=item.crossing,ux=x-c.x,uz=z-c.z
    return Math.abs(ux*c.dx+uz*c.dz)-half<c.half+KERB.cross&&Math.abs(ux*c.dz-uz*c.dx)-half<=c.reach
  }
  const all=(x,z)=>grid.get(Math.floor(x/C)*65536+Math.floor(z/C))||nobody
  function around(x,z){
    const i=Math.floor(x/FINE),j=Math.floor(z/FINE),k=i*262144+j
    let list=small.get(k)
    if(!list){
      // C is a whole number of small cells, so all of one lies in the same big cell.
      list=all(x,z).filter(item=>reaches(item,(i+.5)*FINE,(j+.5)*FINE))
      small.set(k,list=list.length?list:nobody)
    }
    return list
  }
  function rise(x,z,list=around(x,z)){
    if(!list.length)return 0
    // Each way's nearest frame: on a straight piece or, at a bend, out in its outer corner's mitre.
    call++;used=0;of[0]=x;of[1]=z
    let crossing=1
    for(const item of list){
      if(item.seg){
        framed(item.seg)
        if(!item.seg.rec.flat&&on(item.seg))return 0
        offered(item.seg.rec,item.seg)
      }
      else if(item.joint){
        const a=item.joint[0],b=item.joint[1]
        framed(a);const fa=at[0],la=at[1]
        framed(b);const fb=at[0],lb=at[1]
        // Past the end of the one and before the start of the next, on the outer side of the turn.
        const turn=a.dx*b.dz-a.dz*b.dx
        if(fa>a.len&&fb<0&&Math.abs(turn)>1e-3&&Math.sign(la)===Math.sign(turn)&&Math.sign(lb)===Math.sign(turn))
          {const e=Math.max(Math.abs(la),Math.abs(lb))-Math.min(halfAt(a,a.len,la),halfAt(b,0,lb));if(e<-KERB.inside&&!a.rec.flat)return 0;if(a.rec.flat||cornered(item))offer(a.rec,e,a,a.len,la,true)}
      }else if(item.tip)crossing=Math.min(crossing,smooth(ISLAND.round,point,Math.hypot(x-item.tip[0],z-item.tip[1])))
      else{
        const c=item.crossing,ux=x-c.x,uz=z-c.z,along=Math.abs(ux*c.dx+uz*c.dz),across=Math.abs(ux*c.dz-uz*c.dx)
        if(across<=c.reach)crossing=Math.min(crossing,smooth(c.half,c.half+KERB.cross,along))
      }
    }
    if(!crossing)return 0
    // On a carriageway: no kerb. The street whose pavement it is: the nearest with a pavement on that side there.
    let rec=null,o=null,side=0,j=0
    for(let n=0;n<used;n++){
      const q=near[n],r=q.rec
      if(!r.walk||q.e>Math.max(r.W,2))continue
      const s=q.lat>0?1:-1,i=q.corner?-1:Math.min(q.seg.count-1,Math.max(0,Math.floor(q.f/(q.seg.len/q.seg.count))))
      if(i>=0&&(!has(q.seg,i,s)||filledAt(r.w,q.seg.s+q.f,s)))continue
      if(!o||q.e<o.e){rec=r;o=q;side=s;j=i}
    }
    if(!o)return 0
    let k=profile(Math.max(0,o.e),rec.W)*crossing
    if(!k)return 0
    // Where its pavement ends, the kerb has come down.
    if(j>=0){
      const step=o.seg.len/o.seg.count,from=o.f-j*step,to=(j+1)*step-o.f
      if(!beyond(o.seg,j,-1,side))k*=smooth(0,KERB.end,from)
      if(!beyond(o.seg,j,1,side))k*=smooth(0,KERB.end,to)
      // B1746: and where the ground beside it is filled (street-edge-rules.js).
      if(rec.w.beside?.open){const s=o.seg.s+o.f,m=Math.round(s);for(let i=m-2;i<=m+2;i++)if(filledAt(rec.w,i,side))k*=smooth(0,KERB.end,Math.abs(s-i)-.5)}
    }
    // Beside another carriageway running into it, and off the end of a bridge or deck.
    for(let n=0;n<used;n++){
      const q=near[n],other=q.rec
      if(other===rec)continue
      const along=Math.abs(q.seg.dx*o.seg.dx+q.seg.dz*o.seg.dz)
      if(other.flat){
        const ends=q.seg.first&&q.f<0||q.seg.last&&q.f>q.seg.len
        if(ends&&Math.abs(q.lat)<=other.half+other.W+.5)k*=smooth(0,KERB.bridge,Math.max(-q.f,q.f-q.seg.len))
        // On the bridge or deck itself, past the end of the street whose pavement this would be: no kerb there (a
        // street passing under it keeps its own, that point lies along its own piece).
        else if(!o.corner&&(o.f<0||o.f>o.seg.len)&&q.f>=0&&q.f<=q.seg.len&&Math.abs(q.lat)<=other.half+other.W+.5)return 0
        continue
      }
      if(along>KERB.parallel)continue
      k*=eased(q.e)
      if(!k)return 0
    }
    return k
  }
  const raise=(x,z)=>KERB.rise*rise(x,z)
  raise.rise=(x,z)=>rise(x,z)
  raise.slow=(x,z)=>rise(x,z,all(x,z)) // for the tests: with every item of the cell
  raise.width=w=>records.get(w)?.W??width(w)
  return raise
}
