// B913: the page's half of "Pink, mida pole" (kilekott-rules.js; the server keeps how far one is and judges the choice,
// server/kilekott.mjs). Leili sits on a bench that is not there, the official leaves a plastic bag, the deputy mayor and the
// paper both want it. What the player chose stands at the bench's place from then on, in their own game. Nothing is built or
// drawn away from the park.
import {follow} from './mission-starts.js'
import {group,box,cyl,orb,sign,figure,batch,dispose} from './art.js'
import {folk,isDown} from './folk.js'
import {S,people,places,words,title,near} from './kilekott-rules.js'
import {headingOf} from './facing.js'
import {track} from './job-registry.js'
import {releaseMouse} from './input.js'
import {toast} from './hud.js'
import {speak} from './voice-rules.js'
import * as sound from './sound.js'
import {G,onPrompt,onFrame,onSetup,testApi,ask,p,w,net,ui,outside,town,distance,deed,inTime} from './game.js'

let state=null,asked=0,cast={},things=null,shown='',next=0,said=[]
const looks={leili:[1,{model:1,hair:3,hairColor:3,skin:0,gear:0,fit:[4,2,1,1,1,1],bag:0,jewel:0}],tempel:[2,{model:0,hair:1,hairColor:2,skin:1,gear:0,fit:[3,3,1,1,1,1],bag:2,jewel:0}],
  pidulint:[3,{model:0,hair:2,hairColor:0,skin:0,gear:0,fit:[1,1,1,1,1,1],bag:0,jewel:1}],reporter:[0,{model:1,hair:2,hairColor:1,skin:1,gear:0,fit:[5,4,1,2,2,2],bag:1,jewel:0}]}
const say=t=>{said.push(t);toast(t)}
const from=(k,t)=>{speak(t,cast[k]);say(people[k].name.split(' ').at(-1)+': '+t)} // B2308: heard from where they stand
const goal=(k,label)=>{if(!w.game)w.destination={x:places[k].x,z:places[k].z,label,kilekott:true}}
const forget=()=>{if(w.destination?.kilekott)w.destination=null}
const on=at=>group(outside,at.x,town.height(at.x,at.z),at.z,at.a||0)
// Built before the ground had come (a respawn here), they find it again.
const level=()=>{for(const g of [...Object.values(cast),...things?[things]:[]])g.position.y=town.height(g.position.x,g.position.z)}

function person(k){
  const g=on(places[k]),q=people[k];g.name=q.name;g.rotation.y=headingOf(Math.sin(places[k].a),Math.cos(places[k].a))
  const body=figure(g,...looks[k]);folk(g,{name:q.name,model:body,role:true,talk:false})
  sign(g,q.name+' · '+q.role,0,2.3,0,2,.24,'#24405c','#ffffff',true)
  if(k==='pidulint'){ // a ribbon over the shoulder and scissors nobody has taken from him
    const s=box(body.userData.joints.body,0x2f7fd6,0,1.12,-.2,.13,.72,.03);s.rotation.z=.6
    box(body.userData.joints.body,0xd9dde2,.36,.82,-.16,.05,.3,.04)
  }
  if(k==='reporter')box(body.userData.joints.body,0x20262e,.3,1.12,-.24,.12,.09,.16)
  return g
}
// The plastic bag: a sagging sack with two handles and a bolt that looks out.
function bag(){
  const g=on(places.bag)
  orb(g,0xf4f4f0,0,.19,0,.36,.38,.26);box(g,0xf4f4f0,0,.33,0,.3,.12,.16)
  for(const s of [-1,1]){const h=box(g,0xe2e2dc,s*.09,.45,0,.03,.16,.05);h.rotation.z=s*.25}
  box(g,0xc8342c,0,.21,.125,.2,.12,.02);cyl(g,0x8f979e,.12,.41,.03,.03,.12,.03)
  g.scale.setScalar(1.5);batch(g);return g
}
const post=(g,x,z)=>{cyl(g,0xc9ced4,x,.5,z,.05,1,.05);orb(g,0xe0b73a,x,1.03,z,.1,.1,.1)}
const slats=g=>{for(const z of [-.16,0,.16])box(g,0xb06f3c,0,.46,z,1.9,.05,.13);for(const y of [.68,.86])box(g,0xb06f3c,0,y,-.27,1.9,.13,.04);for(const s of [-1,1]){box(g,0x2b3140,s*.78,.23,0,.07,.44,.4);box(g,0x2b3140,s*.78,.66,-.24,.07,.5,.05)}}
const results={
  paper(){const g=on(places.bench);slats(g);batch(g);sign(g,words.sign.paper[0],1.35,1.02,0,.8,.24,'#ffd35a','#1d2a3a');sign(g,words.sign.paper[1],1.35,.8,0,.8,.16,'#ffffff','#1d2a3a');cyl(g,0x59636d,1.35,.45,-.04,.05,.9,.05);return g},
  keep(){const g=on(places.bench);for(const s of [-1,1])cyl(g,0x59636d,s*.6,.6,-.05,.06,1.2,.06);sign(g,words.sign.keep[0],0,1.15,0,1.5,.36,'#ffd35a','#1d2a3a');sign(g,words.sign.keep[1],0,.84,0,1.5,.22,'#ffffff','#1d2a3a');return g},
  back(){
    const g=on(places.hole)
    cyl(g,0x6b6259,0,.035,0,2.5,.05,2.1);cyl(g,0x17130f,0,.05,0,2,.05,1.6)
    for(let k=0;k<7;k++){const a=k*.9+.2;box(g,0x4a4640,Math.sin(a)*1.32,.09,Math.cos(a)*1.12,.3,.14,.22).rotation.y=a}
    for(const [x,z] of [[-1.6,-1.4],[1.6,-1.4],[1.6,1.4],[-1.6,1.4]])post(g,x,z)
    for(const z of [-1.4,1.4])box(g,0x2f7fd6,0,.86,z,3.2,.09,.02)
    for(const x of [-1.6,1.6])box(g,0x2f7fd6,x,.86,0,.02,.09,2.8)
    batch(g)
    sign(g,words.sign.back[0],0,1.5,1.45,1.5,.4,'#ffd35a','#1d2a3a');sign(g,words.sign.back[1],0,1.18,1.45,2.3,.24,'#ffffff','#1d2a3a')
    for(const s of [-1,1])cyl(g,0x59636d,s*.7,.7,1.41,.05,1.4,.05)
    return g
  }
}
// Who is there now: Leili always; the official until he goes to lunch; the other two for the choice and after it.
const wanted=()=>['leili',...state.step===1?['tempel']:[],...state.step>=2?['pidulint','reporter']:[]]
function draw(){
  const here=state&&p.room==='city'&&!w.game&&distance(places.bench)<S.far,key=here?state.step+state.choice:''
  if(key===shown)return
  shown=key
  const want=here?wanted():[]
  for(const k of Object.keys(cast))if(!want.includes(k)){dispose(cast[k]);delete cast[k]}
  for(const k of want)cast[k]??=person(k)
  if(things){dispose(things);things=null}
  if(here){if(state.step===1)things=bag();else if(state.choice)things=results[state.choice]()}
}
const send=(what,choice)=>{if(net.online){sound.blip();net.send({kilekott:{do:what,choice}})}else say('Ühendust pole')}

