import {box,cyl,orb,group,sign,batch,pedestrian,ink,white} from '../../art.js'
import {solid} from '../../city.js'
import {along} from '../../venues.js'
import {mine} from '../../idavirumaa-rules.js'
import {ride,path,length,at,cart,signs} from './rules.js'
// B898: Kaevandusrong. A lift house at the Estonia mine's surface site; E takes the cage down to a
// short on-rails ride through a lit shale tunnel (about 40 s). At the far station E goes back up.
// Fictional and playful: nobody works here, the train runs for visitors.
export const manifest={name:'Kaevandusrong',at:along(mine.x,mine.z),icon:'⛏',color:0xffa726,peaceful:true,bus:true,city:'Estonia kaevandus'}
const shale=[0x3d362f,0x4b4339,0x332d27,0x564c40],timber=0x8a6239,lamp=0xfff1b0
let w,t0,car,gone,leave,skipped=0
const now=()=>w.now()/1000+skipped

// Outside: a lift house with a headframe and its wheel, north of the marker, door towards it.
export function scenery(t){
  const x=mine.x,z=mine.z-9,y=t.height(x,z),g=group(t.g,x,y,z)
  box(g,0x8d8a82,0,.15,0,12.4,.3,7.4)
  box(g,0xb9a88f,0,3,0,12,5.6,7);box(g,0x6e5a44,0,5.95,0,12.4,.3,7.4)
  box(g,0x4a3b30,0,1.35,3.52,2.6,2.7,.08);box(g,0xffa726,0,2.85,3.53,2.8,.12,.06)
  for(const x of [-4,4])for(const y of [1.9,4.1]){box(g,white,x,y,3.52,1.8,1.1,.06);box(g,0x7fb3c8,x,y,3.56,1.6,.9,.02)}
  // The headframe: two leaning legs and a spoked wheel on top.
  for(const s of [-1,1]){const leg=box(g,0x5b6470,s*1.6,10,-1,.35,9,.35);leg.rotation.z=s*.12}
  box(g,0x5b6470,0,14.2,-1,3.8,.4,.5)
  for(let i=0;i<4;i++){
    const span=3.81-.456*i
    box(g,0x414953,0,7.14+1.94*i,-1,Math.hypot(span,1.94),.185,.19).rotation.z=(i%2?1:-1)*Math.atan2(1.94,span)
  }
  for(const d of [-1,1]){
    box(g,ink,d*1.1,10.72,-.74,.058,9.37,.058)
    box(g,ink,d*.591,1.385,3.575,1.135,2.44,.037)
    for(let i=0;i<4;i++)box(g,0x796c59,d*.59,.543+i*.567,3.614,1.063,.492,.053)
    for(const y of [1.9,4.1])box(g,white,d*4,y,3.589,.09,.92,.036)
    box(g,0xffbc35,d*1.31,1.42,3.589,.172,2.68,.125)
    for(let j=0;j<5;j++)box(g,ink,d*1.31,.3+j*.504,3.661,.179,.241,.022).rotation.z=-.33
  }
  const wheel=group(g,0,15.4,-1)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    box(wheel,ink,Math.sin(a)*1.1,Math.cos(a)*1.1,0,.63,.156,.283).rotation.z=-a
    if(i<6)box(wheel,0x7f8e98,0,0,0,.102,2.19,.12).rotation.z=a
  }
  cyl(wheel,0xffb52b,0,0,0,.51,.42,.51).rotation.x=Math.PI/2
  batch(g)
  sign(g,'ESTONIA KAEVANDUS',0,5.1,3.56,6.4,.8,'#2b241d','#ffcf6b')
  sign(g,'KAEVANDUSRONG · SÕIT ALLA 40 S',0,3.15,3.6,3.6,.42,'#ffa726','#2b241d')
  t.solids.push(solid(x,z,12.4,7.4,y+6.1,0))
  t.keep.push([x,z,8],[mine.x,mine.z,3])
}

