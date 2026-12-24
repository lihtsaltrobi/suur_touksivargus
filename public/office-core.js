// B1968 (Rob #23281): the lift and the stairs of Toompuiestee 35 in play. The street door slides open by itself, the
// lift stands behind the lobby's back wall and the stairs beside it, all in the city: no window, no other room. While the
// player is at the openings or behind them this is their room in the city (G.indoor, as interiors.js): its floor is the
// car or the steps, its walls have the openings (office-core-rules.js). Where the car is says the shared clock (lift.js).
// E presses the button one looks at, the number keys press theirs, a finger touches them. Built when somebody is near.
import {T,pedestrian,dispose} from './art.js'
import {solid} from './city.js'
import {local} from './office-lot.js'
import {salon} from './office-rules.js'
import {inside as build} from './office-core-art.js'
import {car,core,wall,well,liftDoor,stairDoor,landing,heights,zone,floorNear,nearestFloor,stairAt,stairOver,walls,aside,inCar,lookedAt,usual,label,panel,buttons,storeys,small,neighbour,isHome} from './office-core-rules.js'
import {lift as shared,ding,ride} from './lift.js'
import {heightOf,seats,opened} from './lift-rules.js'
import {stand} from './bystanders.js'
import {folk,all as people} from './folk.js'
import {loading} from './loading.js'
import {begin} from './build-steps.js'
import * as sound from './sound.js'
import {toast} from './hud.js'
import {G,onFrame,onKey,onPrompt,onSetup,testApi,ask,p,w,net,town,camera,canvas,ui,down} from './game.js'

const NEAR=45,SHOWN=110,angle=-Math.PI/4,s2=Math.SQRT1_2
// The office frame of a point, not rounded (venues.js along() is, to centimetres).
const U=(x,z)=>(x+z)*s2,V=(x,z)=>(z-x)*s2
const lift=shared('t35'),me={u:0,v:0,where:'',n:0},stats={ms:0,frames:0}
let q={f:1,open:0,moving:false,at:0,speed:0},ys=heights(0),y=0,top=0,made=null,music=null,talk=0,wasOpen=true,looked=null,doorway=0,wantDoor=0,asked=0,leida=null,full=false,closer=0
const here=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!G.passenger&&!G.heli&&!G.boat
const put=(u,v)=>{const a=local(u,v);p.x=a.x;p.z=a.z}
const steady=()=>me.where==='car'&&Math.abs(p.y-y)<1.7
const waiting=()=>me.where==='door'&&Math.hypot(me.u-landing.u,me.v-landing.v)<1.75
const standsHere=()=>q.at!==null&&q.at===me.n&&q.open>.5

// ---- The room in the city.
const rec={id:'toompuiestee-35',where:'',lit:0,y0:0,h:3,houses:new Set(),solids:[],door:null,text:'',
  floor(x,z){
    const u=U(x,z),v=V(x,z)
    if(u<wall-.02&&u>core.u0&&v>core.v0&&v<core.v1){
      if(v>(car.v1+well.v0)/2)return stairAt(u,v,p.y)
      return Math.abs(y-p.y)<1.7?y:ys[nearestFloor(p.y,top)]
    }
    if(u<wall-.02||u>-5||v<-1||v>6)return undefined
    return me.n===0?Math.max(town.height(x,z),0):ys[me.n]-.09
  },
  // The camera goes up and down with the car, not after it (view.js).
  get carries(){return me.where==='car'&&q.moving},
  // In the car the camera comes in too, so that the panel is seen and not the doorway: how far behind it has room.
  arm(at,vx,vz){
    if(!closer)return Infinity
    const du=U(vx,vz),dv=V(vx,vz),u=U(at.x,at.z),v=V(at.x,at.z),room=(d,lo,hi,s)=>d>1e-3?(hi-s)/d:d<-1e-3?(lo-s)/d:9
    return Math.max(.24,Math.min(room(du,car.u0+.14,car.u1-.14,u),room(dv,car.v0+.14,car.v1-.14,v)))+(1-closer)*3
  },
  // The camera over the steps and under those above (view.js).
  within(x,z,h){
    const u=U(x,z),v=V(x,z)
    if(me.where!=='stairs'||u>well.u1||u<well.u0)return h
    return Math.max(stairAt(u,v,p.y+1)+.45,Math.min(h,stairOver(u,v,p.y+.3)-.3))
  }}
