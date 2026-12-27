// B1598: Valge daam glides round the Haapsalu castle yard (daam-rules.js): a see-through woman in white a few metres
// up, glowing at night. Everyone sees her at the same spot (her path is a function of the shared clock). Come close
// and she rises out of reach; twice a lap she swoops low, and a player within reach then catches her: the server
// checks it and pays €50 (server/daam.mjs, once per identity per city day), she spits and says something rude, and
// she is gone for a few minutes for everyone. Her bubbles are voiced if the clip exists, silent otherwise.
import {T,sign,dispose} from './art.js'
import {name,path,present,night,reach,low,dodge,dodgeAt,haunts,taunts,spits,already,lineAt,yard} from './daam-rules.js'
import {cityMinutes,daylightAt} from './clock.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {toward,linearRate} from './frame-rules.js'
// B1636: her dodge eases at the rate of the old min(1,dt*3) at 60 Hz, alike at any frame rate.
const dodging=linearRate(3)
import {G,onFrame,onSetup,testApi,p,w,net,outside,floor,down,seldom,afar} from './game.js'

const seen=320 // drawn within this of the player
let lady=null,view=null,bubble=null,said='',quiet=0,n=Math.floor(Math.random()*haunts.length),tauntAt=0
let pending=0,wait=0,fade=0,paid=0,catches=0,last=null,forced=false // forced: a browser check shows her by day
const pos=new T.Vector3(),aside={x:0,z:0,up:0}
const spit=[]

function glowTexture(){
  const c=document.createElement('canvas');c.width=c.height=64
  const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32)
  r.addColorStop(0,'rgba(235,245,255,.9)');r.addColorStop(.35,'rgba(210,230,255,.35)');r.addColorStop(1,'rgba(200,220,255,0)')
  g.fillStyle=r;g.fillRect(0,0,64,64)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
