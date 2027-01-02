import {kindAt,centres,exoticAt} from './car-mix-rules.js'
import {table} from './car-types.js'
import {rounding,passage} from './rounds.js'
import {lanePath} from './lane-path.js'
import {late,finish} from './build-steps.js'
import {into} from './small-lists.js'
import {taken,seen} from './cycle-ways-rules.js'
import {parkSeen,narrowed,HALF} from './half-parking-rules.js'
import {OnKey} from './on-key.js'
import {centred} from './road-section-rules.js' // B2448
import {harbourNear,harbourWay} from './ferry-harbour-data.js'

// Whether a tile lies outside the towns, by the id of one of its cars.
export const country=id=>{const [x,z]=id.split(',',2).map(Number);return centres.every(([u,v])=>Math.hypot(x-u,z-v)>=6500)}

// Body style and paint of a traffic car, picked from its id. The mix is that of the route's home tile, not of the
// viewer's place (B1884: car-mix-rules.js), so a car keeps its body and paint when passing between districts.
// B1537: the plain car and the family ones in the colours of a real street: white, silver, dark grey and black most,
// then saturated blue, red, green and now and then yellow, no longer pastel.
export const paints=table(c=>c.paints) // B1287: car-parks-rules.js picks among these too. B2127: car-types.js
// plain: never one of the exotics (car-mix-rules.js exoticAt), for a tile that has its one already.
export function bodywork(id,plain=false){
  let h=7
  for(const c of id)h=(Math.imul(h,31)+c.charCodeAt(0))>>>0
  h=Math.imul(h^h>>>15,0x2c1b3c6d)>>>0;h^=h>>>13
  const [x,z,n]=id.split(',',3),type=!plain&&n!==undefined&&exoticAt(+x,+z,'road',h>>>16)||kindAt(+x,+z,(h>>>0)%32)
  return {type,color:paints[type]?.[(h>>>8)%paints[type].length]}
}

const key=p=>p[0]+','+p[1]
// B1982: the keys of a line's points, made once: the tile's own network, the couriers' and a call-out's take the same streets.
const keyed=new OnKey()
function keysOf(line){
  let l=keyed.get(line)
  if(l?.length!==line.length)keyed.set(line,l=line.map(key))
  return l
}
const unit=(a,b)=>{
  const len=Math.hypot(b[0]-a[0],b[1]-a[1])
  return {len,dx:(b[0]-a[0])/len,dz:(b[1]-a[1])/len}
}

