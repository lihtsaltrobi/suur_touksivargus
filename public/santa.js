// B1937: Santa on the streets round the Old Town, 23–27 December (santa-rules.js has the days, the loop and the clock; the
// server, server/santa.mjs, gives the money and tells when he stops for somebody). The page draws him where the shared clock
// has him, waves, speaks and rings the bells. The model (santa-art.js, models/santa.glb) is fetched when he is first near;
// outside the days nothing runs but one look at the calendar a frame.
import * as S from './santa-rules.js'
import {folk} from './folk.js'
import {solid} from './shapes.js'
import {sign,group,dispose} from './art.js'
import {puff} from './puffs.js'
import {simple} from './lamps.js'
import {daylightAt} from './clock.js'
import {loudness} from './busker-rules.js'
import {heard as through} from './hush.js'
import {hulls} from './thing-rules.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {G,onSetup,onFrame,onPrompt,testApi,ask,p,w,net,town,outside,floor,down,seldom,afar} from './game.js'

const seen=300,gone=360 // metres he is drawn within, and kept until
const at={s:0,v:0,rest:0,at:-1},spot={x:0,z:0,a:0},q={x:0,z:0,a:0}
const mark={id:'santa',x:0,z:0,color:0xc4202b,icon:'🎅',label:S.name}
let art=null,m=null,busy=false,failed=0,on=false,lift=0,nextAt=0,asked=0,phase=0,lastS=null,words=null,waving=0,merry=0,count=0,last='',glitter=0,seat=null,hinted=false,told=false
const gifts=[],ys=[]
const active=now=>net.santa?net.santa.on:S.season(now)
const state=()=>net.santa||S.still
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.swimming&&!down()&&!G.boat&&!G.heli
const now=()=>net.now()

// ---- What he says: over his head in one or two lines, for whoever is near.
function split(text){
  if(text.length<30)return [text]
  let k=text.length>>1;for(let d=0;d<k;d++){if(text[k-d]===' '){k-=d;break}if(text[k+d]===' '){k+=d;break}}
  return [text.slice(0,k),text.slice(k+1)]
}
function say(text,seconds=6){
  last=text
  if(!m)return
  hush();const g=group(m.o,0,0,.36),rows=split(text)
  rows.forEach((s,i)=>sign(g,s,0,2.92+(rows.length-1-i)*.38,0,.155*s.length+.5,.36,'#ffffff','#8f1620',true))
  words={g,until:G.elapsed+seconds}
}
function hush(){if(words){if(words.g.parent)dispose(words.g);words=null}}
const quote=text=>toast('🎅 „'+text+'“')

// ---- What the server says.
function receive(o){
  if(o.gift){
    nextAt=now()+o.next;const text=S.lineOf('gift',o.n+net.id);last=text
    quote(text);sound.ping()
  }
  if(o.wait)nextAt=now()+o.wait
  if(o.error)last=o.error
  if(o.gave&&m){
    waving=G.elapsed+4;merry=G.elapsed+2.5;say(S.lineOf('gift',(o.n||0)+o.gave),7)
    gifts.push({g:art.present(outside,o.gave+(o.n||0)),to:o.gave,t:0})
  }
}
onSetup(()=>{
  net.onSanta=receive
  // The traffic waits behind him and at the crossings he drives over.
  town.movers.push(()=>on&&m?[
    {x:spot.x,y:m.o.position.y,z:spot.z,a:spot.a,ride:true,half:1.8,v:at.v},
    ...S.team.map(d=>{S.pose(at.s+d,.7,q);return {x:q.x,y:m.o.position.y,z:q.z,a:q.a,ride:true,half:1.1,v:at.v}})]:[])
})

