// B1617: advertising is not only the boards on two legs (ads.js boards): a tile also gets lit city-light boxes on its
// pavements and by its bus stops, a lit advert in the side panel of the shelters without an election poster,
// round advertising columns (kuulutusetulp) in the centre, one big LED screen at a busy junction of main roads,
// big adverts painted on the blank ends of long blocks (gable-rules.js) and small blade signs over shop fronts.
// Where they stand and what they show follows from the tile's data and hashes of the spots, so every client sees
// the same. All keep off carriageways (2 m past the kerb, where the traffic signs stand), crossings, junction
// corners, lamp posts and the other things of the street, doors and windows. Pure rules for ads.js and the tests.
import {pick,cycleOf,hash} from './ads-rules.js'
import {piers,shelterSpots,posterIn} from './posters-rules.js'
import {toWorld} from './props-rules.js'
import {late,finish} from './build-steps.js'
import {crownsOf,hidden} from './ad-view-rules.js'
import {anyAt} from './shapes.js'
import {waysBy} from './squares-rules.js'
import {inTheWay,onTrack} from './track-way.js' // B2139
import {streetAt,gravel,byGravel,advertsAt} from './place-rules.js' // B2264

// Sizes in metres. w, h: the picture; y: its bottom above the ground (a gable's over the house's foot); glow: how
// much it shines by day and at night (ads.js); most: how many a tile; apart: metres from the next one of its kind.
export const kinds={
  // A double-sided backlit box on one foot, its faces along the street (it takes little of the pavement).
  light:{w:1.19,h:1.75,y:.5,frame:.1,depth:.22,gap:2.3,most:4,apart:45,glow:[.3,1.05]},
  // The shelter's side panel (posters-rules.js formats.shelter), backlit.
  shelter:{glow:[.25,1.05]},
  // A drum of radius r, four upright posters round it in a band from y up, a dark cap on top.
  column:{r:.62,h:1.5,y:1,body:2.75,gap:2.8,most:2,apart:70,glow:[.05,.45]},
  // Two-sided, high on one mast, back from the corner of the junction.
  // score: two big roads meeting (2 each) among shops (up to 3), share: of the tiles that have such a junction.
  screen:{w:7.2,h:3,y:4.6,mast:.3,back:5.5,most:1,score:5,share:.6,glow:[.9,1.25]},
  // Painted on a blank end: from base over the foot to top under the eaves.
  gable:{base:3.8,top:.9,most:2,apart:45,glow:[0,.22]},
  // A blade sign on a bracket over the shop, across the wall between two windows of the first floor.
  blade:{w:.66,h:.97,out:.2,storey:3.35,lift:.9,most:3,apart:18,share:.5,glow:[0,.35]}
}
// Upright pictures are tall: h = w × TALL (the atlas cells, ads-art.js); wide ones h = w / WIDE.
export const TALL=1.47,WIDE=2.4
// The places the columns stand in: the Old Town and round it (Kesklinn is wide: only its middle), Kalamaja,
// Kadriorg and Tartu.
const centre=['vanalinn','kalamaja','kadriorg','tartu']
export const central=(tags,x,z)=>tags.some(q=>centre.includes(q))||tags.includes('kesklinn')&&Math.hypot(x-640,z+90)<1600
// A screen needs two big roads meeting (jams-rules.js classes) or a big one among shops.
const big=new Set(['main','arterial'])
const kerb=w=>w/2+(w>=6?2:0)

// Points along the tile's streets every `step` metres, not at a bend or a crossing: {x, z, dx, dz, width}.
function* along(t,step){
  for(const way of t.ways){
    if(way.width<5||way.bridge||way.passage)continue
    const {line,width}=way
    let next=step/2
    for(let k=1,run=0;k<line.length;k++){
      const [x0,z0]=line[k-1],[x1,z1]=line[k],len=Math.hypot(x1-x0,z1-z0)
      if(len<.1)continue
      const dx=(x1-x0)/len,dz=(z1-z0)/len
      for(;next<run+len;next+=step){const d=next-run;if(Math.min(d,len-d)>=2&&advertsAt(way,next)===1)yield {x:x0+dx*d,z:z0+dz*d,dx,dz,width,way}}
      run+=len
    }
  }
}

