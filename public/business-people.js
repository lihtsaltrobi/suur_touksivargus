// B2087: the people round a business, seen: who works there stands before the hall, mends, or bends over a scooter in the street, and
// rides home on it once it has its battery; whoever turned up waits for an answer. E beside one of them talks (docs/choices.md). Who is
// where follows from the clock (business-rules.js whereIs, meetAt), so nothing is sent for it. Whoever has no firm of their own sees
// the people of the firm whose sign hangs over the gate.
import {T,group,box,cyl,batch,dispose} from './art.js'
import {walkerSteps} from './person-art.js'
import {stepNpc} from './npc-motion.js'
import {sharer,work} from './picture-share.js'
import {headingTo} from './facing.js'
import {folk,isDown} from './folk.js'
import {rates,meetAt,chancePlace,dayOf,say} from './business-rules.js'
import {who,comfyOf,onDuty} from './business-staff.js'
import {waiting} from './business-parts.js'
import {good,bad,said,surprises} from './business-lines.js'
import {colourOf} from './crew-art.js'
import {view,front,live,send,chanceName,changed} from './business.js'
import {mapMarks,toast} from './hud.js'
import {releaseMouse} from './input.js'
import {G,p,w,ui,net,town,outside,ask,onFrame,onPrompt,testApi} from './game.js'

const see=120,cast=new Map(),want=new Map(),turn=sharer(2) // cast: key -> {o, key, x, z, a, how, n}; key is who and where
const looks={star:{model:1,skin:1,hair:5,hairColor:7,gear:2,bag:3,jewel:3,fit:[8,7,3,1,3,2]},check:{model:0,skin:0,hair:0,hairColor:6,gear:3,bag:0,jewel:0,fit:[5,3,1,3,1,2]},
  thief:{model:0,skin:2,hair:0,hairColor:1,gear:1,bag:3,jewel:0,fit:[6,5,0,2,0,4]},rider:{model:1,skin:0,hair:2,hairColor:4,gear:6,bag:0,jewel:0,fit:[1,6,2,4,4,4]}}
// The work vest in the firm's colour, with a light stripe, and a tool belt.
export function vest(actor,colour){
  const g=group(actor.userData.joints.body),c=new T.Color(colourOf(colour)).getHex()
  cyl(g,c,0,1.2,0,.53,.5,.38);cyl(g,0xe9eef0,0,1.13,0,.54,.06,.39);cyl(g,0x3a2f28,0,.93,0,.52,.07,.38);box(g,0xffca28,.24,.88,-.05,.08,.15,.13);batch(g)
}
let making=null
function* dress(q){
  const g=new T.Group(),o=yield* walkerSteps(g,1,q.profile)
  if(q.colour!==null)vest(o,q.colour)
  return o
}
const seen=[] // the same as cast, to go through in every frame
const list=()=>{seen.length=0;seen.push(...cast.values())}
const drop=k=>{const c=cast.get(k);if(c){dispose(c.o);cast.delete(k);list()}}
// Who should be seen from here now.
const near=q=>q&&Math.hypot(p.x-q.x,p.z-q.z)<see
function plan(){
  want.clear();if(p.room!=='city'){goodbye=null;return}
  const b=view?live():front;if(!b||b.rest)return
  const now=net.now(),c=view&&waiting(b,now)
  for(const q of b.people){
    if(c?.n===q.n)continue
    const o=view?meetAt(b,q,now):q.off!==dayOf(now)&&onDuty({...b,rest:false},q,now,dayOf(now))?meetAt({...b,out:null},q,now):null
    if(near(o))want.set('s'+q.n+(o.at==='street'?'@'+b.out.place+o.i:''),{x:o.x,z:o.z,a:null,how:o.at==='street'?'fetch':o.busy?'mend':'hall',i:o.i,n:q.n,name:who(b,q).name,profile:who(b,q).profile,colour:b.colour})
  }
  if(c){
    const o=chancePlace(b),q=b.people.find(q=>q.n===c.n);if(near(o))want.set('c'+c.id,{x:o.x,z:o.z,a:o.a,how:'guest',n:c.n,name:chanceName(b),profile:q?who(b,q).profile:looks[c.id],colour:q?b.colour:null})
  }
  if(goodbye&&performance.now()<goodbye.till)want.set(goodbye.k,goodbye.q)
}
let goodbye=null
function place(k,q,o){
  outside.add(o);o.position.set(q.x+(q.how==='fetch'?.75:0),0,q.z);o.position.y=town.height(o.position.x,o.position.z)
  o.rotation.y=q.a??(q.how==='fetch'?Math.PI/2:0)
  folk(o,{name:q.name,model:o,talk:false,role:true});cast.set(k,{...q,o,t:Math.random()*9});list()
}
// The one who has just seen to scooter i, to ride off on it (business-hall.js).
export function rider(i){
  for(const [k,c] of cast)if(c.how==='fetch'&&c.i===i&&!isDown(c.o)){cast.delete(k);list();return c.o}
  return null
}
export function onDeck(o){const {body,arms,forearms,legs,shins}=o.userData.joints;body.rotation.x=body.position.z=0;for(let i=0;i<2;i++){arms[i].rotation.set(.75,0,i?.16:-.16);forearms[i].rotation.set(.35,0,0);legs[i].rotation.set(i?.12:-.1,0,0);shins[i].rotation.set(-.08,0,0)}}
let next=0,lack=false
changed.push(()=>{next=0})
onFrame(304.8,dt=>{
  const t=performance.now()
  if(t>=next){
    next=t+700;plan()
    // Whoever was by a scooter stays a moment longer: the street (business-hall.js) lets them ride off on it.
    for(const [k,c] of cast)if(want.has(k))c.done=false;else if(c.how==='fetch'&&!c.done)c.done=true;else drop(k)
    for(const {o} of seen)if(!isDown(o))o.position.y=town.height(o.position.x,o.position.z) // the ground gets finer as its tile comes
    lack=true
  }
  if(!making&&lack){lack=false;for(const [k,q] of want)if(!cast.has(k)){making={k,q,steps:dress(q)};lack=true;break}}
  if(making){
    const r=work(turn,making.steps,2);if(r){const {k,q}=making;making=null;if(want.has(k)&&!cast.has(k))place(k,q,r.value);else dispose(r.value)}
  }
  for(const c of seen){
    const {o}=c,d=Math.hypot(p.x-o.position.x,p.z-o.position.z);if(d>70)continue
    c.t+=dt
    if(c.how==='hall'||c.how==='guest'){const a=d<6?headingTo(o.position,p):c.a??(c.home??=o.rotation.y+2.6);o.rotation.y+=Math.atan2(Math.sin(a-o.rotation.y),Math.cos(a-o.rotation.y))*Math.min(1,dt*4)}
    if(!stepNpc(o,G.elapsed))continue
    o.userData.eyes?.blink(G.elapsed)
    if(c.how==='fetch'||c.how==='mend'){
      const {body,arms,forearms}=o.userData.joints,s=Math.sin(c.t*5)*.12
      body.rotation.x=-.5;body.position.z=.9*Math.sin(.5);body.position.y+=.9*(1-Math.cos(.5)) // bent at the hips
      for(let i=0;i<2;i++){arms[i].rotation.set(1.05+(i?s:-s),0,i?-.1:.1);forearms[i].rotation.set(.45-(i?s:-s),0,0)}
    }
  }
})

