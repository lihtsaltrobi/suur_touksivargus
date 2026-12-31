// B1195 (M128): whether the police see the player now, where they saw it last and where each officer goes. w.sight names the state
// for the screen (chase.js sightText).
// B2122: an eye that sees somebody has to know them again too (known.js): in other clothes, in another car, one can walk past.
// B2123: the ring round the last sighting moves and grows (police-sight-rules.js area); it and what each of the police sees show on
// both maps. One who hides where nobody saw them go (hideouts.js) is found only from near by.
import {G,p,w,testApi,onFrame,seldom} from './game.js'
import {lineOfSight} from './police.js'
import {mapAreas} from './map-view.js'
import {every,state,rate,area,hunt,inView,eyes as kinds,field,closing} from './police-sight-rules.js'
import {spots} from './hideouts-rules.js'
import {hideout} from './hideouts.js'
import {knows,told,spread} from './known.js'
import {clamp} from './plain-math.js'

const st={last:null,at:0,seen:true,next:0,state:null,met:false,hidden:'',near:null}
const ring={x:0,z:0,r:0,color:'#4f8dff',fill:'rgba(79,141,255,.14)'},fields=[]
const now=()=>G.elapsed
// The way one goes, m/s: driving by the vehicle's heading, on foot by where one was a moment ago.
const step={x:0,z:0,at:-1,vx:0,vz:0}
function pace(){
  const dt=now()-step.at
  if(dt>1||dt<0){step.vx=step.vz=0}
  else if(dt>.05){step.vx=clamp((p.x-step.x)/dt,-60,60);step.vz=clamp((p.z-step.z)/dt,-60,60)}
  else return
  step.x=p.x;step.z=p.z;step.at=now()
}
const speed=()=>Math.hypot(step.vx,step.vz)
// Once a frame from police() before the wanted seconds run down: the rate they run down at now. eyes(): [{x,y,z,a,k}].
export function look(eyes){
  if(!(w.wanted>0)||w.game){forget();return 1}
  if(now()>=st.next){
    st.next=now()+every;pace()
    const list=eyes(),was=st.seen,run=speed()>4.2&&!p.ride
    // In a hiding place only one who was not in sight on the way in.
    const place=hideout(speed());st.hidden=place&&(st.hidden===place||!was)?place:''
    const most=st.hidden?spots[st.hidden].range:Infinity
    let near=null,seen=false
    for(const e of list){
      const d=Math.hypot(e.x-p.x,e.z-p.z)
      if(!inView(e,p.x,p.z,most)||near&&seen&&d>=near.d||!lineOfSight({x:e.x,y:e.k==='heli'?p.y+1.2:e.y??p.y,z:e.z},{x:p.x,y:p.y+1.2,z:p.z},G.walls))continue
      if(!knows(e,d,run))continue
      seen=true;near={d,e}
    }
    st.seen=seen;st.near=near;st.met||=seen
    if(seen){for(const e of list){const d=Math.hypot(e.x-p.x,e.z-p.z);if(d<60&&inView(e,p.x,p.z,most))told(e,d,'patrull')}}
    // The first report tells where it happened; later the police know only what they see.
    if(seen||!st.last){st.last={x:p.x,z:p.z,vx:step.vx,vz:step.vz};st.at=now()}
    draw(list)
  }
  const t=now()-st.at
  st.state=state(st.seen,st.last,p.x,p.z,w.wanted,st.met,t,!!st.hidden)
  w.sight=st.state
  if(st.state!=='seen')Object.assign(ring,area(st.last,t,w.wanted))
  show(ring,st.state!=='seen')
  return rate(st.state,spread())
}
// A call or a new crime tells them a place (police-play.js offend, witness.js): the ring begins anew there.
export function sighted(){if(st.last){pace();st.last={x:p.x,z:p.z,vx:step.vx,vz:step.vz};st.at=now()}}
function forget(){
  if(st.state===null&&!st.last)return
  Object.assign(st,{last:null,state:null,met:false,hidden:'',near:null,seen:true});w.sight=null;show(ring,false);draw([])
}
function show(o,on){
  const i=mapAreas.indexOf(o)
  if(on&&i<0)mapAreas.push(o);else if(!on&&i>=0)mapAreas.splice(i,1)
}
// What the nearest dozen of them see, on both maps.
function draw(list){
  const near=list.filter(e=>Math.hypot(e.x-p.x,e.z-p.z)<260).slice(0,12)
  while(fields.length>near.length)show(fields.pop(),false)
  near.forEach((e,i)=>{
    const f=fields[i]??={points:null,color:'rgba(255,107,94,.9)',fill:'rgba(255,107,94,.26)'}
    f.points=field(e);f.x=e.x;f.z=e.z;f.r=kinds[e.k]?.range||55;show(f,true)
  })
}
// While one is in a room or a minigame the search outside goes on: if they did not see one go in, it runs down.
onFrame(401,dt=>{
  if(!w.game||!(w.wanted>0)||!st.last)return seldom
  if(st.state==='seen'||st.state==='coming')return
  st.state='hidden';w.sight='hidden';w.wanted=Math.max(0,w.wanted-dt*rate('hidden',spread()))
})
// Where officer number i goes now.
export const target=i=>{
  if(st.state==='seen'||!st.last)return p
  const t=now()-st.at
  return hunt(st.last,i,now(),w.wanted,area(st.last,t,w.wanted),st.hidden||st.state!=='search'?0:closing(t),p)
}
export const sight=st,theRing=()=>st.state&&st.state!=='seen'?ring:null
testApi({sight:{get state(){return st.state},get last(){return st.last},get seen(){return st.seen},get hidden(){return st.hidden},get age(){return now()-st.at},ring,target,fields}})
