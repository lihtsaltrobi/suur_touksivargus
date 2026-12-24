// B1279: the utilities of the houses (utility-rules.js has the rules): downpipes, the gas pipe, air conditioners,
// satellite dishes and the meter cabinet on the walls, air handling units, ducts, cable trays and masts on the flat
// roofs, a mapped transformer house's sign and louvres, and the street's distribution cabinets and yard transformer
// houses. All of it goes into the facade kits (facade-kits.js) as boxes, so it adds instances to the walls' own
// meshes, not draw calls; it takes their grime, wear and each house's tone (grime.js, wear.js, material-variety.js).
// A thin part carries its own distance factor (farOf) and flattens into the wall and goes before it would shimmer.
import {UTIL,PAINTS,AMOUNTS,amountsOf,utilityKind,pipePaint,farOf,keepClear,fits,pipeSpots,gasRoute,meterSpot,acSpots,
  balconyColumns,southern,dishAxes,roofLayout,hash} from './utility-rules.js'
import {OLD_WINDOWS,ventSpots} from './facade-kits-rules.js'
import {sidesOf,fronts} from './facade-details.js'

const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(c=>c/l)}
const at=(s,u,out=0)=>[s.a.x+s.tx*u+s.nx*out,s.a.y+s.tz*u+s.nz*out]
// A box standing on y at x, z: w along [tx, tz], d across, h up; it sinks into what it stands on as it fades.
function upright(kits,x,y,z,[tx,tz],w,d,h,colour,opts={}){
  return kits.solid([x,y+h/2,z],[tx,0,tz],[tz,0,-tx],[0,1,0],w,d,h,colour,opts)
}
// Records a wall part for the tags (decals.js keeps them off it).
const note=(kits,x,z,w,y0,y1)=>kits.wall?.push({x,z,w,y0,y1})

