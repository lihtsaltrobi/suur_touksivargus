// B1774: the paved yard of a petrol station and its way in and out. Pure, for the server, which plans each station
// once with the streets, houses, tracks and water of the tiles round it (server/fuel-yards.mjs) and sends the plan with
// every tile it touches, for the client that lays it (fuel-yard.js) and for the tests.
//
// A yard is a grid of CELL metre squares in the station's own frame (u along the pump islands, v across them), grown
// from the pumps over the ground round the canopy, the shop and the car wash door. It stops at houses, water, tracks and
// a verge short of the big streets, and lies on no other yard and no car park: two surfaces in one plane flicker.
// Where no mapped lane leads from it to a street, one or two short drives are laid to the nearest kerb.
import {carriageway,within} from './roadway.js'
import {layout,bit} from './fuel-rules.js'
import {look} from './road-surface.js'

export const CELL=1
// Metres. side/depth: paving past the canopy's ends and its long sides; shop: round the shop; wash: before the car wash
// door; most: a yard larger than this leaves the ground between a far shop and the pumps out; verge: grass kept between
// the yard and a street from `street` metres wide; under: how far paving reaches in under a wall or a lane.
export const YARD={side:5,depth:7,shop:1.5,wash:8,front:4,most:2600,verge:3,street:5.5,under:.75}
// width: under 5 m, so that the traffic keeps to the streets (road-art.js, traffic.js); far: the longest drive; into:
// how far it runs on into the yard; apart: metres between the way in and the way out at the street and at the yard;
// mouth: the wider asphalt at the kerb and how far back it goes; edge: free ground beside it.
export const DRIVE={width:4.9,far:45,into:2.5,apart:[13,8],worse:14,mouth:[2.2,4],edge:.5,turns:[0,15,-15,30,-30,45,-45]}

const seg=(x,z,p,q)=>{const dx=q[0]-p[0],dz=q[1]-p[1],f=Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-p[0]-dx*f,z-p[1]-dz*f)}
export const away=(line,x,z)=>{let best=Infinity;for(let i=1;i<line.length;i++)best=Math.min(best,seg(x,z,line[i-1],line[i]));return best}
const boxOf=(line,m=0)=>{let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity;for(const [x,z] of line){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,z);d=Math.max(d,z)}return [a-m,b+m,c-m,d+m]}
const inBox=(b,x,z)=>x>=b[0]&&x<=b[1]&&z>=b[2]&&z<=b[3]
const closed=l=>l[0][0]===l.at(-1)[0]&&l[0][1]===l.at(-1)[1]?l:[...l,l[0]]
const size=poly=>{let s=0;for(let i=0,j=poly.length-1;i<poly.length;j=i++)s+=poly[j][0]*poly[i][1]-poly[i][0]*poly[j][1];return s/2}
const node=([x,z])=>x.toFixed(1)+','+z.toFixed(1)