// Street segments joined wherever two polylines share a vertex. ka, kb: the node keys of its ends.
// B1418: an edge also knows its way's turn lanes ([along, against] the line, server/oneway.mjs), whether it
// is the way's first or last piece, and bans holds the turn restrictions by node (see obey()).
// nodes: a network to go on with (couriers-rules.js builds its own piece by piece).
export function network(ways,bans=[],nodes=new Map()){
  for(const way of ways){
    const {line,width,oneway,lanes}=way,keys=keysOf(line),port=line.length>1&&harbourNear(line[0])
    let ka,kb=keys[0]
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.sqrt(dx*dx+dz*dz)
      ka=kb;kb=keys[i]
      if(len<.1)continue
      const edge={a,b,ka,kb,width,len,oneway:!!oneway,lanes:lanes||0,way,first:i===1,last:i===line.length-1}
      if(way.turns)edge.turns=way.turns
      if(port&&harbourWay(a,b))edge.port=true // B2320: the queue's
      into(nodes,ka,edge);into(nodes,kb,edge)
    }
  }
  if(bans.length)nodes.bans=restrictions(nodes,bans)
  return nodes
}
// B1837: the same, some ways at a time, for the tile build: a dense tile's took up to 10 ms in one go.
export function* networking(ways,bans=[]){
  const nodes=new Map()
  for(let i=0;i<ways.length;i+=8){if(late())yield;network(ways.slice(i,i+8),[],nodes)}
  if(late())yield
  return network([],bans,nodes)
}
// B1418: OSM turn restrictions (server/oneway.mjs KINDS) on the node within 2 m of each via point:
// the heading in and out as unit vectors, and whether it is an only_ rule.
const KINDS=['no_left_turn','no_right_turn','no_straight_on','no_u_turn','no_entry','only_left_turn','only_right_turn','only_straight_on','only_u_turn']
const unitOf=deg=>[Math.sin(deg*Math.PI/180),Math.cos(deg*Math.PI/180)]
export function restrictions(nodes,bans){
  // B1672: the nodes in cells of 4 m, so a ban looks at those around it and not at every node of the tile.
  const out=new Map(),cells=new Map(),wanted=new Set(),cell=(i,j)=>i*1e6+j
  for(const [,x,z] of bans)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)wanted.add(cell(Math.floor(x/4)+i,Math.floor(z/4)+j))
  for(const [k,edges] of nodes){
    const e=edges[0],[u,v]=e.ka===k?e.a:e.b,c=cell(Math.floor(u/4),Math.floor(v/4))
    if(!wanted.has(c))continue
    if(!cells.has(c))cells.set(c,[])
    cells.get(c).push([k,u,v])
  }
  for(const [kind,x,z,a,b] of bans){
    let best=2,at=null
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const [k,u,v] of cells.get(cell(Math.floor(x/4)+i,Math.floor(z/4)+j))||[])if(Math.abs(u-x)<best&&Math.abs(v-z)<best){const d=Math.hypot(u-x,v-z);if(d<best){best=d;at=k}}
    if(!at)continue
    if(!out.has(at))out.set(at,[])
    out.get(at).push({only:KINDS[kind]?.startsWith('only_'),in:unitOf(a),out:unitOf(b)})
  }
  return out
}
export function edgeBetween(nodes,a,b){
  const k=key(b);return (nodes.get(key(a))||[]).find(e=>e.kb===k||e.ka===k)
}

// A route out from one segment: at every junction take some other street
// that fits, chosen by the seed so that every client picks the same one.
// The route ends at a dead end or once it is long enough.
export function walk(nodes,first,from,seed,fit,maxLength){
  const to=key(first.a)===key(from)?first.b:first.a
  const leg=(e,from,to)=>({from,to,width:e.width,len:e.len,oneway:e.oneway,lanes:e.lanes,cycle:seen(e,from),park:parkSeen(e,from),way:e.way,along:key(e.a)===key(from)}) // B1618; B1778: and its way
  const legs=[leg(first,from,to)]
  let edge=first,total=first.len
  while(total<maxLength){
    const at=legs.at(-1).to
    const options=(nodes.get(key(at))||[]).filter(e=>e!==edge&&fit(e))
    if(!options.length)break
    edge=options[(seed+legs.length*31)%options.length]
    const next=key(edge.a)===key(at)?edge.b:edge.a
    legs.push(leg(edge,at,next));total+=edge.len
  }
  return legs
}

