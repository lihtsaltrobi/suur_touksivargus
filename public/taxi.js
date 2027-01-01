// Takso: green taxis in traffic, and one the player can order to a map pin.
// The route search and the fare are pure so node tests can check them.
import {T,box,vehicle,flats,dispose,group,bake,twoSided,ink,white} from './art.js'
import {heap} from './min-heap.js'
import {takso,isBolt,taxiPaint,cabName,brand} from './bolt-rules.js'
import {hailCar} from './hatch-art.js'
import {dentTrim} from './dents.js'
import {classicBody} from './cab-body.js'
import {late,finish} from './build-steps.js'
import {funds,pay,paid} from './pay-rules.js'

export const green=takso,lane=1.52,cruise=15
// €3 to get in and €1 for every full 100 m driven. B1460: past 5 km the long-distance rate, €0.70 a km
// (Tallinn–Tartu about €180).
export const fare=metres=>{const m=Math.max(0,metres);return m<=5000?3+Math.floor(m/100):53+Math.floor((m-5000)*.0007)}

// Car-worthy streets as a graph. Vertices closer than a few centimetres are
// one node, so the same street sent with two neighbouring tiles joins up.
// B1982: the key is a number (a quarter of a metre a step), and whether two nodes are joined already is seen from their
// links: the texts for both took most of the 40 ms the streets of nine tiles and the kilometre round them need.
export const nodeKey=(x,z)=>Math.round(x*4)*16777216+Math.round(z*4)
export const graph=(ways,minWidth=4)=>finish(graphing(ways,minWidth))
// The same in steps (build-steps.js), for one that is not needed at once.
export function* graphing(ways,minWidth=4){
  // B1982: a node's links hang in a chain from first by next, in the order they came: a list of its own for each was most of
  // the graph's memory, and it is made anew each time the streets round the player change.
  const nodes=new Map(),segments=[]
  const node=p=>{
    const k=nodeKey(p[0],p[1]);let n=nodes.get(k)
    if(!n)nodes.set(k,n={x:p[0],z:p[1],first:null,last:null})
    return n
  }
  const joined=(a,b)=>{for(let l=a.first;l;l=l.next)if(l.to===b)return true;return false}
  // A piece from a to b is the link from a to b as well; the one back is a thing of its own.
  const hang=(n,l)=>{if(n.last)n.last.next=l;else n.first=l;n.last=l}
  for(const {line,width,oneway} of ways){
    if(!(width>=minWidth))continue
    if(late())yield
    for(let i=1,a=line.length>1?node(line[0]):null,b;i<line.length;i++,a=b){
      b=node(line[i])
      if(a===b||joined(a,b))continue
      const len=Math.hypot(b.x-a.x,b.z-a.z),one=!!oneway
      const there={a,b,to:b,len,oneway:one,wrong:false,next:null}
      hang(a,there);hang(b,{a,b,to:a,len,oneway:one,wrong:one,next:null});segments.push(there)
    }
  }
  return {nodes,segments}
}
// B1982: whether every piece of these streets is in the graph already: a tile that comes inside the kilometre the graph was made
// of (trip.js widen()) brings no new ones, but for a few by the stations.
export function holds({nodes},ways,minWidth=4){
  for(const {line,width} of ways){
    if(!(width>=minWidth)||line.length<2)continue
    for(let i=1,k=nodeKey(line[0][0],line[0][1]),was;i<line.length;i++){
      was=k;k=nodeKey(line[i][0],line[i][1])
      if(k===was)continue
      const b=nodes.get(k);let l=nodes.get(was)?.first
      while(l&&l.to!==b)l=l.next
      if(!l||!b)return false
    }
  }
  return true
}
// The closest point on any street, with how far along its segment it lies.
export const nearest=(...a)=>finish(nearing(...a))
function* nearing({segments},x,z){
  // B1982: numbers only till the nearest is known: there are ten to twenty thousand to go through.
  let best=null,least=Infinity,near=Infinity
  for(let i=0;i<segments.length;i++){
    if(i%1024===1023&&late())yield
    const s=segments[i],{a,b,len}=s,dx=b.x-a.x,dz=b.z-a.z
    const f=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(len*len))),X=a.x+dx*f,Z=a.z+dz*f
    if((x-X)*(x-X)+(z-Z)*(z-Z)>near)continue
    const d=Math.hypot(x-X,z-Z) // as streetPoints: of two that meet at a corner the same one
    if(d<least){least=d;near=d*d*1.000001+1e-9;best={s,f,x:X,z:Z,d}}
  }
  return best
}
function* streetPoints(segments,x,z){
  for(const s of segments){
    const dx=s.b.x-s.a.x,dz=s.b.z-s.a.z
    const f=Math.max(0,Math.min(1,((x-s.a.x)*dx+(z-s.a.z)*dz)/(s.len*s.len)))
    const X=s.a.x+dx*f,Z=s.a.z+dz*f,d=Math.hypot(x-X,z-Z)
    yield {s,f,x:X,z:Z,d}
  }
}
// B1016: a metre against a one-way street feels like this many, so it is driven only where no legal
// way exists on the loaded streets.
const against=50
// Shortest drive along the streets between the street points nearest to two
// positions. Returns the centre line as [x,z] points and its length, or null
// when there are no streets or the two points are not connected.
export const plan=(...a)=>finish(planning(...a))
// B1982: the same in steps of a millisecond (build-steps.js): some 10 ms in the middle of a town, on a console 20 to 40.
export function* planning(ways,from,to){
  const g=ways.segments?ways:graph(ways)
  const s=yield* nearing(g,from.x,from.z),e=yield* nearing(g,to.x,to.z)
  if(!s||!e)return null
  // Beside a one-way street the other carriageway, or a street round the corner, may be the better end.
  const ends=e.s.oneway?[]:[e]
  if(e.s.oneway){let i=0;for(const q of streetPoints(g.segments,to.x,to.z)){if(q.d<=e.d+12)ends.push(q);if(++i%1024===0&&late())yield}}
  const along=(q,f)=>Math.abs(q.f-f)*q.s.len*(q.s.oneway&&f<q.f?against:1)
  const dist=new Map(),prev=new Map(),open=heap()
  const push=(n,d,from)=>{
    if(d>=(dist.get(n)??Infinity))return
    dist.set(n,d);prev.set(n,from);open.push(d,n)
  }
  push(s.s.a,along(s,0),null);push(s.s.b,along(s,1),null)
  // The goal sits partway along its segment, reached from either end, or straight from the start.
  const goal=new Map();let best=Infinity,last=null,end=null
  for(const q of ends){
    const more=(q.d-e.d)*2
    for(const [n,f] of [[q.s.a,0],[q.s.b,1]]){
      const cost=along({s:q.s,f},q.f)+more
      if(cost<(goal.get(n)?.cost??Infinity))goal.set(n,{cost,q})
    }
    if(q.s===s.s&&along(s,q.f)+more<best){best=along(s,q.f)+more;end=q}
  }
  for(let i=1;open.size;i++){
    if(i%64===0&&late())yield
    const n=open.pop(),d=open.cost
    if(d>dist.get(n)||d>=best)continue
    if(goal.has(n)&&d+goal.get(n).cost<best){best=d+goal.get(n).cost;last=n;end=goal.get(n).q}
    for(let l=n.first;l;l=l.next)push(l.to,d+l.len*(l.wrong?against:1),n)
  }
  if(!end)return null
  const line=[[end.x,end.z]]
  for(let n=last;n;n=prev.get(n))line.unshift([n.x,n.z])
  line.unshift([s.x,s.z])
  const points=line.filter((q,i)=>!i||i===1&&line.length===2||Math.hypot(q[0]-line[i-1][0],q[1]-line[i-1][1])>.05)
  return {points,length:points.reduce((m,q,i)=>i?m+Math.hypot(q[0]-points[i-1][0],q[1]-points[i-1][1]):0,0),end}
}
// The same line moved to the right-hand lane. Corners are mitred, and a
// dead-end turnaround keeps the lane of the street it came from.
export function offset(points,side=lane){
  const normal=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [-(b[1]-a[1])/l,(b[0]-a[0])/l]}
  return points.map((q,i)=>{
    const n1=i>0?normal(points[i-1],q):null,n2=i<points.length-1?normal(q,points[i+1]):null
    if(!n1||!n2)return [q[0]+(n1||n2)[0]*side,q[1]+(n1||n2)[1]*side]
    const nx=n1[0]+n2[0],nz=n1[1]+n2[1],l=Math.hypot(nx,nz)
    if(l<.2)return [q[0]+n1[0]*side,q[1]+n1[1]*side]
    // The mitre is 2/l long; sharp corners are capped at twice the lane.
    const k=Math.min(2/l,2)/l*side
    return [q[0]+nx*k,q[1]+nz*k]
  })
}
// Position and heading at distance d along an open polyline. The heading
// eases across each corner over a couple of metres.
export function follower(points){
  const edges=[];let length=0
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],len=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(len<1e-6)continue
    edges.push({a,len,dx:(b[0]-a[0])/len,dz:(b[1]-a[1])/len,at:length});length+=len
  }
  return {length,at(d){
    if(!edges.length){const q=points[0]||[0,0];return {x:q[0],z:q[1],dx:0,dz:-1}}
    d=Math.max(0,Math.min(length,d))
    let i=0
    while(i<edges.length-1&&d>edges[i].at+edges[i].len)i++
    const e=edges[i],u=d-e.at,blend=Math.min(2.5,e.len/2)
    let dx=e.dx,dz=e.dz
    const mix=(o,f)=>{const x=dx+(o.dx-dx)*f,z=dz+(o.dz-dz)*f,l=Math.hypot(x,z);if(l>.3){dx=x/l;dz=z/l}}
    if(u<blend&&i>0)mix(edges[i-1],.5*(1-u/blend))
    else if(e.len-u<blend&&i<edges.length-1)mix(edges[i+1],.5*(1-(e.len-u)/blend))
    return {x:e.a[0]+e.dx*u,z:e.a[1]+e.dz*u,dx,dz}
  }}
}
// Speed for the distance driven and the distance left: pull away, cruise,
// then brake to a stop at the end.
export const pace=(done,left)=>Math.max(1.2,Math.min(cruise,3+Math.sqrt(9*Math.max(0,done)),Math.sqrt(10*Math.max(0,left))))
// B976: the ordered taxi in traffic. Footprints as the taxi's nose meets them: a vehicle is a
// box along its heading, a person a circle; side is the taxi's half width and a little room.
const side=1.05
export function touches(o,x,z){
  const rx=x-o.x,rz=z-o.z
  if(!o.ride)return Math.hypot(rx,rz)<side+.4
  if(o.a===undefined)return Math.hypot(rx,rz)<side+2
  const fx=-Math.sin(o.a),fz=-Math.cos(o.a)
  return Math.abs(rx*fx+rz*fz)<(o.type==='Van'?2.6:2.35)+.3&&Math.abs(rx*fz-rz*fx)<side+.95
}
// Free metres ahead of the nose of a taxi at distance d along its path, moved aside metres to
// the left (the oncoming lane), with what is there (by). Infinity when nothing is within reach.
// ghost: vehicles do not count, people always do.
export function room(path,d,obstacles,{aside=0,reach=30,y,ghost=false}={}){
  const q=path.at(d),nose=2.3,far=reach+nose+3
  const near=obstacles.filter(o=>(!ghost||!o.ride)&&Math.abs(o.x-q.x)<far&&Math.abs(o.z-q.z)<far&&(y===undefined||o.y===undefined||Math.abs(o.y-y)<1.65))
  if(near.length)for(let s=0;s<=reach;s+=.75){
    const at=path.at(d+nose+s),x=at.x+at.dz*aside,z=at.z-at.dx*aside
    const by=near.find(o=>touches(o,x,z))
    if(by)return {gap:s,by}
  }
  return {gap:Infinity,by:null}
}
// Speed after dt: the ride's pace at most, speeding up gently, braking at 5 m/s² so it stops
// half a metre short of what is ahead.
export const speedTo=(v,dt,pace,gap)=>Math.max(0,Math.min(pace,v+4*dt,Math.sqrt(10*Math.max(0,gap-.5)),Math.max(0,gap-.5)/Math.max(dt,1e-3)))
// A held-up taxi waits for people always. Behind a vehicle it pulls out past it after 5 s on a side that
// is clear (the other lane or the kerb, B1016), and after 20 s drives through it, so it is never stuck.
export const unstick=(held,by,clear)=>!by?.ride?'wait':held>20?'ghost':held>5&&clear?'pass':'wait'

