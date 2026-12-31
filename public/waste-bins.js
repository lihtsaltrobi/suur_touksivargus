// B2107: the bins of the rounds in sight: where they stand, how they roll in somebody's hand, tip over, are hung on the lift and
// emptied (waste-bin-rules.js, waste-lorry-rules.js). The one in one's own hand moves here at once and the server is told where it was
// let go; another player's follows their figure by the same rules. waste.js has the round itself and says what goes on at each stop.
import {T,dispose,sign} from './art.js'
import {animal} from './animals.js'
import {puff} from './puffs.js'
import * as sound from './sound.js'
import {toast} from './hud.js'
import {show} from './screen.js'
import {inside} from './city.js'
import {surfaceAt,paving} from './surface.js'
import {lay} from './hand-place-rules.js'
import {headingOf} from './facing.js'
import {toWorld} from './props-rules.js'
import {G,w,p,net,outside,down,onSetup,onFrame,onPrompt,onKey,ask,pad,seldom,floor,ui,playerOf} from './game.js'
import * as B from './waste-bin-rules.js'
import * as L from './waste-lorry-rules.js'
import * as R from './waste-rules.js'
import {bin as binModel,bag as bagModel,lidOf,showsLoad} from './waste-art.js'
import {lorryOf,lifts} from './waste-lorry.js'
import {paintOf} from './waste-livery.js'

export const free=()=>p.room==='city'&&!w.game&&!down()&&!p.ride&&!p.seat&&!p.carry&&!p.swimming&&!G.boat&&!G.heli&&!G.passenger
export const send=o=>{if(!net.online){toast('Levi pole');return false}net.send({prygi:o});return true}
// runs: round's id -> {v: the server's words (bins as rows, see server/waste.mjs view), q: the round of its number}; filled by waste.js.
let held=null
// G.pushing: both hands are on a bin (B2108: nobody shady stops one then).
export const runs=new Map(),own={id:0,lift:null,get held(){return held},set held(v){held=v;G.pushing=!!v}}
export const mine=()=>own.id?runs.get(own.id):null
export const row=b=>({st:b[0],by:b[1],x:b[2],z:b[3],a:b[4],kg:b[5],bags:b[6],hits:b[7],out:b[8],squeak:b[9],tidy:b[10],bx:b[11],bz:b[12]})
const drawn=new Map(),loose=[],cats=[],SEE=95
let bar=null,taught={}
onSetup(()=>{
  bar=document.createElement('div');bar.id='wasteLift';bar.hidden=true;bar.innerHTML='<b></b><div><i></i></div>'
  show(bar,'panel')
})
export const teach=(k,text)=>{if(!taught[k]){taught[k]=1;toast(text)}}

// ---- Sounds of the wheels: a clack every half metre, and a squeak that only oil takes away.
function squeak(at){
  const a=sound.outside();if(!a)return
  try{
    const d=Math.hypot(p.x-at.x,p.z-at.z);if(d>45)return
    const t=a.ctx.currentTime,o=a.ctx.createOscillator(),g=a.ctx.createGain(),k=.05/(1+d*d/60)
    o.type='triangle';o.frequency.setValueAtTime(1650+Math.random()*260,t);o.frequency.linearRampToValueAtTime(2250,t+.13)
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(k,t+.03);g.gain.linearRampToValueAtTime(0,t+.17);o.connect(g);g.connect(a.master);o.start(t);o.stop(t+.2)
  }catch{}
}
function rolls(q,b,kg,squeaks,dt){
  q.way=(q.way||0)+Math.abs(b.v)*dt
  if(q.way>.55){q.way=0;const d=Math.hypot(p.x-b.x,p.z-b.z);if(d<25)sound.thud(.16+.3*B.noise(b,kg)/(1+d*.12))}
  if(squeaks&&Math.abs(b.v)>.4&&G.elapsed>(q.cry||0)){q.cry=G.elapsed+Math.max(.24,.75-Math.abs(b.v)*.13);squeak(b)}
}
// What the wheels stand on: '', 'ice', 'snow'; and the jolt of a kerb between two places.
function under(b){const s=surfaceAt(b.x,floor(b.x,b.z,p.y),b.z);return s==='ice'?'ice':s==='snow'?'snow':''}
function step(q,b,hand,dt,kg,ground){
  const h=floor(b.x,b.z,p.y),road=!!paving(b.x,b.z),up=Math.abs(h-(q.h??h)),kerb=q.h===undefined?0:up>.05?Math.min(1,up/.13):road!==q.road?.5:0
  q.h=h;q.road=road;if(kerb&&Math.abs(b.v)>.6)sound.thud(.5+.5*kerb)
  return B.drag(b,hand,dt,kg,{kerb,ground})
}
const stuck=b=>{const y=floor(b.x,b.z,p.y);return G.walls.some(q=>q.h>y+.3&&!(q.base>y+1.1)&&inside(q,b.x,b.z,.27))||G.props.some(q=>q.h>y+.3&&!(q.base>y+1.1)&&inside(q,b.x,b.z,.24))||G.bodies.some(q=>q.h>y+.3&&inside(q,b.x,b.z,.2))}