// ---- What comes along the street and will not wait: he hops over it (S.hop).
const box=(o,hl,hw,x,z)=>{ // metres from a point to a vehicle's end, a good deal more to its side
  const dx=x-o.x,dz=z-o.z,s=Math.sin(o.a),c=Math.cos(o.a),along=Math.abs(dx*s+dz*c)-hl,across=Math.abs(dx*c-dz*s)-hw-.85
  return Math.max(0,along)+9*Math.max(0,across)
}
function wanted(){
  let high=0
  const look=(o,hl,hw,up,far=0)=>{
    if(Math.abs(o.x-spot.x)>32||Math.abs(o.z-spot.z)>32)return
    let d=Infinity;for(const k of [-.8,.8,...S.team,S.team[1]+.9]){S.point(at.s+k,q);d=Math.min(d,box(o,hl,hw,q.x,q.z))}
    high=Math.max(high,up*S.hop(d-far))
  }
  for(const b of town.transit.bodies())look(b,b.hl,b.hw,S.high,6)
  const car=(o,type,far)=>{const h=hulls[type];look(o,h?h.size[1]/2:2.3,h?h.size[0]/2:.95,Math.min(S.high,(h?.high||1.6)+.45),far)}
  for(const u of w.others)if(u.ride&&u.room==='city')car(u,u.ride,Math.min(6,Math.abs(u.speed||0)*.5))
  if(p.ride)car(p,p.ride,Math.min(6,Math.abs(p.speed||0)*.5))
  // Cars standing in his way (a red light); those behind him wait for him themselves.
  const s=Math.sin(spot.a),c=Math.cos(spot.a)
  for(const {actor:{position,rotation},stolen,type} of town.about.cars){ // B1982: those on the map (traffic-turns.js), not all of the tiles'
    if(stolen||Math.abs(position.x-spot.x)>20||Math.abs(position.z-spot.z)>20)continue
    if((position.x-spot.x)*-s+(position.z-spot.z)*-c>1)car({x:position.x,z:position.z,a:rotation.y},type,-1.5)
  }
  return high
}
// What one on foot bumps into, for rides.js vehicleSolids(): the sleigh and each pair, while they stand on the ground.
export function santaSolids(){
  if(!on||!m||lift>.4||Math.hypot(spot.x-p.x,spot.z-p.z)>16)return []
  const y=m.o.position.y,out=[{...solid(spot.x,spot.z,1.25,3,y+1.3,spot.a),base:y,ref:'santa',slot:0}]
  S.team.forEach((d,i)=>{S.pose(at.s+d,.7,q);out.push({...solid(q.x,q.z,1.5,1.7,y+1.3,q.a),base:y,ref:'santa',slot:i+1})})
  return out
}