// Unlit, see-through white: a figure of light, not of cloth. Built once, never disposed.
function build(){
  const g=new T.Group();g.name=name;outside.add(g)
  const mat=new T.MeshBasicMaterial({color:0xeef4ff,transparent:true,opacity:.5,depthWrite:false,side:T.DoubleSide,fog:true})
  const veil=mat.clone();veil.color.set(0xdde8ff)
  const body=new T.Group();g.add(body)
  const mesh=(geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=false;body.add(o);return o}
  // The gown: a long open bell from the waist, its hem trailing off thin; the bodice, the head, a veil down the back.
  const hem=[];for(let i=0;i<=8;i++){const k=i/8;hem.push(new T.Vector2(.16+.38*k**1.4+.04*Math.sin(k*9),1.05-1.05*k))}
  const gown=mesh(new T.LatheGeometry(hem,18),mat,0,0,0)
  mesh(new T.CylinderGeometry(.13,.16,.42,12),mat,0,1.25,0)
  mesh(new T.SphereGeometry(.12,14,10),mat,0,1.6,0)
  const hood=mesh(new T.SphereGeometry(.15,14,10,0,Math.PI*2,0,Math.PI*.6),veil,0,1.62,.02)
  const train=mesh(new T.ConeGeometry(.3,1.3,12,1,true),veil,0,1.0,.16);train.rotation.x=-.18
  // Arms out a little, sleeves hanging.
  const arms=[-1,1].map(s=>{const a=new T.Group();a.position.set(s*.16,1.42,0);body.add(a)
    const sl=new T.Mesh(new T.ConeGeometry(.09,.62,8,1,true),mat);sl.position.y=-.3;a.add(sl);a.rotation.z=s*.35;return a})
  const glow=new T.Sprite(new T.SpriteMaterial({map:glowTexture(),blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:0}))
  glow.scale.set(3.2,4,1);glow.position.y=1;g.add(glow)
  return {g,body,gown,hood,train,arms,glow,mats:[mat,veil]}
}
function say(text,ms=5000){
  if(!lady)return
  if(bubble)dispose(bubble)
  bubble=sign(lady.g,text,0,2.25,0,Math.min(5.4,.13*text.length+.6),.34,'#f4f8ff','#3a4a66',true)
  said=text;quiet=net.now()+ms
}
function droplets(){
  if(!lady)return
  const m=new T.MeshBasicMaterial({color:0xe8f4ff,transparent:true,opacity:.8})
  for(let i=0;i<7;i++){
    const o=new T.Mesh(new T.SphereGeometry(.035+.02*Math.random(),6,4),m)
    o.userData.own=true
    lady.g.localToWorld(o.position.set(0,1.55,-.15))
    outside.add(o)
    spit.push({o,from:o.position.clone(),t:-i*.03,dx:(Math.random()-.5)*.25,dy:(Math.random()-.5)*.2})
  }
}
function flySpit(dt){
  for(let i=spit.length-1;i>=0;i--){
    const s=spit[i];s.t+=dt
    const k=Math.max(0,s.t/.4)
    const to={x:p.x+s.dx,y:p.y+1.55+s.dy,z:p.z}
    s.o.position.set(s.from.x+(to.x-s.from.x)*k,s.from.y+(to.y-s.from.y)*k+.3*Math.sin(Math.PI*Math.min(1,k)),s.from.z+(to.z-s.from.z)*k)
    if(k>=1){dispose(s.o);spit.splice(i,1)}
  }
}
function receive(m){
  view=m
  if(!m.mine)return
  pending=0
  const now=net.now()
  if(m.paid!==undefined&&!m.error){
    catches++;paid=m.paid;last={paid:m.paid,line:m.line}
    say(lineAt(spits,m.line),4000);droplets();sound.thud(1)
    toast(name+': „'+lineAt(spits,m.line)+'“'+(m.paid?' · +€'+m.paid:''))
    if(m.paid)sound.ping()
  }else if(m.error==='already'){say(already,4000);wait=now+20000}
  else if(m.error)wait=now+3000
}
onSetup(()=>{net.onDaam=receive;if(net.daam)receive(net.daam)})
function gone(now){return !!view&&view.gone>now}
function tryCatch(){
  const now=net.now()
  if(!net.online||now<pending||now<wait)return
  pending=now+3000;net.send({daam:{catch:true}})
}
onFrame(212,dt=>{
  flySpit(dt)
  const now=net.now(),t=now/1000
  const q=path(t),far=Math.hypot(q.x-p.x,q.z-p.z)
  const here=p.room==='city'&&!w.game&&far<seen
  const show=here&&(forced||present(now,net.epoch))&&!gone(now)
  // She fades in and out; caught, she melts away over a second and a half while her bubble stays.
  fade=Math.max(0,Math.min(1,fade+(show?dt:-dt/1.6)))
  if(!here&&bubble){dispose(bubble);bubble=null}
  if(fade<=0&&!bubble){if(lady)lady.g.visible=false;return here||spit.length?undefined:p.room==='city'&&!w.game?afar(far,seen):seldom}
  if(!lady)lady=build()
  lady.g.visible=true
  // The local dodge: up and aside from whoever comes close; it eases in and out.
  const d=dodge(far,q),ax=far>.01?(q.x-p.x)/far:0,az=far>.01?(q.z-p.z)/far:0,e=toward(dodging,dt) // B1636
  aside.up+=(d.up-aside.up)*e;aside.x+=(ax*d.aside-aside.x)*e;aside.z+=(az*d.aside-aside.z)*e
  const x=q.x+aside.x,z=q.z+aside.z,ground=floor(x,z),y=ground+q.y+aside.up
  lady.g.position.set(x,y,z);lady.g.rotation.y=q.face
  // Gliding: leaning into the way she goes, the gown and train swaying, the sleeves drifting.
  lady.body.rotation.x=-.12-.05*Math.sin(t*1.7);lady.body.rotation.z=.06*Math.sin(t*.9)
  lady.gown.rotation.y=.25*Math.sin(t*1.1);lady.gown.scale.set(1+.05*Math.sin(t*2.3),1,1+.05*Math.cos(t*2.1))
  lady.train.rotation.x=-.18-.12*Math.sin(t*1.5)
  lady.arms.forEach((a,i)=>{a.rotation.x=-.2+.25*Math.sin(t*1.2+i*2)})
  // Fainter by day; at night brighter, with a soft glow round her.
  const dark=1-daylightAt(cityMinutes(now,net.epoch)),o=fade*(.38+.35*dark)
  lady.mats[0].opacity=o;lady.mats[1].opacity=o*.8
  lady.glow.material.opacity=fade*.75*dark*(.85+.15*Math.sin(t*2.1))
  if(bubble&&now>quiet){dispose(bubble);bubble=null}
  if(!show)return
  // Lines while someone is near; a taunt as she rises away from a hand.
  if(far<dodgeAt&&d.up>1&&now>tauntAt){say(lineAt(taunts,n++),2500);tauntAt=now+9000}
  else if(far<28&&now>quiet+4000)say(lineAt(haunts,n++))
  // Within reach, she low and the player under her: caught (the server decides).
  if(!down()&&q.low&&Math.hypot(x-p.x,z-p.z)<=reach&&y-(p.y??ground)<1.4)tryCatch()
})
testApi({daam:{yard,name,path:t=>path(t??net.now()/1000),present:()=>present(net.now(),net.epoch),night:()=>night(net.now(),net.epoch),
  force:v=>{forced=!!v},catch:(test=false)=>{pending=0;wait=0;net.send({daam:{catch:true,test}})},
  get view(){return view},get said(){return said},get paid(){return paid},get catches(){return catches},get last(){return last},
  get lady(){return lady&&{visible:lady.g.visible,x:lady.g.position.x,y:lady.g.position.y,z:lady.g.position.z,opacity:lady.mats[0].opacity}},
  low}})
