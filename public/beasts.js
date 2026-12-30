// B2103: the wild mammals of beasts-rules.js in the city: they walk, eat, look up, swim and lie on a stone where the town's clock puts them,
// the same for everybody, and run, dive, curl up or glide off from who disturbs them. In winter a trail in the snow leads to them. What
// they share with the birds is in nature-watch.js.
import {T,dispose,painted} from './art.js'
import * as A from './beasts-art.js'
import * as B from './beasts-rules.js'
import * as R from './beast-tracks-rules.js'
import {now as calendar} from './season.js'
import {G,p,w,ui,town,outside,testApi,onPrompt,ask,everybody} from './game.js'
import {releaseMouse} from './input.js'
import {setExtras,post} from './props-rules.js'
import {anyAt,inside} from './shapes.js'
import {iced} from './streets.js'
import {watch,level} from './nature-watch.js'
import {voices} from './beast-voices.js'
import './nature-kiosk.js'

// town.water is where a person swims; an otter swims in a brook a person wades through, and an elk does not graze in it.
const wet=(x,z)=>{if(town.water(x,z))return true;const y=town.waterAt?.(x,z)??null;return y!==null&&y-town.height(x,z)>.1},dry=(x,z)=>!wet(x,z)
const winter=()=>calendar.season==='winter'
// ---- The ground of a place: its trees and houses. Tiles come one after another, so it is asked anew when there are more of them.
function tilesOf(q,R){const l=[];for(const x of [q.x-R,q.x+R])for(const z of [q.z-R,q.z+R]){const t=town.current(x,z);if(t&&!l.includes(t))l.push(t)}return l}
const known=q=>tilesOf(q,q.r+4).reduce((n,t)=>n+(t.props?.length||0)+(t.solids?.length||0)*1000,0)
function survey(o){
  const {q}=o,far=q.r+4;o.known=known(q);o.trunks=[];o.houses=[]
  for(const t of tilesOf(q,far)){
    for(const b of t.props||[])if(Math.hypot(b.x-q.x,b.z-q.z)<far)o.trunks.push(b)
    for(const b of t.solids||[])if(b.line?b.maxX>q.x-far&&b.minX<q.x+far&&b.maxZ>q.z-far&&b.minZ<q.z+far:Math.hypot(b.x-q.x,b.z-q.z)<far+b.w+b.d)o.houses.push(b)
  }
  for(const m of o.list)m.userData.mem={}
}
const half=k=>.18+k.high*.22
// Round a trunk rather than through it.
function dodge(o,s){
  for(const b of o.trunks){
    if(b.w>3||b.d>3)continue
    const r=Math.max(b.w,b.d)/2+half(o.k),dx=s.x-b.x,dz=s.z-b.z,d=Math.hypot(dx,dz)
    if(d<r){const c=d>.01?[dx/d,dz/d]:[1,0];s.x=b.x+c[0]*r;s.z=b.z+c[1]*r}
  }
}
const seatOf=o=>A.seats[o.k.seat]
const base=o=>o.k.seat&&wet(o.q.x,o.q.z)?level(o.q.x,o.q.z)-(iced(o.q.x,o.q.z)?.09:0):town.height(o.q.x,o.q.z)
function settleSeat(o){
  if(!o.seat)return
  o.low=base(o);o.seat.position.y=o.low;const s=seatOf(o);setExtras('beast:'+o.q.id,[post(o.q.x,o.q.z,s.r,o.low+s.h)])
}
// The way the open water lies: a lodge has its ledge there.
function open(q){let x=0,z=0;for(let i=0;i<16;i++){const a=i*Math.PI/8;for(const d of [4,8,14])if(wet(q.x+Math.cos(a)*d,q.z+Math.sin(a)*d)){x+=Math.cos(a);z+=Math.sin(a)}}return Math.atan2(-x,-z)}
// Its own lodge or trunk between it and the eye.
function behind(o,m,eye){
  const s=o.k.seat&&seatOf(o);if(!s||o.k.seat==='rock'||o.k.seat==='stone')return false
  const r=o.k.seat==='lodge'?1.15:s.r*.7,dx=m.position.x-eye.x,dz=m.position.z-eye.z,l=dx*dx+dz*dz||1,u=((o.q.x-eye.x)*dx+(o.q.z-eye.z)*dz)/l
  return u>0&&u<1&&Math.hypot(eye.x+dx*u-o.q.x,eye.z+dz*u-o.q.z)<r&&m.position.y<o.low+s.h
}
function arrive(o){
  const {q,k}=o,season=calendar.season
  if(k.seat){o.seat=A.seat(outside,k.seat,winter());o.seat.position.set(q.x,0,q.z);o.seat.rotation.y=o.face=k.seat==='lodge'?open(q):0;settleSeat(o)}
  for(let i=0;i<B.count(q);i++){const m=A.beast(outside,q.kind,{season,buck:!i});m.rotation.order='YXZ';m.visible=false;o.list.push(m)}
  survey(o);o.fits=k.mode==='swim'?wet:(x,z)=>dry(x,z)&&!anyAt(o.houses,x,z,1)&&!anyAt(o.trunks,x,z,half(k)+.1)
}
function leave(o){if(o.seat){dispose(o.seat);setExtras('beast:'+o.q.id,[])}drop(o)}
function settle(o){settleSeat(o);survey(o)}

