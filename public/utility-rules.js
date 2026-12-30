// B1279: the utilities of the town: on the walls downpipes from the eaves to the ground, the yellow gas pipe of an
// Estonian house with its valve and box, air conditioners beside the windows, satellite dishes on the panel blocks'
// balconies and the meter cabinet at a corner; on the flat roofs of offices, shops and works the big air handling
// units, their ducts, cable trays and masts, the TV masts of the blocks; on the street the grey and green distribution
// cabinets at the pavement's back edge and the small transformer houses (alajaam) in the yards. How much a house gets
// follows its type (housing-rules.js) or general style (facades.js architecture()): the Old Town and the wooden
// houses few, the panel blocks and the commercial ones more. Every part keeps clear of the windows, doors, stairwells,
// balconies, the house number and the piers where posters (B1480) and tags (B1240) go, and is placed from the house's
// own numbers, so every game sees the same. Pure: utilities.js draws the parts into the facade kits (facade-kits.js,
// one batch with the windows), street-utilities.js puts up the street's, the tests check these rules.
import {openings,paintedBalconies,STRIP_WINDOWS,KITS,RANGES,hash} from './facade-kits-rules.js'
import {piers} from './posters-rules.js'
export {hash}

// Sizes in metres. pipe: a downpipe's width, how far it stands off the wall, its middle from a corner (or a little
// further in) and where its foot turns out; gas: the pipe's width, the lowest and highest its run along the wall may
// go (over the house number and the posters), its box on the riser; meter: the cabinet at a corner; ac: an outdoor
// unit and its fan; dish: a dish's size and how far it looks up (radians, the satellites low in the south).
export const UTIL={
  pipe:{w:.12,out:.05,corner:.14,inner:.44,foot:.32},
  gas:{w:.08,out:.07,low:2.7,high:3.9,step:.1,riser:.5,box:{w:.42,h:.52,d:.2,y:.85},reach:.45},
  meter:{w:.5,h:.72,d:.2,y:.55,from:.45},
  ac:{w:.82,h:.56,d:.3,out:.1,fan:.4},
  dish:{size:.6,tilt:.35},
}
export const PAINTS={galvanised:'#8f969b',brown:'#6d4c3c',white:'#e3e1db',graphite:'#3d4145',gas:'#e3b51c',
  gasBox:'#bdb8a8',valve:'#b3362c',meter:'#c6c9c7',ac:'#e8e8e3',fan:'#4b5054',dish:'#e2e2de',lnb:'#5a5e62',
  hvac:'#c5cacd',hvacBase:'#5d6367',duct:'#b7bcc0',tray:'#9aa1a6',mast:'#8a9095',sign:'#f0c419',
  grey:'#a2a8ab',green:'#4f6b57',plinth:'#7b7d7c',louvre:'#5f6569',door:'#6c7975',roof:'#585c61',
  silicate:'#d8d3c8',brick:'#a65b48',concrete:'#c9c7c1'}