function talk(){
  releaseMouse();sound.blip()
  const k=words.leili
  if(state.step===0)return ui.choose(people.leili.name,k.text,[[k.go,()=>send('leili')],[k.no,()=>{}]])
  if(state.step===1)return ui.choose(people.tempel.name,words.tempelText,[['Vaata kotti',()=>ui.choose(title,words.bag.text,[[words.bag.go,()=>send('bag')],[words.bag.no,()=>{}]],{here:true})]])
  if(state.step===2){const g=words.give;return ui.choose(title,g.text,[[g.paper,()=>send('give','paper')],[g.keep,()=>send('give','keep')],[g.back,()=>send('give','back')],[g.no,()=>{}]],{here:true})}
}
const free=()=>state&&p.room==='city'&&!w.game&&!p.ride&&distance(places.bench)<S.far
onPrompt(71.5,()=>{
  if(!free())return false
  if(state.step<3&&near(p,state.step,0)&&!isDown(cast[['leili','tempel','pidulint'][state.step]]))return ask('E',words.prompt[state.step],talk)
  // Afterwards, and to Leili while the search goes on: one line.
  const by=k=>cast[k]&&!isDown(cast[k])&&Math.hypot(places[k].x-p.x,places[k].z-p.z)<2.5
  if(state.step&&by('leili'))return ask('E','Räägi Leiliga',()=>from('leili',words.leiliNow[state.choice||state.step]))
  if(state.choice&&by('pidulint'))return ask('E','Räägi abilinnapeaga',()=>from('pidulint',words.pidulintNow[state.choice]))
  return false
})
function look(){if(!state&&net.online&&net.now()>asked){asked=net.now()+8000;net.send({kilekott:{view:true}})}}
function receive(m){
  const was=state
  state={step:m.step|0,choice:m.choice||''};shown='?' // the scene of the new part
  if(m.error)return say(words.errors[m.error]||words.errors.order)
  if(!m.did||!was)return
  sound.ping()
  if(m.by)say(words.crew(m.by))
  if(m.did==='leili')goal('tempel',words.goal[1])
  if(m.did==='bag')goal('pidulint',words.goal[2])
  if(m.did==='give'){deed('job');say(words.done[state.choice]);goal(state.choice==='back'?'hole':'bench',state.choice==='back'?'Uus auk':'Pingi koht')}
}
track('kilekott',{
  at:()=>{const k=state&&!state.choice?['leili','tempel','pidulint'][state.step]:'';return k?{...places[k],label:words.goal[state.step]}:null},
  step:()=>!state||state.choice?null:{i:state.step,at:{...places[['leili','tempel','pidulint'][state.step]],label:words.goal[state.step]}},
  note:()=>state?.choice?'Pingi lugu on läbi':''
})
// B2024: the start on the map: whoever it waits for now. The server's word is asked for when the map wants it.
follow('kilekott',{
  at(){look();const k=['leili','tempel','pidulint'][state&&!state.choice?state.step:0]||'leili';return places[k]},
  done:()=>!!state?.choice
})
onSetup(()=>{net.onKilekott=receive})
onFrame(66.5,()=>{
  if(net.now()<next)return inTime((next-net.now())/1000)
  next=net.now()+500
  const d=distance(places.bench)
  if(!state){if(d<S.far*1.5)look();return}
  if(w.destination?.kilekott&&distance(w.destination)<6&&state.choice)forget()
  draw();level()
})
testApi({kilekott:{state:()=>state,cast:()=>Object.keys(cast),thing:()=>!!things,said:()=>said,places,talk,send}})
