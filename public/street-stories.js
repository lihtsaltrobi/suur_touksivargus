// B1283: the stories of the yards and the street (story-props-rules.js has the rules, story-props.js the shapes): in
// the yards behind the blocks of flats and the wooden houses' gardens a washing line, a sandpit with toys, the bins with
// an old sofa or cupboard and a bag of bottles, a snowman in winter and raked leaves in autumn; on the pavements bike
// racks by the shops, schools and along the town's wide pavements, with locked bikes, stripped ones and cut locks, a
// shopping cart left a little way from a shop, a glove or hat put on a bollard, a bag of bottles by a bin, and in
// autumn a pile of leaves under a tree. Put up after the street's utilities (street-utilities.js), clear of all that
// stands there, the doors, the bus stops, the crossings and the paths; drawn into the tile's facade kits, so they cost
// instances, not draw calls. The bins, sofa, cupboard, rack, cart and the washing line's poles are solid
// (props-rules.js) and get a contact pad (contact-pads.js reads t.utilityPads).
import {now} from './season.js'
import {labelsAt} from './areas.js'
import {tagsOf} from './ads-rules.js'
import {kerbs} from './streets.js'
import {edges} from './road-joins.js'
import {waterbed} from './sea.js'
import {inTheWay} from './track-way.js' // B2139
import {slab as propSlab,post as propPost} from './props-rules.js'
import {seedOf} from './material-variety-rules.js'
import {frameOf,spaced,alongOf,BOLLARD} from './street-bins-rules.js'
import {busyOf} from './street-utilities.js'
import {late} from './build-steps.js'
import {nearestEdge} from './shapes.js'
import {waysBy} from './squares-rules.js'
import {sidesOf,fronts} from './facade-details.js'
import {MOST} from './facade-kits-rules.js'
import {STORY,PAINTS,STREET,BLOCKS,GARDENS,leanOf,yardPlan,rackPlan,rackAt,rackRoom,keepsClear,lostThing,pickOf,hash} from './story-props-rules.js'
import {frame,at,moved,yaw,rack,cart,sofa,cupboard,wasteBin,bottleBag,washingLine,sandpit,snowman,leafPile,lost} from './story-props.js'

