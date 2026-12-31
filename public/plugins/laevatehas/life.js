// B2091: what goes on in the hall of the submarine yard (index.js is the room). Everybody sees their own yard; whoever has none sees that of an
// owner who stands there, or the one looked after last ({yard:{front}}). What stands there follows from the server's state (yard.js): the ship
// plate by plate, steel and the engine, who works or waits. E: by the ship weld, by a person talk, at the captain's desk the app.
import {fit} from '../../goal-rules.js'
import {T,box,cyl,orb,group,batch,dispose,pedestrian} from '../../art.js'
import {room,needOf,goes,todo,R as rules,stages} from '../../yard-rules.js'
import {models,clients,surprises,chanceLooks,said,stageName} from '../../yard-lines.js'
import {who,onDuty,comfyOf} from '../../business-staff.js'
import {waiting} from '../../business-parts.js'
import {good,bad,said as shared,surprises as rental} from '../../business-lines.js'
import {rates,dayOf,say} from '../../business-rules.js'
import {vest,staffMenu} from '../../business-people.js'
import {picture,letters} from '../../business-hall.js'
import {view,front as other,live,send,show,load,changed,chanceName} from '../../yard.js'
import {drawSign,colourOf} from '../../crew-art.js'
import {submarine,stateOf,keyOf} from '../../sub-art.js'
import {sparks} from '../../sparks.js'
import {puff} from '../../puffs.js'
import {headingOf,headingTo} from '../../facing.js'
import {stepNpc} from '../../npc-motion.js'
import {releaseMouse} from '../../input.js'
import * as sound from '../../sound.js'
import {G,ui,net,testApi} from '../../game.js'
import {fill,manifest} from './index.js'
import {hall,officeDesk,workAt,waitAt,guestAt,nearShip} from './hall-rules.js'

let w=null,ship=null,key='',cast=[],castKey='',board=null,boardKey='',crane=null,stock=null,stockKey='',weld=null,turns=0,goodbye=0,next=0
const day=()=>dayOf(net.now())
const firm=()=>view?live():other
let b=null // the firm as last looked at, a few times a second
const hit={x:0,y:0,z:0,floor:0,nx:0,nz:0,ux:0,uz:1,normal:2,along:3}