// A point beside a leg: d metres along it, side metres to its right. Facing
// along (dx,dz) with y up, the right-hand side is (-dz,dx), as in Estonia's
// right-hand traffic.
function beside(leg,d,side){
  const {dx,dz}=unit(leg.from,leg.to)
  return [leg.from[0]+dx*d-dz*side,leg.from[1]+dz*d+dx*side]
}
// B950: lanes. A one-way carriageway has them all in one direction, others half each way.
export function lanesOf({width,oneway,lanes}){
  const room=Math.max(1,Math.floor((width+.4)/(oneway?3:6)))
  const told=oneway?lanes:Math.floor(lanes/2)
  return Math.min(4,told?Math.min(told,room):Math.max(1,oneway?Math.min(2,room):width>=12?Math.min(2,room):1))
}
// Metres to the right of the centre line for a car that likes lane pick (0 is the rightmost).
export function laneOffset(leg,pick){
  const n=lanesOf(leg),k=pick%n,[r,l]=taken(leg.width,leg.cycle) // B1447: beside a cycle lane, not in it
  if(leg.oneway)return ((n-1)/2-k)*Math.min(3.4,(leg.width-r-l)/n)+(l-r)/2
  // B1618: a lane with cars half on the pavement along its right keeps clear of them (half-parking-rules.js).
  return n===1?narrowed(leg.width,leg.park,r?Math.max(1.05,(leg.width/2-r)/2):1.52):(leg.width/2-r)/n*(n-k-.5)
}
// B1418: the turn from one leg into the next as a turn:lanes letter (server/oneway.mjs): T through,
// l/r slight, L/R left and right, U back. Right is (-dz,dx) of the heading, as in beside().
export function turnOf(leg,next){
  const a=unit(leg.from,leg.to),b=unit(next.from,next.to)
  const cos=a.dx*b.dx+a.dz*b.dz,right=b.dx*-a.dz+b.dz*a.dx>0
  return cos>.9?'T':cos>.5?(right?'r':'l'):cos>-.85?(right?'R':'L'):'U'
}
// The lane (0 the rightmost of lanesOf) for a turn, from the way's turn lanes as OSM lists them left to
// right, the one closest to pick among those that fit. Without turn lanes a left turn keeps left and a
// right turn right; through traffic keeps its own lane (null).
const fits={T:['T','','lr'],l:['l','T','L'],r:['r','T','R'],L:['L','l'],R:['R','r'],U:['U','L']}
export function laneFor(list,turn,n,pick){
  if(n<2)return null
  if(!list)return /[LU]/.test(turn)?n-1:turn==='R'?0:null
  const lanes=list.split('|'),m=lanes.length
  for(const group of fits[turn]){
    const ks=lanes.flatMap((l,j)=>[...group].some(c=>l.includes(c))||group===''&&l===''?[m===n?m-1-j:Math.round((m-1-j)*(n-1)/Math.max(1,m-1))]:[])
    if(ks.length)return [...new Set(ks)].sort((a,b)=>Math.abs(a-pick%n)-Math.abs(b-pick%n))[0]
  }
  return null
}
// Lanes chosen before each junction: up to 120 m of the way that leads into it, in the lane its turn
// needs. A Map from leg to lane; legs not in it keep the car's own lane.
export function lanePlan(nodes,legs,pick,closed=false){
  const ks=new Map()
  for(let i=0;i<legs.length;i++){
    const leg=legs[i],next=legs[i+1]??(closed?legs[0]:null),e=next&&edgeBetween(nodes,leg.from,leg.to)
    if(!e)continue
    const along=key(e.a)===key(leg.from)
    if(!(along?e.last:e.first))continue
    const k=laneFor(e.turns?.[along?0:1],turnOf(leg,next),lanesOf(leg),pick)
    if(k===null)continue
    for(let j=i,run=0;j>=0&&run<120;j--){
      const f=edgeBetween(nodes,legs[j].from,legs[j].to)
      if(!f||f.way!==e.way||ks.has(legs[j]))break
      ks.set(legs[j],k);run+=legs[j].len
    }
  }
  return ks
}
// Where one traffic car drives at any time. B1441: a round through the streets that never turns right back
// (rounds.js). Where the streets allow none, from one end of the road to the other: there, after a few seconds out
// of sight (gone), the car starts over. fit: the least width it needs, or a function of the street.
export const drive=(...a)=>finish(driving(...a))
// B1982: the same in steps, for a tile being built: the round searched for, its lanes and its line took up to 20 ms together.
export function* driving(nodes,first,from,seed,fit,maxLength,speed,type){
  const way=yield* plotting(nodes,first,from,seed,fit,maxLength,type)
  if(late())yield
  return onWay(way,speed)
}
// Its line {line, closed}, plain data: a tile worker finds those of a tile's cars (round-job-rules.js).
export function* plotting(nodes,first,from,seed,fit,maxLength,type){
  // B1418: each leg in the lane its next turn needs, else in the car's own.
  const pick=seed*7+3>>2,path=function*(legs,closed){
    if(late())yield
    const ks=lanePlan(nodes,legs,pick,closed)
    if(late())yield
    const line=lanePath(legs,l=>laneOffset(l,ks.get(l)??pick),closed,type)
    return {line,closed,free:!closed&&legs.free<legs.length?along(line,legs[legs.free-1].to):0}
  }
  const legs=yield* rounding(nodes,first,from,seed,fit,maxLength*(1+Math.abs(seed)%3/2))
  if(legs)return yield* path(legs,true)
  const way=passage(nodes,first,from,seed,fit)||[{from,to:key(first.a)===key(from)?first.b:first.a,width:first.width,len:first.len,oneway:first.oneway,lanes:first.lanes,cycle:seen(first,from),park:parkSeen(first,from)}]
  return yield* path(way,false)
}
// B2337: how many metres along a line the place nearest to p lies.
function along(line,p){
  let run=0,near=Infinity,at=0
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],u=line[i][0]-a,v=line[i][1]-b,l=Math.hypot(u,v),f=l?Math.max(0,Math.min(1,((p[0]-a)*u+(p[1]-b)*v)/(l*l))):0,d=Math.hypot(a+u*f-p[0],b+v*f-p[1])
    if(d<near){near=d;at=run+l*f}
    run+=l
  }
  return at
}
// Driven at a speed: round and round, or from one end to the other. free: the metres after which it may go from the road
// (rounds.js passage): it does as soon as nobody looks, and drives on till then.
export function onWay({line,closed,free=0},speed){
  const trip=sampler(line,speed)
  if(closed)return trip
  const all=trip.seconds,seconds=all+6,start=trip.at(0),end=trip.at(all-1e-6),soft=free>0?Math.min(all,trip.after(free)):all,turn=soft+6
  let previous,phase
  const none={...start,gone:true},wrap=(t,n)=>((t%n)+n)%n
  // Where the clock has it that never had to wait: on its way for `soft` seconds, then off the road for six.
  const place=time=>{const u=wrap(time,turn);return u<soft?u:all+u-soft}
  // B1921: phase: where on the trip it is; peek: where it would be at a time, without going there. now(…,how): 'told': the time is the
  // place itself, by another page's word; 'new': it begins where the clock has it.
  return {seconds,ends:all,end,place,get phase(){return phase},on:(m,out)=>trip.on(m,out,true),peek(time){const u=wrap(time,seconds);return u<all?trip.at(u):{...start,gone:true}},spot(time,out){const u=wrap(time,seconds);return trip.spot(u<all?u:0,out)},at(time,watched){return {...this.now(time,watched)}},now(time,watched,how){
    if(how==='told'){phase=wrap(time,seconds);previous=time;return phase<all?trip.now(phase):none}
    if(!watched||previous===undefined||time<previous||how==='new')phase=place(time)
    else{
      // Stop at the open end until the player looks away. The start can
      // come into view during the six second gap, so check both crossings.
      const next=phase+(time-previous)
      if(phase<all&&next>=soft&&next<all&&(phase<soft||Math.floor(next)!==Math.floor(phase))&&!watched(trip.now(next))){previous=time;phase=all;return none}
      if(phase<all&&next>=all&&watched(end)){
        previous=time;phase=all-1e-6
        return {...end,stopped:true}
      }
      phase=next>=seconds&&watched(start)?seconds:next%seconds
    }
    previous=watched?time:undefined
    return phase<all?trip.now(phase):none
  }}
}
// Where the dashed lines between lanes go, in metres from the centre line.
export function laneMarks(way){
  if(!centred(way))return [] // B2448: a narrow road outside the towns has only its edges painted
  const n=lanesOf(way),w=way.width,[r,l]=taken(w,way.cycle)
  // Metres to the left, as point() in road-art.js takes them.
  if(way.oneway)return Array.from({length:n-1},(_,i)=>(i+1-n/2)*Math.min(3.4,(w-r-l)/n)+(r-l)/2)
  return Array.from({length:2*n-1},(_,i)=>(i+1-n)*(w/2-(i+1<n?r:l))/n)
}
// Where a walker can keep beside a leg, best first: its own pavement, closer to the kerb, then the other
// pavement. On a path it may also use the middle.
// B1618: on a pavement with cars half up on it (a leg's park, half-parking-rules.js), further out, past their sides.
// B1778: beside a carriageway (5 m and wider) never in the road itself, however little room its sides have.
// B1890: on a footbridge between its railings: beside its path there is only air. B1784: aside: at most so far from its line.
function lanesFor({width,park,way},extra,last){
  if(way?.bridge&&width<5){const s=way.aside??Math.max(.3,width/2-.55);return last>0?[s,-s,0]:[-s,s,0]}
  const far=width/2+.65+extra,list=width<4?[far,far*.6,0]:width<5?[far,far+.9,width/2+.15,width/2-.5]:[far,far+.9,width/2+.15]
  if(way?.flare&&width>=5)list.push(far+Math.max(...way.flare.map(f=>Math.max(f.r,f.l)))) // B1746: past where the street widens
  const out=(s,k)=>k>0&&width>=4&&s>=far?s+HALF.walk:s
  const own=list.map(s=>-out(s,park?.[1])),other=list.map(s=>out(s,park?.[0]))
  return last>0?[...other,...own]:[...own,...other]
}
const reachOf=o=>Math.hypot(o.b[0]-o.a[0],o.b[1]-o.a[1])||1
// How far from p towards q the way is free, in metres. hit(x, z, ux, uz) also gets the heading (B1778). B2325: it may pause.
function* freeAlong(p,q,hit){
  const len=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.max(1,Math.ceil(len/.5)),ux=(q[0]-p[0])/len,uz=(q[1]-p[1])/len
  if(len<1e-6)return 0 // the same spot: it was asked with a heading already
  for(let i=0;i<=n;i++){
    if((i&7)===7&&late())yield
    if(hit(p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n,ux,uz))return i?len*(i-1)/n:-1
  }
  return len
}
// B1982: a plan asks about the same stretch two or three times (round a corner, along it whole, how far it is free), and each time every
// half metre was asked of all houses near: what was found is kept while one plan is made (l, of pathOf).
function* freeFor(l,p,q,hit){
  for(let i=0;i<l.length;i+=3){const a=l[i],b=l[i+1];if((a===p||a[0]===p[0]&&a[1]===p[1])&&(b===q||b[0]===q[0]&&b[1]===q[1]))return l[i+2]}
  const free=yield* freeAlong(p,q,hit);l.push(p,q,free);return free
}
function* open(l,points,hit){
  for(let i=1;i<points.length;i++){const p=points[i],a=points[i-1];if(!((yield* freeFor(l,a,p,hit))>=Math.hypot(p[0]-a[0],p[1]-a[1])-1e-9))return false}
  return true
}
// B1778: the corner where the pavement from p to q meets the one from a to b: their lines' meeting point, when it lies on
// from p, before b and near the junction (q and a are abeam of its middle, out on each other's street).
function cornerOf(p,q,a,b,reach){
  const one=unit(p,q),two=unit(a,b),den=one.dx*two.dz-one.dz*two.dx
  if(!(one.len>.1&&two.len>.1)||Math.abs(den)<.17)return null
  const s=((a[0]-p[0])*two.dz-(a[1]-p[1])*two.dx)/den,t=((a[0]-p[0])*one.dz-(a[1]-p[1])*one.dx)/den
  if(s<.3||t>two.len-.3||s>one.len+reach||t<-reach)return null
  return [p[0]+one.dx*s,p[1]+one.dz*s]
}
// A walker keeps to the pavements and simply turns around at both ends. hit(x,z) tells where a wall
// stands (B1010): the walker changes side or goes round by the junction, and turns back where nothing
// is free. null when there is no room to walk at all.
// extra moves the path further from the road, for animals near the walls.
// B978: cross(leg) may tell how far along a leg the walker goes over to the other pavement (a crossing out on the
// street, crossings-rules.js switchAt); it keeps to that side then.
// B1778: side(leg, s) tells whether anybody walks on that side of a leg's street.
export const walkerPath=(...a)=>finish(walkerPathOf(...a))
// B2325: the same in short steps: one walker's plan took up to 11 ms of a picture on an Xbox (city.js walls.plan).
export function* walkerPathOf(legs,extra=0,hit=()=>false,cross=null,side=()=>true){
  const asked=[],out=[];let last=-1,length=0,lane=false,wide=0 // lane: the last piece runs beside a leg
  for(const leg of legs){
    const at=out.at(-1),before=lane?out.at(-2):null,lanes=lanesFor(leg,extra,last).filter(s=>!s||side(leg,s)),reach=wide+leg.width+4
    wide=leg.width
    // The first side that is free all the way is taken; B1982: the ones after it are not even asked about then.
    const ways=[];let whole
    for(const s of lanes){
      const a=beside(leg,0,s),b=beside(leg,leg.len,s);let o=null
      if(!at)o={s,a,b,via:[]}
      else{
        const turn=before&&cornerOf(before,at,a,b,reach)
        if(turn&&(yield* open(asked,[before,turn,b],hit)))o={s,a:turn,b,via:[],turn}
        else if(yield* open(asked,[at,a],hit))o={s,a,b,via:[]}
        else if(yield* open(asked,[at,leg.from,a],hit))o={s,a,b,via:[leg.from]}
      }
      if(!o)continue
      ways.push(o)
      if(yield* open(asked,[o.a,o.b],hit)){whole=o;break}
    }
    lane=true
    if(whole?.turn)out.pop()
    const d=whole&&side(leg,-whole.s)&&cross?.(leg)
    if(d>0&&d<leg.len&&(!whole.turn||d>leg.len-reachOf(whole))){
      const over=[beside(leg,d,whole.s),beside(leg,d,-whole.s),beside(leg,leg.len,-whole.s)]
      if(yield* open(asked,over,hit)){out.push(...whole.via,whole.a,...over);last=-whole.s;length+=leg.len;continue}
    }
    if(whole){out.push(...whole.via,whole.a,whole.b);last=whole.s;length+=leg.len;continue}
    // As far as the wall, and from there back again. A trip may also start beyond a wall.
    let best=null
    for(const o of ways){
      const go=(yield* freeFor(asked,o.a,o.b,hit))-.6
      if(go>(best?.go??2.5))best={go,turn:o.turn,points:[...o.via,o.a,[o.a[0]+(o.b[0]-o.a[0])*go/reachOf(o),o.a[1]+(o.b[1]-o.a[1])*go/reachOf(o)]]}
    }
    if(!at)for(const o of ways){
      const go=(yield* freeFor(asked,o.b,o.a,hit))-.6
      if(go>(best?.go??2.5)+(best?.on?0:1))best={go,on:true,s:o.s,points:[beside(leg,leg.len-go,o.s),o.b]}
    }
    if(best){if(best.turn)out.pop();out.push(...best.points);length+=best.go}
    if(!best?.on)break
    last=best.s
  }
  if(length<2.5)return null
  return [...out,...out.slice(0,-1).reverse()]
}