// ---- One's own bin.
function grab(i){
  const r=mine(),b=r&&row(r.v.bins[i]);if(!b||own.held||!send({grab:i}))return
  own.held={i,b:B.take(b),kg:b.kg,at:performance.now(),q:{}};own.px=p.x;own.pz=p.z;sound.thud(.5)
  teach('grab',b.kg>58?'Raske kast · kõnni rahulikult, pööra laialt':'Kõnni ees, kast tuleb järele')
}
export function letGo(fell=false){
  const h=own.held;if(!h)return
  own.held=null;const b=h.b;send({drop:{x:b.x,z:b.z,a:b.a,...fell&&{fell:1}}})
  const r=mine()?.v.bins[h.i];if(r){r[0]=fell?'tipped':'free';r[1]=0;r[2]=b.x;r[3]=b.z;r[4]=b.a;r.wait=performance.now()}
  if(fell){sound.thud(4);sound.rustle(.7);for(let i=0;i<5;i++)puff('dust',b.x,floor(b.x,b.z,p.y)+.2,b.z,Math.random()-.5,Math.random()-.5,.6);toast(h.kg>B.own+6?'Kast läks ümber · korja kotid üles':'Kast läks ümber')}
}
const dockable=()=>{const r=mine(),h=own.held,v=r&&lorryOf(r.v.ride);if(!h||!v||Math.abs(v.speed)>L.still||r.v.lift&&!r.v.lift.fell)return null;const q=L.lined(v,h.b);return q.far<L.dock.near?{...q,v,empty:!!r.v.bins[h.i][8]}:null}
function dock(){
  const h=own.held,b=h.b;own.held=null;send({dock:{x:b.x,z:b.z,a:b.a}});const r=mine().v.bins[h.i];r[0]='lift';r.wait=performance.now();sound.clang(6)
  own.lift={i:h.i,s:L.fresh(),kg:h.kg,on:false,armed:false,at:performance.now()};teach('lift','Enne serva lase korraks lahti')
}
// A thumb goes to the rim of the stick by itself, and a run with a bin is a bin on its side: before the walk (movement.js, 220).
onFrame(219.64,()=>{if(!own.held)return seldom;if(pad.on)pad.sprint=false})
onFrame(229.6,()=>{
  const h=own.held;if(!h)return seldom
  G.pace=(G.pace??1)*B.pace(h.kg,h.ground)
})
onFrame(343.6,dt=>{
  const h=own.held,r=mine();if(!h&&!own.lift)return seldom
  if(!r){own.held=own.lift=null;return}
  if(h){
    const now=r.v.bins[h.i];if(!free()){letGo();return}
    // Somebody else got it first, or the server said no.
    if(performance.now()-h.at>1500&&(now[0]!=='held'||now[1]!==net.id)){own.held=null;return}
    if(now[5]!==h.kg&&now[5])h.kg=now[5]
    h.ground=under(h.b);const was={...h.b}
    const mx=p.x-own.px,mz=p.z-own.pz,m=Math.hypot(mx,mz);if(m>dt*.25)h.head=headingOf(mx,mz) // the way one goes, also backwards or sideways
    if(h.swing){
      const v=lorryOf(r.v.ride);if(!v){h.swing=null;return}
      h.swing.k=Math.min(1,h.swing.k+dt/L.swingTime((h.kg-B.own)/(B.most-B.own)));Object.assign(h.b,L.swung(v,h.swing.from,h.swing.k),{roll:h.b.roll*.8,rv:0,v:.8,sway:0})
      p.x=h.b.x-Math.sin(h.b.a)*(B.LONG+B.ARM);p.z=h.b.z-Math.cos(h.b.a)*(B.LONG+B.ARM);own.px=p.x;own.pz=p.z;h.head=h.b.a+Math.PI;rolls(h.q,h.b,h.kg,!!now[9],dt)
      if(h.swing.k>=1)dock()
      return
    }
    const over=step(h.q,h.b,{x:p.x,z:p.z,head:h.head??p.a,moving:m>dt*.25},dt,h.kg,h.ground)
    if(stuck(h.b)&&!stuck(was)){
      // Something is in its way: it goes along that, or stays and only turns. One goes no further from it than the arm, but always back.
      const z=h.b.z;Object.assign(h.b,{z:was.z});if(stuck(h.b)){h.b.x=was.x;h.b.z=z;if(stuck(h.b)){h.b.z=was.z;h.b.v=0}}
      const fit=B.LONG+B.ARM,off=Math.abs(Math.hypot(p.x-h.b.x,p.z-h.b.z)-fit);if(off>.2&&off>Math.abs(Math.hypot(own.px-was.x,own.pz-was.z)-fit)){p.x=own.px;p.z=own.pz}
    }
    own.px=p.x;own.pz=p.z;rolls(h.q,h.b,h.kg,!!now[9],dt)
    if(over)letGo(true)
  }
  const l=own.lift
  if(l){
    const b=r.v.bins[l.i],v=lorryOf(r.v.ride)
    if(b[0]!=='lift'&&performance.now()-l.at>1500||!v||!free()&&!l.s.out){own.lift=null;return}
    const at=L.dockAt(v),close=Math.hypot(p.x-at.x,p.z-at.z)<3.6,key=w.keys.has('KeyE');if(!key)l.armed=true // the press that hung it there is not the one that lifts
    const on=key&&l.armed&&close&&!ui.modal
    if(on!==l.on&&!l.s.out){l.on=on;send({lift:on?1:0});if(on)sound.thud(.8)}
    if(!l.s.out){L.raise(l.s,l.on,dt);if(l.s.out){l.fell=net.now();l.told=performance.now();send({lift:2,v:l.s.v});spilled(l.s.spill)}}
    else if(!r.v.lift?.fell&&performance.now()-l.told>900){l.told=performance.now();send({lift:2,v:l.s.v})}
  }
})
function spilled(k){sound.thud(3);sound.rustle(.9);if(k>.02)toast('Liiga kiiresti · osa läks mööda')}
const lifting=()=>own.lift&&!own.lift.s.out?own.lift:null
// The lift under way: how fast it goes, and where that is too fast to tip.
onFrame(477.3,()=>{
  const l=lifting();if(!l||!l.on&&l.s.v<.02&&l.s.y<.02){if(!bar.hidden)bar.hidden=true;return seldom}
  bar.hidden=false;bar.children[0].textContent=l.s.v>L.lift.calm?'Aeglasemalt':l.s.y>.55?'Kohe kaldub':'Tõstuk';bar.className=l.s.v>L.lift.calm?'red':''
  bar.children[1].firstChild.style.left=Math.round(Math.max(0,Math.min(1,l.s.v/L.lift.top))*100)+'%';bar.children[1].style.setProperty('--y',Math.round(l.s.y*100)+'%')
})