// How much of each a kind of house gets: pipes the share of its corners with a downpipe (every: one more each so many
// metres along a long wall), gas the share with a gas pipe, ac the share of the piers between upper windows with an
// outdoor unit, dish the share of balconies with a dish (those turned to the south), meter the share with a meter
// cabinet; roof: hvac units for each 400 m² of flat roof, ducts the share of units with a duct, trays cable trays,
// masts so many (a fraction a share of one more). substation: a mapped transformer house's door sign and louvres.
export const AMOUNTS={
  panel:{pipes:1,ac:.08,dish:.3,meter:1,roof:{masts:2}},
  block:{pipes:1,gas:1,ac:.06,dish:.25,meter:1,roof:{masts:1}},
  thirties:{pipes:1,gas:1,ac:.05,meter:1,roof:{masts:.5}},
  tallinn:{pipes:1,gas:1,meter:1},
  wood:{pipes:.6,gas:.4,meter:.4},
  newbuild:{ac:.12,meter:1,roof:{hvac:1,ducts:.6,trays:1,masts:.3}},
  farm:{pipes:.5},
  school:{pipes:1,every:24,meter:1,roof:{hvac:.4,ducts:.4,masts:.3}},
  bigshop:{meter:1,roof:{hvac:.4,ducts:.5}},
  office:{meter:1,roof:{hvac:2,ducts:.8,trays:1,masts:1}},
  works:{pipes:1,every:14,ac:.03,meter:1,roof:{hvac:.6,ducts:.5,trays:1}},
  shop:{pipes:1,gas:.3,ac:.18,meter:1,roof:{hvac:1,ducts:.6,masts:.3}},
  flats:{pipes:1,gas:.3,ac:.08,dish:.3,meter:1,roof:{masts:1.5}},
  house:{pipes:.85,gas:.6,ac:.04,meter:.8,roof:{masts:.3}},
  old:{pipes:.35,meter:.15},
  substation:{substation:true},
  none:{},
  country:{pipes:.7,dish:.12,meter:.35}, // B2262
}
const TYPED={panel9:'panel',khrushchovka:'block',functionalist:'thirties',tallinnamaja:'tallinn',woodhouse:'wood',newbuild:'newbuild',farmbuilding:'farm',teach:'school',bigshop:'bigshop',
  taluhoone:'country',laudmaja:'country',palkmaja:'none',krohveramu:'country',silikaatmaja:'country',alevimaja:'country',kortermaja:'block',krohvmaja:'country',paneelmaja:'panel',
  laudkuur:'none',kivikuur:'none',laut:'farm',kuun:'none',hall:'farm'} // B2262
// The kind of a house: look {type} (its housing type) or {style, shop} (facades.js architecture()), tag the OSM
// building kind of its address (a building=service or power one is a transformer house).
export function utilityKind({type,style,shop,tag}={}){
  if(type)return TYPED[type]||'house'
  if(tag==='service'||tag==='power')return 'substation'
  if(style===16)return 'none'
  if(style===4)return 'office'
  if(style===12)return 'works'
  if(shop)return 'shop'
  if(style===5||style===13)return 'flats'
  if(style===8||style===9)return 'wood'
  if(style===10||style===11)return 'old'
  return 'house'
}
export const amountsOf=look=>AMOUNTS[utilityKind(look)]

// The pipes' colours: galvanised on the blocks and works, brown or white on the wooden and old houses, graphite on
// new ones.
export function pipePaint(kind,x,z){
  if(kind==='newbuild'||kind==='office')return PAINTS.graphite
  if(kind==='wood'||kind==='tallinn'||kind==='old'||kind==='house')return [PAINTS.brown,PAINTS.white,PAINTS.galvanised][Math.floor(hash(x,z,41)*3)]
  return PAINTS.galvanised
}

// LOD: a part is gone where its smallest face is under about 1.5 px high on a 1080 px screen (the camera's 59° field):
// a thin part goes nearer than the facade kits' range (facade-kits-rules.js RANGES), so it never shimmers as a line
// under a pixel; size .2 m or more keeps the full range. The kit shader multiplies the distance by this.
export const PX=1.5,SCREEN=1080,FOV=59
export const goneAt=size=>size*SCREEN/(PX*2*Math.tan(FOV/2*Math.PI/180))
export const farOf=size=>Math.max(1,RANGES[0]/goneAt(size))