// ---- How one moves.
const turned=(from,to,k)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*k
function legs(m,name,x,z){
  const u=m.userData,d=u.px==null?0:Math.hypot(x-u.px,z-u.pz);u.px=x;u.pz=z
  if(d<3)u.went=(u.went||0)+d
  u.pose(name,u.went/A.stride(u.kind,name==='run')*u.rounds[name])
}
// The nose down in four steps and up again; between, a mouthful now and then.
function bite(u,t,dt,eats,side){
  u.down=Math.max(0,Math.min(4,(u.down||0)+(eats?dt:-dt)*5))
  if(u.down>=4)u.pose('eat',3+Math.floor(t*1.6+u.i)%3);else if(u.down>.5)u.pose('eat',Math.floor(u.down)-(u.down<1?0:1))
  else if(side)u.pose('look',side>0?1:0);else u.pose('stand')
}
const leaps={halljanes:1,valgejanes:1,orav:1}
function stands(o,m,s,t,dt,wary){
  const u=m.userData
  if(leaps[o.q.kind]){if(s.does==='eat'&&!wary)u.pose('eat',Math.floor(t*2+u.i)%2);else if(s.does==='look'||wary)u.pose('look',s.side>0?1:0);else u.pose('sit')}
  else bite(u,t,dt,s.does==='eat'&&!wary,s.does==='look'||wary?s.side||1:0)
}
// Somebody near, though not too near: it lifts its head.
function watched(o,m){for(const q of everybody())if((!q.room||q.room==='city')&&Math.hypot(q.x-m.position.x,q.z-m.position.z)<o.k.shy*1.5)return true;return false}
function slope(m,k){const c=Math.cos(m.rotation.y),s=Math.sin(m.rotation.y),l=k.len*.35,{x,z}=m.position;return Math.atan2(town.height(x-s*l,z-c*l)-town.height(x+s*l,z+c*l),l*2)}
function calm(o,m,t,dt){
  const {q,k}=o,u=m.userData,s=B.where(q,u.i,t,o.fits,u.mem),ease=1-Math.exp(-dt*4);m.visible=true
  if(k.mode==='perch'){
    if(s.does==='sit'){m.position.set(q.x+.85,o.low+A.hole-.46,q.z);m.rotation.set(0,s.side*.5,0);u.pose('sit')}
    else{const a=q.i*1.7+(s.side>0?0:.5);m.position.set(q.x+Math.sin(a)*.24,o.low+A.hole-.16+(s.side>0?.18:-.1),q.z+Math.cos(a)*.24);m.rotation.set(0,a,0);u.pose('cling')}
    return
  }
  if(k.mode==='flit'){
    if(s.does==='hang'){m.position.set(q.x,o.low+2.29,q.z-.115);m.rotation.set(0,0,0);u.pose('hang')}
    else{m.position.set(s.x,(wet(s.x,s.z)?level(s.x,s.z):town.height(s.x,s.z))+s.y,s.z);m.rotation.set(0,s.a,Math.sin(t*2.3+u.i)*.4);u.pose('fly',t*22+u.i*2)}
    return
  }
  if(k.mode==='swim'){
    const seal=k.seat==='rock',ice=iced(s.x,s.z),seat=seatOf(o),up=seal||!ice||s.on===1?s.on:0,out=seat.out*s.on
    u.turn=turned(u.turn??s.a,k.seat==='lodge'&&s.does==='rest'?o.face+.25:s.a,ease);m.position.set(s.x-Math.sin(o.face)*out,level(s.x,s.z)*(1-s.on)+(o.low+seat.top)*s.on,s.z-Math.cos(o.face)*out);m.rotation.set(ice?0:Math.sin(t*1.3+u.i)*.025*(1-up),u.turn,0)
    // On the ice a seal slides on its belly and an otter goes on foot.
    if(s.does==='rest')u.pose('rest',Math.floor(t/3.5+u.i)%2);else if(seal&&ice)u.pose('rest');else if(ice&&s.moves)legs(m,'walk',s.x,s.z);else if(ice)u.pose('stand');else u.pose('swim')
    return
  }
  if(o.trunks.length)dodge(o,s)
  if(u.back>0){u.back=Math.max(0,u.back-dt/2);const b=u.back;s.x+=(u.from.x-s.x)*b;s.z+=(u.from.z-s.z)*b}
  u.turn=turned(u.turn??s.a,s.a,ease);m.position.set(s.x,town.height(s.x,s.z),s.z);m.rotation.y=u.turn;u.tilt=turned(u.tilt||0,slope(m,k),ease);m.rotation.x=u.tilt;m.rotation.z=0
  if(s.moves){u.down=0;legs(m,'walk',s.x,s.z)}else stands(o,m,s,t,dt,watched(o,m))
}
// Off: away from who came, round water and houses.
const free=(x,z)=>{const t=town.current(x,z);return !!t&&dry(x,z)&&!anyAt(t.solids,x,z,.8)&&!anyAt(t.props||[],x,z,.45)}
function flees(o,m,t,dt,gone){
  const {k}=o,u=m.userData,c=u.from,r=u.ran||(u.ran={x:c.x,y:c.y,z:c.z,a:u.away,t:0,side:u.i%2?1:-1,went:0})
  r.t+=dt
  if(k.flee==='ball'){m.position.copy(c);m.visible=true;m.rotation.x=0;u.pose('ball');u.back=1;return}
  if(k.flee==='dive'){m.visible=gone<1.3;m.position.set(c.x,c.y-gone*gone*.9,c.z);m.rotation.set(-Math.min(.7,gone*.9),turned(m.rotation.y,r.a,.1),0);if(!iced(c.x,c.z))u.pose('swim');else if(k.seat!=='rock')u.pose('run',t*9);return}
  if(k.flee==='glide'){m.visible=gone<2.4;m.position.set(c.x-Math.sin(r.a)*gone*k.run,c.y-gone*gone*.38,c.z-Math.cos(r.a)*gone*k.run);m.rotation.set(-.12,r.a,0);u.pose('glide');return}
  m.visible=r.went<130&&gone<16;if(!m.visible)return
  const step=k.run*Math.min(1,.3+gone)*Math.min(dt,.1)
  if((r.look=(r.look||0)-dt)<=0){
    r.look=.12;const at=(a,d)=>free(r.x-Math.sin(a)*d,r.z-Math.cos(a)*d);r.to=null
    for(let i=0;i<9&&r.to==null;i++){const a=r.a+(i%2?1:-1)*r.side*Math.ceil(i/2)*.38;if(at(a,2)&&at(a,4.5))r.to=a}
    if(r.to==null)r.to=r.a+r.side*1.2
  }
  r.a=turned(r.a,r.to,1-Math.exp(-dt*7));const x=r.x-Math.sin(r.a)*step,z=r.z-Math.cos(r.a)*step
  if(dry(x,z)){r.x=x;r.z=z}else r.a+=r.side*.5
  r.went+=step;m.position.set(r.x,town.height(r.x,r.z),r.z);u.turn=turned(m.rotation.y,r.a,1-Math.exp(-dt*9));m.rotation.y=u.turn;u.tilt=turned(u.tilt||0,slope(m,k),.1);m.rotation.x=u.tilt;m.rotation.z=0;legs(m,'run',r.x,r.z)
}
function place(o,t,dt){
  if((o.asked=(o.asked||0)+dt)>1){o.asked=0;if(known(o.q)!==o.known)survey(o);if(o.seat&&Math.abs(base(o)-o.low)>.02)settleSeat(o);stale(o)}
  const gone=o.fled?G.elapsed-o.fled:-1
  for(const m of o.list)if(gone>=0)flees(o,m,t,dt,gone);else calm(o,m,t,dt)
  if(o.k.sign&&winter())lay(o)
}