// A downpipe from its funnel under the eaves (top) down the wall at x, z (facing n, t along the wall) to the ground there
// (y; B1964: not the house's own foot, which stands over the ground on a slope and under a raised pavement), its foot
// turned out over a splash block; low parts give way to shop fronts (facade-kits.js finish).
export function downpipe(kits,{x,z,n,y,top,colour,gutter=false}){
  const P=UTIL.pipe,far=farOf(P.w),foot=y+P.foot,mid=Math.min(top-.3,y+3)
  if(top-y<2.5)return
  kits.slab(x,(foot+mid)/2,z,n,P.w,mid-foot,P.w,colour,{out:P.out,far,low:true})
  if(top-.3>mid)kits.slab(x,(mid+top-.3)/2,z,n,P.w,top-.3-mid,P.w,colour,{out:P.out,far})
  // The funnel, and on a pitched roof the stub out to the gutter.
  kits.slab(x,top-.17,z,n,.26,.28,.24,colour,{out:P.out-.04,far:farOf(.24)})
  if(gutter)kits.slab(x,top+.02,z,n,.1,.12,.28,colour,{out:.02,far})
  // The shoe: out of the wall at 45° down to the splash block.
  const N=[n[0],0,n[1]],T=[n[1],0,-n[0]],D=norm([N[0],-1,N[2]]),Y=cross(D,T),o=P.out+P.w/2+.1
  kits.solid([x+N[0]*o,foot-.08,z+N[2]*o],T,Y,D,P.w,P.w,.34,colour,{far,low:true})
  kits.slab(x,y+.03,z,n,.3,.06,.55,PAINTS.concrete,{out:.04,far:farOf(.3),low:true})
  note(kits,x,z,.3,y,top)
}
// A gutter along the eaves of a pitched roof's wall, a to b.
function gutter(kits,a,b,n,y,colour){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1])
  if(len<2)return
  kits.slab((a[0]+b[0])/2,y-.07,(a[1]+b[1])/2,n,len+.1,.13,.15,colour,{out:.03,far:farOf(.13)})
}
// The gas pipe of wall s (utility-rules.js gasRoute r): its riser with the box, the level run, a valve before each
// door and its end into the wall. y: the house's foot, low: the ground at the riser.
function gasPipe(kits,s,r,y,low=y){
  const G=UTIL.gas,n=[s.nx,s.nz],far=farOf(G.w),c=PAINTS.gas,run=y+r.y
  const [rx,rz]=at(s,r.riser)
  kits.slab(rx,(low+run)/2,rz,n,G.w,run-low,G.w,c,{out:G.out,far,low:true})
  kits.slab(rx,run,rz,n,.13,.13,.13,c,{out:G.out-.025,far:farOf(.13),low:true})
  kits.slab(rx,y+G.box.y+G.box.h/2,rz,n,G.box.w,G.box.h,G.box.d,PAINTS.gasBox,{out:.02,low:true})
  note(kits,rx,rz,G.box.w,y,run+.1)
  for(const [u0,u1] of r.segments){
    const [x,z]=at(s,(u0+u1)/2)
    kits.slab(x,run,z,n,u1-u0,G.w,G.w,c,{out:G.out,far,low:true})
    note(kits,x,z,u1-u0,run-.1,run+.1)
  }
  for(const u of r.valves){
    const [x,z]=at(s,u)
    kits.slab(x,run,z,n,.14,.14,.12,c,{out:G.out-.02,far:farOf(.12),low:true})
    kits.slab(x,run+.1,z,n,.2,.035,.05,PAINTS.valve,{out:G.out+.04,far:farOf(.05),low:true})
  }
  // The end: an elbow into the wall.
  const [ex,ez]=at(s,r.end)
  kits.slab(ex,run,ez,n,.12,.12,.12,c,{out:.01,far:farOf(.12),low:true})
}
// The meter cabinet on wall s at u: a grey plastic box with its window and the conduit down into the ground.
function meter(kits,s,u,y,low=y){
  const M=UTIL.meter,n=[s.nx,s.nz],[x,z]=at(s,u)
  kits.slab(x,y+M.y+M.h/2,z,n,M.w,M.h,M.d,PAINTS.meter,{out:.01,low:true})
  kits.slab(x,y+M.y+M.h*.62,z,n,.18,.1,.02,PAINTS.fan,{out:M.d+.01,far:farOf(.1),low:true})
  kits.slab(x,(low+y+M.y)/2,z,n,.07,y+M.y-low,.07,PAINTS.fan,{out:.04,far:farOf(.07),low:true})
  note(kits,x,z,M.w,y,y+M.y+M.h)
}
// An air conditioner's outdoor unit on its brackets, its fan to one side.
function airCon(kits,s,u,yy){
  const A=UTIL.ac,n=[s.nx,s.nz],[x,z]=at(s,u),side=hash(x,z,71)<.5?-1:1,[fx,fz]=at(s,u+side*.15)
  kits.slab(x,yy,z,n,A.w,A.h,A.d,PAINTS.ac,{out:A.out})
  kits.slab(fx,yy,fz,n,A.fan,A.fan,.03,PAINTS.fan,{out:A.out+A.d,far:farOf(A.fan)})
  for(const k of [-1,1]){const [bx,bz]=at(s,u+k*A.w*.35);kits.slab(bx,yy-A.h/2-.03,bz,n,.04,.05,A.out+A.d,PAINTS.fan,{far:farOf(.05)})}
}
// A satellite dish at c=[x, y, z]: its face an even octagon of four crossed plates (B1965: two squares made a star), looking
// south and up, with the arm and head of its receiver, which go together with the distance.
export function dish(kits,c){
  const {Z,X,Y}=dishAxes(),D=UTIL.dish.size,far=farOf(D),near=farOf(.09)
  for(let i=0;i<4;i++){
    const a=i*Math.PI/4,u=Math.cos(a),v=Math.sin(a)
    kits.solid(c,X.map((q,k)=>q*u+Y[k]*v),Y.map((q,k)=>q*u-X[k]*v),Z,D*1.06,D*.44,.05,PAINTS.dish,{far})
  }
  const arm=[c[0]+Z[0]*.22,c[1]+Z[1]*.22-.12,c[2]+Z[2]*.22]
  kits.solid(arm,X,Y,Z,.035,.035,.42,PAINTS.lnb,{far:near})
  kits.solid([c[0]+Z[0]*.42,c[1]+Z[1]*.42-.12,c[2]+Z[2]*.42],X,Y,Z,.09,.09,.12,PAINTS.lnb,{far:near})
}