// --- the walls ------------------------------------------------------------------------------------------------
// Strips whose glass or shop windows fill the storey (office, shop, church, balcony, curtain wall): only the corners
// are clear.
export const OPAQUE=new Set([4,6,16,19,26,28])
// The places on a wall len metres long a utility keeps clear of, as [u0, u1, y0, y1, kind]: u along the wall from its
// start, y over the house's foot. storeys: [{low, high, strip, bays}]; table: the strips' windows (STRIP_WINDOWS or
// OLD_WINDOWS); doors: [{u, w, top}] the entrances, stairwells and towers on it (a run may stop at one and go on past
// it, kind 'door'); columns: [{u, w, low, high}] balcony columns; style: the wall's facades.js style, whose piers
// between the ground-floor windows take posters and tags (posters-rules.js piers); plate: room for the house's
// name sign in the middle of the wall (house-signs.js puts it where it fits, once the wall is drawn).
export function keepClear(len,{storeys=[],table=STRIP_WINDOWS,doors=[],columns=[],style=null,plate=true}={}){
  const out=[]
  for(const s of storeys){
    if(table===STRIP_WINDOWS&&OPAQUE.has(s.strip)){out.push([.4,len-.4,s.low,s.high,'glass']);continue}
    for(const o of openings(table,s.strip,len,s.bays,s.low,s.high)){
      const m=(KITS[o.kit]?.f??.08)+.04
      out.push([o.u-o.w/2-m,o.u+o.w/2+m,o.y-m-.08,o.y+o.h+m,'window'])
      if(o.head)out.push([o.head.u-o.head.w/2-.04,o.head.u+o.head.w/2+.04,o.head.y-.04,o.head.y+o.head.h+.08,'window'])
    }
    if(table===STRIP_WINDOWS&&s.low>.5)for(const p of paintedBalconies(s.strip,len,s.bays,s.low,s.high))out.push([p.u-p.w/2-.12,p.u+p.w/2+.12,p.y-.3,p.y+p.rail+.12,'balcony'])
  }
  for(const d of doors)out.push([d.u-d.w/2-.15,d.u+d.w/2+.15,-1,d.top,'door'])
  for(const c of columns)out.push([c.u-c.w-.3,c.u+c.w+.3,c.low,c.high,'balcony'])
  if(plate&&len>=2)out.push([len/2-1.25,len/2+1.25,1.55,2.62,'plate'])
  if(style!=null&&storeys.length)for(const p of piers(len,style))out.push([p.at-.55,p.at+.55,.3,2.6,'poster'])
  return out
}
// Whether a part over u0..u1 and y0..y1 keeps clear of them all (but those of kind pass).
export const fits=(rects,u0,u1,y0,y1,pass=null)=>!rects.some(r=>r[0]<u1&&r[1]>u0&&r[2]<y1&&r[3]>y0&&r[4]!==pass)

// Downpipes on a wall: at its two corners, or the first place in from a corner clear of the windows all the way up
// (within reach metres), and on a long works wall one more every so many metres, nudged off the windows; top: where
// they start under the eaves.
export function pipeSpots(len,rects,top,every=0,reach=3.6){
  const {w,corner}=UTIL.pipe,half=w/2+.02,ok=u=>u>half&&u<len-half&&fits(rects,u-half,u+half,0,top)
  const out=[]
  for(const s of [1,-1]){
    let u
    for(let d=corner;d<=Math.min(reach,len/2-.5);d+=.05)if(ok(s>0?d:len-d)){u=s>0?d:len-d;break}
    if(u!==undefined&&!out.some(v=>Math.abs(v-u)<1))out.push(Math.round(u*100)/100)
  }
  if(every>0&&len>=every*1.5){
    const n=Math.floor(len/every)
    for(let k=1;k<n;k++){
      const want=k*len/n,u=[0,.3,-.3,.6,-.6,1,-1].map(d=>want+d).find(ok)
      if(u!==undefined&&!out.some(v=>Math.abs(v-u)<2))out.push(u)
    }
  }
  return out.sort((a,b)=>a-b)
}