// Where an ordered taxi sets off: a street corner some way from the pickup,
// so it is seen arriving through traffic. Falls back to the pickup itself.
export function depot(g,x,z){
  // B1016: a corner with a short legal way to the pickup, found by searching back from it.
  const s=nearest(g,x,z),dist=new Map(),open=new Map()
  if(s){open.set(s.s.a,s.f*s.s.len);if(!s.s.oneway)open.set(s.s.b,(1-s.f)*s.s.len)}
  while(open.size&&dist.size<600){
    const [n,d]=[...open].reduce((u,v)=>v[1]<u[1]?v:u)
    open.delete(n);dist.set(n,d)
    if(d<350)for(let l=n.first;l;l=l.next)if((!l.oneway||l.wrong)&&!dist.has(l.to)&&d+l.len<(open.get(l.to)??Infinity))open.set(l.to,d+l.len)
  }
  let near=null,off=Infinity
  for(const [n,d] of dist)if(d<400&&Math.hypot(n.x-x,n.z-z)>50&&Math.abs(d-150)<off){near=n;off=Math.abs(d-150)}
  if(near)return near
  let best=null,score=Infinity
  for(const n of g.nodes.values()){
    const d=Math.hypot(n.x-x,n.z-z),s=Math.abs(d-110)
    if(d>50&&d<220&&s<score){best=n;score=s}
  }
  return best
}