// ---- The figures.
const ground=(i,x,z,dt)=>{const y=floor(x,z);return ys[i]=ys[i]===undefined||Math.abs(ys[i]-y)>1?y:ys[i]+(y-ys[i])*Math.min(1,dt*9)}
function open(){
  if(busy||G.elapsed<failed)return
  busy=true
  import('./santa-art.js').then(async a=>{const made=await a.team(outside);busy=false;art=a;if(!on||m)return dispose(made.o);m=made
    // Shot or struck he only shakes his head; the shapes the guns look for stand where he sits.
    seat=group(m.sleigh,0,.55,.36);folk(seat,{name:S.name,talk:false,hit(){const text=S.lineOf('hurt',count++);say(text,5);quote(text)}})
    ys.length=0;lift=wanted()
  }).catch(e=>{busy=false;failed=G.elapsed+20;console.warn('Santa’s sleigh did not load:',e)})
}
function close(){hush();for(const g of gifts.splice(0))dispose(g.g);if(m){dispose(m.o);m=null;seat=null}}
function draw(dt){
  const t=now()/1000,want=wanted();lift+=Math.max(-3.2*dt,Math.min(5.5*dt,want-lift))
  const {o,sleigh,deer}=m,s=Math.sin(spot.a),c=Math.cos(spot.a)
  const y=ground(0,spot.x,spot.z,dt),fore=ground(1,spot.x-s*1.1,spot.z-c*1.1,dt),aft=ground(2,spot.x+s*1.1,spot.z+c*1.1,dt)
  o.position.set(spot.x,y+lift,spot.z);o.rotation.y=spot.a;sleigh.rotation.x=Math.atan2(fore-aft,2.2);sleigh.position.y=(fore+aft)/2-y
  // The legs turn with the metres driven, so no hoof slides; in the air they gallop on.
  let step=lastS===null?0:at.s-lastS;if(Math.abs(step)>10)step=0
  lastS=at.s;const air=Math.min(1,lift),much=Math.max(Math.min(1,at.v/1.6),air);phase+=(step+air*dt*2)*2*Math.PI/2.5
  deer.forEach((d,i)=>{
    const [side,row]=art.places[i];S.pose(at.s+S.team[row],.7,q)
    const x=q.x+Math.cos(q.a)*side*art.apart,z=q.z-Math.sin(q.a)*side*art.apart,h=ground(3+i,x,z,dt)
    const dx=x-spot.x,dz=z-spot.z,bob=art.trot(d,phase+i*.9+row*1.4,much,t,i)
    d.trunk.position.set(dx*c-dz*s,h-y+bob,dx*s+dz*c);d.trunk.rotation.set(0,q.a-spot.a,0)
  })
  // He looks at the nearest one on foot and waves while they come up.
  const near=[p,...w.others].filter(u=>u.room==='city'&&!u.ride).map(u=>({u,d:Math.hypot(u.x-spot.x,u.z-spot.z)})).sort((a,b)=>a.d-b.d)[0]
  let look=0
  if(near?.d<25){const a=Math.atan2(-(near.u.x-spot.x),-(near.u.z-spot.z))-spot.a;look=Math.max(-1.1,Math.min(1.1,Math.atan2(Math.sin(a),Math.cos(a))));if(near.d<16&&(at.v<1||t%9<4))waving=Math.max(waving,G.elapsed+.6)}
  m.wave=(m.wave||0)+((G.elapsed<waving?1:0)-(m.wave||0))*Math.min(1,dt*6);m.look=(m.look||0)+(look-(m.look||0))*Math.min(1,dt*4)
  art.sit(m,t,m.wave,m.look,G.elapsed<merry?1:0);art.harness(m)
  const night=1-daylightAt(G.minutes);art.shine(night)
  // Glitter behind the runners.
  glitter+=dt*(simple()?5:14)*Math.min(1,(at.v+lift*2)/3)
  while(glitter>=1){glitter--;const k=Math.random()<.5?-.5:.5,b=1.3+Math.random()*.6;puff('gleam',spot.x+s*b+c*k,o.position.y,spot.z+c*b-s*k,s*.6,c*.6)}
}
function fly(dt){
  for(const f of [...gifts]){
    f.t+=dt/1.1;const u=f.to===net.id?p:w.others.find(v=>v.id===f.to)
    if(f.t>=1||!u||!m){dispose(f.g);gifts.splice(gifts.indexOf(f),1);if(u&&m)for(let i=0;i<8;i++)puff('gleam',u.x,(u.y||0)+1.1,u.z,0,0,1.3);continue}
    const k=f.t,x=spot.x,y=m.o.position.y+1.7,z=spot.z
    f.g.position.set(x+(u.x-x)*k,y+((u.y||0)+1.1-y)*k+1.6*4*k*(1-k)*.5,z+(u.z-z)*k);f.g.rotation.set(k*3,k*5,0)
  }
}

