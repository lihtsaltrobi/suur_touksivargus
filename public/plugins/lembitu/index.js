import {box,cyl,orb,group,sign,figure,batch,ink} from '../../art.js'
import {aside} from '../../city.js'
import {along,spot} from '../../venues.js'
import {fort,plan,marker,list,where,gateLeft,outcome,waveAt,fresh,restart,hit,words,line} from './rules.js'
import {earn} from '../../earn.js'
// B998: Lehola linnus · 1217 (rules.js). Enter at the marker on Lembitu puiestee in Suure-Jaani: a time jump to the
// field before Lembitu's gate, where three waves of crusaders come out of the woods. Shoot them before they batter
// the gate down; Lembitu and his men stand by the gate. The jump back brings you to the marker.
export const manifest={named:true,name:'Lehola linnus · 1217',at:along(marker.x,marker.z),icon:'♜',color:0xe6a92e,city:'Suure-Jaani'}
const wood=0x7a5432,dark=0x4e3520,steel=0x9aa1a8,cloth=0xe9e4d6
let w,men,byPos,said,paid,ended,nextBlow,leaving,trying

// The run in the room state; a change is sent from the state the sender saw, so a refused one is tried again.
const runOf=()=>w?.state?.run
function put(make,tries=3){
  const next=make(runOf())
  if(!next||!w)return
  w.change({run:next},null,()=>{if(tries>1&&w)setTimeout(()=>put(make,tries-1),60+Math.random()*120)})
}
const tNow=()=>w.now()-(runOf()?.start??w.now())

