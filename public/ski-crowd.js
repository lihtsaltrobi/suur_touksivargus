// B1888: what moves on the ski slope near by: the chairs and bars on their cables with skiers on some of them, the wheels
// and the carpets, skiers on the pistes, snow from the guns; and the clock of the slalom. All of it is a handful of
// instanced meshes that exist only within `reach` of a slope. Everyone sees the same: the places come from the shared
// clock (net.now()). A lift with a player on it runs at the player's speed and its chairs shift until one is theirs.
import {T} from './art.js'
import {areas,liftAt,skiing} from './ski.js'
import {kickers} from './ski-kickers.js'
import {kindOf,typeOf,loop,onLoop,countOf,cable,riding,types} from './ski-lift-rules.js'
import {hills,guns,crowd,onLine,courses,start,step,result} from './ski-park.js'
import {clothes,flood} from './ski-hills.js'
import {litAt} from './lit-rules.js'
import {deep} from './light-rules.js'
import {daylightAt} from './clock.js'
import {shape,instances,has,load,rgb} from './ski-model.js'
import {accentOf,ropeShape,ropeFrom,ropeAhead} from './ski-lift-pose.js'
import {puff} from './puffs.js'
import {now as season} from './season.js'
import {G,onFrame,testApi,p,w,net,town,scene,camera,slope,floor,seldom} from './game.js'

const reach=1000,seen=520 // metres from the camera: a slope lives, one of its things is drawn
let hill=null
const m4=new T.Matrix4(),at=new T.Vector3(),size=new T.Vector3(1,1,1),turn=new T.Quaternion(),flat=new T.Euler(0,0,0,'YXZ'),up=new T.Vector3(0,1,0),way=new T.Vector3(),ahead=new T.Vector3(),spot={}
const chance=(a,b)=>{const v=Math.sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v)}

function build(area){
  const g=new T.Group();g.name='Suusatajad';const dress=accentOf(area),lifts=area.lifts.map((q,n)=>({q,n,kind:kindOf(q),type:typeOf(q),shift:0,ground:null}))
  const count=kind=>lifts.filter(l=>l.kind===kind).reduce((s,l)=>s+countOf(l.q),0)
  const mesh={},make=(name,geo,n,figure,cast)=>{if(!n)return;const m=mesh[name]=instances(geo,n,figure);m.castShadow=!!cast;g.add(m)}
  const chairs=count('chair'),tbars=count('tbar'),plates=count('plate'),carpets=lifts.filter(l=>l.kind==='carpet')
  make('chair',shape('chair',dress),chairs,false,true);make('sit',chairs&&shape('sit',null,true),chairs,true,true)
  make('tbar',shape('tbar',dress),tbars);make('plate',shape('plate',dress),plates)
  make('ttow',tbars&&shape(['ttow','tgear'],dress,true),Math.ceil(tbars/3),true,true);make('ptow',plates&&shape(['ptow','pgear'],dress,true),Math.ceil(plates/3),true,true)
  make('rope',ropeShape(),Math.ceil((tbars+plates)/3))
  make('cwheel',shape('cwheel',dress),chairs&&2);make('dwheel',shape('dwheel',dress),2*lifts.filter(l=>l.kind==='tbar'||l.kind==='plate').length)
  make('cleat',shape('cleat'),carpets.reduce((s,l)=>s+Math.ceil(l.q.length/l.type.every),0))
  make('ride',shape('ride',null,true),hills[area.name].skiers,true,true)
  scene.add(g)
  return {area,g,mesh,lifts,guns:guns(area),due:0,course:courses.find(c=>c.area===area)||null}
}
function drop(){if(hill){for(const m of Object.values(hill.mesh)){m.geometry.dispose();m.dispose()}hill.g.removeFromParent()}hill=null}

