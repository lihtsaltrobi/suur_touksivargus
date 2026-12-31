// B2074: the luxury homes in the city (luxury-rules.js: what and where; luxury-art.js: how they look). Each stands there for everybody:
// a plain outline from afar, the house with its rooms, glass and furniture from near, made in small steps while one comes closer. The
// tile it stands on gives it its walls, its ground and the door and the garage's gate on the street. For whoever is in one of them
// (plugins/maakler) it is the same house, only the furniture is the home's own.
import {T,group,box,orb,cyl,sign,batch,dispose,litLevel} from './art.js'
import {solid} from './city.js'
import {floors,grounds} from './clearings.js'
import {begin} from './build-steps.js'
import {moving} from './freeze.js'
import {homes,toWorld,toHome} from './luxury-rules.js'
import {doorOfHouse,gateOfHouse} from './luxury-room.js'
import {furnishedHouse} from './luxury-homes.js'
import {lightMap,lampsAt} from './luxury-light.js'
import {byId} from './plugins/maakler/rules.js'
import {post} from './props-rules.js'
import {onFrame,onSetup,testApi,G,p,w,town,outside,camera,net} from './game.js'
import * as sound from './sound.js'

const FAR=1500,NEAR=170,ROOMS=95 // metres: the outline, the house, its furniture
const sites=new Map()
let art=null,asked=false
const q={}
// ---- On its tile.
for(const h of Object.values(homes))if(h.plot)grounds.push((x,z)=>Math.abs(x-h.at.x)<60&&Math.abs(z-h.at.z)<60&&(toHome(h,x,z,q),h.plot.clear.some(([x0,z0,x1,z1])=>q.x>x0&&q.x<x1&&q.z>z0&&q.z<z1)))
floors.push(t=>{
  const mine=(x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
  for(const h of Object.values(homes)){
    if(mine(h.at.x,h.at.z)){
      // The woods of the land cover ask t.keep and not the grounds (verges.js): the plot in rounds.
      if(h.plot)for(const [x0,z0,x1,z1] of h.plot.clear){const i=Math.ceil((x1-x0)/6),j=Math.ceil((z1-z0)/6);for(let a=0;a<i;a++)for(let b=0;b<j;b++){const u=toWorld(h,x0+(a+.5)*(x1-x0)/i,z0+(b+.5)*(z1-z0)/j);t.keep.push([u.x,u.z,4.3])}}
      const put=(x,z,wide,d,y0,y1)=>{const u=toWorld(h,x,z),s=solid(u.x,u.z,wide,d,h.at.y+y1,h.at.a);s.base=h.at.y+y0;t.solids.push(s)}
      for(const b of h.parts)if((b.solid||b.slab||b.roof)&&!(b.m==='pane'&&(b.flat||b.y1-b.y0<.2)))put(b.x,b.z,b.w,b.d,b.slab&&!b.f?b.y0-3:b.y0,b.y1)
      for(const s of h.pools)put(s.x,s.z,s.w,s.d,-3,s.y-s.deep)
      for(const [x0,z0,x1,z1] of h.plot?.walls||[]){const u=toWorld(h,(x0+x1)/2,(z0+z1)/2),y=t.height(u.x,u.z);put((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,y-h.at.y-1,y-h.at.y+1.1)}
      if(h.plot){ // the steps to the door and the ramp to the garage, as luxury-plot.js draws them
        const at=(x,z)=>{const u=toWorld(h,x,z);return t.height(u.x,u.z)-h.at.y},s=h.plot.steps,[x0,z0,x1,z1]=h.plot.ramp,b=at((x0+x1)/2,z1)+.05
        if(s){const low=at(s.x,s.z+1.1);for(let i=0;i<s.n;i++)put(s.x,s.z+i*.55,s.w+i*.9,.7,-3,low*i/s.n)}
        put((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,-3,b) // its height is its low end: a car drives onto it
        t.solids.at(-1).roofAt=(x,z)=>h.at.y+b*Math.min(1,Math.max(0,(toHome(h,x,z,{}).z-z0)/(z1-z0)))
      }
      ;(t.covers??=[]).push(...h.lids.map(b=>{const u=toWorld(h,b.x,b.z),s=solid(u.x,u.z,b.w,b.d,h.at.y+b.y+.3,h.at.a);s.base=h.at.y+b.y;return s}))
    }
    if(h.streetDoor&&mine(h.streetDoor.x,h.streetDoor.z)){porch(t,h);t.keep.push([h.streetDoor.x,h.streetDoor.z,3],[h.streetGate.x,h.streetGate.z,4])}
  }
})
// A home up on a tower has its own door and the car lift's gate down on the street.
function porch(t,h){
  const d=h.streetDoor,o=group(t.g,d.x,t.height(d.x,d.z),d.z,d.a),night=0x151b28,gold=0xc79c4a,stone=0xd9c9a8,lights=[]
  // A portal of pale stone, brass doors, tall lit panes behind brass fins on both sides, a deep canopy with lamps in it.
  for(const x of [-2.75,2.75])box(o,stone,x,2.1,-.8,.5,4.2,.5)
  box(o,stone,0,3.9,-.8,6,.6,.5);box(o,night,0,1.8,-.97,5.1,3.6,.2);box(o,stone,0,.04,.2,6,.08,2.6)
  for(const x of [-.46,.46]){box(o,0xa9803e,x,1.35,-.8,.88,2.62,.08);box(o,gold,x,1.35,-.75,.62,2.3,.03);box(o,night,x-Math.sign(x)*.3,1.35,-.71,.04,1.1,.05)}
  box(o,gold,0,2.72,-.78,1.96,.1,.14);for(const x of [-.96,.96])box(o,gold,x,1.36,-.78,.08,2.72,.14)
  for(const u of [-1,1]){lights.push([u*1.74,1.8,-.85,1.36,3.3,.02,PANE]);for(let k=0;k<5;k++)box(o,gold,u*(1.12+k*.31),1.8,-.78,.05,3.4,.1)}
  box(o,night,0,3.3,.45,6.4,.2,2.7);box(o,gold,0,3.3,1.82,6.44,.12,.05);for(const x of [-3.22,3.22])box(o,gold,x,3.3,.45,.05,.12,2.7)
  for(const x of [-2.1,-.7,.7,2.1])lights.push([x,3.19,.6,.9,.02,.5,LAMP])
  for(const x of [-2.55,2.55]){cyl(o,gold,x,.36,.6,.62,.56,.62);cyl(o,0x6b4a2c,x,.8,.6,.09,.5,.09);orb(o,0x47703f,x,1.3,.6,.78,.78,.78);orb(o,0x47703f,x,1.86,.6,.5,.5,.5)}
  {const c=Math.cos(d.a),s=Math.sin(d.a),y=t.height(d.x,d.z);for(const x of [-2.55,2.55])t.props.push(post(d.x+x*c+.6*s,d.z-x*s+.6*c,.4,y+2.1))} // B2318
  box(o,0x7a2b3d,0,.095,.35,1.8,.03,2.3);for(const x of [-.94,.94])box(o,gold,x,.095,.35,.05,.035,2.3)
  batch(o);sign(o,byId[h.id]?.title.toUpperCase()||'',0,3.92,-.53,3.6,.42,'#151b28','#e8c987');glow(o,lights)
  const g=h.streetGate.wall,e=group(t.g,g.x,t.height(g.x,g.z),g.z,g.a)
  box(e,night,0,1.75,-.1,4.5,3.5,.4);box(e,0xb9b2a2,0,1.4,.11,3.4,2.8,.02);for(const y of [.5,1])box(e,0x8b8578,0,y,.122,3.4,.05,.01);box(e,0x6c675d,0,2.62,.122,2.6,.07,.01);box(e,0xf0b63a,0,.03,.2,3.3,.03,.06)
  for(const x of [-1.95,1.95])box(e,gold,x,1.5,.14,.1,3,.12);box(e,gold,0,2.95,.14,4,.1,.12)
  box(e,0x4a4d54,0,-.16,2,4.2,.4,3.8)
  batch(e);{const s=group(e,0,2.8,.15);s.name='Autolifti uks';for(let y=.175;y<2.8;y+=.35)box(s,0x37302b,0,-y,0,3.6,.33,.07);for(let y=.35;y<2.8;y+=.35)box(s,0x201c1a,0,-y,.03,3.6,.03,.04);batch(s);lifts.set(h.id,moving(s))}sign(e,'AUTOLIFT',0,3.22,.13,1.6,.3,'#151b28','#e8c987');glow(e,[[-1.2,3.42,.12,.7,.04,.06,LAMP],[1.2,3.42,.12,.7,.04,.06,LAMP]])
}
const lifts=new Map() // the gates of the car lifts: they are their tile's, made with it
// Lit things as one mesh that needs no light: [x, y, z, w, h, d, colour].
const LAMP=0xffe9c0,PANE=0xe2bf86,shine=new T.MeshBasicMaterial(),bulb=new T.BoxGeometry(),tint=new T.Color(),place=new T.Matrix4()
function glow(o,list){
  const m=new T.InstancedMesh(bulb,shine,list.length);m.name='Luksuskodu lambid'
  list.forEach(([x,y,z,wide,high,deep,c],i)=>{m.setMatrixAt(i,place.makeScale(wide,high,deep).setPosition(x,y,z));m.setColorAt(i,tint.set(c))});o.add(m)
}
// ---- The models.
const inside=()=>w.game?.live?.()?w.game.house?.()?.id:null
function site(h){
  if(sites.has(h.id))return sites.get(h.id)
  const root=group(outside,h.at.x,h.at.y,h.at.z,h.at.a);root.name='Luksuskodu '+h.id;root.updateMatrixWorld(true)
  const s={h,root,far:null,near:null,rooms:null,job:null};sites.set(h.id,s);return s
}
// Its own tile's ground, held while the plot is made: the city may let go of the tile meanwhile, and then every height is 0.
const under=h=>{const t=town.current(h.at.x,h.at.z);return (x,z)=>{const u=toWorld(h,x,z),q=town.current(u.x,u.z);return (q?.built?q:t).height(u.x,u.z)-h.at.y}}
// What is next to be made for a site d metres away.
function next(s,d){
  if(!s.far)return function*(){s.far=(yield* art.outline(s.h,s.root)).o}
  if(d<NEAR*1.25&&!s.near&&(!s.h.plot||town.current(s.h.at.x,s.h.at.z)?.built))return function*(){yield* lightMap(s.h);s.near=yield* art.whole(s.h,s.root,under(s.h))}
  if(d<reach()*1.2&&!s.rooms&&s.near)return function*(){
    s.rooms=yield* art.furnished(s.h,s.root,layoutOf(s.h).items);s.rooms.traverse(m=>{m.castShadow=false}) // behind the glass: nobody sees its shadows
  }
  return null
}
const reach=()=>G.quality>1?ROOMS:ROOMS*.6
// On a small device nobody draws the furniture behind a front of stone: only the side with the glass shows it.
const shut=(h,c)=>h.front==='dark'&&G.quality<2&&(toHome(h,c.x,c.z,q),q.z>6&&c.y<h.at.y+9)
// The owner sees their own furniture from the street too.
const layoutOf=h=>w.estateOwned?.(h.id)?w.estateHome.load(h.id):furnishedHouse(h.id)
let looked=-9
function look(){
  const c=camera.position,on=inside()
  for(const h of Object.values(homes)){
    const d=Math.hypot(c.x-h.at.x,(c.y-h.at.y)*.6,c.z-h.at.z),known=sites.get(h.id)
    if(d>FAR){if(known)known.root.visible=false;continue}
    if(!art){if(!asked){asked=true;import('./luxury-art.js').then(m=>{art=m},e=>{asked=false;console.warn('luxury homes',e?.message||e)})}return}
    const s=site(h),near=d<NEAR&&!!s.near
    s.root.visible=true;s.d=on===h.id?0:d
    if(s.far)s.far.visible=!near
    if(s.near)s.near.o.visible=near
    if(s.rooms){
      s.rooms.visible=near&&d<reach()&&on!==h.id&&!shut(h,c)
      if(on===h.id||d>ROOMS*2){dispose(s.rooms);s.rooms=null} // made anew when one is out again: the furniture may be another
    }
    if(!s.job&&!(on===h.id&&s.near))s.job=next(s,d)?.()
  }
}
// ---- The garage's door rolls up for the one who drives in or out, and everybody near sees it: the server says which (msg/autod.mjs).
const doors=new Map(),HOLD=5
export function openGarage(id){
  const d=doors.get(id);if(!homes[id]?.cars.length)return
  if(!d||d.k<.05){const g=gateOfHouse(homes[id]),far=Math.hypot(g.x-p.x,g.z-p.z);if(far<60)sound.rustle?.(1.1)}
  if(d)d.till=G.elapsed+HOLD;else doors.set(id,{k:0,till:G.elapsed+HOLD})
}
function roll(dt){
  for(const [id,d] of doors){
    d.k=Math.max(0,Math.min(1,d.k+(G.elapsed<d.till?dt:-dt)/1.4));const y=1-.93*d.k*d.k*(3-2*d.k),s=sites.get(id),gate=homes[id].gate
    lifts.get(id)?.scale.setY(y);for(const l of s?.near?.leaves||[])if(Math.abs(l.x-gate.x)<l.w*.75)l.g.scale.y=y
    if(!d.k&&G.elapsed>=d.till)doors.delete(id)
  }
}
onFrame(486.4,dt=>{
  if(doors.size)roll(dt)
  if(!outside||!camera||p.room!=='city'&&!inside())return
  const now=performance.now()/1000;if(now-looked>.2){looked=now;look()}
  let least=null
  for(const s of sites.values()){if(s.job&&(!least||s.d<least.d))least=s;if(s.near?.o.visible&&s.d<60)s.near.tick(G.elapsed)}
  if(!least)return
  // A few steps a picture; at once when the player is going in (ready()).
  const t=performance.now();do{begin();if(least.job.next().done){least.job=null;looked=-9;break}}while(performance.now()-t<(G.quality>1?2.2:1.4))
})
// The house for whoever goes in: made at once if it is not there yet (art must be loaded: maakler waits for it).
export async function prepare(id){if(!art)art=await import('./luxury-art.js');return art}
export function ready(id){
  const s=site(homes[id]);if(!art)return null
  begin();for(let i=0;i<9&&!s.near;i++){s.job??=next(s,0)?.();if(!s.job)break;while(!s.job.next().done);s.job=null}
  look();return s
}
export const model=()=>art
onSetup(()=>{
  const was=G.shipLamps,own=[];let at=-9
  G.shipLamps=()=>{const list=was?.()||[];if(litLevel.value<=0)return list;if(Math.abs(G.elapsed-at)>.2){at=G.elapsed;own.length=0;lampsAt(p,own)}return own.length?[...list,...own]:list}
  w.luxury={ready,prepare,model,openGarage}
  net.onLuxury=m=>openGarage(m.open)
})
testApi({luxury:{doors,openGarage,homes,sites,ready,get art(){return art},doorOfHouse,gateOfHouse,where:id=>homes[id]&&{...homes[id].at}}})