const inRing=(ring,x,z)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const p=ring[i],q=ring[j],b=p[1],v=q[1];if(b>z!==v>z&&x<(q[0]-p[0])*(z-b)/(v-b)+p[0])c=!c}return c}
export function* streetStories(t,inside,distance,season=now.season){
  const kits=t.kits,count={yards:0,racks:0,carts:0,gloves:0,bags:0,piles:0},list=[]
  if(!kits||kits.count>=MOST*.95)return count
  const own=(x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
  const busy=busyOf(t,inside),shared=kerbs(t),squares=new Map()
  const tags=(x,z)=>{const k=Math.floor(x/30)+','+Math.floor(z/30);if(!squares.has(k))squares.set(k,tagsOf(labelsAt(t.areas||[],x,z)));return squares.get(k)}
  const keep={doors:[...(kits.entrances||[]),...(t.places||[]).filter(p=>Number.isFinite(p.x))],
    stops:[...(t.platforms||[]),...(t.things||[]).filter(q=>q.kind==='stop'||q.kind==='shelter')],crossings:shared.zebras||[]}
  const mine=[],taken=(x,z,r)=>mine.some(m=>Math.hypot(m.x-x,m.z-z)<m.r+r)
  const level=(x,z,r)=>{const ys=[[r,0],[-r,0],[0,r],[0,-r]].map(([u,v])=>t.height(x+u,z+v));return Math.max(...ys)-Math.min(...ys)<.45}
  // Off the streets by a step and a half, the yards' drives by less, their footpaths by half a metre.
  const ways=t.ways||[],offWays=(x,z,r,m=1.5)=>!waysBy(ways,x,z).some(w=>{const k=w.width<4?.5:w.width<6?.8:m;return distance(w.line,x,z,w.width/2+r+k)<w.width/2+r+k})&&!inTheWay(t,x,z,Math.min(2+r,6))
  const free=(x,z,r)=>own(x,z)&&!busy(x,z,r)&&!taken(x,z,r)&&keepsClear(x,z,r,keep)&&!waterbed(t,x,z)
  const solid=(x,z,w,d,h,a,y)=>{t.props.push(propSlab(x,z,w,d,y+h,a));(t.utilityPads??=[]).push({x,z,w,d,a,kind:'story'})}
  const full=()=>kits.count>=MOST*.97
  // --- the yards behind the blocks of flats and the wooden houses' gardens
  const streets=ways.filter(w=>w.width>=6),near=(x,z)=>nearestEdge(streets,x,z,60)
  for(const b of t.solids){
    if(late())yield
    if(full()||count.yards>=STREET.most.yards)break
    if(!b.line||!(BLOCKS.has(b.kind)||GARDENS.has(b.kind)))continue
    const plain=b.line.slice(0,String(b.line[0])===String(b.line.at(-1))?-1:undefined)
    if(plain.length<3)continue
    const area=plain.reduce((s,p,k)=>s+plain[(k+plain.length-1)%plain.length][0]*p[1]-p[0]*plain[(k+plain.length-1)%plain.length][1],0)
    // The yard behind it first; where that has no room (a drive along it), the other long wall's.
    const {back,along=[]}=fronts(sidesOf(plain,area<0?-1:1),s=>near((s.a.x+s.b.x)/2+s.nx*4,(s.a.y+s.b.y)/2+s.nz*4))
    if(!back)continue
    const sides=[back,...along.filter(s=>s!==back&&s.len>=back.len*.7)]
    const m0=[(back.a.x+back.b.x)/2,(back.a.y+back.b.y)/2],place=tags(m0[0]+back.nx*8,m0[1]+back.nz*8)
    const plan=yardPlan({type:b.kind,season,len:back.len,lean:leanOf(place,'yard'),junk:leanOf(place,'junk'),seed:Math.floor(hash(m0[0],m0[1],140)*1e4)})
    let any=false
    for(const item of plan){
      if(late())yield
      const r={waste:3.4,laundry:STORY.line.span/2+.4,sandpit:1.9,snowman:.6,pile:1.1}[item.what]
      const spots=sides.flatMap(w=>item.slots.map(([a,o])=>({w,a,o})))
      for(const {w:wall,a,o} of spots){
        const m=[(wall.a.x+wall.b.x)/2,(wall.a.y+wall.b.y)/2],n=[wall.nx,wall.nz],tg=[wall.tx,wall.tz]
        const x=m[0]+tg[0]*a+n[0]*o,z=m[1]+tg[1]*a+n[1]*o
        if(Math.abs(a)>wall.len/2+3)continue
        if(!free(x,z,r)||!offWays(x,z,r)||!level(x,z,r)||t.solids.some(q=>q.line&&inside(q,x,z,r+1.5)))continue
        // B2262: washing hangs from the highest ground along its line, so that no sheet hangs low over it.
        const half=STORY.line.span/2,y=item.what==='laundry'?Math.max(...[-1,-.5,0,.5,1].map(k=>t.height(x+tg[0]*half*k,z+tg[1]*half*k))):t.height(x,z),f=frame([x,y,z],-n[0],-n[1])
        kits.house(y,.2,seedOf(x,z))
        if(item.what==='waste'){
          // Two bins side by side facing the house, what was put out beside them.
          const k=hash(x,z,141)<.6?0:1
          for(const s of [-1,1])wasteBin(kits,moved(f,[s*.75,0,0]),s>0?k:1-k)
          solid(x,z,3,STORY.bin.d+.1,STORY.bin.h,Math.atan2(n[0],n[1]),y)
          const by=item.turn<.5?1:-1,j=moved(f,[by*2.4,0,.2])
          if(item.junk==='sofa'){sofa(kits,yaw(j,by*.3),pickOf(PAINTS.sofas,item.turn));solid(...at(j,[0,0,0]).filter((_,i)=>i!==1),STORY.sofa.w,STORY.sofa.d,STORY.sofa.h,Math.atan2(n[0],n[1])+by*.3,y)}
          else if(item.junk==='cupboard'){cupboard(kits,yaw(j,by*.2));solid(...at(j,[0,0,0]).filter((_,i)=>i!==1),STORY.cupboard.w,STORY.cupboard.d,STORY.cupboard.h,Math.atan2(n[0],n[1])+by*.2,y)}
          if(item.junk==='bag'||item.junk==='sofa'&&item.turn>.7)bottleBag(kits,yaw(moved(f,[-by*1.75,0,.3]),.4),Math.floor(item.turn*1e3))
        }else if(item.what==='laundry'){
          const g=frame([x,y,z],tg[0],tg[1])
          washingLine(kits,g,item.washing,item.seed,Math.max(0,y-Math.min(...[-1,1].map(k=>t.height(x+tg[0]*half*k,z+tg[1]*half*k)))))
          for(const s of [-1,1]){const p=at(g,[0,0,s*STORY.line.span/2]);t.props.push(propPost(p[0],p[2],.05,y+STORY.line.high))}
        }else if(item.what==='sandpit')sandpit(kits,f,item.toys,item.seed,season==='winter')
        else if(item.what==='snowman')snowman(kits,yaw(f,(item.turn-.5)*1.2),Math.floor(item.turn*1e3))
        else if(item.what==='pile')leafPile(kits,yaw(f,hash(x,z,142)*6),item.rake,item.seed)
        mine.push({x,z,r});list.push({what:item.what==='waste'?'bins+'+item.junk:item.what,x,z});any=true
        break
      }
    }
    if(any)count.yards++
  }
  // --- the street: bike racks by the shops and schools, and along the town's wide pavements
  const pavementWays=ways.filter(w=>w.width>=6&&!w.bridge&&!w.tunnel)
  const paved=(f,x,z)=>{const g=frameOf([f.way],x,z,40);return !!g&&g.e>0&&!shared.under(x,z,null,-.3)&&!!(edges(f.way,alongOf(f.way,g))&(g.side>0?8:4))}
  const onCrossing=(x,z,r)=>(shared.zebras||[]).some(c=>{const u=x-c.p[0],v=z-c.p[1],a=Math.abs(u*c.dir[0]+v*c.dir[1]),s=Math.abs(u*c.dir[1]-v*c.dir[0]);return a<Math.abs(c.far-c.near)/2+1.5+r&&s<c.way.width/2+4})
  const sites=[]
  for(const p of t.places||[])if(Number.isFinite(p.x)&&own(p.x,p.z))sites.push({x:p.x,z:p.z,p:STREET.rack,salt:1})
  for(const s of t.schools||[])if(own(s.x,s.z))sites.push({x:s.x,z:s.z,p:.9,salt:2})
  for(const w of pavementWays)for(let i=1;i<w.line.length;i++){
    const [ax,az]=w.line[i-1],[bx,bz]=w.line[i],len=Math.hypot(bx-ax,bz-az)
    for(let d=40;d<len;d+=1/STREET.racks){const x=ax+(bx-ax)*d/len,z=az+(bz-az)*d/len;if(own(x,z))sites.push({x,z,p:.3,salt:3})}
  }
  const racks=[]
  for(const q of sites){
    if(late())yield
    const place=tags(q.x,q.z),p=q.p*leanOf(place,'rack')
    if(hash(q.x,q.z,143+q.salt)>=p||!(place.includes('tallinn')||place.includes('tartu')||place.includes('town')))continue
    const f=frameOf(pavementWays,q.x,q.z,24)
    if(!f)continue
    const W=shared.width(f.way)
    if(!rackRoom(W))continue
    const hoops=2+(hash(q.x,q.z,144)<.5?1:0),len=hoops*STORY.rack.step
    for(const along of [0,4,-4,8,-8]){
      const r=rackAt(f,along,W,hoops),ok=[-.5,-.25,0,.25,.5].every(k=>{const x=r.x+r.tx*k*len,z=r.z+r.tz*k*len;return free(x,z,.6)&&paved(f,x,z)&&!onCrossing(x,z,.5)})
      if(ok){racks.push({...r,hoops,seed:Math.floor(hash(r.x,r.z,145)*1e4),junk:leanOf(place,'junk')});break}
    }
  }
  yield
  for(const r of spaced(racks,40).slice(0,STREET.most.racks)){
    if(full())break
    const y=t.height(r.x,r.z),a=Math.atan2(r.nx,r.nz)
    kits.house(y,.15,seedOf(r.x,r.z))
    const slots=rackPlan(r.hoops,r.seed,r.junk)
    rack(kits,r,y,slots)
    solid(r.x,r.z,r.len+.3,STORY.rack.across,1.1,a,y)
    mine.push({x:r.x,z:r.z,r:r.len/2+.5});list.push({what:'rack',x:r.x,z:r.z,slots:slots.map(s=>s.state)});count.racks++
  }
  // --- a cart left on the pavement a little way from a shop
  for(const p of t.places||[]){
    if(late())yield
    if(full()||count.carts>=STREET.most.carts)break
    if(!Number.isFinite(p.x)||!own(p.x,p.z))continue
    const place=tags(p.x,p.z)
    if(hash(p.x,p.z,146)>=STREET.cart*leanOf(place,'junk'))continue
    const f=frameOf(pavementWays,p.x,p.z,24)
    if(!f)continue
    const W=shared.width(f.way),along=(hash(p.x,p.z,147)<.5?1:-1)*(9+hash(p.x,p.z,148)*9),o=f.half+W-.65
    if(W<2.6)continue
    const x=f.x+f.tx*along+f.nx*o,z=f.z+f.tz*along+f.nz*o
    if(!free(x,z,.8)||!paved(f,x,z)||onCrossing(x,z,1))continue
    const y=t.height(x,z),turn=hash(x,z,149)*6.28,tipped=hash(x,z,150)<.3,g=yaw(frame([x,y,z],f.tx,f.tz),turn)
    kits.house(y,.15,seedOf(x,z))
    cart(kits,g,tipped)
    solid(x,z,STORY.cart.w+.2,STORY.cart.l+.2,tipped?.6:1,Math.atan2(g.F[0],g.F[2]),y)
    mine.push({x,z,r:.8});list.push({what:'cart',x,z});count.carts++
  }
  // --- a glove or a hat on a bollard; a bag of bottles by a bin; a pile of leaves under a tree
  for(const q of t.things||[]){
    if(full())break
    if(q.kind==='bollard'&&count.gloves<STREET.most.gloves&&own(q.x,q.z)){
      const l=lostThing(q.x,q.z,season)
      if(hash(q.x,q.z,151)<l.share*Math.max(.5,leanOf(tags(q.x,q.z),'junk'))){lost(kits,q.x,q.y+BOLLARD.h+.045,q.z,l);list.push({what:l.what,x:q.x,z:q.z});count.gloves++}
    }
    if(q.kind==='bin'&&count.bags<STREET.most.bags&&own(q.x,q.z)&&hash(q.x,q.z,152)<STREET.bag*leanOf(tags(q.x,q.z),'junk')){
      const f=frameOf(pavementWays,q.x,q.z,12),s=hash(q.x,q.z,153)<.5?1:-1
      if(!f)continue
      const x=q.x+f.tx*s*.55,z=q.z+f.tz*s*.55
      if(!own(x,z)||onCrossing(x,z,.3)||!keepsClear(x,z,.2,keep))continue
      kits.house(q.y,.15,seedOf(x,z))
      bottleBag(kits,yaw(frame([x,t.height(x,z),z],-f.nx,-f.nz),(hash(x,z,154)-.5)*.8),Math.floor(hash(x,z,155)*1e3))
      list.push({what:'bag',x,z});count.bags++
    }
  }
  if(season==='autumn')for(const q of t.g?.userData?.trunks||[]){
    if(full()||count.piles>=STREET.most.piles)break
    if(!own(q[0],q[1])||hash(q[0],q[1],156)>=STREET.pile*leanOf(tags(q[0],q[1]),'yard'))continue
    const a=hash(q[0],q[1],157)*6.28,d=1.9+hash(q[0],q[1],158)*.8,x=q[0]+Math.sin(a)*d,z=q[1]+Math.cos(a)*d
    if(!own(x,z)||taken(x,z,1)||!offWays(x,z,1,.8)||!keepsClear(x,z,1,keep)||waterbed(t,x,z)||t.solids.some(o=>o.line&&inside(o,x,z,1.5))||
      (t.lots||[]).some(l=>l.ring&&inRing(l.ring,x,z))||!level(x,z,.8))continue
    const y=t.height(x,z)
    kits.house(y,.1,seedOf(x,z))
    leafPile(kits,yaw(frame([x,y,z],0,1),a),hash(x,z,159)<.25,Math.floor(hash(x,z,160)*1e4))
    mine.push({x,z,r:1});list.push({what:'pile',x,z});count.piles++
  }
  // What was placed, for the debug inspector and the screenshots.
  t.stories={...count,list,doors:kits.entrances||[]}
  return count
}