// ---- The bells: a handful of small ones shaken with the trot, quietly, through the street's own sound (volume and mute).
let ringAt=0
function bells(metres){
  const live=sound.outside(),loud=loudness(metres)
  if(!live||loud<=.01||G.elapsed<ringAt)return
  const going=at.v>.6||lift>.3;ringAt=G.elapsed+(going?.31:2.6+Math.random()*1.5)
  const wall=through('santa',spot.x,spot.z),{ctx,master}=live,t=ctx.currentTime+.02,out=ctx.createGain(),air=ctx.createBiquadFilter()
  air.type='lowpass';air.frequency.value=wall.hz;out.gain.value=loud*wall.level*(going?.05:.028);out.connect(air);air.connect(master)
  let end=0
  for(let i=0;i<(simple()?3:5);i++){
    const o=ctx.createOscillator(),g=ctx.createGain(),from=t+Math.random()*.05,long=.16+Math.random()*.22
    o.type='triangle';o.frequency.value=[2350,2790,3140,3720,4180][i]*(1+(Math.random()-.5)*.03)
    g.gain.setValueAtTime(0,from);g.gain.linearRampToValueAtTime(.5,from+.004);g.gain.exponentialRampToValueAtTime(.001,from+long)
    o.connect(g);g.connect(out);o.start(from);o.stop(from+long+.02);if(from+long>end){end=from+long;o.onended=()=>{out.disconnect();air.disconnect()}}
  }
}

const show=yes=>{const i=mapMarks.indexOf(mark);if(yes&&i<0)mapMarks.push(mark);else if(!yes&&i>=0)mapMarks.splice(i,1)}
// Once a day on a device, and only to somebody in Tallinn.
function news(metres){
  if(told||G.elapsed<8||metres>4000)return
  told=true
  try{const day=String(S.dayOf(now()));if(localStorage.getItem('santa')===day)return;localStorage.setItem('santa',day)}catch{}
  toast(S.notice)
}
onFrame(326.5,dt=>{ // before the camera and the figures of the players
  const time=now(),about=active(time)
  if(about!==on){on=about;show(on);if(!on)close()}
  if(!on)return seldom
  S.place(time,state(),at);S.pose(at.s,1.2,spot);mark.x=spot.x;mark.z=spot.z
  if(p.room!=='city'||w.game){if(m)close();return}
  const d=Math.hypot(spot.x-p.x,spot.z-p.z);news(d)
  if(d>gone){if(m)close();lastS=null;return afar(d,gone)} // B1982: only his mark on the map goes on
  if(!m){if(d<seen&&town.current?.(spot.x,spot.z)?.built)open();return}
  draw(dt);fly(dt);bells(d)
  if(words&&G.elapsed>words.until)hush()
  const reach=S.metres(p.x,p.z,at)
  if(reach<S.near.gift&&p.ride&&Math.abs(p.speed||0)<4&&!hinted&&time>nextAt){hinted=true;toast('🎅 Jõuluvana annab kingituse sellele, kes tuleb jalgsi')}
  if(reach<S.near.gift&&free()&&net.online&&time>=nextAt&&G.elapsed-asked>2.5){asked=G.elapsed;net.send({santa:{gift:true}})}
})
onPrompt(157.8,()=>{
  if(!on||!m||!free()||p.carry||S.metres(p.x,p.z,at)>S.near.talk)return false
  return ask('E','Räägi jõuluvanaga',()=>{
    const left=nextAt-now(),text=left>0&&count%2===0?S.later(left):S.lineOf('hello',count);count++
    waving=G.elapsed+2.5;say(text);quote(text);sound.blip()
  })
})
testApi({santa:{S,get on(){return on},get at(){return {...at,...spot,lift,holding:S.holding(now(),state())}},get state(){return {...state()}},get drawn(){return !!m},get model(){return m},get last(){return last},get next(){return nextAt-now()},get words(){return !!words},gifts,
  test:o=>net.send({santa:{test:o}}),
  // Puts him s metres along his loop, for everybody (a test or DEBUG server): the clock is moved so that he drives by there.
  when(s){let best=0,far=Infinity;for(let k=0;k<S.round;k+=.05){const d=Math.abs(S.place(k*1000,S.still).s-s);if(d<far){far=d;best=k}}return Math.round(best*1000)},
  drive(s){this.test({lag:Math.round(now()-this.when(s))});return S.point(s)},
  // Stands still there on this page alone, whatever the clock says, for pictures.
  pin(s){net.santa={on:true,lag:S.hold.ramp/2-this.when(s),from:0,until:1e15};lastS=null;ys.length=0;return S.point(s)},
  ask:()=>net.send({santa:{gift:true}}),receive}})