// The utilities of one house (facades.js add()). h: {look ({type} or {style, shop}), tag (its address's OSM building
// kind), plain (its plan [[x, z]] without the closing point), side, y (its foot), roof (the eaves or the flat roof),
// top (the parapet's top or the eaves), flat, ridge ([dx, dz] a gable roof's, null), floors, rise, ground and upper
// (the strips), style (the facades.js style posters read), doors (facade-details.js houseDetails skip.doors), ends
// (blank walls' edges), balconies (the type's), score (the street side as houseDetails), free(x, z, n)}. B1283: returns
// {sides, front, back, along, walls (Map side → {columns, rects, dishes})} for the stories, or nothing.
export function houseUtilities(kits,h){
  const kind=utilityKind({...h.look,tag:h.tag}),A=amountsOf({...h.look,tag:h.tag})
  if(!A||kind==='none')return
  const {plain,side,y,floors,rise,doors=[],ends=[],free=()=>true,floorAt=()=>y}=h
  const sides=sidesOf(plain,side),{front,back,along}=fronts(sides,h.score)
  if(!front)return
  const seed=hash(plain[0][0],plain[0][1],70),wallTop=h.top-y
  const storeys=s=>Array.from({length:floors},(_,j)=>({low:j*rise,high:(j+1)*rise,strip:j?h.upper:h.fronts&&!h.fronts.has(s.i)?h.style:h.ground,bays:Math.max(1,Math.round(s.len/3.3))}))
  const columnsOf=s=>{
    const b=h.balconies
    if(!b||floors<2||!(b.both?along.includes(s):s===front))return []
    return balconyColumns(s.len,b).map(c=>({...c,low:rise-.25,high:wallTop+.2,depth:b.depth,rail:b.rail}))
  }
  const walls=new Map()
  for(const s of sides){
    if(ends.includes(s.i)||s.len<2.4)continue
    const columns=columnsOf(s)
    walls.set(s,{columns,dishes:[],rects:keepClear(s.len,{storeys:storeys(s),doors:doors.filter(d=>d.i===s.i),columns,style:h.style})})
  }
  if(kind==='substation')return substationParts(kits,{front,walls,y})
  const colour=pipePaint(kind,plain[0][0],plain[0][1])
  // Downpipes: at the corners of the long walls (and those along them) under the eaves (a gable's slopes drain to its
  // long sides).
  const eaves=s=>!h.ridge||Math.abs(s.tx*h.ridge[0]+s.tz*h.ridge[1])>.9
  for(const s of new Set([front,back,...along].filter(Boolean))){
    const w=walls.get(s)
    if(!w||!A.pipes||!eaves(s))continue
    const top=h.flat?wallTop-.12:wallTop,spots=pipeSpots(s.len,w.rects,top,A.every||0).filter(u=>hash(...at(s,u),72)<A.pipes)
    for(const u of spots){
      const [x,z]=at(s,u),n=[s.nx,s.nz]
      if(!free(x,z,n))continue
      downpipe(kits,{x,z,n,y:floorAt(x+n[0]*.25,z+n[1]*.25),top:y+top,colour,gutter:!h.flat})
      w.rects.push([u-.2,u+.2,0,top,'pipe'])
    }
    if(spots.length&&!h.flat)gutter(kits,at(s,0),at(s,s.len),[s.nx,s.nz],y+wallTop,colour)
  }
  // The gas pipe: along the wall with the doors, else the street wall.
  let riser=null
  const gasWall=[front,back].filter(Boolean).find(s=>doors.some(d=>d.i===s.i&&d.top<Infinity))||front
  if(A.gas&&hash(seed,1,73)<A.gas&&walls.get(gasWall)){
    const w=walls.get(gasWall),r=gasRoute(gasWall.len,w.rects,doors.filter(d=>d.i===gasWall.i),hash(seed,2,74)<.5?1:0)
    if(r&&free(...at(gasWall,r.riser),[gasWall.nx,gasWall.nz])){
      gasPipe(kits,gasWall,r,y,floorAt(...at(gasWall,r.riser,.15)))
      riser=r.riser
      w.rects.push([r.riser-.3,r.riser+.3,0,r.y+.1,'gas'],...r.segments.map(([a,b])=>[a,b,r.y-.1,r.y+.1,'gas']))
    }
  }
  // The meter cabinet: on the street wall at the end away from the gas riser, else on a side wall.
  if(A.meter&&hash(seed,3,75)<A.meter){
    const order=[front,...sides.filter(s=>s!==front&&s!==back),back].filter(s=>s&&walls.get(s))
    for(const s of order){
      const u=meterSpot(s.len,walls.get(s).rects,s===gasWall?riser:null)
      if(u==null)continue
      const [x,z]=at(s,u)
      if(!free(x,z,[s.nx,s.nz]))continue
      meter(kits,s,u,y,Math.min(y,floorAt(...at(s,u,.1))))
      walls.get(s).rects.push([u-.4,u+.4,0,UTIL.meter.y+UTIL.meter.h,'meter'])
      break
    }
  }
  // Air conditioners between the upper windows.
  if(A.ac)for(const [s,w] of walls)for(const q of acSpots(s.len,w.rects,storeys(s),A.ac,seed*97))airCon(kits,s,q.u,y+q.y)
  // Satellite dishes on the balconies of the walls turned south.
  if(A.dish)for(const [s,w] of walls){
    if(!southern([s.nx,s.nz]))continue
    for(const c of w.columns)for(let j=1;j<floors;j++){
      const sx=hash(c.u+seed,j,76)
      if(sx>=A.dish)continue
      const u=c.u+(sx<A.dish/2?-1:1)*(c.w-.45),[x,z]=at(s,u,c.depth+.24)
      dish(kits,[x,y+j*rise+c.rail+.1,z])
      w.dishes.push({c:w.columns.indexOf(c),j}) // B1283: a balcony with a dish keeps its other stories off
    }
    // A painted balcony of the general blocks' strips, made real from the first floor (facade-details.js).
    if(!w.columns.length)for(const r of w.rects)if(r[4]==='balcony'&&hash(r[0]+seed,r[2],77)<A.dish){
      const [x,z]=at(s,r[1]-.55,1.24)
      dish(kits,[x,y+r[3]-.02,z])
    }
  }
  // B1283: the walls with what keeps clear on them, for the stories (story-props.js).
  return {sides,front,back,along,walls}
}
// A mapped transformer house (building=service or power): the high voltage sign on its door (the works' gate of
// facade-details.js) or its street wall, and a louvre high in its side walls.
function substationParts(kits,{front,walls,y}){
  const w=walls.get(front)
  if(!w)return
  const n=[front.nx,front.nz],gate=w.rects.find(r=>r[4]==='door')
  // Its door: the works' gate where it has one, else a tall steel door over the ground-floor window nearest the middle
  // (the cladding's ribbon windows sit high), else one of its own in the middle.
  const low=w.rects.filter(r=>r[4]==='window'&&r[2]<1.6).sort((p,q)=>Math.abs((p[0]+p[1])/2-front.len/2)-Math.abs((q[0]+q[1])/2-front.len/2))[0]
  const u=gate?(gate[0]+gate[1])/2:low?(low[0]+low[1])/2:front.len/2,[x,z]=at(front,u)
  if(!gate){
    const dw=low?Math.min(2.2,low[1]-low[0]-.02):1.2,dh=Math.max(2.3,low?low[3]:0)
    kits.frame(x,y+dh/2+.04,z,n,dw+.16,dh+.12,'gate','#6f7a82',{low:true})
    kits.slab(x,y+dh/2,z,n,dw,dh,.07,PAINTS.door,{low:true})
    kits.slab(x,y+dh/2,z,n,.03,dh-.1,.09,'#3b4245',{low:true,far:farOf(.06)})
  }
  kits.slab(x+n[1]*.35,y+1.55,z-n[0]*.35,n,.32,.32,.03,PAINTS.sign,{out:gate?.2:.09,far:farOf(.32)})
  for(const [s,v] of walls){
    if(s===front)continue
    const at2=s.len/2
    if(!fits(v.rects,at2-.5,at2+.5,1.7,2.4,'plate'))continue
    louvre(kits,s,at2,y+2.05)
  }
}
function louvre(kits,s,u,yy){
  const [x,z]=at(s,u),n=[s.nx,s.nz]
  kits.slab(x,yy,z,n,.8,.5,.04,PAINTS.louvre,{out:.01})
  for(const k of [-1,0,1])kits.slab(x,yy+k*.14,z,n,.78,.04,.07,PAINTS.plinth,{out:.03,far:farOf(.04)})
}