const riders=()=>{let n=0;for(const o of net.players)if(o.id!==net.id&&o.room==='city'&&!o.ride&&Math.abs(o.y-y)<2.5&&inCar(U(o.x,o.z),V(o.x,o.z)))n++;return n}
// After the other rooms (interiors.js 195 to erm-hall.js 197), before the walls are picked (rides.js, 200).
onFrame(198,()=>{
  me.u=U(p.x,p.z);me.v=V(p.x,p.z)
  const t=Math.abs(p.x)<60&&Math.abs(p.z)<60&&town.current(0,0),c=t?.officeCore
  if(!c||!here()){me.where='';if(G.indoor===rec)G.indoor=null;rec.where='';return}
  if(top!==c.top){top=c.top;ys=heights(top)}
  q=lift.pose();y=heightOf(lift.state,q,ys)
  me.where=G.indoor&&G.indoor!==rec?'':zone(me.u,me.v,p.y,top)
  if(!me.where){if(G.indoor===rec)G.indoor=null;rec.where='';return}
  me.n=floorNear(p.y,top)??nearestFloor(p.y,top)
  rec.houses=c.set??=new Set(c.behind)
  const inside=me.where==='car',mine=inside?Math.abs(p.y-y)<1.7&&q.at!==null:q.at===me.n
  full=!inside&&mine&&riders()>=seats
  rec.solids=walls(p.y,top,{shut:!mine||q.open<.55||full,car:inside}).map(b=>{const a=local(b.u,b.v);return solid(a.x,a.z,b.w,b.d,b.h,angle)})
  rec.y0=inside?y:me.where==='stairs'?p.y-.09:ys[me.n];rec.h=inside?car.h:3.1
  rec.lit=Math.max(0,Math.min(.8,(-7-me.u)/.8))
  rec.where=me.where;G.indoor=rec
})
// After walking: the car takes along whoever stands in it, dead or alive; nobody stays in the shaft or between the doors.
onFrame(221.4,dt=>{
  if(!me.where||!here())return
  me.u=U(p.x,p.z);me.v=V(p.x,p.z);me.where=zone(me.u,me.v,p.y,top)
  if(me.where==='car'){
    if(Math.abs(p.y-y)>1.7){ // no car here: a saved place in the shaft, a restarted server
      const n=nearestFloor(p.y,top);put(landing.u,landing.v);p.y=ys[n]+.09;G.vy=0;G.grounded=true;me.n=n;net.update();return
    }
    if(q.moving||p.y<y){p.y=y+.09;G.vy=0;G.air=0;G.grounded=true;delete p.jump}
  }
  if(q.open<.5||q.at!==me.n){
    const to=Math.abs(p.y-ys[me.n])<1.7||me.where==='car'?aside(me.u,me.v):null
    if(to&&me.where){const d=to.u-me.u;put(me.u+Math.sign(d)*Math.min(Math.abs(d),4*dt),me.v)}
  }
})
// Everybody in the car stands on its floor, whatever their last message said (sync.js places them at 470).
onFrame(478.6,()=>{
  if(!made?.g.visible||!q.moving)return
  for(const o of net.players){
    if(o.id===net.id||o.room!=='city')continue
    const a=G.actors.get(o.id)
    if(a&&inCar(U(a.position.x,a.position.z),V(a.position.x,a.position.z),-.1)&&Math.abs(a.position.y-y)<4)a.position.y=y+.09
  }
})

// ---- What there is to see and to hear.
const glass=new T.MeshStandardMaterial({color:0xa8cde6,transparent:true,opacity:.3,roughness:.1,depthWrite:false})
let making=null
function visitor(g){
  const {at}=neighbour,o=stand(pedestrian(g,1,{model:1,skin:0,hair:4,hairColor:7,gear:0,fit:[5,6,3,2,1,2],bag:1,jewel:3},true))
  o.position.set(at.u,.09,at.v);o.rotation.y=at.a;folk(o,{name:neighbour.name,lines:neighbour.lines});return o
}
let aboard=false
onFrame(490.4,dt=>{
  // On a phone the line of the work at hand would lie over the panel's buttons.
  if(aboard!==(me.where==='car')){aboard=!aboard;document.body.classList.toggle('inLift',aboard)}
  const t=p.room==='city'&&!loading()&&town.current(0,0),c=t?.officeCore,r=t?.officeRooms
  if(!c||!r){music?.stop();music=null;return}
  const far=Math.hypot(p.x,p.z)
  if(!c.made){
    if(far>NEAR){return}
    if(making?.of!==c)making={of:c,job:build(r.g,c.top,glass)}
    begin();const s=making.job.next();if(!s.done)return
    c.made=s.value;making=null
  }
  made=c.made;made.g.visible=far<SHOWN
  if(!made.g.visible)return
  const from=performance.now()
  top=c.top;ys=heights(top);q=lift.pose();y=heightOf(lift.state,q,ys)
  const inside=steady()&&here()
  lift.tick(me.where==='car');closer=me.where==='car'?Math.min(1,closer+dt/.35):0
  looked=inside&&!q.moving?look():null;if(looked&&looked.to===q.at)looked=null
  made.set(q,y,{lit:lift.lit,looked,floor:me.where==='door'||me.where==='stairs'?me.n:p.y>top-2?2:p.y>10?1:0})
  // The street door: open for anybody within three metres of it.
  if((wantDoor-=dt)<0){wantDoor=.2;doorway=someone()?1:0}
  for(const [i,s] of made.street.entries()){const to=(i?1:-1)*1.72*doorway;s.position.z+=(to-s.position.z)*(1-Math.exp(-dt*7))}
  // The neighbour, now and then.
  const home=far<NEAR&&isHome(G.minutes);if(home&&!leida)leida=visitor(made.g);if(leida)leida.visible=home;if(leida&&!leida.parent)leida=null
  // Sounds.
  const opening=q.open>0&&lift.state.shut==null,near=Math.hypot(me.u-landing.u,me.v-landing.v)
  if(opening&&!wasOpen&&far<30&&Math.abs(p.y-y)<3)ding(inside?0:near)
  wasOpen=opening
  if(q.moving&&inside){music??=ride();music?.speed(q.speed);G.shake=Math.max(G.shake,.018+.02*(1-q.speed))}
  else if(music){music.stop();music=null}
  stats.ms+=performance.now()-from;stats.frames++
})
function someone(){
  const at=(x,z,h)=>h<3&&Math.abs(U(x,z)-6.9)<3.2&&Math.abs(V(x,z))<2.6
  if(here()&&at(p.x,p.z,p.y))return true
  for(const o of net.players)if(o.room==='city'&&at(o.x,o.z,o.y))return true
  for(const o of people){const a=o.actor.position;if(at(a.x,a.z,a.y)&&o.actor.visible)return true}
  return false
}
const ray=new T.Vector3()
function look(){
  camera.getWorldDirection(ray);const c=camera.position
  return lookedAt(U(c.x,c.z),V(c.x,c.z),c.y-y,U(ray.x,ray.z),V(ray.x,ray.z),ray.y)
}