// The station's frame: to(u,v) a point of the map, of(x,z) its place in the frame (group()'s turn).
export function frame({x,z,a}){
  const c=Math.cos(a),s=Math.sin(a)
  return {to:(u,v)=>[x+u*c+v*s,z-u*s+v*c],of:(X,Z)=>[(X-x)*c-(Z-z)*s,(X-x)*s+(Z-z)*c]}
}
// Whether x,z lies on one of these yards.
export function onYard(yards,x,z){
  if(!yards)return false
  for(let i=0;i<yards.length;i++){
    const y=yards[i],b=y.box
    if(x<b[0]||x>b[1]||z<b[2]||z>b[3])continue
    const c=Math.cos(y.a),s=Math.sin(y.a),u=(x-y.x)*c-(z-y.z)*s,v=(x-y.x)*s+(z-y.z)*c
    for(let k=0;k<y.zone.length;k++){const r=y.zone[k];if(u>=r[0]&&u<=r[2]&&v>=r[1]&&v<=r[3])return true}
  }
  return false
}
// A convex polygon without another convex one, as convex pieces.
export function subtract(poly,mask){
  if(Math.abs(size(mask))<1e-3)return [poly]
  const m=size(mask)<0?[...mask].reverse():mask,out=[];let rest=poly
  for(let i=0,j=m.length-1;i<m.length&&rest.length>2;j=i++){
    const [ax,az]=m[j],dx=m[i][0]-ax,dz=m[i][1]-az,l=Math.hypot(dx,dz)
    if(l<1e-6)continue
    const d=p=>(dx*(p[1]-az)-dz*(p[0]-ax))/l,outside=cut(rest,p=>-d(p))
    if(outside.length>2)out.push(outside)
    rest=cut(rest,d)
  }
  return rest.length>2&&Math.abs(size(rest))>1e-4?out.filter(p=>Math.abs(size(p))>.02):[poly]
}
function cut(poly,d){
  const out=[]
  let p=poly.at(-1),e=d(p)
  for(const q of poly){
    const f=d(q)
    if(e*f<0&&Math.abs(e)>1e-9&&Math.abs(f)>1e-9)out.push([p[0]+(q[0]-p[0])*e/(e-f),p[1]+(q[1]-p[1])*e/(e-f)])
    if(f>=-1e-9)out.push(q)
    p=q;e=f
  }
  return out
}
// A ring as triangles (ear clipping): a car park's outline, to be cut out of a yard.
export function triangles(ring){
  let p=closed(ring).slice(0,-1);const out=[]
  if(size(p)<0)p=[...p].reverse()
  const left=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
  while(p.length>3){
    const n=p.length;let ear=-1
    for(let i=0;i<n&&ear<0;i++){
      const a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n],turn=left(a,b,c)
      if(Math.abs(turn)<1e-9||turn>0&&!p.some(q=>q!==a&&q!==b&&q!==c&&left(a,b,q)>=0&&left(b,c,q)>=0&&left(c,a,q)>=0))ear=i
    }
    if(ear<0)ear=0
    const t=[p[(ear+n-1)%n],p[ear],p[(ear+1)%n]]
    if(size(t)>1e-6)out.push(t)
    p.splice(ear,1)
  }
  if(p.length===3)out.push(p)
  return out
}
// The set cells of a grid as few rectangles: the widest run of each row, carried down as far as it stays set.
export function rectangles(cells,n,m){
  const left=Uint8Array.from(cells),out=[]
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    if(!left[j*n+i])continue
    let e=i,f=j+1
    while(e<n&&left[j*n+e])e++
    for(;f<m;f++){let k=i;while(k<e&&left[f*n+k])k++;if(k<e)break}
    for(let q=j;q<f;q++)left.fill(0,q*n+i,q*n+e)
    out.push([i,j,e,f])
  }
  return out
}
// The ways that hang together, over paved carriageways, with a street of 5.5 m or more: a lane that ends at a garden
// gate leads nowhere. any: over gravel and dirt as well.
export function linked(ways,least=YARD.street,any=false){
  const cars=ways.filter(w=>carriageway(w)&&(any||look(w).paved)||w.bridge&&w.width>=4&&!w.passage),up=cars.map((_,i)=>i),at=new Map()
  const root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i}
  cars.forEach((w,i)=>{for(const p of w.line){const k=node(p);if(at.has(k))up[root(i)]=root(at.get(k));else at.set(k,i)}})
  const good=new Set();cars.forEach((w,i)=>{if(w.width>=least&&!w.yard||w.yard&&w.linked)good.add(root(i))})
  return new Set(cars.filter((w,i)=>good.has(root(i))))
}
// What stands on the station's ground, as rectangles {x,z,a,l,w} (l along local u).
export function standing(row){
  const [x,z,a,,,see]=row,p=layout(...row),flags=see?.flags||0,out=[]
  const put=(at,l,w,turn=a)=>out.push({x:at.x,z:at.z,a:turn,l,w})
  for(const q of p.pumps)put(q,1.2,4.4)
  if(p.shop){
    put(p.shop,p.shop.l,p.shop.w,p.shop.a)
    if(flags&bit.wash)put(washOf(p.shop),6,Math.max(9,p.shop.w),p.shop.a)
  }else put(p.at(p.width/2+1.2,0),.6,.5)
  put(p.pylon,1.9,.4)
  if(flags&bit.lpg)put(p.at(-p.width/2-2.4,0),1.2,3)
  if(flags&bit.hgv)put(p.at(p.width/2+6,0),1.2,4.4)
  return out
}
const washOf=shop=>{const u=shop.l/2+3.8;return {x:shop.x+u*Math.cos(shop.a),z:shop.z-u*Math.sin(shop.a)}}
const hits=({x,z,a,l,w},X,Z,r=0)=>{const c=Math.cos(a),s=Math.sin(a),dx=X-x,dz=Z-z;return Math.abs(dx*c-dz*s)<l/2+r&&Math.abs(dx*s+dz*c)<w/2+r}