// The things on a flat roof (facades.js add()): plain its plan [[x, z]] (no closing point), roof its height, inside the
// plan test; vents: whether it has the vent stacks along its middle (facade-details.js roofVents), lifts its lift
// rooms (facades.js extras()), both in the same frame as those: the middle of the plan's points and its longest wall.
export function roofUtilities(kits,{look,tag,plain,inside,roof,vents=false,lifts=0}){
  const A=amountsOf({...look,tag})?.roof
  if(!A||plain.length<3)return
  const line=[...plain,plain[0]],longest=sidesOf(plain,1).reduce((m,s)=>!m||s.len>m.len?s:m,null)
  if(!longest)return
  let cx=0,cz=0
  for(const [x,z] of plain){cx+=x;cz+=z}
  const c=[cx/plain.length,cz/plain.length],tx=longest.tx,tz=longest.tz,world=(u,v)=>[c[0]+tx*u-tz*v,c[1]+tz*u+tx*v]
  let ulo=Infinity,uhi=-Infinity,vlo=Infinity,vhi=-Infinity
  for(const [x,z] of plain){const u=(x-c[0])*tx+(z-c[1])*tz,v=-(x-c[0])*tz+(z-c[1])*tx;ulo=Math.min(ulo,u);uhi=Math.max(uhi,u);vlo=Math.min(vlo,v);vhi=Math.max(vhi,v)}
  if(vhi-vlo<6||uhi-ulo<6)return
  const seed=hash(c[0],c[1],80)*1000
  const ok=(u,v,hu,hv)=>[[1,1],[1,-1],[-1,1],[-1,-1],[0,0]].every(([a,b])=>inside(line,...world(u+a*(hu+1.1),v+b*(hv+1.1))))
  // What stands there already: the vents along its middle and the lift rooms.
  const off=Math.min(2.8,(vhi-vlo)*.22),taken=vents?ventSpots(longest.len-6).map((u,k)=>{const v=(k%2?1:-1)*off;return [u-.8,u+.8,v-.8,v+.8]}):[]
  for(let k=0;k<lifts;k++){const u=(k-(lifts-1)/2)*26;taken.push([u-2.6,u+2.6,-2.2,2.2])}
  const area=(uhi-ulo)*(vhi-vlo)
  for(const q of roofLayout({lo:ulo,hi:uhi,vlo,vhi},ok,taken,area,A,seed)){
    const [x,z]=world(q.u,q.v),ax=[tx,tz]
    if(q.kind==='hvac'){
      upright(kits,x,roof,z,ax,q.w+.1,q.d+.1,.18,PAINTS.hvacBase,{chamfer:.5})
      upright(kits,x,roof+.18,z,ax,q.w,q.d,q.h,PAINTS.hvac)
      for(let f=0;f<q.fans;f++){const [fx,fz]=world(q.u+(q.fans>1?(f-.5)*q.w*.48:0),q.v);upright(kits,fx,roof+.18+q.h,fz,ax,.78,.78,.06,PAINTS.fan,{far:farOf(.3)})}
      // A louvred intake on its side.
      const [lx,lz]=world(q.u,q.v+(q.d/2+.02))
      upright(kits,lx,roof+.18+q.h*.25,lz,ax,q.w*.6,.06,q.h*.5,PAINTS.hvacBase,{far:farOf(.2)})
    }else if(q.kind==='duct'){
      upright(kits,x,roof+q.lift,z,ax,q.w,q.d,q.h,PAINTS.duct)
      // Down into the roof at its far end, on two legs.
      const [ex,ez]=world(q.u+q.s*(q.w/2-.3),q.v)
      upright(kits,ex,roof,ez,ax,.6,q.d+.04,q.lift+q.h+.04,PAINTS.duct)
      for(const f of [-.25,.15]){const [lx,lz]=world(q.u+f*q.w,q.v);upright(kits,lx,roof,lz,ax,.08,q.d*.8,q.lift,PAINTS.hvacBase,{far:farOf(.08)})}
    }else if(q.kind==='tray'){
      upright(kits,x,roof+q.lift,z,ax,q.w,q.d,q.h,PAINTS.tray,{far:farOf(.36)})
      for(let u=q.u-q.w/2+.4;u<q.u+q.w/2;u+=3){const [lx,lz]=world(u,q.v);upright(kits,lx,roof,lz,ax,.06,.3,q.lift,PAINTS.tray,{far:farOf(.06)})}
    }else if(q.kind==='mast'){
      const pole=q.telecom?.2:.1
      upright(kits,x,roof,z,ax,.5,.5,.12,PAINTS.hvacBase,{far:farOf(.12)})
      upright(kits,x,roof+.12,z,ax,pole,pole,q.h,PAINTS.mast,{far:farOf(pole)})
      if(q.telecom)for(const k of [0,1,2]){
        const a=k*2.094+seed,dx=Math.cos(a),dz=Math.sin(a)
        upright(kits,x+dx*.28,roof+q.h-1.3,z+dz*.28,[-dz,dx],.32,.12,1.3,PAINTS.white,{far:farOf(.32)})
      }else for(const k of [0,1]){
        // A TV aerial's booms across the top.
        upright(kits,x,roof+q.h-.25-k*.55,z,[-tz,tx],1.1-k*.25,.06,.06,PAINTS.mast,{far:farOf(.06)})
      }
    }
  }
}

// The Old Town's few: a downpipe at a corner of a share of its street walls (oldtown.js draw()). a, b the wall's
// ends, n out of it, y its foot, rows [{low, high, row, bays}] its storeys over y.
export function oldTownPipe(kits,{a,b,n,y,rows,ground=()=>y}){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1])
  if(len<5||!rows.length||hash((a[0]+b[0])/2,(a[1]+b[1])/2,78)>=AMOUNTS.old.pipes)return
  const top=Math.max(...rows.map(r=>r.high))-.1,tx=(b[0]-a[0])/len,tz=(b[1]-a[1])/len
  const rects=keepClear(len,{storeys:rows.map(r=>({low:r.low,high:r.high,strip:r.row,bays:r.bays})),table:OLD_WINDOWS,plate:false})
  const spots=pipeSpots(len,rects,top),u=spots[hash(a[0],a[1],79)<.5?0:1]??spots[0]
  if(u===undefined)return
  const x=a[0]+tx*u,z=a[1]+tz*u
  downpipe(kits,{x,z,n,y:ground(x+n[0]*.25,z+n[1]*.25),top:y+top,colour:pipePaint('old',x,z),gutter:true})
}