// The fort: a palisade of pointed logs with a closed gate, a watch tower, the woods all round and the field.
function build(root){
  box(root,0x6f8f43,0,-.12,-14,90,.24,80)
  box(root,0x8c7a52,0,.01,-22,3.2,.02,42) // the trodden way to the gate
  const g=group(root)
  for(let x=-24;x<=24;x+=.55){
    if(Math.abs(x)<2.4)continue
    const h=3.1+((x*7.3)%1+1)%1*.5
    cyl(g,(Math.round(x/.55)%2)?wood:dark,x,h/2,0,.5,h,.5);cyl(g,0x5d4029,x,h+.18,0,.22,.36,.22)
  }
  for(const s of [-1,1]){w.wall(s*13.2,.2,21.6,.7,3.4,wood);box(g,dark,s*2.55,2.1,0,.7,4.2,.8)}
  box(g,dark,0,4.25,0,5.8,.4,.9)
  w.wall(0,.25,4.4,.5,3.6,0x6a4426)
  for(let i=-3;i<=3;i++)box(g,0x5a3a22,i*.6,1.8,-.27,.08,3.6,.03)
  for(const y of [.8,2.8])box(g,0x3b2a1a,0,y,-.3,4.4,.22,.06)
  // The watch tower to the left of the gate.
  for(const [x,z] of [[-6,-.2],[-4,-.2],[-6,1.6],[-4,1.6]])cyl(g,dark,x,3.3,z,.3,6.6,.3)
  box(g,wood,-5,6.6,.7,2.6,.25,2.4);box(g,0x8a6a3a,-5,7.6,.7,2.9,.2,2.7).rotation.z=.08
  // The woods: dark spruces round the field, the raiders come out of the far edge.
  for(let i=0;i<70;i++){
    const a=i*2.399,r=40+(i*13)%9,x=Math.cos(a)*r*.95,z=-12+Math.sin(a)*r*.85
    if(z>2&&Math.abs(x)<26)continue
    const h=6+(i*5)%5
    cyl(g,0x4a3424,x,h*.15,z,.35,h*.3,.35)
    for(let k=0;k<3;k++)cyl(g,[0x24452c,0x2c5233,0x1f3d27][k],x,h*(.35+k*.2),z,2.4-k*.6,h*.32,2.4-k*.6)
  }
  batch(g)
  // Lembitu and three of his men.
  const lord=figure(root,3,{model:0,skin:0,hair:4,hairColor:5,gear:2,fit:[3,0,2,5,0,1],bag:3,jewel:0})
  lord.position.set(fort.lembitu.x,0,fort.lembitu.z);lord.rotation.y=-.25
  box(lord,steel,.42,1.05,-.2,.06,.06,.95).rotation.x=-.5;box(lord,0xc69a3a,.42,1.2,.15,.22,.05,.05)
  cyl(lord,0x7a2e1e,-.46,1.15,0,.75,.08,.75).rotation.z=Math.PI/2
  sign(lord,'Lembitu',0,2.5,0,1.8,.5,'#4a2f1a','#ffe7b0',true)
  for(const [x,z,k] of [[-3.4,-1.2,1],[6,-1.1,4],[-5,-1.6,6]]){
    const m=figure(root,k,{model:0,skin:k%3,hair:k%5,hairColor:k,gear:2,fit:[k%4,0,2,5,0,1],bag:3,jewel:0})
    m.position.set(x,0,z);m.rotation.y=x<0?.2:-.2
    cyl(m,0x6b4a2a,.35,1.3,0,.05,2.6,.05);cyl(m,steel,.35,2.65,0,.09,.25,.09)
  }
}
// A crusader: a made-up foot soldier in a pale tunic and an iron helmet, with a sword.
function raider(root,r){
  const o=figure(root,r.id%7,{model:0,skin:r.id%4,hair:1,hairColor:r.id%6,gear:2,fit:[2,0,2,6,0,4],bag:3,jewel:0})
  const helm=cyl(o,0x7d848c,0,1.93,0,.46,.34,.46);orb(o,0x7d848c,0,2.1,0,.46,.26,.46);box(o,ink,0,1.86,-.24,.3,.05,.02)
  box(o,cloth,0,1.08,-.16,.5,.75,.03);box(o,cloth,0,1.08,.16,.5,.75,.03)
  box(o,steel,.36,.95,-.3,.05,.05,.9).rotation.x=-.3
  o.visible=false;o.userData.helm=helm
  return o
}
// The other players see a hit or a fall in the next room state; the shooter also gets a word at once.
export function bots(){
  if(!w)return []
  const run=runOf(),t=tNow(),out=[]
  for(const r of list){const o=men[r.id];if(o.visible&&run?.d?.[r.id]==null&&t>=r.spawn)out.push(o.position)}
  return out
}
export function hitBot(target,power=1){
  const id=byPos.get(target)
  if(id==null||!w)return
  const t=tNow()
  put(run=>hit(run,id,power,t))
  const after=hit(runOf(),id,power,t)
  w.toast(after&&after.d[id]!=null?'Ristisõdija kukkus':'Tabamus · ristisõdija')
}
export function enter(world){
  w=world;men=[];byPos=new Map();said=new Set();paid=0;ended=0;nextBlow=0;leaving=false;trying=0
  build(w.root)
  for(const r of list){const o=raider(w.root,r);men.push(o);byPos.set(o.position,r.id)}
  w.warp(fort.start.x,fort.start.z,fort.start.a)
  const run=runOf()
  if(restart(run,w.now(),w.members.length===1))put(old=>fresh(old,w.now()))
  w.toast('Ajahüpe · aasta 1217 · Lehola linnus')
}
// Lembitu's men carry a fallen defender back to the gate.
export function defeat(){if(w){w.warp(fort.start.x,fort.start.z,fort.start.a);w.toast('Lembitu mehed tõid su värava juurde tagasi')}}
export function tick(){
  const run=runOf(),now=w.now()
  if(!run){if(now>trying){trying=now+2000;put(old=>old?null:fresh(old,now))}return line(null,now)}
  const t=now-run.start,o=outcome(run,t),secs=now/1000
  for(const r of list){
    const m=men[r.id],at=where(r,t),dead=run.d[r.id]
    if(!at||dead!=null&&t-dead>4000){m.visible=false;continue}
    m.visible=true;m.position.set(at.x,0,at.z);m.rotation.y=at.a
    if(dead!=null){m.rotation.x=-Math.min(1.45,(t-dead)/300);m.position.y=.15;continue}
    m.rotation.x=0
    m.userData.animate?.(secs+r.id*.37,at.walking&&o==='on')
    if(!at.walking&&o==='on')for(const arm of m.userData.joints?.arms||[])arm.rotation.x=1.3+.45*Math.sin(secs*7+r.id)
    if(o==='on'&&Math.hypot(at.x-w.p.x,at.z-w.p.z)<plan.reach&&now>nextBlow){nextBlow=now+plan.blowEvery;w.damage(plan.blow,null,'Ristisõdija')}
  }
  const k=t<plan.lead?'intro':o==='won'?'won':o==='lost'?'lost':waveAt(t)>=3?'wave3':waveAt(t)>=2?'wave2':''
  if(k&&!said.has(run.n+k)){said.add(run.n+k);w.toast(words[k])}
  if(o!=='on'){
    if(!ended)ended=now
    if(o==='won'&&paid!==run.n){paid=run.n;earn(w.stats,plan.prize,'lembitu')}
    if(now-ended>plan.linger&&!leaving){leaving=true;w.leave?.()}
  }else ended=0
  return line(run,now)
}
export function exit(){w=null;men=null;byPos=null}

// Outside on Lembitu puiestee: a carved wooden post and a shield by the marker.
export function scenery(t){
  const g=aside(t,spot(manifest.at))
  cyl(g,wood,0,1.1,0,.36,2.2,.36);orb(g,dark,0,2.3,0,.42,.3,.42)
  cyl(g,0x7a2e1e,.45,1.1,0,.8,.08,.8).rotation.z=Math.PI/2
  sign(g,'Ajahüpe · 1217',0,2.85,0,1.9,.45,'#4a2f1a','#ffe7b0')
}
// For the browser check: the run, and moving its clock on.
export const state=()=>w&&{run:runOf(),t:tNow(),gate:gateLeft(runOf(),tNow()),bots:bots().length}
export const skip=ms=>put(run=>run&&{...run,start:run.start-ms})