// The roof light. One texture is shared by every taxi in the city.
let roof
function roofSign(){
  if(roof)return roof
  const c=document.createElement('canvas');c.width=256;c.height=72
  const ctx=c.getContext('2d')
  ctx.fillStyle='#10351f';ctx.beginPath();ctx.roundRect(0,0,256,72,10);ctx.fill()
  ctx.fillStyle='#ffffff';ctx.font='1000 50px DM, Arial';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText('TAKSO',128,39,236)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  return roof={geo:twoSided(.78,.22,.16),mat:new T.MeshBasicMaterial({map})}
}
// A green car with a TAKSO roof light, facing -z like every vehicle. B1616: in a ride-hailing paint (bolt-rules.js)
// the hatch or estate with the brand on its doors instead. B1819: on the family saloon's body (cab-body.js), its roof
// light lower and further back, its checks further out: by body [how far the light is moved up and back, middle and width of the checks' ground].
const trims={Car:[.04,0,.884,.025],Saloon:[-.02,.25,.9,.04]}
export function cab(g,wear=0,tyres=0,crush,color=green){
  if(isBolt(true,color))return hailCar(g,color,wear,tyres,crush)
  const body=classicBody()||'Car',[up,back,side,deep]=trims[body],skin=side+deep/2
  const o=vehicle(g,'Car',green,wear,0,body,crush)
  const trim=group(o)
  box(trim,ink,0,1.465+up,.1+back,.94,.07,.371)
  box(trim,0xfafff6,0,1.58+up,.1+back,.82,.2,.3)
  for(const d of [-1,1]){
    box(trim,ink,d*side,.622,0,deep,.174,1.91)
    for(let i=0;i<16;i++)box(trim,white,d*(skin+.0035),.58+(i%2)*.084,(i-7.5)*.117,.012,.084,.117)
    box(trim,0xffd24d,d*.416,1.587+up,.1+back,.032,.17,.273)
  }
  bake(trim,'taxi-trim-'+body)
  const {geo,mat}=roofSign()
  const m=new T.Mesh(geo,mat);m.position.set(0,1.6+up,.1+back);o.add(m);dentTrim(o)
  return tyres?flats(o,'Car',tyres):o
}