// ---- The buttons.
function press(b){
  if(!b||performance.now()-asked<200)return
  asked=performance.now();sound.tick()
  if(b.bell){ding();return toast(small[3])}
  if(b.said)return toast(b.said)
  if(b.open)return lift.open()
  if(b.to===q.at&&q.open>.5)return toast('Oled juba siin')
  lift.call(b.to)
}
onPrompt(145,()=>{
  if(!me.where||!here()||down()||p.carry)return false
  if(steady()){
    if(q.moving)return ask('E','Räägi ilmast',()=>toast(small[talk++%small.length]))
    const b=looked||usual(q.at??0);return ask('E',label(b),()=>press(b))
  }
  if(waiting()&&!standsHere()){
    if(lift.lit(me.n))return false
    return ask('E',me.n===2?'Kutsu lift · alla':'Kutsu lift',()=>{sound.tick();lift.call(me.n)})
  }
  if(full&&waiting())return ask('E','Lift on täis',()=>toast('Mine trepist või oota järgmist'))
  if(me.where==='stairs'){
    const s=storeys.find(o=>o.name&&Math.abs(p.y-o.y)<.5)
    if(s&&me.v<well.lo&&me.u>well.mid)return ask('E','Koputa · '+s.name,()=>{sound.thud(1);toast(s.said[talk++%s.said.length])})
  }
  return false
})
// The number keys are the car's while one stands in it, before the weapons' and the phone's shortcuts.
onKey(43,e=>{
  const n=/^(?:Digit|Numpad)(\d)$/.exec(e.code)
  if(!n||ui.modal||!steady()||!here()||down())return false
  if(!q.moving)press(buttons.find(b=>b.to!==undefined&&lift.spec.floors[b.to].key===+n[1])||buttons.find(b=>b.said&&b.id===n[1]))
  return true
})
// A finger on a button: the nearest one to where it touched, unless it was turning the view.
const spot=new T.Vector3()
function onScreen(b,box=canvas.getBoundingClientRect()){
  const a=local(panel.u,panel.v-b.v);spot.set(a.x,y+panel.y+b.y,a.z).project(camera)
  return spot.z>1?null:{x:box.left+(spot.x+1)/2*box.width,y:box.top+(1-spot.y)/2*box.height}
}
onSetup(()=>{
  let tap=null
  // On the picture itself or on the thumb stick's half of it, not on a button of the page.
  addEventListener('pointerdown',e=>{tap=e.pointerType==='touch'&&(e.target===canvas||e.target.classList?.contains('stick'))?{id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()}:null})
  addEventListener('pointerup',e=>{
    if(!tap||tap.id!==e.pointerId||performance.now()-tap.t>450||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>14||!steady()||q.moving||ui.modal||down())return
    const box=canvas.getBoundingClientRect();let best=null,d=44
    for(const b of buttons){
      const at=onScreen(b,box),far=at&&Math.hypot(at.x-e.clientX,at.y-e.clientY)
      if(at&&far<d){d=far;best=b}
    }
    press(best)
  })
})
testApi({core:{lift,stats,landing,stairDoor,liftDoor,salon,opened:()=>opened(lift.spec,lift.state),
  get me(){return {...me,y:+p.y.toFixed(2)}},get car(){return {y:+y.toFixed(2),...q,...lift.state}},get looked(){return looked?.id??null},get ready(){return !!made?.g.visible},get music(){return !!music},
  get street(){return made?.street.map(s=>+s.position.z.toFixed(2))},get leida(){return !!leida?.visible},
  screen:id=>onScreen(buttons.find(b=>b.id===id)),press:id=>press(buttons.find(b=>b.id===id)),uv:(x=p.x,z=p.z)=>[+U(x,z).toFixed(2),+V(x,z).toFixed(2)]}})
