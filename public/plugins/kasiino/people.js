// B2084: the figures of the casino: the staff at their posts, the guests on their rounds, the two of the stage. Who is where follows from the clock
// (folk-rules.js); here they are made, one after another in small steps, set in their places and moved. A figure is one draw.
import {T,cyl,orb,batch,group,dispose,painted} from '../../art.js'
import {walkerSteps} from '../../person-art.js'
import {stepNpc} from '../../npc-motion.js'
import {headingOf,headingTo} from '../../facing.js'
import {hinge,sway} from '../../hinge.js'
import {swing} from '../../venue-people.js'
import {Mold} from './mold.js'
import {staff,seaFolk,seaFew,guests,cast,routes,whereIs,onStage,FEW,MOST} from './folk-rules.js'

const TAU=Math.PI*2,BEHIND=.95 // how far behind the chair a guest stands
const evening=[[5,2,1,2,1,2],[4,4,1,2,1,2],[8,6,3,2,3,2],[5,3,1,3,1,2],[8,2,3,2,3,2],[4,2,1,5,1,10],[8,8,3,2,3,2],[5,7,1,10,1,10],[8,3,3,2,3,4],[2,2,4,2,3,2]]
export function guestLook(seed){const fit=evening[seed%10],woman=fit[0]===8||fit[0]===2;return {model:woman?1:0,fit,hair:woman?[1,3,4,5][seed%4]:[0,0,2,0][seed%4],hairColor:[0,1,4,3,2,6][seed%6],skin:seed%4,gear:seed%5===3?4:0,bag:3,jewel:woman?3:0}}
const black=[5,2,1,2,1,2],shirt=[4,4,1,2,1,2]
export const staffLook=i=>({model:i%2,fit:shirt,skin:(i*3+1)%4,hair:i%2?[3,1,4][i%3]:[0,2,0][i%3],hairColor:[1,0,4,2,3][i%5],gear:0,bag:3,jewel:i%2})
const looks={valvur:{model:0,fit:black,skin:1,hair:0,hairColor:0,gear:0,bag:3,jewel:0},laulja:{model:1,fit:[8,8,3,2,3,2],skin:0,hair:3,hairColor:2,gear:0,bag:3,jewel:3},portjee:{model:0,fit:[3,2,1,2,1,2],skin:1,hair:2,hairColor:3,gear:0,bag:3,jewel:0},teener:{model:1,fit:[8,8,3,2,3,2],skin:1,hair:4,hairColor:1,gear:0,bag:3,jewel:3},pianist:{model:0,fit:black,skin:2,hair:2,hairColor:1,gear:0,bag:3,jewel:0}}
// The house's waistcoat and golden bow over the white shirt: one shape for all, made once.
const suits=new Map()
function* waistcoat(o,cloth=0x1c5a40,tie=0xf0b54a){
  let suit=suits.get(cloth)
  if(!suit){const m=new Mold();m.lathe(cloth,0,0,0,[[.215,1],[.225,1.12],[.245,1.3],[.235,1.42],[.17,1.52]],12,{from:.24,to:TAU-.24,sx:1.04,sz:.8});for(const s of [-1,1])m.box(tie,s*.05,1.5,.17,.07,.05,.03,{a:s*.2});suit=(yield* m.meshing(painted,null,'Vest'));suits.set(cloth,suit)}
  const q=new T.Mesh(suit.geometry,suit.material);q.rotation.y=Math.PI;q.name='Vest';q.userData.shared=true;o.userData.joints.body.add(q)
}
// Poses of the arms and the legs; k: seconds with the figure's own offset.
const legs=(j,a,b)=>{for(let i=0;i<2;i++){j.legs[i].rotation.set(a,0,(i?1:-1)*.08);j.shins[i].rotation.set(b,0,0)}},arm=(j,i,x,z,f)=>{j.arms[i].rotation.set(x,0,z);j.forearms[i].rotation.set(f,0,0)}
const still=(j,x=0)=>{j.body.rotation.set(x,0,0);j.body.position.set(0,0,0);if(x)hinge(j.body)}
export const poses={
  sit(j,k,s){legs(j,1.45,-1.4);still(j,-.1);const u=Math.max(0,Math.sin(k*.45+s));arm(j,0,.75,-.12,.85);arm(j,1,.7+.35*u*u,.12,.85-.35*u*u)},
  play(j,k,s){legs(j,1.4,-1.35);still(j,-.06);const u=(k*.4+s*.37)%1,q=u<.16?Math.sin(u/.16*Math.PI):0;arm(j,0,.55,-.1,.9);arm(j,1,.8+.2*q,.02,.55-.2*q)},
  bar(j,k,s){legs(j,1.2,-1.1);still(j,-.12);const u=(k*.09+s*.61)%1,q=u<.14?Math.sin(u/.14*Math.PI):0;arm(j,0,.8,-.14,.95);arm(j,1,.8+.35*q,.12,.95+.75*q)},
  rest(j,k,s){legs(j,1.5,-1.45);still(j,.12);arm(j,0,.45,-.3,.75);const u=Math.max(0,Math.sin(k*.6+s*2));arm(j,1,.45+.4*u,.3,.75+.5*u)},
  stand(j,k,s){legs(j,0,0);still(j);const u=Math.max(0,Math.sin(k*.7+s*1.7));arm(j,0,.12,-.08,.2);arm(j,1,.35+.35*u,.12,1.45-.3*u)},
  lean(j,k,s){legs(j,.18,0);still(j,-.24);arm(j,0,.95+.05*Math.sin(k+s),-.12,.35);arm(j,1,1.1,.12,.3)},
  deal(j,k,s){legs(j,0,0);const u=(k*.3+s*.27)%1,q=u<.5?Math.sin(u*TAU*2)**2:0;still(j,-.08);arm(j,0,.5+.12*q,-.12,.95);arm(j,1,.55+.45*q,.12-.3*q,.85-.35*q)},
  pour(j,k,s){legs(j,0,0);still(j,-.05);const u=Math.sin(k*3);arm(j,0,.75,-.1,.9);arm(j,1,.85+.08*u,.05,.8+.2*u)},
  guard(j,k){legs(j,0,0);still(j);sway(j.body,.012*Math.sin(k*.6));arm(j,0,.28,.24,.95);arm(j,1,.28,-.24,.95)},
  hello(j,k){legs(j,0,0);still(j,-.1);arm(j,0,.15,-.1,.2);arm(j,1,2.3,.25,.55+.35*Math.sin(k*7))},
  sing(j,k){legs(j,0,0);still(j);sway(j.body,.05*Math.sin(k*1.4));arm(j,0,1.1+.35*Math.sin(k*.7),-.45,.35);arm(j,1,.95,.15,1.65)},
  piano(j,k){legs(j,1.45,-1.4);still(j,-.06+.03*Math.sin(k*2));arm(j,0,.72+.07*Math.sin(k*6),-.2+.08*Math.sin(k*1.1),.75);arm(j,1,.72+.07*Math.cos(k*7),.2+.1*Math.sin(k*.9),.75)}
}
// deep: those of the VIP floor (B2234) instead of the hall's.
export function people({phone=false,deep=false}={}){
  const list=[],o={x:0,y:0,z:0,a:0,dx:0,dz:1,how:'',low:0,leg:0},most=phone?FEW:MOST,A={list,root:new T.Group(),done:false,close:null}
  A.root.name='Kasiino rahvas'
  function* one(profile,kind,q,vest){
    const g=new T.Group(),f=yield* walkerSteps(g,q.i%4,profile);if(vest)yield* waistcoat(f,...deep?[0x123a60,0xffa733]:[])
    if(kind==='cast'&&q.role==='laulja'){const m=group(f.userData.joints.forearms[1],0,-.42,-.03);cyl(m,0x23262d,0,0,-.05,.04,.2,.04).rotation.x=Math.PI/2;orb(m,0xd9c08a,0,0,-.17,.08,.08,.1);batch(m)}
    f.traverse(e=>{if(e.isMesh)e.castShadow=e.receiveShadow=false});f.visible=false;A.root.add(f)
    list.push({o:f,kind,q,seed:q.i*1.7,on:false,fresh:true,zone:'',how:'',x:0,z:0,y:0});yield
  }
  // The foyer's staff first, then the other staff (on a phone one of each kind of table), then the guests, the stage last.
  A.steps=deep?(function*(){
    for(const [i,q] of seaFolk.slice(0,phone?seaFew:99).entries())yield* q.guest?one(guestLook(q.look),'guest',{...q,i:i+70,fixed:true}):one(looks[q.role]||staffLook(q.look),'staff',{...q,i:i+60},!looks[q.role])
    A.enough=A.done=true
  })():(function*(){
    for(const [i,q] of staff.entries()){if(phone&&i>6&&i!==staff.length-2&&i!==10&&!q.always)continue;yield* one(looks[q.role]||staffLook(q.look),'staff',{...q,i},!looks[q.role]);if(i===3)A.foyer=true}
    yield* routes(most);let n=0;for(const q of guests.slice(0,most)){yield* one(guestLook(q.seed),'guest',q);if(++n===(phone?5:14))A.enough=true}
    A.enough=true;for(const [i,q] of cast.entries())yield* one(looks[q.role],'cast',{...q,i:i+40});A.done=true
  })()
  // t: seconds of the shared clock; set: the stage's set or null; me: the player; zones: which rooms are drawn.
  // seat(x,z): the chair by x,z that a player has, or null: the guest whose chair it is stands behind it and looks on. eye: the camera, for nobody stands in it.
  A.move=(t,dt,elapsed,set,me,shown,zoneOf,seat=()=>null,eye=null)=>{
    A.close=null;let near=2.3
    for(let i=0;i<list.length;i++){
      const f=list[i],{q,o:fig}=f;let on=true
      if(q.fixed){o.x=q.x;o.y=0;o.z=q.z;o.a=q.a;o.how=q.how;o.low=q.low;o.leg=0}else if(f.kind==='guest')whereIs(q,t,o);else if(f.kind==='cast')on=!!set&&onStage(q,set.since,o);else{o.x=q.x;o.y=q.y;o.z=q.z;o.a=q.a;o.how=q.how||q.role;o.low=q.low||0}
      if(f.kind==='guest'&&!o.y){const q=seat(o.x,o.z);if(q)f.chair=q;f.back=Math.max(0,Math.min(1,(f.back||0)+(q?dt:-dt)*1.4));if(f.back){const {x,z,a}=f.chair,far=BEHIND-Math.hypot(o.x-x,o.z-z);if(far>0){o.x+=Math.sin(a)*far*f.back;o.z+=Math.cos(a)*far*f.back;if(o.how!=='walk'&&f.back>.35){o.how='stand';o.low=0}}}}
      f.zone=on?q.zone||zoneOf(o.x,o.z,o.y):'';f.x=o.x;f.z=o.z;f.y=o.y;f.how=on?o.how:'';on&&=shown[f.zone]&&!(eye&&f.back&&Math.hypot(eye.x-o.x,eye.z-o.z)<.9);f.on=on;if(fig.visible!==on)fig.visible=on
      if(!on){f.fresh=true;continue}
      const pos=fig.position,d=Math.hypot(me.x-o.x,me.z-o.z),walk=o.how==='walk',mine=d<2.6&&Math.abs(me.y-o.y)<2,look=mine&&(o.how==='valvur'||o.how==='baar'||o.how==='garderoob'||o.how==='kassa'||o.how==='portjee'||o.how==='teener'||o.how==='stand')
      pos.set(o.x,o.y+o.low,o.z);const a=walk?headingOf(o.dx,o.dz):look?headingTo(pos,me):o.a
      if(f.fresh){fig.rotation.y=a;f.fresh=false}else swing(fig,a,dt*7)
      if(f.kind!=='guest'&&mine&&d<near){near=d;A.close=f}
      if(!stepNpc(fig,elapsed))continue
      fig.userData.eyes?.blink(elapsed);const j=fig.userData.joints,k=t%10000
      if(walk){j.body.rotation.x=0;continue}
      const p=poses[o.how]||(o.how==='valvur'||o.how==='portjee'||o.how==='teener'?(d<5&&t-(f.hi||0)<3?poses.hello:poses.guard):o.how==='baar'?poses.pour:o.how==='rulett'||o.how==='blackjack'||o.how==='pokker'?poses.deal:poses.stand)
      p(j,k,f.seed)
    }
  }
  A.free=()=>{for(const f of list)dispose(f.o);list.length=0;A.root.removeFromParent()}
  return A
}