// ---- Talking.
const day=()=>dayOf(net.now())
// What one can say to somebody of one's staff, in every kind of business. reply(k): what follows the server's yes (business-lines.js said).
export const staffMenu=(q,send,reply)=>[
  ...q.praised===day()?[]:[['Hea töö, nii jätka!',()=>send('praise',{n:q.n},reply('praised'))]],
  ...q.off===day()||q.paid===day()?[]:[['Täna on sul vaba päev',()=>send('free',{n:q.n},reply('off'))]],
  ...q.given===day()?[]:[['Preemia · '+say(rates.bonus),()=>send('bonus',{n:q.n},reply('bonus'))]],
  ['Ei sega rohkem',()=>{}]]
let turns=0
function words(b,q,how){
  const o=who(b,q),g=o.model?'w':'m',of=k=>said[k][g]
  if(q.short===day())return of('unpaid')
  if(q.mood<rates.warn)return of('angry')
  if(q.day===day()&&q.count>comfyOf(b))return of('tired')
  switch(turns++%3){case 0:return of(how==='hall'?q.mood>=75?'glad':'hall':how);case 1:return good[o.good][g];default:return bad[o.bad][g]}
}
function talk(c){
  releaseMouse()
  const b=view&&live(),q=b?.people.find(q=>q.n===c.n),how={who:c.o}
  if(c.how==='guest')return guest(b,c,how)
  if(!q){const o=who(front,c),g=o.model?'w':'m';return ui.choose(c.name,[good[o.good][g],bad[o.bad][g]][turns++%2],[['Jõudu tööle!',()=>{}]],how)}
  const o=who(b,q),g=o.model?'w':'m',reply=k=>()=>{if(cast.size)ui.choose(c.name,said[k][g],[['Selge',()=>{}]],how)}
  ui.choose(c.name,words(b,q,c.how),staffMenu(q,send,reply),how)
}
function guest(b,c,how){
  const k=b&&waiting(b,net.now());if(!k)return toast('Juba läks')
  const s=surprises[k.id],q=b.people.find(q=>q.n===k.n),g=q&&(who(b,q).model?'w':'m'),key='c'+k.id
  ui.choose(c.name,s.line||s.lines[g],s.near.map(([label,does,line],i)=>[label+(does.till?' · +'+say(does.till*100):does.bonus?' · '+say(rates.bonus):''),()=>send('meet',{id:k.id,way:i},()=>{
    goodbye={k:key,q:{...c,o:undefined},till:performance.now()+9000};next=0
    ui.choose(c.name,typeof line==='string'?line:line[g],[['Nägemist!',()=>{}]],how)
  })]),how)
}
onPrompt(174.34,()=>{
  if(p.room!=='city'||w.game||p.ride||p.seat||p.dead||!cast.size)return
  let best=null,d=2
  for(const c of seen){const n=Math.hypot(p.x-c.o.position.x,p.z-c.o.position.z);if(n<d&&!isDown(c.o)){d=n;best=c}}
  if(!best||goodbye&&best.how==='guest')return
  return ask('E','Räägi · '+best.name,()=>talk(best))
})

// ---- The one who waits is on both maps.
let marked=''
changed.push(()=>{
  const b=view&&live(),c=b&&waiting(b,net.now()),k=c?c.id+c.until:'';if(k===marked)return
  marked=k;for(let i=mapMarks.length-1;i>=0;i--)if(mapMarks[i].chance)mapMarks.splice(i,1)
  if(c){const o=chancePlace(b);mapMarks.push({x:o.x,z:o.z,color:0xffca28,icon:'!',label:chanceName(b),chance:true})}
})
testApi({firmaPeople:{get list(){return [...cast].map(([k,c])=>({k,how:c.how,name:c.name,x:c.o.position.x,z:c.o.position.z}))},talk:k=>talk(cast.get(k)),figures:()=>seen.map(c=>c.o)}})
