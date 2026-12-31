// B2332: a crashed helicopter or plane does not vanish in a puff: it falls, breaks its rotor off, slides, takes parked cars along and lies there smoking.
// The page that flew it tells how it went (the wreck event); every page lets the compiled physics (topple.js) work out the rest by itself, and only
// the pilot's moves what stands about for everybody. Nothing but the picture hangs on it: the craft in the city's state is as before.
import {T,group,dispose} from './art.js'
import {G,w,p,net,outside,distance,floor,town,onFrame,onEvent,seldom,testApi} from './game.js'
import {tumble,ready} from './topple.js'
import {body,sample,pose} from './topple-rules.js'
import {tell} from './things.js'
import {kindled} from './wreck.js'
import {lain} from './meet-rules.js'
import {told,valid,formOf,turnOf,slowed,LIES,LAST,NEAR} from './craft-fall-rules.js'
import * as sound from './sound.js'

const makers=new Map(),fallen=[],still=pose(),off=new T.Vector3(),SEEN=700
// make(root,f): its picture at root, the wheels at 0 and the nose at −z; {rotor} what flies off. kind: 'heli' or 'plane'.
export const maker=(kind,make)=>makers.set(kind,make)
// Whether the city's own wreck of that key is this one still, so that it is not drawn twice (heli.js).
export const falling=key=>fallen.some(o=>o.f.i===key)
function fall(at,f,mine){
  if(!ready()||w.game||p.room!=='city'||Math.hypot(at.x-p.x,at.z-p.z)>SEEN)return false
  const holder=group(outside),made=makers.get(f.k?'plane':'heli')?.(holder,f);if(!made){dispose(holder);return false}
  const form=formOf(f.k),q=turnOf(f.a,f.p,f.r),v=slowed(f.v);made.position.y-=form.com
  holder.name='Kukkunud '+(f.k?'lennuk':'kopter')
  // Its middle, turned as it was, over the point its wheels were at.
  const b=body({kind:'Kukkunud',kg:form.kg,made:'body',form,at:off.set(0,form.com,0).applyQuaternion(turn.set(...q)).add(at).toArray(),q,v,w:[0,f.w,0],moving:true,reach:f.k?75:45})
  b.home={x:b.p[0],y:b.p[1],z:b.p[2]} // the numbers of its way count from here
  const o={f,b,holder,made,form,mine,since:G.elapsed,way:null,seen:0,lies:0,rotor:null,wet:false};fallen.push(o);go()
  b.begin=(way,t)=>{o.way=way;o.since=t};b.done=()=>{}
  holder.position.set(...b.p);holder.quaternion.copy(turn)
  if(made.rotor){
    const r=made.rotor,g=group(outside);r.getWorldPosition(g.position);r.removeFromParent();r.position.set(0,0,0);r.rotation.set(0,r.rotation.y,0);g.add(r)
    o.rotor={g,v:[v[0]*.5+Math.cos(f.a)*3.5,5.5,v[2]*.5-Math.sin(f.a)*3.5],spin:24}
  }
  if(fallen.length>4)drop(fallen[0])
  tumble([b],null,moved=>{if(mine){for(const o of moved)if(o!==b)o.done?.();tell()}},{others:mine,far:f.k?80:50})
  return true
}
const turn=new T.Quaternion()
function drop(o){dispose(o.holder);if(o.rotor)dispose(o.rotor.g);fallen.splice(fallen.indexOf(o),1)}
// The pilot's page: at {x,y,z}; returns what the wreck event carries.
export function crashed(at,how){const f=told(how);return fall(at,f,true)?f:undefined}
onEvent(110.5,e=>{const at=e.wreck;if(!w.game&&at?.f&&[at.x,at.y,at.z].every(Number.isFinite)&&!(valid(at.f)&&fall(at,at.f,false)))kindled.push({x:at.x,y:at.y,z:at.z,time:G.elapsed})})
function fly(r,dt){
  const g=r.g.position;r.v[1]-=9.81*dt;for(const [i,k] of ['x','y','z'].entries())g[k]+=r.v[i]*dt
  r.g.rotation.y+=r.spin*dt;r.g.rotation.x=.25
  const low=floor(g.x,g.z)+.12
  if(g.y<low&&r.v[1]<0){g.y=low;if(r.v[1]<-3){r.v[1]*=-.3;r.v[0]*=.5;r.v[2]*=.5;r.spin*=.4;sound.thud(Math.max(0,3-distance(g)*.06))}else{r.v=[0,0,0];r.spin=0;r.lies=true;r.g.rotation.x=.04}}
}
const go=onFrame(484,dt=>{
  if(!fallen.length)return seldom
  for(const o of [...fallen]){
    const {holder:{position:g},b}=o,t=G.elapsed-o.since
    if(p.room!=='city'||distance(g)>SEEN*1.2){drop(o);continue}
    if(o.rotor&&!o.rotor.lies)fly(o.rotor,Math.min(dt,.1))
    if(o.way&&!o.lies){
      sample(o.way,t,still,o.seen);o.seen=t
      g.set(...still.p);o.holder.quaternion.set(...still.q)
      if(still.hit>1.6){const d=distance(g);if(d<180)sound.thud(Math.min(9,still.hit)*(1-d/180))}
      // It lies when its whole way is known and gone.
      if(still.done&&t>.6){o.lies=G.elapsed;o.wet=!!town.water(g.x,g.z)&&g.y<floor(g.x,g.z)+2.5;if(!o.wet)kindled.push({x:g.x,y:g.y,z:g.z,time:G.elapsed});G.craftLies?.(o.f.i,b,o.mine)}
    }
    if(!o.lies){if(t>14)drop(o);continue}
    const age=G.elapsed-o.lies
    if(o.wet){g.y-=dt*.35;if(age>9)drop(o)} // it goes down
    else if(age>LAST||age>LIES&&distance(g)>NEAR&&!o.f.i||o.f.i&&!net.state[o.f.i]?.wear)drop(o)
  }
})
// Those that lie on land, for the fire and the smoke (blaze.js).
let made=0
G.fallen=()=>fallen.flatMap(o=>{const g=o.holder.position;return o.lies&&!o.wet?[{id:'f'+(o.n??=++made),type:'Car',wear:3,x:g.x,y:g.y-.5,z:g.z,fx:0,fz:0}]:[]})
// In the way as it lies, for one on foot (rides.js vehicleSolids).
G.fallSolids=out=>{
  for(const o of fallen){
    const {position:g,quaternion:q}=o.holder;if(distance(g)>30)continue
    off.set(0,-o.form.com,0).applyQuaternion(q).add(g)
    out.push({...lain(off,q,o.form.size,o.form.high),ref:o,slot:0,type:'Truck',lies:true})
  }
}
testApi({craftFall:{fallen,fall}})