// ---- What E does by a bin.
const kicks={}
// The prompt's own key goes no further than its action (actions.js), so what is held is noted here; its keyup lets it go.
onKey(32.6,e=>{if(e.code==='KeyE'&&lifting()&&G.action?.held&&!w.game&&!ui.modal)w.keys.add('KeyE')})
onPrompt(76.42,()=>{
  const r=mine();if(!r||!free())return false
  if(own.held){
    const d=dockable()
    if(d&&d.ok&&!d.empty)return ask('E','Kast tõstukisse',dock)
    if(own.held.swing)return ask('E','Kast keerab',()=>{})
    if(d&&!d.empty&&d.far<L.dock.swing){teach('line','Otse lükatud kast läheb tõstukisse kohe');return ask('E','Keera kast tõstukisse',()=>{own.held.swing={k:0,from:{x:own.held.b.x,z:own.held.b.z,a:own.held.b.a}};sound.thud(.6)})}
    return ask('E','Lase kast lahti',()=>letGo())
  }
  if(own.lift&&!own.lift.s.out){const v=lorryOf(r.v.ride),at=v&&L.dockAt(v);if(at&&Math.hypot(p.x-at.x,p.z-at.z)<3.6){ask('E','Tõstuk · hoia all',()=>{});G.action.held=true;return true}}
  let best=-1,near=R.reach.bin
  r.v.bins.forEach((o,i)=>{const b=row(o);if(b.st==='held'||b.st==='lift')return;const d=Math.hypot(p.x-b.x,p.z-b.z)+(b.out&&b.tidy?9:b.out?.5:0);if(d<near){near=d;best=i}})
  // Bags that fell out come before the bins.
  const spill=r.v.bins.findIndex(o=>o[6]&&Math.hypot(p.x-o[11],p.z-o[12])<2.1);if(spill>=0)return ask('E',r.v.bins[spill][8]?'Viska kott autosse':'Kott tagasi kasti',()=>{send({bag:spill});sound.rustle(.4)})
  // The one that squeaks, when somebody has complained of it.
  const cry=r.v.bins.findIndex((o,i)=>{const b=row(o),q=r.q.stops[r.q.bins[i].stop];return b.squeak&&b.st!=='held'&&b.st!=='lift'&&q.trouble==='naaber'&&r.v.odd[r.q.bins[i].stop]===1&&Math.hypot(p.x-b.x,p.z-b.z)<R.reach.bin})
  if(cry>=0)return ask('E','Õlita ratast',()=>{send({oil:cry});sound.pour(.8);toast('Ratas ei kriuksu enam')})
  if(best<0)return false
  const b=row(r.v.bins[best]),k=r.q.bins[best].stop,t=b.st==='home'&&r.v.odd[k]!==2?r.q.bins[best].trouble:''
  if(b.st==='tipped')return ask('E','Tõsta kast püsti',()=>{send({up:best});sound.thud(.8)})
  if(t==='kass')return ask('E','Ava kaas · keegi krabistab',()=>{send({lid:best})})
  if(t==='kinni')return ask('E',r.v.cold?'Löö jää lahti':'Raputa ratas lahti',()=>{if(performance.now()-(kicks.at||0)<300)return;kicks.at=performance.now();send({kick:best});kicks[best]=G.elapsed;sound.clang(3)})
  if(b.out&&b.tidy)return false
  return ask('E',b.out?'Vii tühi kast tagasi':'Võta kast',()=>grab(best))
})