// The first place in from a wall's end (s 1 its start, -1 its end) between from and reach metres where ok(u) holds.
export function scan(len,s,ok,from=.45,reach=4,step=.05){
  for(let d=from;d<=Math.min(reach,len-from)+1e-9;d+=step){const u=Math.round((s>0?d:len-d)*100)/100;if(ok(u))return u}
  return null
}
// The gas pipe of a wall: up from the ground near one end (its riser, with the box on it, on the first stretch of wall
// clear of the windows), then level along the wall at the lowest height between low and high that crosses no window,
// the house number or a poster's pier, to the doors on it: past each it goes on (it stands into the stairwell and out
// of it), with a valve before each, and ends at the last; a wall with no doors gets a run to near its middle, where it
// turns into the house. prefer: 1 to try the far end first. Returns {riser, y, segments: [[u0, u1]], valves: [u],
// end, dir} or null where nothing fits.
export function gasRoute(len,rects,doors=[],prefer=0){
  const G=UTIL.gas,half=G.w/2+.02,b=G.box
  if(len<4)return null
  const hard=rects.filter(r=>r[4]!=='door'),gates=rects.filter(r=>r[4]==='door')
  for(const dir of prefer?[-1,1]:[1,-1]){
    const riser=scan(len,dir,u=>fits(hard,u-half,u+half,0,G.low+half)&&fits(rects,u-b.w/2,u+b.w/2,b.y,b.y+b.h),G.riser,Math.min(4,len/3))
    if(riser==null)continue
    const ahead=doors.filter(d=>(d.u-riser)*dir>d.w/2+1).sort((p,q)=>(p.u-q.u)*dir)
    const goal=ahead.length?ahead.at(-1).u-dir*(ahead.at(-1).w/2+.2):(dir>0?Math.max(riser+2.5,len*.42):Math.min(riser-2.5,len*.58))
    if(goal<half||goal>len-half||(goal-riser)*dir<1.5)continue
    const u0=Math.min(riser,goal),u1=Math.max(riser,goal)
    for(let y=G.low;y<=G.high+1e-9;y+=G.step){
      if(!fits(hard,riser-half,riser+half,0,y+half)||!fits(hard,u0,u1,y-half,y+half))continue
      // The level run, cut where it goes into a stairwell or tower.
      let segments=[[u0,u1]]
      for(const g of gates)if(g[2]<y+half&&g[3]>y-half)segments=segments.flatMap(([a,c])=>g[1]<=a||g[0]>=c?[[a,c]]:[[a,g[0]],[g[1],c]].filter(([p,q])=>q-p>.25))
      const valves=ahead.map(d=>d.u-dir*(d.w/2+.15+G.reach)).filter(u=>u>u0&&u<u1)
      return {riser,y:Math.round(y*100)/100,segments,valves,end:goal,dir}
    }
  }
  return null
}

// The meter cabinet: on a wall, the first place in from one of its ends where it fits (the end away from the gas
// riser first, and never on it).
export function meterSpot(len,rects,avoid=null){
  const M=UTIL.meter,ok=u=>fits(rects,u-M.w/2-.08,u+M.w/2+.08,M.y-.05,M.y+M.h+.05)&&(avoid==null||Math.abs(u-avoid)>.9)
  for(const s of avoid!=null&&avoid>len/2?[1,-1]:[-1,1]){const u=scan(len,s,ok,M.from,Math.min(4,len/2));if(u!=null)return u}
  return null
}

// Air conditioners: on the piers between two windows of the floors over the ground floor (none at street level, where
// the posters, tags and shop fronts are), at the windows' middle height: [{u, y, j}] that fit; share picks by hash.
export function acSpots(len,rects,storeys,share,seed=0){
  const A=UTIL.ac,out=[],room=A.w/2+.08
  if(!(share>0))return out
  storeys.forEach((s,j)=>{
    if(j<1||s.high-s.low<2.4)return
    const y=s.low+(s.high-s.low)*.42,y0=y-A.h/2-.06,y1=y+A.h/2+.06
    // The clear stretches of that height between the windows (and the wall's ends); one in the middle of each.
    const cuts=rects.filter(r=>r[2]<y1&&r[3]>y0).map(r=>[r[0],r[1]]).sort((p,q)=>p[0]-q[0])
    let from=.6
    for(const [a,b] of [...cuts,[len-.6,Infinity]]){
      if(a-from>=2*room){const u=(from+a)/2;if(hash(Math.round(u*10)+seed,y,7)<share&&fits(rects,u-room,u+room,y0,y1))out.push({u,y,j})}
      from=Math.max(from,b)
    }
  })
  return out
}