// The plan of one station. row: as fuel-rules.js site() places it; about: ways ({line,width,…}, all round the station),
// blocks ({line,holes}, the houses that stand there), rails, trams (lines), wet(x,z), lots (rings of car parks), laid
// (convex polygons already paved: a neighbour station's yard), zebras ([x,z]).
// Returns {x,z,a: the yard's frame, turn: the station's, zone: rectangles [u0,v0,u1,v1] of the yard, box: its bounds on the map, rings: the convex pieces to
// pave, kerbs: [[x,z],[x,z]] runs, lines: [x,z] middles of painted lines along v, drives: ways to add to the streets,
// joined: 'lane' (a mapped lane or car park leads out), 'drive', 'gravel' (only an unpaved road near) or ''}.
export function plan(row,{ways=[],blocks=[],rails=[],trams=[],wet=()=>false,lots=[],laid=[],zebras=[]}={}){
  const [x,z,turn,,,see]=row,p=layout(...row),flags=see?.flags||0,things=standing(row)
  // A canopy the map does not have stands square to north: the yard then follows the mapped shop's walls.
  const a=see?.shop&&!see.canopy?see.shop.a:turn,F=frame({x,z,a}),C=frame({x,z,a:turn})
  const W=p.width/2,D=p.depth/2
  // The boxes the yard covers, in the station's frame.
  const round=points=>{const uv=points.map(q=>F.of(...q)),b=boxOf(uv);return [b[0],b[2],b[1],b[3]]}
  const [e0,f0,e1,f1]=[-W-YARD.side-(flags&bit.lpg?3:0),-D-YARD.depth,W+YARD.side+(flags&bit.hgv?6.5:0),D+YARD.depth]
  const near=round([C.to(e0,f0),C.to(e1,f0),C.to(e1,f1),C.to(e0,f1)]),areas=[near]
  const turned=({x,z,a})=>frame({x,z,a}).to
  if(p.shop){
    const {l,w}=p.shop,at=turned(p.shop),m=YARD.shop
    areas.push(round([at(-l/2-m,-w/2-m),at(l/2+m,-w/2-m),at(l/2+m,w/2+YARD.front),at(-l/2-m,w/2+YARD.front)]))
    if(flags&bit.wash){const o=washOf(p.shop),q=turned({...o,a:p.shop.a}),d=Math.max(9,w)/2;areas.push(round([q(-3.6,-d-.6),q(3.6,-d-.6),q(3.6,d+YARD.wash),q(-3.6,d+YARD.wash)]))}
  }
  const all=areas.reduce((s,b)=>[Math.min(s[0],b[0]),Math.min(s[1],b[1]),Math.max(s[2],b[2]),Math.max(s[3],b[3])])
  const whole=(all[2]-all[0])*(all[3]-all[1])<=YARD.most
  // Between a far shop and the pumps: a lane along the shorter way round, as wide as the drives and a half.
  if(!whole&&p.shop){const [u,v]=F.of(p.shop.x,p.shop.z),h=4;areas.push([Math.min(0,u)-h,-h,Math.max(0,u)+h,h],[u-h,Math.min(0,v)-h,u+h,Math.max(0,v)+h])}
  const u0=Math.floor(all[0]),v0=Math.floor(all[1]),n=Math.ceil(all[2]-u0),m=Math.ceil(all[3]-v0)
  const reach=boxOf([F.to(u0,v0),F.to(u0+n,v0),F.to(u0+n,v0+m),F.to(u0,v0+m)],DRIVE.far+15)
  const meets=b=>b[0]<=reach[1]&&b[1]>=reach[0]&&b[2]<=reach[3]&&b[3]>=reach[2]
  // Of a long way only the stretch near the yard is measured.
  const trim=line=>{let s=-1,e=-1;for(let k=1;k<line.length;k++)if(meets(boxOf([line[k-1],line[k]]))){if(s<0)s=k-1;e=k}return s<0?null:line.slice(s,e+1)}
  const links=linked(ways),rough=linked(ways,YARD.street,true)
  const cars=ways.filter(carriageway).map(w=>({w,line:trim(w.line),half:w.width/2,big:w.width>=YARD.street&&!w.yard,box:boxOf(w.line,w.width/2+5),link:links.has(w),any:rough.has(w),verge:0})).filter(q=>q.line)
  const paths=ways.filter(w=>w.width<4&&!w.bridge&&!w.passage).map(w=>({w,box:boxOf(w.line,3)})).filter(q=>meets(q.box))
  const houses=blocks.map(b=>({line:closed(b.line),holes:b.holes,box:boxOf(b.line,2)})).filter(q=>meets(q.box))
  const tracks=[...rails.map(l=>({line:trim(l),r:3})),...trams.map(l=>({line:trim(l),r:2}))].filter(t=>t.line).map(t=>({...t,box:boxOf(t.line,8)}))
  const parks=lots.map(l=>({line:closed(l),box:boxOf(l)})).filter(q=>meets(q.box))
  const housed=(X,Z,r=0)=>houses.some(b=>inBox(b.box,X,Z)&&(within(b.line,X,Z)&&!b.holes?.some(h=>within(closed(h),X,Z))?r>=0||away(b.line,X,Z)>-r:r>0&&away(b.line,X,Z)<r))
  const parked=(X,Z)=>parks.find(l=>inBox(l.box,X,Z)&&within(l.line,X,Z))
  const paved=(X,Z)=>laid.some(q=>{for(let i=0,j=q.length-1,s=0;i<q.length;j=i++){const d=(q[i][0]-q[j][0])*(Z-q[j][1])-(q[i][1]-q[j][1])*(X-q[j][0]);if(!s)s=Math.sign(d);else if(d*s<0)return false}return true})
  const tracked=(X,Z,r=0)=>tracks.some(t=>inBox(t.box,X,Z)&&away(t.line,X,Z)<t.r+r)
  // The verge: a big street keeps its grass unless the canopy itself reaches into it; there the yard runs up to its edge.
  const rim=[];for(let u=-1;u<=1;u+=.25)for(let v=-1;v<=1;v+=.25)rim.push(C.to(u*(W+2.5),v*(D+2.5)))
  for(const q of cars)if(q.big&&!rim.some(e=>away(q.line,...e)<q.half+YARD.verge))q.verge=YARD.verge
  // The verges and the tracks' beds, as lines with a reach: the paving is cut along them, so its edge runs as they do.
  const cuts=[...cars.filter(q=>q.verge).map(q=>({line:q.line,r:q.half+q.verge,box:q.box})),...tracks]

  // The cells: 0 not looked at, 1 yard, 2 yard that nothing grows past, 3 already paved, 4 no.
  const state=new Uint8Array(n*m),mid=(i,j)=>[u0+(i+.5)*CELL,v0+(j+.5)*CELL]
  function kindOf(i,j){
    const [u,v]=mid(i,j)
    if(!areas.some(b=>u>b[0]&&u<b[2]&&v>b[1]&&v<b[3])&&!whole)return 4
    const [X,Z]=F.to(u,v)
    if(wet(X,Z)||cuts.some(c=>inBox(c.box,X,Z)&&away(c.line,X,Z)<c.r-.71))return 4
    for(const q of cars)if(q.big&&!q.verge&&inBox(q.box,X,Z)){
      const d=away(q.line,X,Z)-q.half
      if(d<-1)return 4
      if(d<0)return 2
    }
    if(housed(X,Z))return housed(X,Z,-YARD.under)?4:2
    if(paved(X,Z)||parked(X,Z))return u>near[0]&&u<near[2]&&v>near[1]&&v<near[3]?3:4
    return 1
  }
  const queue=[]
  for(const q of p.pumps){const [u,v]=F.of(q.x,q.z),i=Math.floor(u-u0),j=Math.floor(v-v0);queue.push([i,j])}
  while(queue.length){
    const [i,j]=queue.pop()
    if(i<0||j<0||i>=n||j>=m||state[j*n+i])continue
    const k=state[j*n+i]=kindOf(i,j)
    if(k===1||k===3)queue.push([i+1,j],[i-1,j],[i,j+1],[i,j-1])
  }
  const ours=(i,j)=>i>=0&&j>=0&&i<n&&j<m&&state[j*n+i]>0&&state[j*n+i]<4
  const cell=(X,Z)=>{const [u,v]=F.of(X,Z);return ours(Math.floor(u-u0),Math.floor(v-v0))}
  const zone=rectangles(state.map(k=>k>0&&k<4?1:0),n,m).map(([i,j,e,f])=>[u0+i,v0+j,u0+e,v0+f])

  // Where a car can stand on it: clear of the islands, the shop, the pylon and the houses, reached from the pumps' sides.
  // wide: off the yard's rim as well, so a drive does not end where only a wheel on the grass would get by the pylon.
  function reached(wide){
    const roomy=new Uint8Array(n*m),go=[]
    for(const q of p.pumps)for(const s of [-2.6,-2,2,2.6])for(const o of [-1.5,0,1.5]){const [u,v]=C.of(q.x,q.z),[e,f]=F.of(...C.to(u+s,v+o));go.push([Math.floor(e-u0),Math.floor(f-v0)])}
    while(go.length){
      const [i,j]=go.pop()
      if(!ours(i,j)||roomy[j*n+i]||wide&&!(ours(i-1,j)&&ours(i+1,j)&&ours(i,j-1)&&ours(i,j+1)))continue
      const at=F.to(...mid(i,j))
      if(things.some(b=>hits(b,...at,.95))||housed(...at,.95))continue
      roomy[j*n+i]=1;go.push([i+1,j],[i-1,j],[i,j+1],[i,j-1])
    }
    return (X,Z)=>{const [u,v]=F.of(X,Z),i=Math.floor(u-u0),j=Math.floor(v-v0);return i>=0&&j>=0&&i<n&&j<m&&roomy[j*n+i]===1}
  }
  const drivable=reached(false),clear=reached(true)

  // Whether a mapped lane, or a car park with one, already leads from the yard to a street.
  const walked=(line,test)=>{for(let k=1;k<line.length;k++){const [s,t]=line[k-1],[e,f]=line[k],c=Math.ceil(Math.hypot(e-s,f-t));for(let i=0;i<=c;i++)if(test(s+(e-s)*i/(c||1),t+(f-t)*i/(c||1)))return true}return false}
  const joins=q=>(!q.big||!q.verge)&&walked(q.line,drivable)
  const lanes=cars.filter(q=>q.link&&joins(q))
  const shared=parks.filter(l=>walked(l.line,drivable)&&cars.some(q=>q.link&&walked(q.line,(X,Z)=>inBox(l.box,X,Z)&&within(l.line,X,Z))))
  let joined=lanes.length||shared.length?'lane':''
  let drives=joined||!zone.length?[]:access(q=>q.link)
  if(drives.length)joined='drive'
  // No paved street in reach: a gravel lane that comes in will do, else a drive to the nearest road of any kind.
  if(!joined&&cars.some(q=>q.any&&joins(q)))joined='gravel'
  if(!joined&&zone.length&&(drives=access(q=>q.any)).length)joined='gravel'

  // The straight ways out to the kerbs of the streets round the yard, the best one or two.
  function access(good){
    const found=[],nodes=new Map()
    // The junctions: three roads or more meet there (a way that runs on through one counts twice).
    for(const {w} of cars)w.line.forEach((e,k)=>nodes.set(node(e),(nodes.get(node(e))||0)+(k&&k<w.line.length-1?2:1)))
    const corners=cars.flatMap(({w})=>w.line.filter(e=>nodes.get(node(e))>2))
    for(const q of cars){
      if(!good(q)||q.w.yard)continue
      let along=0
      for(let k=1;k<q.line.length;k++){
        const [s,t]=q.line[k-1],[e,f]=q.line[k],len=Math.hypot(e-s,f-t)
        if(len<.5)continue
        const dx=(e-s)/len,dz=(f-t)/len
        for(let d=Math.min(len/2,1);d<len;d+=1.5){
          const X=s+dx*d,Z=t+dz*d
          if(!inBox(reach,X,Z))continue
          const side=Math.sign((x-X)*dz-(z-Z)*dx)||1
          for(const turn of DRIVE.turns){
            const r=turn*Math.PI/180,nx=dz*side,nz=-dx*side,hx=nx*Math.cos(r)+dx*Math.sin(r),hz=nz*Math.cos(r)+dz*Math.sin(r)
            const way=march(q,X,Z,hx,hz,q.half/Math.cos(r))
            if(!way)continue
            let cost=way.len+Math.abs(turn)*.25
            if(corners.some(c=>Math.hypot(c[0]-X,c[1]-Z)<(q.big?18:8)))cost+=20 // a junction's zebras too
            if(zebras.some(c=>Math.hypot(c[0]-X,c[1]-Z)<12))cost+=50 // its posts, signs and dropped kerb
            found.push({...way,q,X,Z,cost,at:along+d})
          }
        }
        along+=len
      }
    }
    found.sort((a,b)=>a.cost-b.cost)
    const first=found[0];if(!first)return []
    const other=found.find(o=>o.cost<first.cost+DRIVE.worse&&Math.hypot(o.X-first.X,o.Z-first.Z)>DRIVE.apart[0]&&Math.hypot(o.end[0]-first.end[0],o.end[1]-first.end[1])>DRIVE.apart[1])
    return [first,...other?[other]:[]]
  }
  // From a street's middle straight to the yard, or null when something is in the way.
  function march(q,X,Z,hx,hz,start){
    const sides=[-1,-.5,0,.5,1].map(k=>k*(DRIVE.width/2+DRIVE.edge))
    let inside=0
    for(let d=0;d<DRIVE.far;d+=.5){
      const cx=X+hx*d,cz=Z+hz*d
      if(d>start)for(const o of sides){
        const u=cx-hz*o,v=cz+hx*o
        if(wet(u,v)||tracked(u,v)||housed(u,v,.3)||things.some(b=>hits(b,u,v,.4)))return null
        if(cars.some(c=>c!==q&&c.big&&inBox(c.box,u,v)&&away(c.line,u,v)<c.half+.3&&away(q.line,u,v)>q.half+.6))return null
      }
      // Back over its own street: a bend.
      if(d>q.half+3&&away(q.line,cx,cz)<q.half+1)return null
      if(!cell(cx,cz)){if(inside)return null;continue}
      if(!inside)inside=d
      if(d-inside>=DRIVE.into&&clear(cx,cz))return {len:Math.max(0,inside-start),start,line:[[X,Z],[cx,cz]],dir:[hx,hz],end:[cx,cz]}
    }
    return null
  }

  // The paving: the cells not paved yet, then the mouths of the drives, each without what lies there already.
  const grass=cuts.flatMap(({line,r})=>line.flatMap(([X,Z],k)=>{
    const out=[Array.from({length:12},(_,i)=>[X+r*Math.cos(i*Math.PI/6),Z+r*Math.sin(i*Math.PI/6)])]
    if(k){const [s,t]=line[k-1],l=Math.hypot(X-s,Z-t)||1,e=(Z-t)/l*r,f=-(X-s)/l*r;out.push([[s+e,t+f],[X+e,Z+f],[X-e,Z-f],[s-e,t-f]])}
    return out
  })).filter(q=>{const b=boxOf(q);return b[0]<reach[1]-DRIVE.far&&b[1]>reach[0]+DRIVE.far&&b[2]<reach[3]-DRIVE.far&&b[3]>reach[2]+DRIVE.far})
  const mown=grass.length
  const rings=[],masks=[...grass,...laid,...parks.flatMap(l=>triangles(l.line))].map(q=>({q,b:boxOf(q)}))
  const pave=(poly,from=0)=>{
    let parts=[poly.map(q=>[...q])]
    const b=boxOf(poly)
    for(let k=from;k<masks.length;k++){
      const o=masks[k]
      if(o.b[0]>=b[1]||o.b[1]<=b[0]||o.b[2]>=b[3]||o.b[3]<=b[2])continue
      parts=parts.flatMap(part=>subtract(part,o.q))
      if(!parts.length)return
    }
    for(const q of parts)rings.push(q),masks.push({q,b:boxOf(q)})
  }
  const inLot=(i,j)=>[[0,0],[1,0],[1,1],[0,1]].every(([k,l])=>{const at=F.to(u0+i+k,v0+j+l);return parked(...at)||paved(...at)})
  for(const [i,j,e,f] of rectangles(state.map((k,c)=>k===1||k===2||k===3&&!inLot(c%n,Math.floor(c/n))?1:0),n,m))
    pave([F.to(u0+i,v0+j),F.to(u0+e,v0+j),F.to(u0+e,v0+f),F.to(u0+i,v0+f)])
  const strip=({line:[s,e],dir:[hx,hz]},from,to,w0,w1)=>[[from,-w0],[from,w0],[to,w1],[to,-w1]].map(([d,o])=>[s[0]+hx*d-hz*o,s[1]+hz*d+hx*o])
  for(const g of drives){const [out,back]=DRIVE.mouth,h=DRIVE.width/2;pave(strip(g,Math.max(0,g.start-.4),g.start+Math.min(back,g.len+1),h+out,h),mown)}

  // The kerb: along the sides of the yard's cells that look onto the ground, in straight runs, open where a lane, a
  // path or a drive comes in.
  const kerbs=[]
  const open=(X,Z)=>cars.some(q=>inBox(q.box,X,Z)&&away(q.line,X,Z)<q.half+(q.big?.8:.4))||paths.some(q=>inBox(q.box,X,Z)&&away(q.w.line,X,Z)<q.w.width/2+.4)||
    drives.some(g=>away(g.line,X,Z)<DRIVE.width/2+.35)||housed(X,Z,.3)||things.some(b=>hits(b,X,Z,.2))||!!parked(X,Z)||paved(X,Z)||cuts.some(c=>inBox(c.box,X,Z)&&away(c.line,X,Z)<c.r-.05)
  const runs=(count,cells,point)=>{
    for(let c=0,from=-1;c<=count;c++){
      const on=c<count&&cells(c)&&!open(...point(c+.5))
      if(on&&from<0)from=c
      if(!on&&from>=0){kerbs.push([point(from),point(c)]);from=-1}
    }
  }
  for(let j=0;j<=m;j++)for(const s of [-1,0])runs(n,i=>ours(i,j+s)&&!ours(i,j-1-s),i=>F.to(u0+i,v0+j))
  for(let i=0;i<=n;i++)for(const s of [-1,0])runs(m,j=>ours(i+s,j)&&!ours(i-1-s,j),j=>F.to(u0+i,v0+j))
  // Along the verges and beds that cut it, side by side with the street.
  for(const {line,r} of cuts)for(let k=1;k<line.length;k++){
    const [s,t]=line[k-1],[e,f]=line[k],l=Math.hypot(e-s,f-t)
    if(l<.5)continue
    const c=Math.max(1,Math.round(l)),dx=(e-s)/l,dz=(f-t)/l
    for(const o of [-1,1]){
      const at=(i,off=0)=>[s+dx*i*l/c+dz*o*(r+off),t+dz*i*l/c-dx*o*(r+off)]
      runs(c,i=>cell(...at(i+.5,.3)),i=>at(i))
    }
  }
  // And along both sides of a drive, from its mouth to the yard.
  for(const g of drives)if(g.len>DRIVE.mouth[1]+1.5)for(const o of [-1,1]){
    const at=d=>[g.line[0][0]+g.dir[0]*d-g.dir[1]*o*(DRIVE.width/2+.07),g.line[0][1]+g.dir[1]*d+g.dir[0]*o*(DRIVE.width/2+.07)]
    const from=g.start+DRIVE.mouth[1],c=Math.floor(g.len-DRIVE.mouth[1])
    const bare=d=>{const q=at(d);return !cell(...q)&&!paths.some(e=>away(e.w.line,...q)<e.w.width/2+.4)&&!cars.some(e=>away(e.line,...q)<e.half+.4)&&!parked(...q)}
    for(let i=0,start=-1;i<=c;i++){const on=i<c&&bare(from+i+.5);if(on&&start<0)start=i;if(!on&&start>=0){kerbs.push([at(from+start),at(from+i)]);start=-1}}
  }
  // The painted lines that carry the pump islands on, so each lane by the pumps is marked, where the yard is as long.
  const lines=[]
  for(const q of p.pumps)for(const s of [-1,1]){
    const [u]=C.of(q.x,q.z),v=s*5.4,ends=[v-2.4,v,v+2.4].map(e=>C.to(u,e))
    if(ends.every(([X,Z])=>cell(X,Z)&&!things.some(b=>hits(b,X,Z,.3))&&!cars.some(c=>away(c.line,X,Z)<c.half)&&!drives.some(g=>away(g.line,X,Z)<DRIVE.width/2+.2)))lines.push(C.to(u,v))
  }
  const corners=zone.flatMap(([s,t,e,f])=>[F.to(s,t),F.to(e,t),F.to(e,f),F.to(s,f)])
  const fine=([X,Z])=>[Math.round(X*1000)/1000,Math.round(Z*1000)/1000]
  return {x,z,a,turn,zone,box:zone.length?boxOf(corners).map(v=>Math.round(v*10)/10):[0,0,0,0],rings:rings.map(r=>r.map(fine)),kerbs:kerbs.map(k=>k.map(fine)),lines:lines.map(fine),
    drives:drives.map(g=>({line:g.line.map(fine),width:DRIVE.width,name:'',passage:false,yard:true,linked:true})),joined}
}