// Below: the tunnel follows the track, every 2 m a piece of bed, layered walls and the roof;
// timber sets every 4 m and a lamp every 8 m.
function tunnel(){
  const g=group(w.root),rock=group(w.root)
  for(let i=0;i<path.length-1;i++){
    const p=path[i],q=path[i+1],x=(p.x+q.x)/2,z=(p.z+q.z)/2,a=-(p.h+q.h)/2,s=group(g,x,0,z,a),r=group(rock,x,0,z,a)
    box(s,0x4f4740,0,-.7,0,4.8,.2,2.08)
    for(const r of [-.55,.55])box(s,0x9aa0a6,r,-.5,0,.08,.1,2.08)
    box(s,0x5a3f2a,0,-.57,0,1.6,.08,.3)
    for(const d of [-1,1])for(let k=0;k<5;k++)box(r,shale[(i+k+(d>0?1:0))%4],d*2.4,-.25+k*.85,0,.2,.86,2.08)
    box(r,shale[i%2+2],0,3.15,0,5,.2,2.08)
    if(i%2===0){for(const d of [-1,1])box(s,timber,d*2.1,1.2,0,.22,3.6,.22);box(s,timber,0,2.92,0,4.4,.24,.26)}
    if(i%4===0){
      for(const d of [-1,1]){
        box(s,timber,d*1.807,2.533,0,.17,.969,.182).rotation.z=d*.785
        box(s,0xf5bd3a,d*2.113,.913,.003,.257,.269,.253)
      }
      box(s,lamp,0,2.74,0,.6,.12,.3);box(s,0xffd34e,0,2.66,0,.3,.06,.2)
    }
  }
  // Rock at both ends of the line.
  for(const [p,back] of [[path[0],1],[path.at(-1),-1]]){
    const e=group(rock,p.x,0,p.z,-p.h);box(e,shale[1],0,1.2,back*3.2,5,4,.4)
  }
  batch(g);batch(rock)
  // The rock casts no sun shadow, so the lamps' tunnel reads as lit, not as a dark box.
  rock.traverse(o=>{o.castShadow=false})
  // A miner figure waves from a niche half way, with a helmet lamp.
  const m=at(130),f=group(w.root,m.x,-.6,m.z,-m.h),miner=pedestrian(f,2,{gear:1,hair:1})
  miner.position.set(-1.6,0,0);miner.rotation.y=Math.PI/2
  orb(f,0xffcf3a,-1.6,1.95,0,.5,.3,.5);orb(f,lamp,-1.35,1.95,0,.12,.12,.12)
  for(const [d,text] of signs){const q=at(d),k=group(w.root,q.x,0,q.z,-q.h);sign(k,text,2.28,1.7,0,3,.5,'#2b241d','#ffcf6b').rotation.y=-Math.PI/2}
  const a=at(0),b=at(length)
  sign(group(w.root,a.x,0,a.z,-a.h),'ESTONIA · LAADIMISJAAM',-2.28,1.8,-1,3.4,.5,'#163c78','#ffffff').rotation.y=Math.PI/2
  sign(group(w.root,b.x,0,b.z,-b.h),'LÕPPJAAM · E VIIB ÜLES',0,1.9,-3,3.8,.6,'#163c78','#ffffff')
}
// The open mine car the player stands in, with a small yellow engine in front.
function train(){
  const g=group(w.root)
  box(g,0x6d737a,0,-.05,0,1.5,.12,2.1)
  for(const d of [-1,1]){box(g,0x7c848c,d*.74,.4,0,.06,.9,2.1);box(g,0x7c848c,0,.4,d*1.04,1.5,.9,.06)}
  for(const z of [-.7,.7])for(const d of [-1,1])cyl(g,ink,d*.62,-.35,z,.36,.12,.36).rotation.z=Math.PI/2
  const e=group(g,0,0,-2.6)
  box(e,0xf2b51d,0,.5,0,1.5,1.3,2.4);box(e,0x2f3640,0,1.35,.5,1.3,.5,1.1);box(e,0xf2b51d,0,1.65,.5,1.5,.1,1.3)
  for(const d of [-1,1]){
    box(g,ink,d*.743,.843,0,.106,.08,2.14)
    box(g,ink,0,.843,d*1.043,1.502,.08,.105)
    box(g,0x414952,d*.748,.065,0,.113,.126,2.112)
    for(const z of [-.78,0,.78])box(g,0x505664,d*.772,.45,z,.069,.773,.085)
    box(e,0x90b5c3,d*.654,1.361,.502,.021,.34,.863)
    box(e,ink,d*.66,1.361,.5,.029,.393,.05)
    box(e,0x383e47,d*.758,.113,0,.063,.17,2.331)
    for(let j=0;j<5;j++)box(e,ink,d*.757,.696,-.969+j*.133,.029,.344,.062)
    for(const z of [-.8,.8])cyl(e,0xa9aeb5,d*.688,-.35,z,.212,.064,.212).rotation.z=Math.PI/2
    box(e,0xc73a32,d*.551,.67,1.216,.198,.144,.074)
    box(e,0xacc7ce,0,1.367,.5+d*.557,1.104,.334,.021)
  }
  box(e,ink,0,.03,1.398,.29,.145,.49)
  box(e,ink,0,.589,1.21,.632,.523,.041)
  for(let i=0;i<4;i++)box(e,0x8c939a,0,.413+i*.115,1.238,.57,.043,.039)
  orb(e,lamp,0,.7,-1.22,.3,.3,.1)
  for(const z of [-.8,.8])for(const d of [-1,1])cyl(e,ink,d*.62,-.35,z,.4,.12,.4).rotation.z=Math.PI/2
  batch(g)
  return g
}
export function enter(world){
  w=world;leave=w.leave;skipped=0;gone=false
  tunnel();car=train()
  t0=now();place()
}
function place(){
  const c=cart(now()-t0)
  car.position.set(c.x,0,c.z);car.rotation.y=-c.h
  Object.assign(w.p,{x:c.x,z:c.z,y:0,a:-c.h})
  return c
}
// Back up the lift.
function up(){
  if(gone)return
  gone=true;leave()
}
export function tick(){
  const c=place(),left=Math.ceil(ride.lead+ride.seconds-(now()-t0))
  if(c.done){w.prompt('E','Välju · lift viib üles',up);return 'Kaevandusrong · lõppjaam · E üles'}
  return c.s>0?'Kaevandusrong · '+Math.round(c.s)+' / '+Math.round(length)+' m · '+left+' s · X üles':'Kaevandusrong · istu kindlalt, rong hakkab liikuma'
}
// The camera rides behind and above the car, looking down the track.
export function view(camera){
  const c=cart(now()-t0),b=at(c.s-5),f=at(c.s+7)
  camera.position.set(b.x,2.3,b.z);camera.lookAt(f.x,.9,f.z)
  return true
}
export function exit(){w=null;car=null}
// For the browser check: jump the ride forward.
export const skip=s=>{skipped+=s}
export const state=()=>w&&{...cart(now()-t0),t:now()-t0}
