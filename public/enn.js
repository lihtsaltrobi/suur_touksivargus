// B1590: Pudeli-Enn in Jõgeva (enn-rules.js). By day he strolls a loop through the centre with a big clinking plastic
// bag in each hand and a cap on, looks into a bin by the square's benches, waits a bit by the station and feeds the
// deposit machine by the supermarket (you hear the bottles go in). E next to him: "Vennas, taarat on?" Give him your
// empties and the server, which checks that you stand next to him (server/msg/enn.mjs), adds +10 street rep and he
// calls you a kõva vend; say no and he takes it with a shrug. The empties: a finished bottled drink (snack.js) and a
// few lying about Jõgeva's centre (E to pick one up), kept per player name in this browser.
import {group,box,orb,cyl,sign,pedestrian,dispose,hinge} from './art.js'
import {folk,isDown} from './folk.js'
import {stand} from './bystanders.js'
import {stepNpc,poseNpc} from './npc-motion.js'
import {fall} from './distance-rules.js'
import {load,save,stale} from './name-store.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {enn,machine,where,said,lines,litter,lying,pick,drained,hand,revive,words,reach,bag,validView,title} from './enn-rules.js'
import {onFrame,onPrompt,onSetup,testApi,ask,p,w,ui,net,outside,floor,down,deed,seldom,afar} from './game.js'

const store='taara'
const now=()=>net.now()
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!ui.modal&&!down()&&!(p.dead>0)

// ---- The empties, per player name.
let empties=revive(),owner
function mine(){
  const name=p.name||''
  if(owner!==name||stale(store)){owner=name;empties=load(store,name,revive,revive)}
  return empties
}
const keep=()=>save(store,owner,empties)

// ---- The sound of bottles: a few short glassy tinkles, quieter further off (near 3 m, gone at 40 m).
function clink(metres,n=3){
  const a=sound.outside(),level=fall(metres,3,reach.hear)
  if(!a||!(level>0))return
  try{
    const {ctx,master}=a,t=ctx.currentTime
    for(let i=0;i<n;i++){
      const when=t+i*(.09+Math.random()*.12),osc=ctx.createOscillator(),g=ctx.createGain()
      osc.type='sine';osc.frequency.setValueAtTime(2200+Math.random()*1900,when)
      g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(.06*level,when+.004);g.gain.exponentialRampToValueAtTime(.0001,when+.22)
      osc.connect(g);g.connect(master);osc.start(when);osc.stop(when+.25)
    }
  }catch{}
}

// ---- Enn himself: a worn brown jacket, jeans, boots, a cap; a full plastic bag in each hand, necks sticking out.
function plasticBag(hand,seed){
  const b=group(hand,0,-.36,-.04)
  orb(b,0xe9edf0,0,-.2,0,.4,.48,.3)
  box(b,0x2f7bd0,0,-.12,.151,.22,.07,.01) // the shop's stripe
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.08,c=[0x2f6b2a,0x7a4a1c,0xcfe3d6,0x2f6b2a][(i+seed)%4]
    cyl(b,c,x,.06+.03*(i%2),(i%2?-.05:.05),.05,.14,.05);cyl(b,c,x,.16+.03*(i%2),(i%2?-.05:.05),.025,.07,.025)
  }
  cyl(b,0xc8ccd0,0,.0,0,.03,.22,.03) // the twisted handles
  return b
}
let me=null
function build(){
  const g=group(outside)
  const o=stand(pedestrian(g,0,{model:0,hair:1,hairColor:6,skin:0,gear:0,fit:[6,10,0,1,2,2],bag:3,jewel:0},true))
  o.name=enn.name
  folk(o,{name:enn.name,role:true}) // B1920
  const {body:b,forearms}=o.userData.joints
  // B1982: what he wears and carries comes in the pictures after; all at once held one for 20 ms on a console, and he is far off yet.
  const rest=[()=>{ // a faded grey cap with its peak (the game's peaked cap, in his own colours)
    cyl(b,0x45423d,0,1.922,0,.452,.167,.437);orb(b,0x55514a,0,1.999,0,.448,.201,.445);orb(b,0x34322e,0,1.86,-.188,.387,.054,.336)
  },()=>plasticBag(forearms[0],0),()=>plasticBag(forearms[1],2)]
  me={g,o,rest,said:'',bubble:null,until:0,line:'',nextClink:0}
}
function bubble(text){
  if(me.said===text)return
  me.said=text
  if(me.bubble){dispose(me.bubble);me.bubble=null}
  if(text)me.bubble=sign(me.o,text,0,2.45,0,Math.min(4.8,.12*text.length+.7),.34,'#ffffff','#172537',true)
}
// A line of his own for a few seconds (thanks, a grumble), over the clock's lines.
function speakNow(text,secs=5){if(me){me.line=text;me.until=now()+secs*1000}}

