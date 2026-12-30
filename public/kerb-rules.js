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
import {Cells,Pile} from './cells.js'
import {homes as HOMES,sheds as SHEDS} from './country-house-rules.js' // B2262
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
  if(HOMES.has(kind))return gap<=FRONT.far.woodhouse?{fill:'garden',edge:gap>=FRONT.hedge?'hedge':'fence'}:none // B2262
  if(SHEDS.has(kind))return none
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
  // B1982: all of it in lists of numbers. As an object for each way, piece, bend and square it was a megabyte in some eight thousand
  // things for a tile, and they outlive its build: every collection of the young had to carry them over.
  // The ways by number: whose[r], and in OF: half its width, its pavement's width and how far it matters.
  // The pieces: AT eight numbers each (where it begins x z, its heading dx dz, its length, how far along its way it begins, which
  // way round it is read 1 or -1, the length of one of its parts of about 10 m), IS six (its way, its place in the line, how many
  // parts, the piece before and after it or -1, where its parts' pavements begin in bits) and marks.
  // The squares hold numbers too: 4*n plus 0 for the piece n, 1 the bend n, 2 the crossing n, 3 the tip n.
  const C=12,FIRST=1,LAST=2,FLARE=4,WALK=1,FLAT=2,put=new Cells()
  const cover=(x0,z0,x1,z1,v)=>{for(let i=Math.floor(x0/C);i<=Math.floor(x1/C);i++)for(let j=Math.floor(z0/C);j<=Math.floor(z1/C);j++)put.put(i*65536+j,v)}
  const records=new Map(),whose=[],kinds=[],ofs=new Pile(),ats=new Pile(),is=new Pile(),marked=new Pile(),bent=new Pile();let parts=0
  for(const w of ways)if(w?.width>3&&w.line?.length>1&&!w.tunnel){if(late())yield;record(w)} // B2263: a passage too, without a pavement: at its mouth one drove over a kerb
  if(late())yield
  function piece(r,k,ax,az,dx,dz,len,s,sign,count,prev,mark){
    const i=ats.room(8),j=is.room(6),a=ats.list,b=is.list
    a[i]=ax;a[i+1]=az;a[i+2]=dx;a[i+3]=dz;a[i+4]=len;a[i+5]=s;a[i+6]=sign;a[i+7]=len/count
    b[j]=r;b[j+1]=k;b[j+2]=count;b[j+3]=prev;b[j+4]=-1;b[j+5]=parts
    marked.push(mark);parts+=count
    return marked.size-1
  }
  function record(w){
    const flat=!!w.bridge||level(w),walk=!flat&&!w.passage&&w.width>=6&&look(w).paved,W=walk||flat?width(w):0
    const r=whose.length,half=w.width/2,begin=marked.size
    whose.push(w);kinds.push((walk?WALK:0)|(flat?FLAT:0));ofs.push(half);ofs.push(W);ofs.push(Math.max(W+KERB.bridge+.5,2,KERB.ease[1]));records.set(w,r)
    let s=0
    for(let k=1;k<w.line.length;k++){
      const [ax,az]=w.line[k-1],[bx,bz]=w.line[k],len=Math.hypot(bx-ax,bz-az)
      if(len<.1){s+=len;continue}
      const flare=!!w.flare&&flared(w,s,s+len),prev=marked.size>begin?marked.size-1:-1
      const n=piece(r,k,ax,az,(bx-ax)/len,(bz-az)/len,len,s,1,Math.ceil(len/10),prev,(k===1?FIRST:0)|(k===w.line.length-1?LAST:0)|(flare?FLARE:0))
      if(prev>=0)is.list[6*prev+4]=n
      const far=half+Math.max(W,2)+KERB.bridge+.5+(flare?Math.max(...w.flare.map(f=>Math.max(f.r,f.l))):0)
      cover(Math.min(ax,bx)-far,Math.min(az,bz)-far,Math.max(ax,bx)+far,Math.max(az,bz)+far,4*n)
      s+=len
    }
    // A bend in its line: the outer corner's mitre belongs to its carriageway and pavement (streets.js bend()).
    for(let b=begin+1;b<marked.size;b++)if(is.list[6*(b-1)+1]+1===is.list[6*b+1])joint(b-1,b)
  }
  // A piece of line the other way round: from its end back to its start.
  function reverse(n){
    const [ax,az,dx,dz,len,s]=ats.list.subarray(8*n,8*n+6),[r,k,count]=is.list.subarray(6*n,6*n+3)
    return piece(r,k,ax+dx*len,az+dz*len,-dx,-dz,len,s+len,-1,count,-1,marked.list[n])
  }
  // And where a way carries on as the next, of any width (B1764; road-bends.js pairs them the same way).
  const ends=new Map(),whole=marked.size
  for(let first=0,last;first<whole;first=last+1){
    const r=is.list[6*first];last=first
    while(last+1<whole&&is.list[6*(last+1)]===r)last++
    if(is.list[6*first+1]!==1)continue
    for(const [n,start] of [[first,true],[last,false]]){
      if(!start&&is.list[6*last+1]!==whose[r].line.length-1)continue
      const into=start?reverse(n):n,[ax,az,dx,dz,len]=ats.list.subarray(8*into,8*into+5),key=(ax+dx*len).toFixed(1)+','+(az+dz*len).toFixed(1)
      if(!ends.has(key))ends.set(key,[])
      ends.get(key).push(into)
    }
  }
  for(const open of ends.values())for(;;){
    let pair=null,straight=-.05
    for(let i=0;i<open.length;i++)for(let j=i+1;j<open.length;j++){
      const a=8*open[i]+2,b=8*open[j]+2,dot=ats.list[a]*ats.list[b]+ats.list[a+1]*ats.list[b+1]
      // Both run into the node: running on straight, they point against each other.
      if(dot<straight){straight=dot;pair=[i,j]}
    }
    if(!pair)break
    joint(open[pair[0]],reverse(open[pair[1]]))
    open.splice(pair[1],1);open.splice(pair[0],1)
  }
  function joint(a,b){
    const x=ats.list[8*b],z=ats.list[8*b+1],p=3*is.list[6*a],q=3*is.list[6*b],r=Math.max(ofs.list[p],ofs.list[q])+Math.max(ofs.list[p+1],2)+.5
    cover(x-r,z-r,x+r,z+r,2*bent.size+1);bent.push(a);bent.push(b) // two numbers a bend: 4*n is 2*length
  }
  for(let i=0;i<crossings.length;i++){
    const c=crossings[i],r=c.half+KERB.cross+.5,R=c.reach+.5
    cover(c.x-r-R,c.z-r-R,c.x+r+R,c.z+r+R,4*i+2)
  }
  const point=ISLAND.round+ISLAND.ease
  for(let i=0;i<tips.length;i++){const [x,z]=tips[i];cover(x-point,z-point,x+point,z+point,4*i+3)}
  const grid=put.seal(),OF=ofs.done(),AT=ats.done(),IS=is.done(Int32Array),marks=marked.done(Uint8Array)
  const BENDS=bent.done(Int32Array),walks=new Int8Array(BENDS.length/2).fill(-1),bits=new Int8Array(parts).fill(-1)
  // The pieces of road-art.js: their pavements, asked at each piece's middle, cached.
  // B1746: whether a bend's outer corner has a pavement: only where the pieces on both sides of it have one there
  // (road-bends.js), else along a median the lift jumped up at each bend. Asked once per corner.
  const paves=(n,end,side)=>!(kinds[IS[6*n]]&WALK)||has(n,end===AT[8*n+6]>0?IS[6*n+2]-1:0,side*AT[8*n+6])
  const cornered=j=>{
    if(walks[j]<0){
      const a=BENDS[2*j],b=BENDS[2*j+1],side=Math.sign(AT[8*a+2]*AT[8*b+3]-AT[8*a+3]*AT[8*b+2])
      walks[j]=paves(a,true,side)&&paves(b,false,side)?1:0
    }
    return walks[j]===1
  }
  const has=(n,j,side)=>{
    const q=IS[6*n+5]+j
    if(bits[q]<0)bits[q]=edges(whose[IS[6*n]],AT[8*n+5]+AT[8*n+7]*(j+.5))
    return (bits[q]&(side>0?8:4))!==0
  }
  // Whether the piece before (dir -1) or after (+1) piece j of seg has a pavement on that side; a way's own ends count
  // as going on (the next way carries the pavement on).
  const beyond=(n,j,dir,side)=>{
    if(j+dir>=0&&j+dir<IS[6*n+2])return has(n,j+dir,side)
    const o=IS[6*n+(dir<0?3:4)]
    if(o<0||IS[6*o+1]!==IS[6*n+1]+dir)return true
    return has(o,dir<0?IS[6*o+2]-1:0,side)
  }
  // Signed: along the segment, to its left (+, side +1 in streets.js add()) and the distance from its carriageway's
  // rectangle (square ends), negative inside.
  // B1720: into one array, not a new one: rise() runs for every walker and car every frame. B1730: of numbers, as a
  // fraction kept in a variable shared between functions makes a new object each time it is set.
  // B1746: a carriageway's half width f metres along a piece, on the side of lat, wider where the street widens.
  const halfAt=(n,f,lat)=>{
    const r=IS[6*n],half=OF[3*r]
    return marks[n]&FLARE?half+flareAt(whose[r],AT[8*n+5]+AT[8*n+6]*Math.max(0,Math.min(AT[8*n+4],f)),lat*AT[8*n+6]>0?1:-1):half
  }
  const at=new Float64Array(3)
  // B1982: the point it is asked for lies in an array too (of), and what rise() needs of the answer is read there: each fraction
  // given to a function that is not built into its caller is a new object, some eight of them for each way near each foot and wheel.
  const of=new Float64Array(2)
  const framed=n=>{
    const k=8*n,ux=of[0]-AT[k],uz=of[1]-AT[k+1],dx=AT[k+2],dz=AT[k+3],f=ux*dx+uz*dz,lat=ux*dz-uz*dx
    at[0]=f;at[1]=lat;at[2]=Math.max(Math.abs(lat)-(marks[n]&FLARE?halfAt(n,f,lat):OF[3*IS[6*n]]),-f,f-AT[k+4])
  }
  const frame=(n,x,z)=>{of[0]=x;of[1]=z;framed(n)}
  // Each way's nearest frame, kept in one map and a pool of records reused from call to call (no garbage).
  // B1672: the record lies on the way itself (NE its distance, along and beside, NI the call that stamped it, the piece and whether at a
  // corner), good for that call, and a way too far off to lend a pavement, end a bridge or lower a kerb (OF[2]) is left out at once.
  const near=new Int32Array(whose.length),NE=new Float64Array(3*whose.length),NI=new Int32Array(3*whose.length)
  let call=0,used=0
  const offer=(n,e,f,lat,corner)=>{
    const r=IS[6*n],q=3*r
    if(e>OF[q+2])return
    if(NI[q]!==call){NI[q]=call;near[used++]=r}
    else if(e>=NE[q])return
    NE[q]=e;NE[q+1]=f;NE[q+2]=lat;NI[q+1]=n;NI[q+2]=corner
  }
  // The same for the frame that framed() has just made, square on to the piece.
  const offered=n=>{
    const e=at[2],r=IS[6*n],q=3*r
    if(e>OF[q+2])return
    if(NI[q]!==call){NI[q]=call;near[used++]=r}
    else if(e>=NE[q])return
    NE[q]=e;NE[q+1]=at[0];NE[q+2]=at[1];NI[q+1]=n;NI[q+2]=0
  }
  // On the carriageway itself: its strips run a few centimetres past each end of a piece (streets.js add()). B2263: and at a way's end over the
  // wedge between it and the next, where three of them meet: a wheel there met a kerb in the middle of the road.
  const on=n=>{const f=at[0],lat=at[1];return Math.abs(lat)<(marks[n]&FLARE?halfAt(n,f,lat):OF[3*IS[6*n]])-KERB.inside&&f>(marks[n]&FIRST?-.6:-.035)&&f<AT[8*n+4]+(marks[n]&LAST?.6:.035)}
  // B1735: rise() runs for every walker, car and wheel every frame and went through all of its cell's items, about 18
  // downtown. A small cell of FINE metres keeps, the first time it is asked, only those that can reach a point of it,
  // in the same order, so the answer is the same to the bit: a distance to an item changes by at most the way moved, so
  // one further from the middle than its reach and the cell's half diagonal cannot matter anywhere in the cell.
  // B1982: all of them one after another in one list (rows, as a square's row in cells.js: the last as ~number), small: where one begins.
  const FINE=3,half=FINE*Math.SQRT1_2+1e-6,small=new Map(),rows=[]
  function reaches(v,x,z){
    const kind=v&3,n=v>>2
    if(!kind){frame(n,x,z);return at[2]-half*(marks[n]&FLARE?1.6:1)<=OF[3*IS[6*n]+2]}
    if(kind===1){
      const a=BENDS[2*n],b=BENDS[2*n+1],p=3*IS[6*a],q=3*IS[6*b]
      frame(a,x,z);const fa=at[0],la=Math.abs(at[1])
      frame(b,x,z)
      return fa+half>AT[8*a+4]&&at[0]-half<0&&Math.max(la,Math.abs(at[1]))-Math.max(OF[p],OF[q])-half<=OF[p+2]
    }
    if(kind===3)return Math.hypot(x-tips[n][0],z-tips[n][1])-half<point
    const c=crossings[n],ux=x-c.x,uz=z-c.z
    return Math.abs(ux*c.dx+uz*c.dz)-half<c.half+KERB.cross&&Math.abs(ux*c.dz-uz*c.dx)-half<=c.reach
  }
  const all=(x,z)=>grid.first(Math.floor(x/C)*65536+Math.floor(z/C))
  function around(x,z){
    const i=Math.floor(x/FINE),j=Math.floor(z/FINE),k=i*262144+j
    let from=small.get(k)
    if(from===undefined){
      // C is a whole number of small cells, so all of one lies in the same big cell.
      from=rows.length
      for(let n=all(x,z);n>=0;n=grid.next(n)){const v=grid.of(n);if(reaches(v,(i+.5)*FINE,(j+.5)*FINE))rows.push(v)}
      if(rows.length===from)from=-1
      else rows.push(~rows.pop())
      small.set(k,from)
    }
    return from
  }
  function rise(x,z,list,from){
    if(from<0)return 0
    // Each way's nearest frame: on a straight piece or, at a bend, out in its outer corner's mitre.
    call++;used=0;of[0]=x;of[1]=z
    let crossing=1
    for(let more=true;more;from++){
      let v=list[from];if(v<0){v=~v;more=false}
      const kind=v&3,i=v>>2
      if(!kind){
        framed(i)
        if(!(kinds[IS[6*i]]&FLAT)&&on(i))return 0
        offered(i)
      }
      else if(kind===1){
        const a=BENDS[2*i],b=BENDS[2*i+1],p=8*a,q=8*b
        framed(a);const fa=at[0],la=at[1]
        framed(b);const fb=at[0],lb=at[1]
        // Past the end of the one and before the start of the next, on the outer side of the turn.
        const turn=AT[p+2]*AT[q+3]-AT[p+3]*AT[q+2]
        if(fa>AT[p+4]&&fb<0&&Math.abs(turn)>1e-3&&Math.sign(la)===Math.sign(turn)&&Math.sign(lb)===Math.sign(turn))
          {const e=Math.max(Math.abs(la),Math.abs(lb))-Math.min(halfAt(a,AT[p+4],la),halfAt(b,0,lb)),flat=kinds[IS[6*a]]&FLAT;if(e<-KERB.inside&&!flat)return 0;if(flat||cornered(i))offer(a,e,AT[p+4],la,1)}
      }else if(kind===3)crossing=Math.min(crossing,smooth(ISLAND.round,point,Math.hypot(x-tips[i][0],z-tips[i][1])))
      else{
        const c=crossings[i],ux=x-c.x,uz=z-c.z,along=Math.abs(ux*c.dx+uz*c.dz),across=Math.abs(ux*c.dz-uz*c.dx)
        if(across<=c.reach)crossing=Math.min(crossing,smooth(c.half,c.half+KERB.cross,along))
      }
    }
    if(!crossing)return 0
    // On a carriageway: no kerb. The street whose pavement it is: the nearest with a pavement on that side there.
    let rec=-1,side=0,j=0
    for(let n=0;n<used;n++){
      const r=near[n],q=3*r
      if(!(kinds[r]&WALK)||NE[q]>Math.max(OF[q+1],2))continue
      const seg=NI[q+1],s=NE[q+2]>0?1:-1,i=NI[q+2]?-1:Math.min(IS[6*seg+2]-1,Math.max(0,Math.floor(NE[q+1]/AT[8*seg+7])))
      if(i>=0&&(!has(seg,i,s)||filledAt(whose[r],AT[8*seg+5]+NE[q+1],s)))continue
      if(rec<0||NE[q]<NE[3*rec]){rec=r;side=s;j=i}
    }
    if(rec<0)return 0
    const o=3*rec,seg=NI[o+1],f=NE[o+1],w=whose[rec]
    let k=profile(Math.max(0,NE[o]),OF[o+1])*crossing
    if(!k)return 0
    // Where its pavement ends, the kerb has come down.
    if(j>=0){
      const step=AT[8*seg+7],from=f-j*step,to=(j+1)*step-f
      if(!beyond(seg,j,-1,side))k*=smooth(0,KERB.end,from)
      if(!beyond(seg,j,1,side))k*=smooth(0,KERB.end,to)
      // B1746: and where the ground beside it is filled (street-edge-rules.js).
      if(w.beside?.open){const s=AT[8*seg+5]+f,m=Math.round(s);for(let i=m-2;i<=m+2;i++)if(filledAt(w,i,side))k*=smooth(0,KERB.end,Math.abs(s-i)-.5)}
    }
    // Beside another carriageway running into it, and off the end of a bridge or deck.
    for(let n=0;n<used;n++){
      const r=near[n],q=3*r,other=NI[q+1],g=NE[q+1],long=AT[8*other+4]
      if(r===rec)continue
      if(kinds[r]&FLAT){
        const ends=marks[other]&FIRST&&g<0||marks[other]&LAST&&g>long,lat=Math.abs(NE[q+2])
        if(ends&&lat<=OF[q]+OF[q+1]+.5)k*=smooth(0,KERB.bridge,Math.max(-g,g-long))
        // On the bridge or deck itself, past the end of the street whose pavement this would be: no kerb there (a
        // street passing under it keeps its own, that point lies along its own piece).
        else if(!NI[o+2]&&(f<0||f>AT[8*seg+4])&&g>=0&&g<=long&&lat<=OF[q]+OF[q+1]+.5)return 0
        continue
      }
      if(Math.abs(AT[8*other+2]*AT[8*seg+2]+AT[8*other+3]*AT[8*seg+3])>KERB.parallel)continue
      k*=eased(NE[q])
      if(!k)return 0
    }
    return k
  }
  const raise=(x,z)=>KERB.rise*rise(x,z,rows,around(x,z))
  raise.rise=(x,z)=>rise(x,z,rows,around(x,z))
  raise.slow=(x,z)=>rise(x,z,grid.what,all(x,z)) // for the tests: with every item of the cell
  raise.width=w=>{const r=records.get(w);return r===undefined?width(w):OF[3*r+1]}
  return raise
}