function look(){
  b=firm();const s=b?.ship,st=s?stateOf(s,needOf(s)):null,k=s?keyOf(s.model,st)+(stages.indexOf(s.stage)>3&&s.stage!=='mend'):''
  if(k!==key){
    key=k;if(ship){dispose(ship);ship=null}
    // Launched ships lie at the quay, not here.
    if(s&&!['afloat','back'].includes(s.stage)){ship=submarine(s.model,st);ship.position.set(hall.ship.x,hall.ship.keel+models[s.model].wide,hall.ship.z);w.root.add(ship)}
  }
  things(s);people(s);paint(s)
}
// Steel on the rack, the engine on its stand, a crate with its name while they wait to be used; the equipment one has bought.
function things(s){
  const k=[!!s?.steel?.here&&s.stage==='hull'?Math.ceil(4*(1-s.done/needOf(s))):0,s?.motor?.here&&s.stage==='hull'?s.motor.from:'',b?.kit?.join()].join('|')
  if(k===stockKey)return
  stockKey=k;if(stock)dispose(stock);stock=group(w.root)
  const [n,motor]=k.split('|'),x=13.6
  for(const v of [-3.4,-.6]){box(stock,0x48545e,x,.3,v,3.2,.24,.2)}
  for(let i=0;i<+n*2;i++)box(stock,i%2?0x8d969c:0x7f898f,x+(i%3)*.06,.47+i*.1,-2,2.9,.08,4.2)
  if(motor){
    const g=group(stock,9.2,0,-7.6,.5);box(g,0x48545e,0,.14,0,2,.2,2.8);const c={uus:0x3f7d5a,korras:0x3f6f9a,tramm:0xc9473b}[motor]||0x3f7d5a
    box(g,c,0,.95,0,1.2,1.1,2.2);for(let i=0;i<4;i++)cyl(g,0xc9ced1,i%2?.3:-.3,1.7,-.75+i*.5,.28,.5,.28);cyl(g,0xd98a3a,0,.9,1.3,.5,.4,.5).rotation.x=Math.PI/2;if(motor==='tramm')box(g,0xf4f1e6,.62,1,0,.03,.4,1.6);if(motor!=='uus')for(let i=0;i<3;i++)box(g,0x9a5a40,.61,.7+i*.2,-.6+i*.5,.03,.16,.3)
  }
  for(const id of b?.kit||[])kitArt[id]?.(stock)
  batch(stock)
}
const kitArt={
  robot(g){const o=group(g,hall.ship.x-4.9,0,.9);cyl(o,0x232a31,0,.12,0,1,.24,1);cyl(o,0xffc62b,0,.6,0,.5,.8,.5);const a=box(o,0xffc62b,.35,1.35,0,.24,1.1,.24);a.rotation.z=-.6;const f=box(o,0xe9eef0,1,1.95,0,1,.2,.2);f.rotation.z=.25;cyl(o,0x48545e,1.5,2.05,0,.1,.4,.1).rotation.z=1.4;box(o,0x7fd8ff,-.1,.75,.26,.2,.14,.02)},
  basin(g){const o=group(g,12.6,0,-11.4);box(o,0x3f7fb5,0,.55,0,5.4,1.1,3);box(o,0x7fd0ea,0,1.08,0,5.1,.06,2.7);for(const u of [-2.7,2.7])box(o,0xffc62b,u,1.15,0,.16,.12,3.1);for(let i=0;i<3;i++)cyl(o,0xe9eef0,2.9,1.3,-.8+i*.8,.09,.9,.09)},
  hoist(g){const o=group(g,8.8,0,3.4);for(const v of [-1.3,1.3]){box(o,0xc96a2a,0,.12,v,2.2,.2,.24);box(o,0xc96a2a,0,2.3,v,.24,4.4,.24)}box(o,0xc96a2a,0,4.5,0,.3,.34,3.2);cyl(o,0x232a31,0,3.9,0,.04,1,.04);box(o,0xffc62b,0,3.4,0,.3,.3,.3)},
  corner(g){const o=group(g,-8.8,0,9.6);cyl(o,0xc9473b,0,.7,0,1,.07,1);cyl(o,0x48545e,0,.35,0,.1,.7,.1);cyl(o,0xe9eef0,.2,.86,.1,.2,.24,.2);for(const [x,z] of [[-.9,.1],[.85,.4]]){cyl(o,0x3f7fb5,x,.45,z,.42,.07,.42);cyl(o,0x48545e,x,.22,z,.07,.44,.07)}}
}
// Who is there: each keeps their figure while they stay; it only walks over when the work changes.
function people(s){
  const now=net.now(),list=[],c=view&&waiting(b,now)
  if(b&&!b.rest){
    const works=goes(s);let i=0
    for(const q of b.people){if(!onDuty({...b,rest:false},q,now,day())||c?.n===q.n)continue;const p=works?workAt(i,models[s.model].wide):waitAt(i);i++;list.push({k:'s'+q.n,n:q.n,how:works?s.found&&s.stage!=='mend'?'hull':s.stage==='mend'?'hull':s.stage:!s?'idle':s.ready||s.stage==='ready'?'ready':s.check?'idle':'wait',p,look:who(b,q),vest:b.colour})}
    if(c){const q=b.people.find(q=>q.n===c.n);list.push({k:'c'+c.id+c.until,n:c.n,how:'guest',p:guestAt,look:q?who(b,q):{name:chanceName(b),profile:chanceLooks[c.id]||{}},vest:q?b.colour:null})}
  }
  const k=list.map(q=>q.k+q.how+q.p.x).join()
  if(k===castKey||goodbye>performance.now())return
  castKey=k
  for(const c of cast)if(!list.some(q=>q.k===c.k)){dispose(c.o);c.gone=true}
  cast=list.map(q=>{
    const old=cast.find(c=>c.k===q.k&&!c.gone);if(old){Object.assign(old,{how:q.how,p:q.p});return old}
    const o=pedestrian(w.root,1,q.look.profile,true);if(q.vest!==null)vest(o,q.vest)
    o.position.set(q.p.x,0,q.p.z);o.rotation.y=q.p.a
    const h=o.userData.joints.head||o.userData.joints.body,m=group(h,0,1.74-(h===o.userData.joints.body?0:h.position.y),-.24);box(m,0x232a31,0,0,0,.4,.46,.1);box(m,0x7ff0b0,0,.05,-.055,.24,.1,.02);batch(m);m.visible=false
    const torch=group(o.userData.joints.forearms[1],0,-.42,-.1);cyl(torch,0x232a31,0,0,-.1,.05,.36,.05).rotation.x=1.1;batch(torch);torch.visible=false
    return {k:q.k,n:q.n,how:q.how,p:q.p,o,mask:m,torch,name:q.look.name,t:q.n*1.7||0,glow:0}
  })
}
// The great board on the back wall: whose yard it is, the ship and how far it is.
function paint(s){
  const k=b?JSON.stringify([b.name,b.colour,b.sign,s&&[s.model,s.client,s.stage,!!s.ready,Math.floor(s.done/(needOf(s)||1)*20),!!s.check],b.built]):'none'
  if(k===boardKey)return
  boardKey=k;const {c,map,W,H}=board
  c.fillStyle='#173a52';c.fillRect(0,0,W,H);c.strokeStyle='#ffc62b';c.lineWidth=12;c.strokeRect(6,6,W-12,H-12);c.fillStyle='rgba(255,255,255,.05)';for(let x=40;x<W;x+=40)c.fillRect(x,0,2,H);for(let y=40;y<H;y+=40)c.fillRect(0,y,W,2)
  if(!b){letters(c,'ALLVEELAEVAHALL',W/2,H*.4,W*.86,104,'#ffd45a','center');letters(c,'Siin võiks olla sinu laevatehas',W/2,H*.62,W*.8,46,'#ffffff','center')}
  else{
    drawSign(c,b.sign,b.colour,96,92,60);letters(c,b.name,180,96,W-230,86,'#ffffff');c.fillStyle=colourOf(b.colour);c.fillRect(40,168,W-80,8)
    if(!s)letters(c,'Stapel on vaba',W/2,H*.62,W*.8,72,'#ffd45a','center')
    else{
      letters(c,models[s.model].name.toUpperCase(),44,222,460,62,'#ffd45a');letters(c,clients[s.client].name,W-44,222,460,40,'#ffffff','right')
      const row=['hull','engine','fit','ready','afloat'],at=s.stage==='mend'?2:Math.min(5,stages.indexOf(s.stage))
      row.forEach((q,i)=>{const y=284+i*44,part=i<at?1:i>at?0:s.ready?1:s.stage===q&&needOf(s)?s.done/needOf(s):0;letters(c,stageName[q],44,y,260,34,i<=at?'#ffffff':'#7f9fb2');c.fillStyle='#0d2536';c.fillRect(330,y-13,W-380,26);c.fillStyle=part>=1?'#7ff0b0':'#ffc62b';c.fillRect(330,y-13,(W-380)*part,26)})
    }
  }
  map.needsUpdate=true
}
function makeCrane(){
  const g=group(w.root,0,hall.crane,0),x=group(g),hook=group(w.root)
  for(const d of [-.7,.7])box(g,0xffc62b,0,.15,d,2*hall.X-1.6,.62,.3);for(const d of [-1,1])box(g,0x232a31,d*(hall.X-.85),-.05,0,.5,.34,2.2);for(let i=0;i<14;i++)box(g,0x232a31,-13+i*2,.15,.86,.5,.3,.02).rotation.z=.6;batch(g)
  box(x,0xc96a2a,0,.6,0,1.5,.5,1.8);box(x,0x232a31,0,.95,0,.7,.3,.9);cyl(x,0x232a31,0,.3,0,.5,1.2,.5).rotation.x=Math.PI/2
  const rope=cyl(w.root,0x232a31,0,0,0,.05,1,.05);box(hook,0xffc62b,0,0,0,.44,.5,.3);cyl(hook,0x48545e,0,-.36,0,.12,.3,.12);cyl(hook,0x48545e,.1,-.52,0,.3,.1,.1)
  const load=box(hook,0x8d969c,0,-1,0,2,.08,1.4),motor=group(hook,0,-1.5,0);box(motor,0x3f7d5a,0,0,0,1,.8,1.9);for(let i=0;i<4;i++)cyl(motor,0xc9ced1,i%2?.25:-.25,.5,-.6+i*.4,.22,.3,.22);batch(motor)
  return {g,x,hook,rope,load,motor}
}
// The crane goes between the rack and the ship by the shared clock while there is work, else it stands over the slip.
const ease=t=>t*t*(3-2*t)
function moveCrane(t){
  const s=b?.ship,on=!!s&&goes(s)&&b.people.length>0,{g,x,hook,rope,load,motor}=crane
  const u=(t%26)/26,out=u<.1?0:u<.4?ease((u-.1)/.3):u<.6?1:u<.9?1-ease((u-.6)/.3):0,dip=on?Math.max(0,1-Math.abs(u-.03)/.06,1-Math.abs(u-.97)/.06,1-Math.abs(u-.5)/.09):0
  const X=on?12.8+(hall.ship.x-12.8)*out:7.5,Z=on?-2+out*(s.stage==='engine'?-1.6:2.5):-9,top=hall.crane-.6,low=out>.5?6.2:2.4,y=top-1.2-(top-1.2-low)*ease(Math.min(1,dip*1.2))
  g.position.z=Z;x.position.x=X;hook.position.set(X,y,Z);hook.rotation.y=on?.12*Math.sin(t*.7):0
  rope.position.set(X,(y+top)/2,Z);rope.scale.y=top-y
  const full=on&&u>.04&&u<.5;load.visible=full&&s.stage!=='engine';motor.visible=full&&s.stage==='engine'
}
const flash=[]
const glare=(()=>{let map=null;return ()=>{if(map)return map;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(.18,'#dff4ff');q.addColorStop(.4,'rgba(127,205,255,.45)');q.addColorStop(1,'rgba(80,160,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64);return map=new T.CanvasTexture(c)}})()
function makeFlash(){const m=new T.Sprite(new T.SpriteMaterial({map:glare(),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));m.visible=false;w.root.add(m);flash.push(m);return m}
// Sparks where a torch is at the hull: h: height; the bright spot jumps from one size to another.
function spark(i,x,y,z,nx,nz,t,dt){
  const f=flash[i]||makeFlash(),on=Math.sin(t*23+i*9)+Math.sin(t*61+i)>-.7
  f.visible=on;if(!on)return
  f.position.set(x,y,z);const k=.35+.75*Math.abs(Math.sin(t*47+i*3));f.scale.set(k,k,k)
  hit.x=x;hit.y=y;hit.z=z;hit.nx=nx;hit.nz=nz;hit.ux=nz;hit.uz=nx
  if((spark.due[i]-=dt)<=0){spark.due[i]=.07;sparks.spray(hit,2);if(Math.random()<.12)puff('dust',x,y,z,nx*.3,nz*.3,.5)}
}
spark.due=[0,0,0,0]
function bend(o,t,high,torch){
  const {arms,forearms,body}=o.userData.joints,s=Math.sin(t*1.9)*.1
  body.rotation.x=high?.04:-.32;if(!high){body.position.z=.9*Math.sin(.32);body.position.y+=.9*(1-Math.cos(.32))}
  arms[1].rotation.set((high?1.75:1.15)+s,0,-.1);forearms[1].rotation.set(.25,0,0);arms[0].rotation.set(high?1.2:.8,0,.12);forearms[0].rotation.set(.9-s,0,0);void torch
}
function moveCast(t,dt){
  let n=0
  for(let i=0;i<cast.length;i++){
    const c=cast[i],o=c.o,pos=o.position,dx=c.p.x-pos.x,dz=c.p.z-pos.z,d=Math.hypot(dx,dz),near=Math.hypot(w.p.x-pos.x,w.p.z-pos.z)<2.6
    c.t+=dt;const busy=d<.1&&(c.how==='hull'||c.how==='engine'||c.how==='fit')
    if(d>.1){const v=Math.min(d,1.5*dt);pos.x+=dx/d*v;pos.z+=dz/d*v;turn(o,headingOf(dx,dz),dt)}
    else turn(o,!busy&&near?headingTo(pos,w.p):c.p.a,dt)
    const walks=stepNpc(o,G.elapsed);c.mask.visible=c.torch.visible=busy
    if(!walks)continue
    o.userData.eyes?.blink(G.elapsed)
    if(!busy)continue
    const high=i%2===1;bend(o,c.t,high)
    if(Math.sin(t*.55+i*2)>-.55){const s=Math.sign(hall.ship.x-c.p.x);spark(n++,pos.x+s*.72,high?1.95:1.25,pos.z,-s,0,t+i,dt)}
  }
  return n
}
function turn(o,a,dt){o.rotation.y+=Math.atan2(Math.sin(a-o.rotation.y),Math.cos(a-o.rotation.y))*Math.min(1,dt*5)}

function enter(world){
  w=world;load(true)
  board=picture(1024,512)
  const g=hall.board,m=new T.Mesh(new T.PlaneGeometry(g.w,g.h),new T.MeshBasicMaterial({map:board.map,fog:false}));m.userData.own=true;m.position.set(g.x,g.y,-hall.Z+.35);w.root.add(m)
  const f=group(w.root,g.x,g.y,-hall.Z+.2);box(f,0x232a31,0,0,0,g.w+.4,g.h+.4,.2)
  crane=makeCrane();key=castKey=boardKey=stockKey='';next=0;look();changed.push(look)
}
let clangs=0
function tick(dt){
  const t=net.now()/1000,ms=performance.now()
  if(ms>next){next=ms+500;look()}
  moveCrane(t);let n=moveCast(t,dt)
  if(weld)n=welding(t,dt,n)
  for(let i=n;i<flash.length;i++)flash[i].visible=false
  if(n&&t>clangs){clangs=t+2.5+Math.random()*4;sound.clang(9+Math.random()*8)}
  prompts()
  if(!b)return 'Osta laevatehas: kaptenilaud on kontoris trepi peal'
  return view?fit('Juhi tehast kaptenilaua tagant · ',todo(b,net.now()).text):fit('Vaata laevatehast · ',b.name+' · '+(b.ship?models[b.ship.model].name:'stapel on vaba'))
}
function prompts(){
  const p=w.p;if(weld)return
  let best=null,d=2
  for(let i=0;i<cast.length;i++){const q=cast[i].o.position,n=Math.hypot(p.x-q.x,p.z-q.z);if(n<d&&p.y<1){d=n;best=cast[i]}}
  if(best&&!(best.how==='guest'&&goodbye>performance.now()))return w.prompt('E','Räägi · '+best.name,()=>talk(best))
  if(p.y>2&&Math.hypot(p.x-officeDesk.x,p.z-officeDesk.z)<officeDesk.r+.9)return w.prompt('E',view?'Kapteni laud · juhi tehast':'Kapteni laud · osta laevatehas',()=>{load(true);show('ship')})
  if(view&&b?.ship&&ship&&nearShip(p,models[b.ship.model].wide,models[b.ship.model].long)&&goes(b.ship)){
    const left=rules.weld.day-(b.weldDay===day()?b.welds:0)
    if(left>0)return w.prompt('E',(b.ship.found?'Keevita leke kinni':b.ship.stage==='hull'?'Keevita õmblus':'Aita ehitada')+' · täna veel '+left,startWeld)
  }
  if(view&&p.y<1&&p.x<hall.office.x1+1.8&&p.z>2.6)return w.prompt('E','Vaata tehase seisu',()=>{load(true);show('ship')})
}
// The owner at a seam: three seconds of sparks, then the server counts it. Walking away lets it be.
function startWeld(){
  const p=w.p,s=Math.sign(hall.ship.x-p.x)||1;weld={t:0,x:p.x,z:p.z,s};p.a=-s*Math.PI/2;sound.clang(2)
}
const seam=2.6
function welding(t,dt,n){
  const p=w.p;weld.t+=dt
  if(Math.hypot(p.x-weld.x,p.z-weld.z)>.7){weld=null;return n}
  const half=b?.ship?models[b.ship.model].wide:1.5
  spark(n,hall.ship.x-weld.s*(half*.86+.05),1.55,p.z-.5+weld.t/seam,-weld.s,0,t,dt)
  if(weld.t>=seam){weld=null;send('weld')}
  return n+1
}
function pose(body,id){
  if(!weld||id!==w.net.id)return
  const j=body.userData?.joints;if(!j)return
  j.arms[1].rotation.set(1.35+.08*Math.sin(weld.t*9),0,-.05);j.forearms[1].rotation.set(.2,0,0);j.arms[0].rotation.set(1.05,0,.1);j.forearms[0].rotation.set(.75,0,0)
}
function words(q,o,how){
  const g=o.model?'w':'m'
  if(q.short===day())return shared.unpaid[g]
  if(q.mood<rates.warn)return shared.angry[g]
  if(q.day===day()&&q.count>comfyOf(b)&&o.model===0)return shared.tired[g]
  return [said[how]?.[g]||said.idle[g],good[o.good][g],bad[o.bad][g]][turns++%3]
}
function talk(c){
  releaseMouse();const how={who:c.o}
  if(c.how==='guest')return guest(c,how)
  const q=b?.people.find(q=>q.n===c.n);if(!q)return
  const o=who(b,q),g=o.model?'w':'m',reply=k=>()=>{if(w)ui.choose(c.name,shared[k][g],[['Selge',()=>{}]],how)}
  if(!view)return ui.choose(c.name,[said[c.how]?.[g]||said.idle[g],good[o.good][g]][turns++%2],[['Jõudu tööle!',()=>{}]],how)
  ui.choose(c.name,words(q,o,c.how),staffMenu(q,send,reply),how)
}
function guest(c,how){
  const k=view&&waiting(b,net.now());if(!k)return
  const s=surprises[k.id]||rental[k.id],q=b.people.find(q=>q.n===k.n),g=q&&(who(b,q).model?'w':'m')
  ui.choose(c.name,s.line||s.lines[g],s.near.map(([label,does,line],i)=>[label+(does.till?' · +'+say(does.till*100):does.bonus?' · '+say(rates.bonus):''),()=>send('meet',{id:k.id,way:i},()=>{
    goodbye=performance.now()+8000;ui.choose(c.name,typeof line==='string'?line:line[g],[['Nägemist!',()=>{}]],how)
  })]),how)
}
function exit(){
  const i=changed.indexOf(look);if(i>=0)changed.splice(i,1)
  for(const c of cast)dispose(c.o)
  for(const f of flash)f.material.dispose()
  w=ship=board=crane=stock=weld=b=null;cast=[];flash.length=0;goodbye=0
}
fill({enter,tick,exit,pose,minutes:()=>G.minutes})
testApi({yardHall:{get cast(){return cast.map(c=>({k:c.k,how:c.how,name:c.name,x:c.o.position.x,z:c.o.position.z}))},get ship(){return ship&&{key,tris:ship.children.reduce((n,m)=>n+m.geometry.attributes.position.count/3,0)}},talk:i=>talk(cast[i]),weld:startWeld,hall,room}})
