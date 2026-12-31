// B1800: herds of cows, sheep and horses on the meadows and fields outside the towns (herd-rules.js: where, which and what they do,
// the same for everybody; herds-art.js: how they look). Within `near` each has its own pose, further off all of a kind are one draw
// of a plain shape. They step aside for people and cars and run from shots and horns; nobody can hurt them. Horses with a
// saddle are riding.js's: it says which of them are out (hold) and draws the ones close by itself.
import {headingOf} from './facing.js'
import {T,group,box,batch} from './art.js'
import {floors,kept} from './clearings.js'
import {solid} from './city.js'
import {waterbed} from './sea.js'
import {covered} from './balta.js'
import {within} from './roadway.js'
import {distance as lineDistance} from './shapes.js'
import {cityMinutes,daylightAt} from './clock.js'
import {heard} from './animal-fear.js'
import {G,scene,camera,onFrame,onSetup,testApi,p,w,net,town,everybody,seldom} from './game.js'
import {MARGIN} from './rest-rules.js'
import {herdAt,panels,gateOf,sides,animal,kinds,scares,louds,flee,settle,hash,sleep} from './herd-rules.js'
import {soft} from './cow-tip-rules.js'
import {pools,ready,step,sizeOf,tintOf} from './herds-art.js'
import {calls} from './horse-sound.js'