// Where something is on a closed path at a time, with the heading eased
// across corners. A point's third number is the share of the speed driven there.
// points: [x, z, share], or all of them in one list of numbers, three to a point, share 0 for none (round-job-rules.js waysOf).
// B1982: its stretches in one list of numbers, WAY to each: where it begins (x, z), its length, heading (dx, dz), seconds, when it
// begins, its angle; at the end of the list where on the path, in seconds, it was last asked about. An object to a stretch was a
// tenth of all that outlived a tile's build.
const WAY=8
export function sampler(points,speed){
  const flat=ArrayBuffer.isView(points),n=flat?points.length/3:points.length,E=new Float64Array(WAY*Math.max(0,n-1)+1),last=E.length-1
  let total=0,count=0
  for(let i=1;i<n;i++){
    const a=flat?null:points[i-1],b=flat?null:points[i],p=3*i,x=flat?points[p-3]:a[0],z=flat?points[p-2]:a[1],u=(flat?points[p]:b[0])-x,v=(flat?points[p+1]:b[1])-z,len=Math.hypot(u,v)
    if(len<1e-6)continue
    const dx=u/len,dz=v/len,secs=len/speed/Math.min((flat?points[p-1]:a[2])||1,(flat?points[p+2]:b[2])||1),k=WAY*count++
    E[k]=x;E[k+1]=z;E[k+2]=len;E[k+3]=dx;E[k+4]=dz;E[k+5]=secs;E[k+6]=total;E[k+7]=Math.atan2(dx,dz);total+=secs
  }
  if(!count)throw Error('a way without length')
  const blend=2.2
  let i=0
  const find=(time,out)=>{
    // B1735: one remainder, not two: with the clock's large numbers each takes longer than the rest of this.
    let t=time%total
    if(t<0)t+=total
    if(!(t<total))t=0
    E[last]=t
    // Most frames stay on the same edge. Seek by time after a wrap or a jump.
    if(t<E[WAY*i+6]||i+1<count&&t>=E[WAY*i+WAY+6]){
      let lo=0,hi=count
      while(lo+1<hi){
        const mid=(lo+hi)>>1
        if(E[WAY*mid+6]<=t)lo=mid
        else hi=mid
      }
      i=lo
    }
    const k=WAY*i,len=E[k+2],dx=E[k+3],dz=E[k+4],d=Math.min(len,(t-E[k+6])/E[k+5]*len)
    // Near a vertex the heading is halfway between the two edges and eases
    // to this edge's own direction over the blend distance or half the edge.
    const half=Math.min(blend,len/2)
    let heading=E[k+7]
    const back=d<half,left=back?d:len-d
    if(left<half){
      const o=WAY*((back?i-1+count:i+1)%count),f=.5*(1-left/half),mx=dx+(E[o+3]-dx)*f,mz=dz+(E[o+4]-dz)*f
      if(mx*mx+mz*mz>.09)heading=Math.atan2(mx,mz)
    }
    out.x=E[k]+dx*d;out.z=E[k+1]+dz*d;out.heading=heading
    return out
  }
  const here={x:0,z:0,heading:0}
  // B1921: phase: where on the path, in seconds, it was last asked about. B1982: now: as at, in one object of its own that is good till it is
  // asked again: who moves along it asks in every picture.
  // B2337: after: the seconds the first m metres of it take.
  return {seconds:total,ends:Infinity,place:time=>time,after(m){for(let k=0;k<WAY*count;k+=WAY){if(m<E[k+2])return E[k+6]+E[k+5]*m/E[k+2];m-=E[k+2]}return total},get phase(){return E[last]},peek(time){const was=E[last],on=i,q=find(time,{x:0,z:0,heading:0});E[last]=was;i=on;return q},spot(time,out){const was=E[last],on=i;find(time,out);E[last]=was;i=on;return out}, // B2385: spot: peek into a place of the caller's own
   
    at:time=>find(time,{x:0,z:0,heading:0}),now:time=>find(time,here),
    // B2388: the place m metres further on than where it was last asked about (back below 0), which way it goes there (dx, dz) and the share of full
    // speed. stop: the way ends at its ends and goes on straight past them, else it goes round.
    on(m,out,stop=false){
      let j=i,d=(E[last]-E[WAY*i+6])/E[WAY*i+5]*E[WAY*i+2]+m,turns=count+1
      while(d<0&&!(stop&&!j)&&turns--){j=j?j-1:count-1;d+=E[WAY*j+2]}
      while(d>E[WAY*j+2]&&!(stop&&j===count-1)&&turns--){d-=E[WAY*j+2];j=j+1<count?j+1:0}
      const k=WAY*j,dx=E[k+3],dz=E[k+4]
      out.x=E[k]+dx*d;out.z=E[k+1]+dz*d;out.dx=dx;out.dz=dz;out.pace=E[k+2]/E[k+5]/speed
      return out
    },
    // B2173: seconds from there till it turns by more than some 14 degrees, `within` at the most: nobody goes on longer without deciding, and who has rested longer
    // (out of the picture) may have turned meanwhile.
    straight(within=.5){
      const k=WAY*i;let left=E[k+6]+E[k+5]-E[last]
      for(let j=i;left<within;){
        j=(j+1)%count;const o=WAY*j
        if(E[k+3]*E[o+3]+E[k+4]*E[o+4]<.97)return left
        left+=E[o+5]
      }
      return within
    }}
}