// ---- The deposit machine: a white cabinet with a green front, a round slot and TAARA over it.
let booth=null
function buildMachine(){
  const g=group(outside,machine.x,floor(machine.x,machine.z),machine.z,machine.a)
  box(g,0xeef0ec,0,.95,0,1.1,1.9,.7);box(g,0x2c8a4b,0,1.05,.355,.9,1.3,.02)
  cyl(g,0x1b1f22,0,1.15,.37,.26,.04,.26).rotation.x=Math.PI/2
  box(g,0x1b1f22,.28,.72,.37,.2,.12,.02)
  sign(g,'TAARA',0,1.72,.37,.8,.22,'#2c8a4b','#ffffff')
  g.name='Taaraautomaat'
  booth=g
}
// ---- Empties lying about: a green bottle or a silver can on its side.
const shown=new Map()
function buildLitter(i){
  const q=litter[i],g=group(outside,q.x,floor(q.x,q.z),q.z,i*1.7)
  if(q.what==='purk')cyl(g,0xb9c2cc,0,.06,0,.13,.25,.13).rotation.z=Math.PI/2
  else{const c=cyl(g,0x2f6b2a,0,.07,0,.13,.3,.13);c.rotation.z=Math.PI/2;cyl(g,0x2f6b2a,.2,.07,0,.06,.12,.06).rotation.z=Math.PI/2}
  return g
}

// ---- Giving.
let pending=null
function talk(){
  const e=mine()
  speakNow(e.n?lines.ask:lines.askNone,6)
  const answers=[]
  if(e.n)answers.push(['Anna '+words(e.n),()=>give(e.n)])
  if(e.n>1)answers.push(['Anna üks pudel',()=>give(1)])
  answers.push(['Ei ole, sorri',()=>{const l=lines.no[Math.floor(now()/1000)%lines.no.length];speakNow(l);toast(enn.name+': '+l)}])
  answers.push(['Mis sa nendega teed?',()=>{speakNow(lines.what,9);ui.choose(enn.name+' · '+enn.title,lines.what,[['Selge, vennas',()=>talk()]])}])
  ui.choose(enn.name+' · '+enn.title,(e.n?lines.ask:lines.askNone)+' (sul on '+words(e.n)+')',answers)
}
function give(n){
  if(!net.online)return toast('Ühendus puudub')
  if(pending&&now()<pending.until)return
  pending={n,until:now()+4000}
  net.send({taara:{give:n}})
}
function answer(m){
  const v=validView(m)
  if(v)net.taara=v
  const sent=pending;pending=null
  if(!sent)return
  if(typeof m.error==='string'){speakNow(m.error);toast(enn.name+': '+m.error);return}
  if(!(m.d>0))return
  const e=mine()
  if(hand(e,Math.min(sent.n,e.n)))keep()
  speakNow(sent.n>=5?lines.thanksMany:lines.thanks,6)
  setTimeout(()=>speakNow(lines.toMachine,5),3000)
  if(me)clink(Math.hypot(me.o.position.x-p.x,me.o.position.z-p.z),6)
  sound.ping()
  toast('+'+m.d+' reppi · oled kõva vend'+(v&&title(v.rep)&&title(v.rep)!=='Kõva vend'?' · '+title(v.rep):''))
  deed('taara')
}