// ---- Drawing.
function drop(k){const q=drawn.get(k);if(!q)return;dispose(q.m.g);for(const g of q.bags)dispose(g);if(q.tag)dispose(q.tag);drawn.delete(k)}
const box=new T.Vector3(),spots=[[.7,.35],[-.55,.7],[.25,-.75]]
function poseOf(r,q,i,b,dt){
  const id=r.v.id+':'+i,o=drawn.get(id),h=r.v.id===own.id&&own.held?.i===i?own.held:null
  let s=null
  if(h)s=h.b
  else if(b.st==='held'){
    const u=playerOf(b.by===net.id?'me':b.by),g=G.actors.get(b.by===net.id?'me':b.by);if(!u||!g)return {x:b.x,z:b.z,a:b.a,tilt:0,roll:0}
    if(o.by!==b.by){o.by=b.by;o.sim=B.take(o.last||b);o.q={}}
    const mx=o.from?g.position.x-o.from.x:0,mz=o.from?g.position.z-o.from.z:0,m=Math.hypot(mx,mz);if(m>dt*.25)o.head=headingOf(mx,mz);o.from={x:g.position.x,z:g.position.z}
    step(o.q,o.sim,{x:g.position.x,z:g.position.z,head:o.head??g.rotation.y,moving:m>dt*.25},dt,b.kg,under(o.sim));rolls(o.q,o.sim,b.kg,b.squeak,dt)
    s=o.sim
  }
  if(s)return {x:s.x,z:s.z,a:s.a,tilt:.5,roll:s.roll}
  o.by=0
  if(b.st==='lift'){
    const v=lorryOf(r.v.ride),l=lifts.get(r.v.ride);if(v){
      const y=l?l.fell?L.falling(net.now()-l.fell):l.y:0,[up,back,tilt]=L.carry(y),q=toWorld(v.x,v.z,v.a,0,L.dock.back-back);return {x:q.x,z:q.z,y:(v.y??floor(q.x,q.z))+up+.02,a:v.a+Math.PI,tilt:-tilt,roll:0,lift:y}
    }
  }
  // A little life where something is inside, a shake where it is kicked.
  const t=b.st==='home'&&r.v.odd[r.q.bins[i].stop]!==2?r.q.bins[i].trouble:'',beat=kicks[i]&&G.elapsed-kicks[i]<.3?Math.sin((G.elapsed-kicks[i])*40)*.1:0
  return {x:b.x,z:b.z,a:b.a,tilt:0,roll:b.st==='tipped'?1.42:t==='kass'&&G.elapsed%3.1<.5?Math.sin(G.elapsed*34)*.045:beat,cat:t==='kass'}
}
function draw(r,i,dt){
  const id=r.v.id+':'+i,b=row(r.v.bins[i]),q=r.q.bins[i];let o=drawn.get(id)
  const at=o?.last||b;if(Math.hypot(p.x-at.x,p.z-at.z)>SEE&&!(own.held?.i===i)){if(o)drop(id);return}
  if(!o){drawn.set(id,o={m:binModel(outside,r.v.own?paintOf(r.v.own):q.colour,r.v.own),bags:[],last:null,q:{}});o.m.g.name='Prügikast';o.m.g.rotation.order='YXZ'}
  const s=poseOf(r,q,i,b,dt),y=s.y??floor(s.x,s.z,p.y)
  o.last={x:s.x,z:s.z,a:s.a};o.m.g.position.set(s.x,y+.01,s.z);o.m.g.rotation.y=s.a
  const over=s.lift>.5?(s.lift-.5)*3:0
  o.m.set(s.tilt,s.roll,over||(b.out?0:lidOf(b.kg)));o.m.load.visible=!b.out&&showsLoad(b.kg)
  if(s.cat&&G.elapsed%6.2<dt*1.5&&Math.hypot(p.x-s.x,p.z-s.z)<18)sound.bark(true,Math.hypot(p.x-s.x,p.z-s.z))
  while(o.bags.length>b.bags)dispose(o.bags.pop())
  while(o.bags.length<b.bags){const n=o.bags.length,g=bagModel(outside,n+i),x=b.bx+spots[n%3][0],z=b.bz+spots[n%3][1];g.position.set(x,floor(x,z,p.y),z);g.rotation.y=n*2;o.bags.push(g)}
  // A name over the ones still to be fetched at this stop.
  const want=r.v.id===own.id&&b.st==='home'&&Math.hypot(p.x-s.x,p.z-s.z)<60&&Math.hypot(p.x-s.x,p.z-s.z)>3
  if(want&&!o.tag){o.tag=sign(outside,r.q.stops[q.stop].address,s.x,y+1.75,s.z,1.9,.32,'#e8842a','#ffffff',true);o.tag.renderOrder=3}
  if(!want&&o.tag){dispose(o.tag);o.tag=null}
}
// What falls from an emptied bin into the hopper, or out of the lorry at the tip.
export function pour(ride,n=4,out=false){
  const v=lorryOf(ride);if(!v||Math.hypot(p.x-v.x,p.z-v.z)>70)return
  for(let i=0;i<n;i++){const g=bagModel(outside,i),a=toWorld(v.x,v.z,v.a,(Math.random()-.5)*(out?1.5:.5),out?3.9:L.tail-.05),y=(v.y??floor(a.x,a.z))+(out?1.25:2.35),b=toWorld(0,0,v.a,0,out?1.6:-1.5);g.position.set(a.x,y,a.z);loose.push({g,vx:b.x,vz:b.z,vy:out?.4:.9,t:-i*.09,low:out?floor(a.x,a.z)+.1:(v.y??0)+1.1})}
}
export function catOut(at){
  const g=animal(outside,'cat',Math.floor(Math.random()*3)),a=p.a+Math.PI*(.6+Math.random()*.8);cats.push({g,x:at.x,z:at.z,y:.9,vy:1.6,a,t:0});sound.bark(true,2)
}
onFrame(476.4,dt=>{
  if(p.room!=='city'||w.game){for(const k of [...drawn.keys()])drop(k);return seldom}
  for(const [ride] of lifts)if(![...runs.values()].some(r=>r.v.ride===ride&&r.v.lift))lifts.delete(ride)
  for(const r of runs.values()){
    const l=r.v.lift
    if(l){
      const me=r.v.id===own.id&&own.lift?.i===l.b?own.lift:null;let s=me?.s
      if(!s){s={y:l.y,v:l.v,on:l.on,out:0,spill:0};if(!l.fell)L.raise(s,l.on,Math.max(0,Math.min(6000,net.now()-l.at))/1000)}
      const fell=l.fell||me?.fell||0;lifts.set(r.v.ride,{y:s.y,fell});if(fell&&!r.poured){r.poured=true;pour(r.v.ride,r.v.bins[l.b][5]>45?5:3)}if(!fell)r.poured=false
    }
    for(let i=0;i<r.v.bins.length;i++)draw(r,i,dt)
  }
  for(const k of [...drawn.keys()]){const id=+k.split(':')[0];if(!runs.has(id))drop(k)}
  for(let i=loose.length;i--;){const o=loose[i];o.t+=dt;if(o.t<0){o.g.visible=false;continue}o.g.visible=true;o.vy-=9.8*dt;o.g.position.x+=o.vx*dt;o.g.position.z+=o.vz*dt;o.g.position.y+=o.vy*dt;o.g.rotation.x+=dt*5;if(o.g.position.y<o.low||o.t>2){dispose(o.g);loose.splice(i,1)}}
  for(let i=cats.length;i--;){
    const c=cats[i];c.t+=dt;c.vy-=9*dt;c.y=Math.max(0,c.y+c.vy*dt);c.x-=Math.sin(c.a)*4.6*dt;c.z-=Math.cos(c.a)*4.6*dt
    c.g.position.set(c.x,floor(c.x,c.z,p.y)+c.y,c.z);c.g.rotation.y=headingOf(-Math.sin(c.a),-Math.cos(c.a));c.g.userData.animate?.(c.t*4.6,4.6);if(c.t>5){dispose(c.g);cats.splice(i,1)}
  }
  return runs.size||loose.length||cats.length?undefined:seldom
})
// Both hands on the handle, over the walk (470) and the hands (475).
onFrame(476.5,()=>{
  let any=false
  for(const r of runs.values())for(let i=0;i<r.v.bins.length;i++){
    const me=r.v.id===own.id&&own.held?.i===i,by=me?net.id:r.v.bins[i][0]==='held'?r.v.bins[i][1]:0;if(!by)continue
    any=true;const o=G.actors.get(by===net.id?'me':by),b=drawn.get(r.v.id+':'+i);if(!o?.body||!b?.last||o.visible===false)continue
    const {arms,forearms}=o.body.userData.joints;if(!arms||!forearms)continue
    const q=b.last,hx=q.x-Math.sin(q.a)*.6,hz=q.z-Math.cos(q.a)*.6,y=b.m.g.position.y+.86;o.updateMatrixWorld(true)
    const side=Math.cos(q.a+Math.PI-o.rotation.y)>0?1:-1 // pushed: the right hand at the right end; pulled: the other way round
    for(const k of [0,1]){
      const e=(k?1:-1)*(side>0?-1:1)*.19;box.set(hx+Math.cos(q.a)*e,y,hz-Math.sin(q.a)*e)
      arms[k].parent.worldToLocal(box).sub(arms[k].position);lay(arms[k],forearms[k],box)
    }
  }
  // Who rides on the step holds on to the grip beside it.
  for(const [id,s] of [[net.id,p.seat],...net.players.map(q=>[q.id,q.seat])]){
    if(!(s?.at>1))continue;const by=s.with===net.id?'me':s.with;if((by==='me'?p.ride:playerOf(by)?.ride)!==L.type)continue
    const o=G.actors.get(id===net.id?'me':id),v=G.actors.get(by),j=o?.body?.userData.joints;if(!v||!j?.arms||!j.forearms)continue
    any=true;const c=toWorld(v.position.x,v.position.z,v.rotation.y,s.at===2?-1.2:1.2,4.42);o.updateMatrixWorld(true)
    const d=[0,1].map(k=>{j.arms[k].getWorldPosition(box);return Math.hypot(box.x-c.x,box.z-c.z)}),k=d[0]<d[1]?0:1
    box.set(c.x,v.position.y+1.85,c.z);j.arms[k].parent.worldToLocal(box).sub(j.arms[k].position);lay(j.arms[k],j.forearms[k],box)
  }
  if(!any)return seldom
})