export const near=75,far=520
const wood=0x8d7a62,HIGH=1.12
// ---- The ground: found while its tile is built, kept clear of trees; the fence goes into the tile's own boxes.
const freeOn=t=>(x,z,r)=>{
  if(kept(t,x,z)||covered(x,z,r))return false
  for(const o of t.ways)if(lineDistance(o.line,x,z,r+o.width/2)<r+o.width/2)return false
  for(const l of t.rails)if(lineDistance(l,x,z,r+3)<r+3)return false
  for(const l of t.trams||[])if(lineDistance(l,x,z,r+3)<r+3)return false
  for(const b of t.blocks)if(within(b.line,x,z)||lineDistance(b.line,x,z,r+8)<r+8)return false
  for(const s of t.solids)if(!s.line&&Math.hypot(s.x-x,s.z-z)<r+Math.max(s.w,s.d)/2)return false
  for(const v of t.rides)if(Math.hypot(v.x-x,v.z-z)<r+3)return false
  if(waterbed(t,x,z))return false
  for(const k of [.55,1])for(let i=0;i<12;i++){const a=i*Math.PI/6,u=x+Math.cos(a)*r*k,v=z+Math.sin(a)*r*k;if(waterbed(t,u,v)||kept(t,u,v))return false}
  return true
}
const extra=[] // herds of the mission (horse-thief.js) and others at a fixed place: {id,x,z,...} as herdAt makes them
export const addHerd=h=>{extra.push(h);return h}
const owns=(t,x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
floors.push(t=>{
  if(!t.blocks||!ready())return
  const h=extra.find(h=>owns(t,h.x,h.z))||herdAt(t.x,t.z,t.cover,t.blocks.length,freeOn(t))
  t.herd=h&&{...h,left:Array.from({length:h.n},()=>({x:0,z:0,vx:0,vz:0,until:0,on:false,a:null,way:0,px:NaN,pz:NaN,y:0,deep:0,woken:0,tip:false,act:false}))}
  if(!h)return
  t.keep.push([h.x,h.z,h.r+2.5])
  if(!h.fence)return
  const g=group(t.g)
  for(const q of panels(h)){
    const y=t.height(q.x,q.z),y0=t.height(q.x0,q.z0),y1=t.height(q.x1,q.z1),tilt=Math.atan2(y1-y0,q.len)
    for(const [x,z,v] of [[q.x0,q.z0,y0],[q.x1,q.z1,y1]])box(g,wood,x,v+.55,z,.12,1.3,.12)
    for(const up of [.95,.5]){const b=box(g,wood,q.x,(y0+y1)/2+up,q.z,.05,.11,Math.hypot(q.len,y1-y0));b.rotation.set(-tilt,q.a,0,'YXZ')}
    t.solids.push({...solid(q.x,q.z,.16,q.len,y+HIGH,q.a),paddock:h.id})
  }
  // The gate of the one that can be shut (horse-thief.js moves it): its top goes down when it opens.
  if(h.shut){const q=gateOf(h),y=t.height(q.x,q.z)+HIGH;t.herd.shutter={...solid(q.x,q.z,.16,2*h.r*Math.sin(Math.PI/sides(h.r)),y,-q.a),paddock:h.id,shut:y};t.solids.push(t.herd.shutter)}
  batch(g)
})

// ---- Seen every frame: the near ones, and a few times a second the far ones.
let art=null,made=false
let wished=null // B2206: the night a check asked for
const night=t=>wished??daylightAt(cityMinutes(t*1000,net.epoch))<.35
export const herdNight=night
const holds=[] // (herd, i) -> true when that animal is not there (ridden, or drawn by riding.js)
export const hold=f=>holds.push(f)
// B2206: cow-tip.js draws the cow somebody stands by, and the one that goes over: left[i].tip says so (she is worked out here all the same,
// left[i].at), .act that she does not stand where the rules have her. .deep: how deep she sleeps on her feet; awake until .woken.
const out={},paces=new WeakMap(),movers=[],view=new T.Frustum(),m=new T.Matrix4(),ball=new T.Sphere()
// Where animal i of a herd is now, with what frightened it counted in.
export function whereIs(h,i,into={}){animal(h,i,net.now()/1000,night,into);const q=h.left?.[i];if(q?.on){into.x+=q.x;into.z+=q.z;into.v=Math.hypot(q.vx,q.vz);if(into.does!=='walk')into.does='stand'}return into}
export function* herds(){for(const t of town.tiles.values())if(t.herd)yield t.herd}
const turned=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k
let look=0,call=0,idle=false
function threats(){
  movers.length=0
  for(const q of everybody()){
    if(!Number.isFinite(q.x)||q.room!=='city')continue
    // How fast one on foot goes: a cow lets somebody who sneaks come near.
    let w=paces.get(q);if(!w)paces.set(q,w={x:q.x,z:q.z,at:G.elapsed-1,v:9});const since=G.elapsed-w.at
    if(since>.05){w.v=Math.hypot(q.x-w.x,q.z-w.z)/since;w.x=q.x;w.z=q.z;w.at=G.elapsed}
    const v=Math.abs(q.speed||0),horse=q.ride==='Horse',kind=horse?'horse':q.ride?v>1.5?'car':'walk':q.moving&&q===p&&G.sprint?'fast':'walk'
    movers.push({x:q.x,z:q.z,a:q.a,v:q.ride?v:0,r:scares[kind],foot:!q.ride,sneaks:!q.ride&&w.v<soft})
  }
  for(const {actor,speed,stolen} of town.about.cars)if(!stolen&&speed>2&&Math.abs(actor.position.x-p.x)<near&&Math.abs(actor.position.z-p.z)<near)movers.push({x:actor.position.x,z:actor.position.z,a:actor.rotation.y,v:speed,r:scares.car})
}
function frighten(h,now){
  const k=kinds[h.kind]
  for(const o of movers){
    // From something fast they run off its path, and in time.
    const ahead=o.v>3?o.v*1.3:0
    if(Math.hypot(o.x-h.x,o.z-h.z)>h.r+20+ahead)continue
    for(let i=0;i<h.n;i++){
      const q=h.left[i];if(q.until>now+.4||q.act||h.kind==='lehm'&&(o.sneaks||o.foot&&q.deep>0))continue // whether steps wake her: server/cows.mjs
      animal(h,i,net.now()/1000,night,out)
      const x=out.x+q.x,z=out.z+q.z,sx=-Math.sin(o.a||0),sz=-Math.cos(o.a||0),f=Math.max(0,Math.min(ahead,(x-o.x)*sx+(z-o.z)*sz)),fx=o.x+sx*f,fz=o.z+sz*f
      const d=Math.hypot(x-fx,z-fz)
      if(d<(f?Math.min(o.r,5):o.r)){flee(q,out.x,out.z,fx,fz,o.r<4?k.run*.45:k.run,now);q.until=now+(o.r<4?.9:1.8);q.on=true}
    }
  }
}
// A shot, a blast, a horn (animal-fear.js): all that hear it run.
heard.add((x,z,kind)=>{
  const r=louds[kind];if(!r||w.game)return
  for(const h of herds()){
    const d=Math.hypot(h.x-x,h.z-z);if(d>r+h.r)continue
    for(let i=0;i<h.n;i++){animal(h,i,net.now()/1000,night,out);const q=h.left[i];if(!q.act&&Math.hypot(out.x+q.x-x,out.z+q.z-z)<r){flee(q,out.x,out.z,x,z,kinds[h.kind].run*(.8+.3*hash(i,h.i)),G.elapsed);q.on=true}}
  }
})
export const stats={near:0,far:0,herds:0}
function draw(dt){
  const t=net.now()/1000,now=G.elapsed
  art.clear();stats.near=stats.far=stats.herds=0
  camera.updateMatrixWorld();view.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(const h of herds()){
    const d=Math.hypot(h.x-camera.position.x,h.z-camera.position.z);if(d>far)continue
    ball.center.set(h.x,camera.position.y,h.z);ball.radius=h.r+14;const seen=d<60||(ball.center.y=h.left[0].y||camera.position.y,view.intersectsSphere(ball))
    if(!seen)continue
    stats.herds++
    const tile=town.current(h.x,h.z);if(!tile)continue
    const close=d<near+h.r
    for(let i=0;i<h.n;i++){
      let gone=false;for(const f of holds)if(f(h,i)){gone=true;break}
      if(gone)continue
      const q=h.left[i];if(q.act)continue
      animal(h,i,t,night,out)
      let does=out.does,v=out.v,way=out.way,a=out.a
      if(q.on){
        q.on=settle(q,h,out.x,out.z,now,dt,kinds[h.kind].pace);const s=Math.hypot(q.vx,q.vz)
        out.x+=q.x;out.z+=q.z
        if(s>.05){does='walk';v=s;q.way+=s*dt;way=q.way;a=headingOf(q.vx,q.vz)}else if(does!=='walk')does='stand',a=q.a??a
      }
      q.a=q.a===null||!close?a:turned(q.a,a,Math.min(1,dt*(q.on?7:2.2)))
      if(!(Math.abs(q.px-out.x)+Math.abs(q.pz-out.z)<.12)){q.y=tile.height(out.x,out.z);q.px=out.x;q.pz=out.z}
      if(q.tip){const s=q.at??={};s.x=out.x;s.y=q.y;s.z=out.z;s.does=does;s.way=way;s.v=v;continue}
      if(does==='stand'&&q.deep>0&&close)does=q.deep<.5?'doze':'sleep'
      if(close&&Math.hypot(out.x-camera.position.x,out.z-camera.position.z)<near){art.add(h.kind,does==='walk'?step(h.kind,way,v):does,out.x,q.y,out.z,q.a,sizeOf(h,i),tintOf(h,i));stats.near++}
      else{art.add(h.kind,'far',out.x,q.y-(does==='lie'?.5*kinds[h.kind].height:0),out.z,q.a,sizeOf(h,i),tintOf(h,i));stats.far++}
    }
  }
  art.done()
}
onSetup(()=>{if(ready()){art=pools();scene.add(art.group)}})
onFrame(477,dt=>{
  if(!art)return
  if(w.game||p.room!=='city'){art.group.visible=false;return}
  art.group.visible=true
  // The shapes are made one a frame, ahead of the first herd one comes near.
  if(!made)made=!art.next()
  const now=G.elapsed
  // B1982: no herd that could be seen from here, as in the towns: at rest. The shapes come first all the same.
  let least=Infinity
  for(const h of herds())least=Math.min(least,Math.hypot(h.x-camera.position.x,h.z-camera.position.z),Math.hypot(h.x-p.x,h.z-p.z)-h.r)
  if(least>far+MARGIN){
    if(stats.herds||!idle){art.clear();art.done();stats.near=stats.far=stats.herds=0;idle=true}
    return made?seldom:undefined
  }
  idle=false
  if(now>look){
    look=now+.2;threats()
    for(const h of herds())if(Math.hypot(h.x-p.x,h.z-p.z)<near+h.r+40){
      frighten(h,now)
      if(h.kind==='lehm')for(let i=0;i<h.n;i++){const q=h.left[i];q.deep=q.on||q.woken>net.now()?0:sleep(h,i,net.now()/1000,night)}
      if(now>call&&Math.hypot(h.x-p.x,h.z-p.z)<55){call=now+7+13*Math.random();if(!night(net.now()/1000))calls[h.kind](Math.hypot(h.x-p.x,h.z-p.z))}
    }
  }
  draw(dt)
})
testApi({herds:{wish:v=>{wished=v},list:()=>[...herds()].map(({left,...h})=>h),stats,whereIs,night:()=>night(net.now()/1000),made:()=>made}})
