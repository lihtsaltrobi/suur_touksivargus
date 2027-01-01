// B1395: the planes at Tallinn airport on the shared timetable (airport-rules.js): six airliners that land, taxi to
// their stands at the pier, are pushed out and take off, and others that stay parked. Also the lamps along the runway.
// B1575: the timetable is Tallinn's own week (flights-rules.js) on the city clock; planes in the air are drawn over the
// whole city while they are this side of the horizon.
import {T,group,sign} from './art.js'
import {plane,shaping,propeller,props,nameplate,looks} from './airport-art.js'
import {ready} from './vessel-model.js'
import {warm} from './bit-by-bit.js'
import {traffic,parked,runway,width,tips,level,stands,away,kinds,flights,hangarStands,serviced} from './airport-rules.js'
import {paint} from './weld.js'
import {datum} from './streets.js'
import {daylightAt,cityEpoch} from './clock.js'
import {clearFar} from './weather.js'
import {binoculars} from './boat-rules.js'
import {mapMarks,toast} from './hud.js'
import * as sound from './sound.js'
import {G,p,w,net,town,outside,camera,distance,onFrame,onSetup,onUi,testApi,afar} from './game.js'

const glow=new T.MeshBasicMaterial({vertexColors:true}),drawn=new Map()
// B1581: the plane a passenger rides (flight.js), from their own copy of its run; it takes the place of that stand's
// plane here. fixed: it says its own height and pitch (in the air past its run).
export const ride={q:null}
let list=[],near=[],lit=false,hit=-9
// B2152: a plane of the airport can be taken (plane.js). The shared city state's key 'air:<id>' says where it is, since when
// (at) and who flies it: 'home' at its stand or on its timetable, 'flown', 'left' somewhere by its pilot, or 'gone': wrecked
// or towed away, until the next plane comes in for that stand. engine: how loud the pilots' jets are here.
export const engine={level:0}
const online=id=>id===net.id?!!G.heli?.air:net.players.some(o=>o.id===id)
const homes=new Map([...parked.map(q=>[q.id,q]),...flights.map((f,i)=>[i,{...kinds[f.kind],id:i,name:f.name,kind:f.kind,look:f.look,x:f.at[0],z:f.at[1]==='N'?2370-kinds[f.kind].length/2:2460+kinds[f.kind].length/2}])])
// B2278: the hangar's two stands hold another plane on another day: the one that stood there when it was taken.
export const homeOf=id=>homes.get(id)??(hangarStands.includes(id)?bayOf(id):undefined)
const bayOf=id=>{const g=serviced(id,net.state['air:'+id]?.at??clockNow());return {...kinds[g.kind],id,name:g.name,kind:g.kind,look:g.look,...g.stand}}
const all=[...homes.keys(),...hangarStands]
export function status(id,s=net.state['air:'+id]){
  if(!s)return 'home'
  if(s.owner!=null)return online(s.owner)?'flown':'home'
  if(s.gone)return typeof id==='number'&&away(id,s.at,clockNow())?'gone':'home'
  return distance(s,homeOf(id))<1?'home':'left'
}
export function takenNow(){
  const t={};for(const i of all)if(typeof i==='number'&&status(i)!=='home')t[i]=net.state['air:'+i].at
  return t
}
// Those left standing somewhere, drawn and solid like the others.
const leftOnes=()=>all.filter(id=>status(id)==='left').map(homeOf).map(q=>{const s=net.state['air:'+q.id];return {...q,id:'left'+q.id,of:q.id,at:s.at,x:s.x,z:s.z,a:s.a,alt:0,pitch:0,bank:0,speed:0,doing:'seisab',standing:true}})
export const nearby=()=>near
export function build(q,to=outside){
  const g=group(to),o={g},{skin,gear,lit:lamps}=plane(q.kind,q.look)
  const add=(geo,m,to=g)=>{const s=new T.Mesh(geo,m);s.userData.tileGeometry=false;to.add(s);return s}
  g.name='lennuk '+q.name;g.rotation.order='YXZ'
  const body=add(skin,paint);body.castShadow=body.receiveShadow=true
  o.gear=add(gear,paint);o.lamps=add(lamps,glow)
  if(q.kind==='prop')o.props=props.map(([x,y,z])=>{const h=group(g,x,y,z);add(propeller(),paint,h);return h})
  if(q.name){
    const [y,from,size,half]=nameplate[q.kind],wide=q.name.length*size*.74,look=looks[q.look]
    for(const d of [-1,1]){
      const m=sign(g,q.name,d*(half+.04),y,-q.length/2+from+wide/2,wide,size,'#0000',look.text)
      m.rotation.set(0,d*Math.PI/2,0);m.rotateX(-(y-(q.kind==='prop'?2.45:3.6))*.22)
    }
  }
  return o
}
// On the ground a plane stands on its wheels; in the air its height counts from the runway, not from the hills.
function settle(q){
  const c=-Math.sin(q.a),s=-Math.cos(q.a),r=q.length*.18,free=Math.min(1,q.alt/8)
  const sky=(town.current(p.x,p.z)?.grid?level(q)-datum:0)+q.alt
  if(free<1&&!town.current(q.x,q.z))return false
  if(free===1){q.y=sky;q.tilt=q.pitch;return true}
  const f=town.height(q.x+c*r,q.z+s*r),b=town.height(q.x-c*r,q.z-s*r)
  q.y=((f+b)/2+.07+q.alt)*(1-free)+sky*free;q.tilt=q.pitch+Math.atan2(f-b,2*r)*(1-free);return true
}
// B2151: in the air too for who flies: both are fast, and one meets them higher up now.
// Solid boxes: the body from the ground up, the wings and the tail high enough to walk under.
const solids=q=>{
  const c=-Math.sin(q.a),n=-Math.cos(q.a),C=Math.cos(q.a),S=Math.sin(q.a),big=q.kind!=='small',wide=q.kind==='prop'?2.7:big?3.9:1.8,out=[]
  const put=(ahead,w,d,from,to)=>out.push({x:q.x+c*ahead,z:q.z+n*ahead,w,d,h:q.y+to,...(from||q.alt>3?{base:q.y+from}:{}),a:q.a,c:C,s:S,plane:q.id})
  put(0,wide,q.length*.94,0,big?q.high*.45:2.6)
  const y=q.kind==='prop'?3.9:q.kind==='small'?1.1:2.4
  put(-q.length*.02,q.span*.94,q.length*.17,y,y+.7);put(-q.length*.43,q.span*.34,q.length*.12,q.kind==='prop'?7:big?4.6:4.3,q.high)
  return out
}
function draw(q,dt){
  if(!ready('planes'))return // B1827: its shapes are on the way
  let o=drawn.get(q.id)
  if(!o){
    if(!warm('plane'+q.kind+q.look,()=>shaping(q.kind,q.look)))return // B1982
    o=build(q);drawn.set(q.id,o)
  }
  const on=q.doing!=='väravas'&&q.doing!=='hoolduses'&&!q.standing
  o.g.position.set(q.x,q.y,q.z);o.g.rotation.set(q.tilt,q.a,q.bank);o.lamps.visible=lit||on&&q.alt>0;o.gear.visible=q.alt<55;o.seen=G.elapsed
  if(o.props&&on)for(const h of o.props)h.rotation.z+=dt*(q.alt||q.speed>20?34:19)
}
function clear(){for(const o of drawn.values())o.g.removeFromParent();drawn.clear()}
// Whoever is on foot or in a car in front of a moving plane is knocked aside.
function strike(q){
  if(q.alt>3||q.speed<2||G.elapsed-hit<3||p.heli||p.dead>0||p.seat||!tips(q).some(([x,z])=>Math.hypot(p.x-x,p.z-z)<2.2)||p.y>q.y+4)return
  hit=G.elapsed
  const c=Math.cos(q.a),s=-Math.sin(q.a),side=(p.x-q.x)*c+(p.z-q.z)*s<0?-1:1
  p.x+=c*side*4;p.z+=s*side*4;p.speed=0;G.shake=.6;sound.thud(5)
  if(!p.ride){p.fall=net.now();G.vy=0}
  toast('Lennuväljal on lennukitel eesõigus')
}
const noise={'tõuseb õhku':1,maandub:.6,rajal:.5,'käivitab mootorid':.35,'lükatakse välja':.12,'lükatakse angaari':.05}
// Seconds of the city clock, the same for everyone; a test may hold it still.
let pinned=null
export const clockNow=()=>pinned??(net.now()-(net.epoch??cityEpoch))/1000
onFrame(205,dt=>{
  near=[]
  if(w.game||!town||p.room!=='city'){
    if(drawn.size)clear();lamps(false);if(list.length)sound.roar(0);list=[];return
  }
  const field=p.x>-500&&p.x<10200&&Math.abs(p.z-2700)<1700
  const out=all.some(id=>{const s=status(id);return s==='flown'||s==='left'})
  lit=daylightAt(G.minutes)<.6;list=[...traffic(clockNow(),takenNow()).filter(q=>q.id!==ride.q?.id),...ride.q?[ride.q]:[],...field?parked.filter(q=>status(q.id)==='home'):[],...out?leftOnes():[]];let loud=engine.level,least=ride.q?0:toRunway()
  for(const q of list){
    const d=Math.hypot(camera.position.x-q.x,camera.position.z-q.z),own=distance(q)
    least=Math.min(least,own-q.length/2,d-q.length/2)
    if(!q.standing)loud=Math.max(loud,(noise[q.doing]??(q.speed?.3:0))*Math.max(0,1-Math.hypot(own,q.alt)/650))
    if(d>(G.bino?clearFar*binoculars.fog:clearFar+10)+q.length/2||!(q.fixed||settle(q)))continue
    draw(q,dt)
    if(own<(p.heli?150:70)&&(q.alt<40||p.heli)){near.push(q);if(q!==ride.q){G.walls.push(...solids(q));if(q.speed)strike(q)}}
  }
  sound.roar(loud)
  for(const [id,o] of drawn)if(o.seen!==G.elapsed){o.g.removeFromParent();drawn.delete(id)}
  lamps(field)
  // B1982: at rest while no plane is near enough to be seen or heard (650 m, and they fly 80 m/s) nor the runway's lamps.
  if(out)return
  return afar(least,G.bino?clearFar*binoculars.fog+100:750)
})
// ---- Lamps: white along the runway, green where it begins and red where it ends. In pieces of 300 m.
const [wx,wz,ex,ez]=runway,long=Math.hypot(ex-wx,ez-wz),ux=(ex-wx)/long,uz=(ez-wz)/long,pieces=[],step=60
const bulbs=new T.BoxGeometry(.5,.4,.5)
// How far the camera is from the runway.
function toRunway(){
  const x=camera.position.x-wx,z=camera.position.z-wz,k=Math.max(0,Math.min(long,x*ux+z*uz))
  return Math.hypot(x-ux*k,z-uz*k)
}
function lamps(on){
  const n=Math.ceil(long/300)
  for(let i=0;i<n;i++){
    const d=(i+.5)*300,x=wx+ux*d,z=wz+uz*d,close=on&&lit&&Math.hypot(camera.position.x-x,camera.position.z-z)<(G.bino?1300:440)
    if(pieces[i])pieces[i].visible=close
    if(pieces[i]||!close)continue
    const all=[]
    for(let e=i*300;e<Math.min(long+1,(i+1)*300);e+=step)for(const s of [-1,1])all.push([e,s*(width/2+1.4),0xfff3cf])
    if(i===0||i===n-1)for(let s=-20;s<=20;s+=4)all.push([i?long+2:-2,s,0x46ff7a],[i?long+3.5:-3.5,s,0xff4a3a])
    const at=all.map(([e,s,c])=>[wx+ux*e-uz*s,wz+uz*e+ux*s,c])
    if(!at.every(([X,Z])=>town.current(X,Z)?.g))continue
    const m=new T.InstancedMesh(bulbs,new T.MeshBasicMaterial({fog:false}),at.length),put=new T.Matrix4(),tint=new T.Color()
    at.forEach(([X,Z,c],k)=>{m.setMatrixAt(k,put.makeTranslation(X,town.height(X,Z)+.2,Z));m.setColorAt(k,tint.setHex(c))})
    m.computeBoundingSphere();m.userData.tileGeometry=false;outside.add(m);pieces[i]=m
  }
}
// The airport's own cars wait for a plane that moves or stands in their way.
onSetup(()=>{town.movers.push(()=>near.filter(q=>q.alt<3).flatMap(q=>[-.42,-.2,0,.2,.42,.6].map(f=>({x:q.x-Math.sin(q.a)*q.length*f,z:q.z-Math.cos(q.a)*q.length*f,y:q.y,a:q.a,ride:true,hard:true,claim:true,half:f===0?q.span*.4:2.6}))))})
const mark={x:4250,z:2400,color:0x1fa37a,icon:'✈',label:'Lennuväli · seisva lennuki saab ära viia'}
onUi(465,()=>{if(!mapMarks.includes(mark))mapMarks.push(mark)})
testApi({airport:{get list(){return list},get near(){return near},get drawn(){return [...drawn.keys()]},solids,
  get time(){return clockNow()},at:t=>traffic(t,takenNow()),pin(t){pinned=t},look(pitch){G.pitch=pitch},
  // The first moment from `from` on when a plane passes the test, and that plane.
  next(test,from=clockNow(),span=2700){for(let t=from;t<from+span;t+=1){const q=traffic(t).find(test);if(q)return {t,q}}return null}}})