// ---- The trail in the snow: one mesh, laid a few steps in a picture; again when finer ground comes.
const snow=[.50,.58,.71],up=.045
function drop(o){if(o.trail?.mesh){o.trail.mesh.geometry.dispose();o.trail.mesh.removeFromParent()}o.trail=null}
function lay(o){
  const {q}=o,l=o.trail||(o.trail={n:0,at:[],list:[],probe:[],mesh:null,wait:0});if(l.mesh||l.wait>G.elapsed)return
  for(let i=0,end=R.stepsOf(q.kind);i<6&&l.n<end;i++){
    const m=R.along(q,l.n*R.trails[q.kind].step),t=town.current(m.x,m.z);if(!t){l.wait=G.elapsed+1;return}
    if(dry(m.x,m.z)&&!t.solids.some(b=>inside(b,m.x,m.z,.4))&&!anyAt(t.props||[],m.x,m.z,.15)){
      for(const f of R.printsAt(q,l.n))for(const [x,z] of R.flat(f))l.at.push(x-q.x,town.height(x,z)+up-o.y,z-q.z)
      l.list.push({x:m.x,z:m.z,a:Math.atan2(m.ux,-m.uz)});if(l.n%12===0)l.probe.push([m.x,m.z,town.height(m.x,m.z)])
    }
    l.n++
  }
  if(l.n<R.stepsOf(q.kind)||!l.at.length)return
  const g=new T.BufferGeometry(),n=l.at.length,up3=new Float32Array(n),c=new Float32Array(n);for(let i=0;i<n;i+=3){up3[i+1]=1;c.set(snow,i)}
  g.setAttribute('position',new T.Float32BufferAttribute(l.at,3));g.setAttribute('normal',new T.BufferAttribute(up3,3));g.setAttribute('color',new T.BufferAttribute(c,3))
  l.mesh=new T.Mesh(g,painted);l.mesh.position.set(q.x,o.y,q.z);l.mesh.receiveShadow=true;outside.add(l.mesh);l.at=null
}
function stale(o){const l=o.trail;if(l?.mesh&&(!winter()||l.probe.some(([x,z,y])=>Math.abs(town.height(x,z)-y)>.04)))drop(o)}
let foot=null // the print at one's feet: {o, a}
function printHere(){
  foot=null;if(!winter()||p.room!=='city'||w.game||p.ride)return null
  let least=1.8;for(const o of beasts.here.values())if(o.trail?.mesh)for(const s of o.trail.list){const d=Math.hypot(s.x-p.x,s.z-p.z);if(d<least){least=d;foot={o,a:s.a}}}
  return foot
}
function study(){
  if(!foot)return
  const {o,a}=foot;releaseMouse();ui.choose('Jälg lumes',o.k.sign+' Viib '+R.wayTo(a)+'.',[['Selge',()=>{}]],{here:true})
}
onPrompt(88.5,()=>printHere()?ask('E','Uuri jälge',study):false)

const beasts=watch({book:'beast',rules:B,loaded:A.loaded,load:A.load,voices,lights:true,noise:true,tip:'Siin liigub loom. Vaata kiikriga · 8',tipAt:70,hold:'Hoia looma pildis',
  mid:kind=>B.kinds[kind].high*.55,aim:kind=>B.kinds[kind].high*.6,arrive,leave,settle,place,behind})
testApi({beasts:{...beasts,trail:id=>{const l=beasts.here.get(id)?.trail;return l&&{laid:!!l.mesh,list:l.list}},study,get held(){return beasts.held}}})