onSetup(()=>{
  net.onTaara=answer
  w.events.addEventListener('empty',e=>{
    const x=mine()
    if(drained(x)){keep();toast(e.detail.name+' on joodud · tühi pudel kotti ('+x.n+')')}
  })
})

onPrompt(164.8,()=>{
  if(!free())return false
  if(me&&me.o.visible&&!isDown(me.o)&&Math.hypot(me.o.position.x-p.x,me.o.position.z-p.z)<reach.prompt)return ask('E',enn.name+' · Vennas, taarat on?',talk)
  const e=mine(),t=now()
  for(const [i,g] of shown){
    const q=litter[i]
    if(!g.visible||Math.hypot(q.x-p.x,q.z-p.z)>1.6)continue
    if(e.n>=bag.most)return ask('E','Kott on täis · '+bag.most+' tühja',()=>toast('Kott on täis · vii taara Pudeli-Ennule'))
    return ask('E','Korja tühi '+q.what,()=>{if(pick(e,i,t)){keep();g.visible=false;clink(0,2);toast('Tühi '+q.what+' kotti ('+e.n+')')}})
  }
  return false
})

onFrame(345.5,()=>{
  const city=p.room==='city',t=now()
  // The machine and the litter, near the centre only.
  const dm=Math.hypot(machine.x-p.x,machine.z-p.z)
  let built=false // one thing in a picture
  if(city&&dm<400&&!booth){buildMachine();built=true}
  if(booth&&(!city||dm>450)){dispose(booth);booth=null}
  if(booth)booth.position.y=floor(machine.x,machine.z) // B1914: the ground may come in later than the machine
  const e=mine();let least=dm
  litter.forEach((q,i)=>{
    const d=Math.hypot(q.x-p.x,q.z-p.z),g=shown.get(i);least=Math.min(least,d)
    if(city&&d<reach.build&&!g){if(!built){shown.set(i,buildLitter(i));built=true}}
    else if(g&&(!city||d>reach.drop)){dispose(g);shown.delete(i)}
    const h=shown.get(i)
    if(h){h.visible=lying(e,i,t);if(h.visible)h.position.y=floor(q.x,q.z)} // B1914
  })
  // Enn.
  const q=city?where(t,net.epoch):null,d=q?Math.hypot(q.x-p.x,q.z-p.z):Infinity
  if(q&&d<reach.build&&!me&&!built)build()
  else if(me?.rest.length&&!built)me.rest.shift()()
  if(me&&(!q||d>reach.drop)){if(me.bubble)dispose(me.bubble);dispose(me.g);me=null}
  if(!me)return booth||shown.size?undefined:city?afar(Math.min(least,d),Math.max(400,reach.build)):seldom
  const o=me.o,s=t/1000
  o.position.set(q.x,floor(q.x,q.z),q.z);o.rotation.y=q.a
  if(q.walking)stepNpc(o,s,1590)
  else{
    o.userData.animate?.(s,false)
    const j=o.userData.joints
    poseNpc(j,0,0,s)
    if(!o.userData.unseen&&(q.what==='machine'||q.what==='bin')){
      // Feeding the machine or rummaging: bent a little, the right arm forward and moving.
      j.body.rotation.set(-.25,0,0);j.body.position.set(0,0,0);hinge(j.body);j.arms[1].rotation.set(1.1+.25*Math.sin(s*3),0,.1);j.forearms[1].rotation.set(.5,0,0)
    }
  }
  if(isDown(o))return bubble('')
  if(q.what==='machine'&&t>=me.nextClink){me.nextClink=t+1100+Math.random()*900;clink(d,2)}
  bubble(me.until>t?me.line:d<30?said(q,t):'')
})

testApi({enn:{where:t=>where(t??now(),net.epoch),machine,litter,
  get shown(){return me?{x:me.o.position.x,z:me.o.position.z,said:me.said,bags:2}:null},
  get empties(){return {...mine()}},
  // For the browser check: empties as if picked up, without walking to each.
  add(n=1){const e=mine();for(let i=0;i<n;i++)drained(e);keep();return e.n},
  give,talk,get pending(){return pending}
}})