// The balcony columns of a housing type's long wall, as facades.js extras() draws them: [{u, w (half), k}].
export function balconyColumns(len,b){
  const bays=Math.max(1,Math.round(len/3.3)),step=len/bays,out=[]
  for(let k=1;k<bays-1;k++){
    if((k-1)%b.every)continue
    out.push({u:(k+.5)*step,w:Math.min(b.width,step*b.every-.4)/2,k})
  }
  return out
}
// Whether a wall facing n=[nx, nz] sees the satellites (low in the south, +z): every wall but those turned north (a
// dish on an east or west wall hangs at its balcony's side and still looks south).
export const southern=n=>n[1]>-.3
// The dish's frame: its face looking south and tilt up (x east, z south), two axes in its face.
export function dishAxes(tilt=UTIL.dish.tilt){
  const c=Math.cos(tilt),s=Math.sin(tilt)
  return {Z:[0,s,c],X:[1,0,0],Y:[0,c,-s]}
}

// --- the roofs ------------------------------------------------------------------------------------------------
// What stands on a flat roof, in its own frame: u along its longest wall and v across, from its middle. box: lo, hi
// (u) and vlo, vhi (v) of the plan; ok(u, v, hu, hv) whether a footprint of half sizes hu, hv stands on the roof a
// step in from its edge; taken: [[u0, u1, v0, v1]] places in use already (vents, lift rooms); area m²; amount the
// kind's roof amounts; seed: the house's number. Returns [{kind, u, v, w (along u), d (along v), h, …}].
export function roofLayout({lo,hi,vlo,vhi},ok,taken=[],area,amount={},seed=0){
  const out=[],used=taken.map(r=>[...r])
  const free=(u0,u1,v0,v1)=>!used.some(r=>r[0]<u1&&r[1]>u0&&r[2]<v1&&r[3]>v0)
  const take=(u,v,hu,hv,gap=.6)=>{if(!ok(u,v,hu,hv)||!free(u-hu-gap,u+hu+gap,v-hv-gap,v+hv+gap))return false;used.push([u-hu,u+hu,v-hv,v+hv]);return true}
  const spots=[]
  for(let u=lo+2;u<=hi-2;u+=2.5)for(let v=vlo+2;v<=vhi-2;v+=2.2)spots.push([u,v])
  spots.sort((p,q)=>hash(p[0]+seed,p[1],51)-hash(q[0]+seed,q[1],51))
  const n=amount.hvac&&area>=250?Math.max(1,Math.min(6,Math.round(area/400*amount.hvac))):0
  for(const [u,v] of spots){
    if(out.filter(q=>q.kind==='hvac').length>=n)break
    const big=hash(u+seed,v,52),w=2.2+big*1.2,d=1.4+big*.5,h=1.3+hash(u,v+seed,53)*.6
    if(!take(u,v,w/2+.15,d/2+.15))continue
    out.push({kind:'hvac',u,v,w,d,h,fans:w>2.8?2:1})
    // Its duct: out of one end along the roof, then down into it.
    if(amount.ducts&&hash(u,v,54+seed)<amount.ducts){
      const s=hash(v,u,55)<.5?1:-1,len=3+hash(u,v,56)*3.5,m=u+s*(w/2+len/2+.05)
      if(take(m,v,len/2,.35,.2))out.push({kind:'duct',u:m,v,w:len,d:.55,h:.45,lift:.35,s})
    }
  }
  // A cable tray across the roof (long ones along u), on its legs.
  if(amount.trays){
    for(const v of [vlo+2.1,vhi-2.1,(vlo+vhi)/2]){
      const len=Math.min(hi-lo-4.5,14+hash(v,seed,57)*10),u=lo+2.2+len/2
      if(len>=4&&take(u,v,len/2,.25,.3)){out.push({kind:'tray',u,v,w:len,d:.36,h:.08,lift:.38});break}
    }
  }
  // Masts: TV masts on the blocks, a telecom mast with its panels on an office; a fraction is a share of one more.
  const masts=Math.floor(amount.masts||0)+(hash(seed,lo,58)<(amount.masts||0)%1?1:0),tall=!!amount.hvac
  for(const [u,v] of spots){
    if(out.filter(q=>q.kind==='mast').length>=masts)break
    if(take(u,v,.5,.5,.8))out.push({kind:'mast',u,v,h:tall?4.5+hash(u,v,59)*2:2.6+hash(u,v,59)*1.6,telecom:tall})
  }
  return out
}