// B948: what an ordered ride costs and whether it can go, from the map's way to the pin.
// The fare is fixed when ordered: the road metres, plus the straight bit past the road's end
// that the streets loaded later will cover. far: no road comes within 300 m. B1460: on a ride to another
// town the country's roads may end up to 3 km short of a street there; K fast-forwards to the pin itself.
export function ride(way,pin){
  if(!way)return {why:'Sinna ei vii ühtegi teed'}
  if(way.wait)return {why:'Otsin teed · proovi hetke pärast uuesti'}
  if(way.ferry)return {why:'Takso praamiga ei sõida'}
  const [x,z]=way.points.at(-1),tail=Math.hypot(pin.x-x,pin.z-z)
  if(tail>(way.metres>5000?3000:300))return {why:'Sihtkohta tee ei vii · lähim on '+Math.round(tail)+' m kaugusel'}
  return {why:'',quote:fare(way.metres+(tail>25?tail*1.3:0)),tail}
}
// Getting out early pays the meter for the metres driven, never more than the quote.
export const charge=(quote,metres)=>Math.min(quote,fare(metres))

// The ordered taxi for one player. It is local to this session; others see
// the player inside it through the normal player snapshot (ride Car, cab).
// router (set by city-trip.js) is the map's way: way(from,to), loaded([x,z]), show(points).
export function taxis({p,stats,town,floor,root,toast,ready}){
  let pin=null,quote=0,why='',phase='',car=null,path=null,route=null,done=0,base=0,next=0,tries=0,timer=0,leaving=null
  // B976: speed, metres moved left of the lane (out is the aim), seconds held up, the vehicle
  // being passed, the path distance up to which vehicles are driven through, what is ahead.
  let v=0,aside=0,out=0,held=0,passing=null,ghostTo=-1,by=null
  // B1503: a friend's ride (friends.js) instead of the taxi: {name, type, color, model(root), here, board, bye}.
  // His own car comes and drives the same way, for free, and the player sits in it as that vehicle type.
  let pal=null
  // B1616: the paint of the ordered taxi, picked per order (bolt-rules.js): mostly a ride-hailing car.
  let paint=green,orders=0
  const model=()=>pal?pal.model(root):cab(root,0,0,undefined,paint)
  const ways=()=>[...town.tiles.values()].flatMap(t=>t.ways)
  const away=q=>Math.hypot(q.x-p.x,q.z-p.z)
  // Without the map (node tests) the loaded streets alone.
  const way=(from,to)=>{
    if(api.router)return api.router.way(from,to)
    const r=plan(ways(),from,to);return r&&{points:r.points,metres:r.length,ferry:false}
  }
  // Road metres driven so far on this ride, over every way it took.
  const driven=()=>base+(route&&path.length?route.metres*done/path.length:0)
  const tail=()=>route?Math.hypot(pin.x-route.points.at(-1)[0],pin.z-route.points.at(-1)[1]):0
  function drive(from,to,show){
    const r=way(from,to)
    if(!r?.points||r.points.length<2||r.ferry)return false
    route=r;path=follower(r.line=offset(r.points));done=0
    if(show)api.router?.show(r.points)
    return true
  }
  function clear(){
    if(car)dispose(car)
    car=null;phase='';wheels=body=null;path=route=null;done=v=aside=out=held=0;passing=by=null;ghostTo=-1;pal=null
  }
  // The taxi's place at distance d, moved aside to pass.
  const at=d=>{const q=path.at(d);return {...q,x:q.x+q.dz*aside,z:q.z-q.dx*aside}}
  // B976: moves along the path like traffic: keeps its gap, waits for people, passes or at last
  // drives through a vehicle that does not move. around() comes from taxi-road.js.
  // B2388: on the page its wheels carry it along the way (api.drives: chauffeur.js, set by taxi-road.js); `body` is where it is, `wheels` who drives it.
  let wheels=null,body=null
  const spot=()=>body&&wheels?{x:body.x,z:body.z,dx:-Math.sin(wheels.a),dz:-Math.cos(wheels.a)}:at(done)
  function roll(dt){
    if(!wheels){const q=at(Math.min(done,path.length));body={x:q.x,y:floor(q.x,q.z),z:q.z};wheels=api.drives(body,Math.atan2(-q.dx,-q.dz));wheels.follow(route.line)}
    else if(wheels.line!==route){wheels.follow(route.line)}
    wheels.line=route;body.y=floor(body.x,body.z)
    wheels.go(cruise,dt);v=Math.abs(wheels.v);done=Math.max(0,path.length-wheels.left)
    if(wheels.left<1.2&&v<.3)done=path.length
    held=v<.3?held+dt:0
  }
  function step(dt){
    if(api.drives&&route)return roll(dt)
    const list=api.around?.()||[],q=path.at(done),y=floor(q.x,q.z),ghost=done<ghostTo
    const look=(o,l=list,reach)=>room(path,done,l,{aside:o,y,ghost,reach})
    let r=look(aside,passing?list.filter(o=>o!==passing):list)
    if(out!==aside){const o=look(out);if(o.gap<r.gap)r=o}
    // Back into the lane once the passed vehicle is behind and the lane ahead is clear.
    if(passing&&((passing.x-q.x)*q.dx+(passing.z-q.z)*q.dz<-5.5||Math.hypot(passing.x-q.x,passing.z-q.z)>40)&&look(0).gap>10){passing=null;out=0}
    aside+=Math.max(-1.5*dt,Math.min(1.5*dt,out-aside))
    // Pulling out round a car it nearly touches: a crawl until it is clear of its side.
    v=speedTo(v,dt,passing&&Math.abs(aside)<1.9?.4:Math.min(pace(done,path.length-done),Math.abs(out-aside)>.3?4:cruise),r.gap)
    done=Math.min(path.length,done+v*dt)
    held=v<.3?held+dt:0;by=r.by
    // Past it through the other lane, with a look at who is coming, or else along the kerb.
    let way=0
    if(held>5&&!passing&&by?.ride){
      const others=list.filter(o=>o!==by),open=(o,far)=>look(o,others,far).gap>=far&&!(api.walled&&[4,8,12,16].some(s=>{const t=path.at(done+s);return api.walled(t.x+t.dz*o,t.z-t.dx*o)}))
      way=open(3,r.gap+16)?3:open(-2.4,r.gap+12)?-2.4:0
    }
    const act=unstick(held,by,way)
    if(act==='pass'){passing=by;out=way}
    if(act==='ghost'){ghostTo=done+2.3+r.gap+9;held=0}
  }
  function getOut(note,full,q=path?spot():{x:p.x,z:p.z,dx:0,dz:-1}){
    // B2039: the fare by card when it covers it, else what cash there is.
    const friend=pal,due=friend?0:full?quote:charge(quote,driven()),by=due>0?pay(stats,due,'taxi'):''
    const price=by?due:Math.min(stats.money,due)
    if(!by)stats.money-=price
    // Out on the kerb side, to the right of the taxi.
    Object.assign(p,{ride:'',cab:false,speed:0,x:q.x-q.dz*1.9,z:q.z+q.dx*1.9})
    delete p.color
    p.y=floor(p.x,p.z)+.09
    if(leaving)dispose(leaving.o)
    leaving={o:model(),t:3.5};leaving.o.position.set(q.x,floor(q.x,q.z)+.08,q.z);leaving.o.rotation.y=Math.atan2(-q.dx,-q.dz)
    clear();pin=null
    toast((note?note+' · ':'')+(friend?friend.bye:'Taksosõit €'+price+paid(by)))
  }
  const api={
    router:null,
    get pin(){return pin},
    get quote(){return quote},
    // Why the pinned place cannot be ordered, said before ordering.
    get why(){return why},
    get phase(){return phase},
    get friend(){return pal},
    get riding(){return phase==='ride'},
    // The coming taxi's line; the ride itself is the map's blue line.
    get route(){return phase==='ride'&&api.router?null:route?.points},
    get car(){return car},
    // B976: the coming or waiting taxi as traffic sees it (town.update in main.js).
    get solid(){return car?[{x:car.position.x,y:car.position.y,z:car.position.z,a:car.rotation.y,ride:true,flow:true}]:[]},
    around:null,
    drives:null,
    // B1016: whether a car's side would touch a wall at (x,z), from taxi-road.js.
    walled:null,
    // For the browser check: speed, held seconds, passing, driving through, what is ahead.
    get state(){return {v,aside,held,passing:!!passing,ghost:done<ghostTo,by:by&&{x:by.x,z:by.z,ride:!!by.ride},done,length:path?.length}},
    spot:d=>path&&at(d),
    // known: the way from there, where it has been looked for already (trip.js).
    set(x,z,from=p,known=undefined){
      if(phase)return
      pin={x,z}
      const r=ride(known===undefined?way(from,pin):known,pin);why=r.why;quote=r.quote||0
    },
    // B1982: the place at once, its way and price a moment later (trip.js): the phone and the map ask for the pin right after
    // the choice, and one ordered meanwhile must not go to the place before.
    aim(x,z){if(!phase){pin={x,z};quote=0;why='Otsin teed · üks hetk'}},
    unset(){if(!phase){pin=null;quote=0;why=''}},
    // friend: a friend's ride (B1503), free and in his car.
    order(friend=null){
      if(phase){api.cancel();return 'Takso tühistatud'}
      if(!pin)return 'Vali enne kaardil sihtkoht'
      const busy=ready()
      if(busy)return busy
      // The roads may have loaded since the pin was dropped.
      if(why)api.set(pin.x,pin.z)
      if(why)return why
      if(!friend&&funds(stats)<quote)return 'Takso jaoks on vaja €'+quote
      const g=graph(ways()),stop=nearest(g,p.x,p.z)
      if(!stop||stop.d>60)return 'Takso jaoks pole lähedal tänavat'
      if(Math.hypot(pin.x-p.x,pin.z-p.z)<25)return 'Oled juba sihtkohas'
      const start=depot(g,p.x,p.z)
      pal=friend;paint=taxiPaint('order,'+(++orders)+','+Math.round(pin.x)+','+Math.round(pin.z));car=model();phase='come';timer=0
      if(!start||!drive(start,stop)){route=null;path=follower([[stop.x,stop.z+.01],[stop.x,stop.z]]);done=path.length;phase='wait'}
      return ''
    },
    cancel(){if(phase!=='ride'){clear();timer=0}},
    board(){
      if(phase!=='wait')return
      const busy=ready()
      if(busy)return toast(busy)
      const q=spot()
      if(!drive({x:q.x,z:q.z},pin,true)){clear();return toast('Takso ei leia sinna teed')}
      phase='ride';tries=base=next=v=0;timer=0
      dispose(car);car=null
      Object.assign(p,{ride:pal?pal.type:'Car',cab:!pal,wear:0,tyres:0,speed:0,x:q.x,z:q.z,a:Math.atan2(-q.dx,-q.dz)})
      p.color=pal?pal.color:paint
      toast(pal?pal.board:(isBolt(true,paint)?brand.name:'Takso')+' · sihtkohta · €'+quote)
    },
    leave(){if(phase==='ride')getOut('Läksid enne maha')},
    // B1460: fast-forward like the coach (K): out at the end of the way for the full fare, or at the pin
    // itself when the way ends short of it (another town's streets were not loaded when it was planned).
    // Returns where the player now stands, for the warp; null when not riding.
    skip(){
      if(phase!=='ride')return null
      done=path.length
      const end=at(done),far=tail()>40
      getOut('Kiirkerisid · Kohal',true,far?{x:pin.x+end.dz*1.9,z:pin.z-end.dx*1.9,dx:end.dx,dz:end.dz}:end)
      return {x:p.x,z:p.z,a:Math.atan2(-end.dx,-end.dz)}
    },
    // Interaction prompts, called by the game's interact step.
    prompt(w){
      if(phase==='ride'){w.prompt('E',pal?'Välju · '+pal.name+' sõidutab tasuta · K kiirkerib':'Välju · €'+charge(quote,driven())+' · K kiirkerib',api.leave,true);return true}
      if(phase==='wait'&&car&&away(car.position)<20){w.prompt('E',pal?'Istu '+pal.name+' autosse':'Istu peale · '+cabName(true,paint),api.board);return true}
      return false
    },
    // Moves the taxi. Returns true while the player rides, so the game skips
    // its own movement. hold keeps the taxi still while the player gets in.
    tick(dt,hold=false){
      if(leaving&&(leaving.t-=dt)<=0){dispose(leaving.o);leaving=null}
      if(!phase)return false
      if(hold&&phase==='ride'){p.moving=false;p.speed=0;return true}
      timer+=dt
      if(phase==='come'||phase==='ride')step(dt)
      const q=spot()
      if(phase==='ride'){
        Object.assign(p,{x:q.x,z:q.z,a:Math.atan2(-q.dx,-q.dz),moving:v>.1,speed:v});p.y=floor(q.x,q.z)+.09
        // The way's last bit past the main roads: once the pin's streets are in, the rest
        // is planned on them from here, and the map shows the new way.
        // Tiles load in real time, so the tries are half a second apart on the clock.
        // A way planned with the pin's streets in that ends no nearer is final.
        const now=performance.now(),near=path.length-done<400,there=api.router?api.router.loaded([pin.x,pin.z]):true
        if(tail()>25&&now>next&&tries<16&&near&&(there||done>=path.length)){
          next=now+500;tries++
          const old={route,path,done},before=tail(),so=driven()
          if(there&&drive(p,pin)&&tail()<before-5){base=so;api.router?.show(route.points)}
          else{({route,path,done}=old);if(there)tries=16}
        }
        if(done<path.length||tail()>25&&tries<16)return true
        getOut('Kohal',true)
        return false
      }
      car.position.set(q.x,floor(q.x,q.z)+.08,q.z);car.rotation.y=Math.atan2(-q.dx,-q.dz)
      // Somebody standing in its way near the pickup: it stops there.
      if(phase==='come'&&(done>=path.length||by&&!by.ride&&v<.5&&path.length-done<15)){phase='wait';timer=0;toast(pal?pal.here:cabName(true,paint)+' on kohal · E istub peale')}
      if(phase==='wait'){
        if(away(car.position)<4)api.board()
        else if(timer>60||away(car.position)>200){const gone=pal?pal.name+' ei jõudnud oodata ja sõitis ära':'Takso sõitis ilma sinuta ära';clear();toast(gone)}
      }
      return false
    }
  }
  return api
}