const visible=(x,z,far=seen)=>{const dx=x-camera.position.x,dz=z-camera.position.z;return dx*dx+dz*dz<far*far&&dx*ahead.x+dz*ahead.z>-25}
// One more of a mesh at x, y, z, facing a, its nose up by pitch, leaning.
function put(mesh,x,y,z,a,pitch=0,lean=0,look=-1){
  const i=mesh.count
  if(i>=mesh.instanceMatrix.count)return
  mesh.setMatrixAt(i,m4.compose(at.set(x,y,z),turn.setFromEuler(flat.set(pitch,a,lean)),size.set(1,1,1)))
  if(look>=0){const {top,low}=clothes(look);mesh.geometry.attributes.topColor.setXYZ(i,...rgb(top));mesh.geometry.attributes.lowColor.setXYZ(i,...rgb(low))}
  mesh.count++
}
// The snow under a lift every 2 m, asked once in a while: chairs ask for it every frame.
function groundOf(l,d){
  if(!l.ground||G.elapsed>l.fresh){l.ground=new Float32Array(Math.ceil(l.q.length/2)+2).fill(NaN);l.fresh=G.elapsed+12}
  const y=i=>{
    if(Number.isNaN(l.ground[i])){const p=liftAt(l.q.line,Math.min(l.q.length,i*2));if(!town.current(p.x,p.z)?.built)return NaN;l.ground[i]=floor(p.x,p.z)}
    return l.ground[i]
  }
  const i=Math.floor(d/2),a=y(i),b=y(i+1);l.pitch=Math.atan2(b-a,2)
  return a+(b-a)*(d/2-i)
}
// The players this lift takes up: metres up the line and speed, into `riders`.
const riders=[]
function gather(area){
  riders.length=0
  const me=slope.taken;if(me)riders.push({q:me.lift,d:me.d,speed:me.speed})
  if(p.room==='city')for(const q of w.others)if(q.room==='city'&&!q.seat&&(skiing(q.ride)||!q.ride)&&Math.hypot(q.x-area.x,q.z-area.z)<900){
    const on=riding(area,q,floor)
    if(on&&(q.ride||kindOf(on.q)==='chair'||q.speed>7.5))riders.push({q:on.q,d:on.d,speed:q.speed})
  }
}
function move(l,now,dt){
  const {q,type,kind}=l,every=kind==='carpet'?type.every:loop(q)/countOf(q)
  let r=null;for(const o of riders)if(o.q===q&&(!r||o.speed>r.speed))r=o
  if(r&&kind!=='carpet'){
    // As fast as the rider, and the nearest chair catches up with theirs.
    l.shift+=(r.speed-type.calm)*dt
    const off=r.d-(type.calm*now+l.shift),e=off-every*Math.round(off/every)
    l.shift+=e*Math.min(1,dt*5)
  }
  return {phase:(type.calm*now+l.shift)%(kind==='carpet'?every:loop(q)),every}
}
const taken=(q,d)=>{for(const o of riders)if(o.q===q&&Math.abs(o.d-d)<6)return true;return false}
function lift(l,mesh,now,dt){
  const {q,n,kind,type}=l,{phase,every}=move(l,now,dt)
  if(kind==='carpet'){
    for(let d=phase;d<q.length;d+=every){
      const p=liftAt(q.line,d);if(!visible(p.x,p.z,90))continue
      const y=groundOf(l,d);if(y===y)put(mesh.cleat,p.x,y+.2,p.z,p.a,l.pitch)
    }
    return
  }
  const c=kind==='chair',wheel=mesh[c?'cwheel':'dwheel'],r=type.radius
  for(const d of [0,q.length]){const p=liftAt(q.line,d),x=p.x+Math.cos(p.a)*r,z=p.z-Math.sin(p.a)*r;if(visible(x,z,220))put(wheel,x,cable(q,d),z,p.a-phase/r)}
  const total=countOf(q)
  for(let k=0;k<total;k++){
    onLoop(q,phase+k*every,spot)
    if(!visible(spot.x,spot.z))continue
    if(spot.up&&taken(q,spot.d))continue // the rider's own (ski-lift-pose.js) hangs here
    const going=spot.up&&spot.d>2&&spot.d<q.length-2,seed=chance(k+1,n+3)
    if(c){
      const sway=Math.sin(now*1.3+k)*.03
      put(mesh.chair,spot.x,spot.y,spot.z,spot.a,sway)
      if(going&&seed<.6)for(const s of seed<.3?[-.31,.31]:[seed<.45?-.31:.31])
        put(mesh.sit,spot.x+Math.cos(spot.a)*s,spot.y-types.chair.seat,spot.z-Math.sin(spot.a)*s,spot.a,0,0,Math.floor(seed*97)+(s>0?5:0))
      continue
    }
    if(going&&seed<.3){
      const y=groundOf(l,spot.d);if(y!==y)continue
      const h=l.pitch,cs=Math.cos(h),sn=Math.sin(h),tow=mesh[kind==='tbar'?'ttow':'ptow'],had=tow.count
      put(tow,spot.x,y+.08,spot.z,spot.a,h,0,Math.floor(seed*97))
      if(tow.count===had)continue
      const ry=ropeFrom[0]*cs-ropeFrom[1]*sn,rz=ropeFrom[0]*sn+ropeFrom[1]*cs,fx=-Math.sin(spot.a),fz=-Math.cos(spot.a),i=mesh.rope.count
      if(i>=mesh.rope.instanceMatrix.count)continue
      way.set(fx*ropeAhead,cable(q,Math.min(q.length,spot.d-rz+ropeAhead))-y-.08-ry,fz*ropeAhead);const long=way.length()
      mesh.rope.setMatrixAt(i,m4.compose(at.set(spot.x-fx*rz,y+.08+ry,spot.z-fz*rz),turn.setFromUnitVectors(up,way.normalize()),size.set(1,long,1)));mesh.rope.count++
    }else put(mesh[kind],spot.x,spot.y,spot.z,spot.a)
  }
}
const one={},two={}
function skiers(area,mesh,now){
  for(let n=0;n<hills[area.name].skiers;n++){
    if(!crowd(area,n,now,kickers,one))continue
    const a=onLine(area,one.i,one.at,one.aside);if(!visible(a.x,a.z)||!town.current(a.x,a.z)?.built)continue
    // Where they go next gives the heading, how the heading changes the lean.
    const next=crowd(area,n,now+.35,kickers,two);if(!next)continue
    const b=onLine(area,two.i,two.at,two.aside),far=crowd(area,n,now+.7,kickers,two),c=far?onLine(area,two.i,two.at,two.aside):null
    const yaw=Math.atan2(a.x-b.x,a.z-b.z),then=c?Math.atan2(b.x-c.x,b.z-c.z):yaw,bend=then-yaw-2*Math.PI*Math.round((then-yaw)/2/Math.PI)
    const y=floor(a.x,a.z),d=Math.hypot(b.x-a.x,b.z-a.z)||1
    put(mesh.ride,a.x,y+.09,a.z,yaw,Math.atan2(floor(b.x,b.z)-y,d),Math.max(-.4,Math.min(.4,bend*1.3)),n*3+1)
  }
}
// ---- The slalom's clock.
const run=start(),from={x:0,z:0};let had=false
const record=area=>'slaalom '+area.name
function race(c,dt){
  if(!skiing(p.ride)||slope.lifting||p.room!=='city'){had=false;Object.assign(run,start());return}
  const jumped=Math.hypot(p.x-from.x,p.z-from.z)>6,was=run.on
  if(had&&!jumped){
    const done=step(run,c,from,p,dt)
    if(run.on&&!was)G.onSki?.('note',{text:['Aeg läks käima','Sõida väravatest läbi'],seconds:2.2,look:'hint'})
    if(done){
      let best=null;try{best=+localStorage.getItem(record(c.area))||null;if(best==null||done.time<best)localStorage.setItem(record(c.area),done.time.toFixed(2))}catch{}
      G.onSki?.('note',{text:result(done,best),seconds:7,look:'total'})
    }
  }else Object.assign(run,start())
  from.x=p.x;from.z=p.z;had=true
}
function blow(dt){
  if(season.season!=='winter')return
  for(const g of hill.guns){
    if(!visible(g.x,g.z,75))continue
    hill.due+=dt*9
    for(;hill.due>=1;hill.due--){const v=6+3*Math.random();puff('snow',g.x-Math.sin(g.a)*1.1,floor(g.x,g.z)+2.4,g.z-Math.cos(g.a)*1.1,-Math.sin(g.a)*v,-Math.cos(g.a)*v,2.2)}
  }
}
onFrame(299,dt=>{
  const cam=camera?.position,city=cam&&!w.game&&p.room==='city'
  let area=null
  if(city)for(const a of areas)if(Math.abs(a.x-cam.x)<reach&&Math.abs(a.z-cam.z)<reach){area=a;break}
  if(hill&&hill.area!==area)drop()
  if(!area)return seldom // a slope lives a kilometre off, its things are drawn from half of that
  if(!has()){load();return}
  hill??=build(area)
  const {mesh}=hill,now=net.now()/1000
  camera.getWorldDirection(ahead);ahead.y=0;ahead.normalize()
  for(const k in mesh)mesh[k].count=0
  flood(litAt(G.minutes)*(.4+.6*deep(daylightAt(G.minutes))))
  gather(area)
  for(const l of hill.lifts)lift(l,mesh,now,dt)
  skiers(area,mesh,now)
  for(const k in mesh){
    const m=mesh[k];m.visible=m.count>0
    if(!m.count)continue
    m.instanceMatrix.needsUpdate=true
    if(m.geometry.attributes.topColor)m.geometry.attributes.topColor.needsUpdate=m.geometry.attributes.lowColor.needsUpdate=true
  }
  blow(dt)
  if(hill.course)race(hill.course,dt)
})
testApi({hill:{get area(){return hill?.area.name||null},get counts(){return hill?Object.fromEntries(Object.entries(hill.mesh).map(([k,m])=>[k,m.count])):null},get slalom(){return {...run}},get lifts(){return hill?.lifts.map(l=>({kind:l.kind,shift:l.shift}))}}})