// --- the street -----------------------------------------------------------------------------------------------
// Distribution cabinets: step metres apart along a street's pavement at most (each side its own), a share of those
// spots by place; inset: the cabinet's back from the pavement's outer edge; least: the narrowest pavement that takes
// one and leaves room to walk; apart: between two; most: a tile's. Grey power cabinets mostly, the green telecom ones
// a share.
export const CABINET={step:38,share:.42,inset:.12,least:2.2,apart:30,most:16,green:.3,
  grey:{w:1.05,d:.38,h:1.25},greenBox:{w:.72,d:.34,h:1.12},plinth:.08}
// The spots along a line (points [[x,z]]) every step metres from offset: [{x, z, tx, tz, at}], heading (tx, tz), at
// metres from the line's start.
export function alongLine(line,step,offset=0){
  const out=[]
  let d=offset,run=0
  for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1],[bx,bz]=line[i],len=Math.hypot(bx-ax,bz-az)
    if(len<1e-6)continue
    const tx=(bx-ax)/len,tz=(bz-az)/len
    for(;d<=len;d+=step)out.push({x:ax+tx*d,z:az+tz*d,tx,tz,at:run+d})
    d-=len;run+=len
  }
  return out
}
// A cabinet at spot p beside a way width wide, on its side s (+1 its left as street-bins-rules.js frameOf), on a
// pavement W wide: its middle, the way it faces (to the street, a) and its look.
export function cabinetAt(p,width,W,s){
  const green=hash(p.x,p.z,61)<CABINET.green,size=green?CABINET.greenBox:CABINET.grey
  const nx=p.tz*s,nz=-p.tx*s,o=width/2+W-CABINET.inset-size.d/2
  return {x:p.x+nx*o,z:p.z+nz*o,nx:-nx,nz:-nz,a:Math.atan2(-nx,-nz),green,...size}
}
// Whether a pavement W wide takes a cabinet and still leaves room to walk past it.
export const roomFor=(W,d=CABINET.grey.d)=>W>=CABINET.least&&W-d-CABINET.inset>=1.5

// Transformer houses: a small brick box with a steel door, its sign and louvres. In a yard behind a block of flats
// (yard: how far behind its back wall), clear of paths (path), the houses (house), anything standing (clear) and
// mapped ones (apart from those and each other); most a tile.
export const SUBSTATION={w:4.4,d:3.2,h:2.9,yard:[11,15],along:[0,-7,7],path:5,house:5,clear:3,apart:180,most:2,share:.6}
// Candidate spots for one block: behind its back wall (n its outward normal, the wall's middle m, len long): [{x, z,
// nx, nz}] facing the block.
export function yardSpots(m,n,len){
  const out=[]
  for(const back of SUBSTATION.yard)for(const a of SUBSTATION.along){
    if(Math.abs(a)>len/2-2)continue
    out.push({x:m[0]+n[0]*back+n[1]*a,z:m[1]+n[1]*back-n[0]*a,nx:-n[0],nz:-n[1]})
  }
  return out
}
// The kinds of house a transformer house serves in its yard.
export const SERVED=new Set(['panel9','khrushchovka'])