// The sites of a tile: [{kind, x, z, a, w, h, y, id, tall, …}]. h: the tile (x, z, ways, reach, stops, platforms,
// solids, things, posts, rails, signals, crossWalks, ads: the boards); clearVerge(t,x,z) (clearings.js),
// distance(line,x,z,r) (shapes.js), inside(b,x,z,r) (city.js), tagsAt(x,z): the place's tags (ads-rules.js tagsOf);
// share: of the shelters, those with an election poster (posters-rules.js shelterShare).
// B1734: siteSteps() is the same with pauses, for the tile build (ads.js).
export const sites=(t,o)=>finish(siteSteps(t,o))
export function* siteSteps(t,{clearVerge,distance,inside,tagsAt,share=1}){
  const out=[],streets=[...t.ways,...t.reach||[]],boards=t.ads||[],trees=crownsOf(t)
  const own=(x,z)=>Math.max(Math.abs(x-t.x),Math.abs(z-t.z))<148
  // 2 m past the kerb of every carriageway, of this tile and the next.
  const offRoad=(x,z,m=2)=>!waysBy(streets,x,z).some(w=>w.width>=4&&distance(w.line,x,z,kerb(w.width)+m)<kerb(w.width)+m)
  // Out of the way of everything of the street that stands on the pavement or marks a crossing.
  const clear=(x,z)=>own(x,z)&&clearVerge(t,x,z)&&offRoad(x,z)&&!byGravel(t.ways,x,z,distance)&&
    !(t.things||[]).some(q=>Math.hypot(q.x-x,q.z-z)<3)&&!(t.posts||[]).some(([u,v])=>Math.hypot(u-x,v-z)<2.5)&&
    !inTheWay(t,x,z,.5)&&!(t.crossWalks||[]).some(w=>Math.hypot(w.x-x,w.z-z)<w.hw+6)&&
    !(t.signals||[]).some(s=>Math.hypot(s.x-x,s.z-z)<(s.box||6)+6||s.arms.some(a=>a.pole&&Math.hypot(a.pole.x-x,a.pole.z-z)<4))&&
    !boards.some(b=>Math.hypot(b.x-x,b.z-z)<(b.big?10:6))
  // What the sites near by show, so a new one shows something else.
  const near=(x,z,r=80)=>[...out,...boards].filter(s=>Math.hypot(s.x-x,s.z-z)<r).flatMap(s=>s.cycle||[s.id])
  const spaced=(x,z,kind,apart)=>!out.some(s=>Math.hypot(s.x-x,s.z-z)<(s.kind===kind?apart:12))
  const add=(s,tags)=>{
    const upright=s.tall,q=pick(s.x,s.z,tags,s.kind,upright,near(s.x,s.z))
    if(!q)return false
    out.push({...s,id:q.id,brand:q.brand,tallId:q.tallId});return true
  }
  const city=tags=>tags[0]!=='country'

  // City-light boxes: first by the bus stops, then where the hash of the spot says, on either side of the street.
  const L=kinds.light,stops=t.stops||[]
  const lights=[]
  if(late())yield
  for(const p of along(t,10)){
    if(late())yield
    const toStop=Math.min(Infinity,...stops.map(([u,v])=>Math.hypot(u-p.x,v-p.z)))
    const order=(toStop<30?0:1)+hash(Math.round(p.x*2),Math.round(p.z*2)+3)
    lights.push({...p,order})
  }
  lights.sort((a,b)=>a.order-b.order)
  if(late())yield
  for(const p of lights){
    if(out.filter(s=>s.kind==='light').length>=L.most)break
    if(p.order>=1&&hash(Math.round(p.x),Math.round(p.z)+11)>.3)continue
    if(late())yield
    const first=hash(Math.round(p.x)+5,Math.round(p.z))<.5?1:-1
    for(const side of [first,-first]){
      if(late())yield
      const off=kerb(p.width)+L.gap,x=p.x+p.dz*side*off,z=p.z-p.dx*side*off,a=Math.atan2(-p.dz,p.dx)
      const tags=tagsAt(x,z)
      if(!city(tags)||!spaced(x,z,'light',L.apart)||stops.some(([u,v])=>Math.hypot(u-x,v-z)<6))continue
      const ends=[-L.w/2-L.frame,0,L.w/2+L.frame].flatMap(u=>[-L.depth,L.depth].map(v=>toWorld(x,z,a,u,v)))
      if(!ends.every(e=>clear(e.x,e.z))||hidden(trees,{x,z,a,w:L.w,top:L.y+L.h}))continue
      if(add({kind:'light',x,z,a,w:L.w,h:L.h,y:L.y,tall:true},tags))break
    }
  }

  // Shelter panels without an election poster.
  for(const s of shelterSpots(t,1)){
    if(posterIn(s.stop,share))continue
    if(late())yield
    const tags=tagsAt(s.x,s.z)
    if(city(tags))add({kind:'shelter',x:s.x,z:s.z,a:s.a,stop:s.stop,thing:s.thing,tall:true},tags)
  }

  // Advertising columns in the centres.
  const C=kinds.column
  for(const p of along(t,14)){
    if(out.filter(s=>s.kind==='column').length>=C.most)break
    if(hash(Math.round(p.x)+21,Math.round(p.z)-4)>.35)continue
    if(late())yield
    const side=hash(Math.round(p.x)-2,Math.round(p.z)+9)<.5?1:-1,off=kerb(p.width)+C.gap,x=p.x+p.dz*side*off,z=p.z-p.dx*side*off
    const tags=tagsAt(x,z)
    if(!central(tags,x,z)||!spaced(x,z,'column',C.apart))continue
    const round=[...Array(8)].map((_,k)=>({x:x+Math.cos(k*Math.PI/4)*(C.r+.15),z:z+Math.sin(k*Math.PI/4)*(C.r+.15)}))
    if(!clear(x,z)||!round.every(e=>clear(e.x,e.z)))continue
    // Four posters round it, each its own advert.
    const ids=[]
    for(let k=0;k<4;k++){const q=pick(x+k,z-k,tags,'column',true,[...near(x,z),...ids]);if(q)ids.push(q.id)}
    if(ids.length<4)continue
    out.push({kind:'column',x,z,a:Math.atan2(-p.dz,p.dx),r:C.r,w:C.r*Math.PI/2,h:C.h,y:C.y,tall:true,id:ids[0],ids})
  }

  // One big screen a tile, at the busiest signalled junction: two big roads, or a big one among shops.
  if(late())yield
  const S=kinds.screen,shops=t.solids.filter(b=>b.face?.shop)
  const junctions=(t.signals||[]).filter(s=>!s.mid&&s.roads?.length>=3).map(s=>{
    const many=shops.filter(b=>Math.hypot((b.minX+b.maxX)/2-s.x,(b.minZ+b.maxZ)/2-s.z)<120).length
    return {s,score:(big.has(s.lead)?2:0)+(big.has(s.cross)?2:0)+Math.min(3,many/3)+hash(Math.round(s.x),Math.round(s.z))*.1}
  }).filter(j=>j.score>=S.score).sort((a,b)=>b.score-a.score)
  for(const {s} of junctions){
    if(out.some(q=>q.kind==='screen')||hash(t.x/300+77,t.z/300-41)>S.share)break
    if(late())yield
    const tags=tagsAt(s.x,s.z)
    if(!city(tags)||tags.includes('vanalinn'))continue
    // The corners between the roads out of it, by angle; the screen stands on the bisector, back from both kerbs.
    const roads=[...s.roads].sort((a,b)=>Math.atan2(a.dz,a.dx)-Math.atan2(b.dz,b.dx))
    const corners=roads.map((r,k)=>{
      const q=roads[(k+1)%roads.length],a0=Math.atan2(r.dz,r.dx),a1=Math.atan2(q.dz,q.dx),span=((a1-a0)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)
      const mid=a0+span/2,need=Math.max(kerb(r.width),kerb(q.width))+S.back,d=need/Math.max(.35,Math.sin(span/2))
      return {x:s.x+Math.cos(mid)*d,z:s.z+Math.sin(mid)*d,span}
    }).filter(c=>c.span>.9&&c.span<2.6).sort((a,b)=>hash(Math.round(a.x),Math.round(a.z))-hash(Math.round(b.x),Math.round(b.z)))
    for(const c of corners){
      const nx=s.x-c.x,nz=s.z-c.z,n=Math.hypot(nx,nz),a=Math.atan2(nx/n,nz/n)
      const face=[-1,-.5,0,.5,1].map(u=>toWorld(c.x,c.z,a,u*S.w/2,0))
      // The mast on the pavement, the picture over it clear of carriageways and houses.
      if(!own(c.x,c.z)||!clearVerge(t,c.x,c.z)||!offRoad(c.x,c.z,3)||(t.things||[]).some(q=>Math.hypot(q.x-c.x,q.z-c.z)<3))continue
      if(!face.every(e=>own(e.x,e.z)&&offRoad(e.x,e.z,1)&&!onTrack(t,e.x,e.z,.5)&&!anyAt(t.solids,e.x,e.z,.8)))continue
      if(hidden(trees,{x:c.x,z:c.z,a,w:S.w,top:S.y+S.h},[[s.x,s.z]]))continue
      const ids=cycleOf(c.x,c.z,tags)
      out.push({kind:'screen',x:c.x,z:c.z,a,w:S.w,h:S.h,y:S.y,cycle:ids,phase:Math.floor(hash(Math.round(c.x)+1,Math.round(c.z))*4),id:ids[0]})
      break
    }
  }

  // Big adverts on blank ends that face a street a little way off.
  const G=kinds.gable,ways=t.ways.filter(w=>w.width>=4&&!w.bridge&&!w.passage&&!gravel(w))
  const ends=[]
  for(const b of t.solids)for(const e of b.face?.blank||[]){
    if(late())yield
    const [x0,z0]=e.a,[x1,z1]=e.b,width=Math.hypot(x1-x0,z1-z0),dx=(x1-x0)/width,dz=(z1-z0)/width,mx=(x0+x1)/2,mz=(z0+z1)/2
    let nx=dz,nz=-dx
    if(inside(b,mx+nx*.6,mz+nz*.6,0)){nx=-nx;nz=-nz}
    if(inside(b,mx+nx*.6,mz+nz*.6,0)||!own(mx,mz))continue
    // Seen: no house right in front, a street 3 to 45 m out that the wall turns to.
    if(t.solids.some(o=>inside(o,mx+nx*3,mz+nz*3,.3)||inside(o,mx+nx*8,mz+nz*8,0)))continue
    let best=Infinity,road=null
    for(const w of ways){const d=distance(w.line,mx+nx,mz+nz)-w.width/2;if(d<best){best=d;road=w}}
    if(!road||best<2||best>45||distance(road.line,mx+nx*8,mz+nz*8)-road.width/2>best-4)continue
    ends.push({b,e,width,mx,mz,nx,nz,dx,dz})
  }
  ends.sort((p,q)=>hash(Math.round(p.mx),Math.round(p.mz)+31)-hash(Math.round(q.mx),Math.round(q.mz)+31))
  for(const g of ends){
    if(late())yield
    if(out.filter(s=>s.kind==='gable').length>=G.most)break
    const tags=tagsAt(g.mx,g.mz)
    if(!city(tags)||tags.includes('vanalinn')||!spaced(g.mx,g.mz,'gable',G.apart)||hash(Math.round(g.mx)+3,Math.round(g.mz)-3)>.75)continue
    const room=g.e.high-G.top-(g.e.low+G.base)
    let w=Math.min(g.width*.78,room/TALL),tall=true,h=w*TALL
    if(w<3.5){tall=false;w=Math.min(g.width*.85,room*WIDE,14);h=w/WIDE}
    if(w<4||[-.5,0,.5].some(k=>onTrack(t,g.mx+g.dx*w*k,g.mz+g.dz*w*k,.3)))continue
    const top=g.e.high-G.top,a=Math.atan2(g.nx,g.nz)
    add({kind:'gable',x:g.mx+g.nx*.06,z:g.mz+g.nz*.06,a,w,h,y:top-h,ground:g.e.low,tall,wall:g.width,nx:g.nx,nz:g.nz},tags)
  }

  // Blade signs over shop fronts: on a pier of the first floor (posters-rules.js piers), off house plates.
  const B=kinds.blade,plates=t.plates||[]
  const fronts=[]
  for(const b of t.solids){
    if(late())yield
    const look=b.face
    if(!look?.shop||!b.line||b.h-look.y<B.storey+B.lift+B.h)continue
    const line=b.line,n=line.length-(line[0][0]===line.at(-1)[0]&&line[0][1]===line.at(-1)[1]?1:0)
    for(let i=0;i<n;i++){
      if(late())yield
      const [x0,z0]=line[i],[x1,z1]=line[(i+1)%n],width=Math.hypot(x1-x0,z1-z0)
      if(width<7)continue
      const dx=(x1-x0)/width,dz=(z1-z0)/width,list=piers(width,look.style)
      if(!list.length)continue
      const {at}=list[Math.floor(hash(Math.round(x0),Math.round(z0))*list.length)],px=x0+dx*at,pz=z0+dz*at
      let nx=dz,nz=-dx
      if(inside(b,px+nx*.6,pz+nz*.6,0)){nx=-nx;nz=-nz}
      if(inside(b,px+nx*.6,pz+nz*.6,0)||!own(px,pz))continue
      if(t.solids.some(o=>o!==b&&inside(o,px+nx*(B.out+B.w),pz+nz*(B.out+B.w),.2)))continue
      let best=Infinity
      for(const w of ways)best=Math.min(best,distance(w.line,px+nx,pz+nz)-w.width/2)
      if(best<1.5||best>14||plates.some(p=>Math.hypot(p.x-px,p.z-pz)<2.5))continue
      fronts.push({px,pz,nx,nz,y:look.y})
    }
  }
  fronts.sort((p,q)=>hash(Math.round(p.px)-8,Math.round(p.pz))-hash(Math.round(q.px)-8,Math.round(q.pz)))
  for(const f of fronts){
    if(late())yield
    if(out.filter(s=>s.kind==='blade').length>=B.most)break
    const x=f.px+f.nx*(B.out+B.w/2),z=f.pz+f.nz*(B.out+B.w/2),tags=tagsAt(x,z)
    if(!city(tags)||onTrack(t,x,z,.5)||!spaced(x,z,'blade',B.apart)||hash(Math.round(x)+13,Math.round(z)+5)>B.share)continue
    add({kind:'blade',x,z,a:Math.atan2(-f.nz,f.nx),w:B.w,h:B.h,y:B.storey+B.lift,ground:f.y,tall:true,wx:f.px,wz:f.pz},tags)
  }
  return out
}
