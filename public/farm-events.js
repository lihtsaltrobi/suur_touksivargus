// B1565: countryside life at Lapitalu (farm-events-rules.js; the server runs the nights, server/farm.mjs). Wild boars
// root at a set's potato beds on some nights: you see them there from 22:00 to 05:00 and E by the beds (or a shot near
// them) chases them into the forest. An electric fence and a scarecrow for your set, and the PÕRIA support form, are
// in your post's menu. E at another set's ripe bed steals half of it, a crime like shoplifting. Talgud, the fox and
// the notes the server kept for you arrive as toasts.
import {T,group,box,orb,cyl,spire,dispose} from './art.js'
import {sets,fieldBeds,bedAt,world,local,middle} from './farm-rules.js'
import {guards,boarsAt,fieldMiddle,chaseReach,shotReach,form,poria,checkForm,kunagi,weekOf,boar} from './farm-events-rules.js'
import {dayOf} from './farm-animals-rules.js'
import {lapitalu as farm} from './farm.js'
import {stock} from './pantry.js'
import {ingredients} from './bake-rules.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {crimes} from './chase.js'
import {offend} from './police-play.js'
import {G,onPrompt,onFrame,onSetup,testApi,testObject,ask,p,w,net,ui,stats,distance,floor,seldom} from './game.js'
import {releaseMouse} from './input.js'
import {cityEpoch} from './clock.js'

const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry
const evOf=i=>farm.view?.sets?.[i]?.ev
const last={}
let root=null,settled=0
const herds=new Map(),guardsDrawn=[] // set -> {g, boars, run}; per set the guards drawn

// ---- The boars: dark, bristly, low-poly, with two pale tusks and eyes that catch the light; facing +z.
let eyeMat=null,eyeGeo=null
function pig(){
  const g=new T.Group(),body=group(g,0,0,0),head=group(g,0,.5,.55)
  orb(body,0x3b2c22,0,.52,0,.62,.55,1.05);orb(body,0x2c2019,0,.72,-.05,.32,.22,.8) // the bristly ridge
  for(const x of [-1,1])for(const z of [-1,1])cyl(body,0x241a14,x*.18,.18,z*.3,.07,.36,.07)
  box(head,0x34271e,0,0,.08,.34,.3,.36);box(head,0x5a4436,0,-.06,.3,.2,.16,.14) // head and snout
  for(const x of [-1,1]){spire(head,0xece4cf,x*.09,-.02,.34,.03,.1,.03);spire(head,0x2c2019,x*.12,.2,-.02,.06,.12,.04)}
  eyeMat??=new T.MeshBasicMaterial({color:0xffe9a8});eyeGeo??=new T.SphereGeometry(.025,6,4)
  for(const x of [-1,1]){const e=new T.Mesh(eyeGeo,eyeMat);e.position.set(x*.1,.07,.26);head.add(e)}
  g.userData.head=head
  return g
}
function herdOf(i){
  let h=herds.get(i)
  if(h)return h
  const g=group(root,0,0,0);g.name='Metssead'+i
  h={g,boars:Array.from({length:boar.herd},()=>{const o=pig();g.add(o);return o}),run:0}
  herds.set(i,h);return h
}
function drop(i){const h=herds.get(i);if(h){dispose(h.g);herds.delete(i)}}
// Each boar roams round one of the set's potato beds, snout down; chased off, they run north into the forest.
function animate(dt,t){
  for(let i=0;i<sets;i++){
    const ev=evOf(i),on=boarsAt(ev,t),h=herds.get(i)
    if(!on&&h&&!h.run&&ev?.plan?.chased&&ev.plan.day===dayOf(t))h.run=3
    if(!on&&h&&!h.run){drop(i);continue}
    if(!on&&!h)continue
    const herd=herdOf(i),f=fieldMiddle(i),s=performance.now()/1000
    herd.boars.forEach((o,j)=>{
      if(herd.run){o.rotation.y=Math.PI;o.position.z-=9*dt;o.userData.head.rotation.x=0;return}
      const a=s*.35+j*2.1,x=f.x+Math.sin(a)*1.3,z=-2.4+2.4*j+Math.cos(a*.7)*.6
      o.rotation.y=Math.atan2(x-o.position.x,z-o.position.z)||o.rotation.y
      o.position.set(x,o.userData.gy||0,z)
      o.userData.head.rotation.x=.35+.25*Math.sin(s*5+j) // rooting
    })
    if(herd.run&&(herd.run-=dt)<=0)drop(i)
  }
}

// ---- The guards: a low electric fence round a set's field beds, a scarecrow at their north end.
const wood=0x8b6a43
function fence(g,i){
  const x0=fieldMiddle(i).x-2,x1=x0+4,z0=-3.6,z1=3.6
  for(let x=x0;x<=x1+.01;x+=1)for(const z of [z0,z1])post(g,x,z)
  for(let z=z0+1.2;z<z1;z+=1.2)for(const x of [x0,x1])post(g,x,z)
  for(const y of [.35,.7]){
    for(const z of [z0,z1])box(g,0xd8d2b0,(x0+x1)/2,y,z,x1-x0,.015,.015)
    for(const x of [x0,x1])box(g,0xd8d2b0,x,y,(z0+z1)/2,.015,.015,z1-z0)
  }
  box(g,0xf2c200,x1,.95,z0,.05,.16,.12) // the energiser's warning plate
}
function post(g,x,z){cyl(g,wood,x,.4,z,.04,.8,.04);for(const y of [.35,.7])box(g,0xf2c200,x,y,z,.06,.04,.06)}
function scarecrow(g,i){
  const o=group(g,fieldMiddle(i).x+1.3,0,-4.1)
  cyl(o,wood,0,.9,0,.05,1.8,.05);box(o,wood,0,1.35,0,1.3,.06,.06)
  box(o,0x3e6fb0,0,1.2,0,.5,.6,.22);box(o,0xb04a3e,0,.95,0,.52,.1,.24)
  orb(o,0xe6cf8a,0,1.72,0,.22,.24,.22);cyl(o,0x6b4b25,0,1.88,0,.3,.04,.3);cyl(o,0x6b4b25,0,1.98,0,.15,.18,.15)
  for(const x of [-1,1])spire(o,0xe0c35a,x*.68,1.35,0,.06,.14,.06).rotation.z=x*Math.PI/2 // straw out of the sleeves
}
function drawGuards(){
  for(let i=0;i<sets;i++){
    const g=evOf(i)?.guard||{},key=(g.aed?'a':'')+(g.hirmutis?'h':'')
    if(guardsDrawn[i]===key)continue
    guardsDrawn[i]=key
    const old=root.getObjectByName('Valve'+i);if(old)dispose(old)
    const o=group(root,0,0,0);o.name='Valve'+i
    if(g.aed)fence(o,i)
    if(g.hirmutis)scarecrow(o,i)
  }
}
function settle(){
  const base=floor(middle.x,middle.z)
  for(const h of herds.values())for(const o of h.boars){const q=world(o.position.x,o.position.z);o.userData.gy=floor(q.x,q.z)-base}
}

// ---- The post's menu: the guards and PÕRIA.
function poriaItem(i){
  const a=evOf(i)?.poria,wk=weekOf(dayOf(farm.now()))
  if(a&&!a.paid)return ['PÕRIA taotlus '+a.no+' · menetluses · raha tuleb kunagi',()=>{},true]
  if(a&&a.week===wk)return ['PÕRIA · uus taotlus järgmisel nädalal',()=>{},true]
  return ['Täida PÕRIA toetuse taotlus',poriaForm]
}
farm.postItems.push(i=>{
  const g=evOf(i)?.guard||{}
  return [...Object.entries(guards).map(([k,c])=>g[k]?[c.name+' · olemas',()=>{},true]:
    [c.name+' · €'+c.price+' · '+c.text.toLowerCase(),()=>farm.send({guard:k}),stats.money<c.price]),poriaItem(i)]
})
let answers={}
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
function poriaForm(){
  releaseMouse()
  const d=document.createElement('form')
  d.innerHTML='<p><b>'+poria.name+'</b> · '+poria.long+'</p><p><small>Vorm P-7/B. Täitke selgelt. Vastuseid hinnatakse kunagi.</small></p>'+
    form.map(f=>{
      const v=answers[f.id]
      if(f.type==='choice')return '<label style="display:block;margin:4px 0">'+esc(f.q)+'<br><select name="'+f.id+'">'+f.options.map(o=>'<option'+(o===v?' selected':'')+'>'+esc(o)+'</option>').join('')+'</select></label>'
      if(f.type==='check')return '<label style="display:block;margin:4px 0"><input type="checkbox" name="'+f.id+'"'+(v?' checked':'')+'> '+esc(f.q)+'</label>'
      return '<label style="display:block;margin:4px 0">'+esc(f.q)+'<br><input name="'+f.id+'" '+(f.type==='number'?'type="number" min="'+f.min+'" max="'+f.max+'"':'maxlength="'+f.max+'"')+
        ' value="'+esc(v??'')+'" autocomplete="off"></label>'
    }).join('')
  d.onkeydown=e=>e.stopPropagation()
  d.onsubmit=e=>e.preventDefault()
  ui.choose('PÕRIA toetuse taotlus',d,[['Esita taotlus',()=>submit(d)],['Loobu',()=>{}]])
}
function read(d){
  const a={}
  for(const f of form){
    const el=d.elements[f.id]
    a[f.id]=f.type==='check'?el.checked:f.type==='number'?(el.value===''?null:Number(el.value)):f.type==='text'?el.value.trim():el.value
  }
  return a
}
function submit(d){
  answers=read(d)
  const e=checkForm(answers)
  if(e){toast(e);return setTimeout(poriaForm,50)}
  farm.send({poria:answers})
}

// ---- What the server says.
let notesAt=0
function receive(m){
  if(Array.isArray(m.notes)){
    last.notes=m.notes
    m.notes.forEach((n,j)=>setTimeout(()=>toast(n),Math.max(0,notesAt-performance.now())+j*2600))
    notesAt=Math.max(notesAt,performance.now())+m.notes.length*2600
  }
  if(m.stole){
    last.stole=m.stole
    if(ingredients[m.stole.crop])stock(m.stole.crop,m.stole.n)
    offend(crimes.cropTheft) // B1565: a crime for the standing, and for the police if someone sees it
    sound.ping()
    toast('Varastasid '+m.stole.n+' '+m.stole.crop+' · '+m.stole.from+' saab teada · maine langeb')
  }
  if(Number.isInteger(m.chased)){last.chased=m.chased;sound.blip();toast('Metssead jooksid metsa · kartulid on päästetud')}
  if(Array.isArray(m.talgud)){last.talgud=m.talgud;sound.ping();toast('Talgud! '+m.talgud.join(', ')+' · koos tuleb rohkem saaki ja heina')}
  if(m.got?.bonus)setTimeout(()=>toast('Talgud: +'+m.got.bonus+' lisaks'),2600)
  if(m.poria){last.poria=m.poria;sound.ping();toast('Taotlus '+m.poria.no+' vastu võetud · '+kunagi)}
  if(m.guard&&guards[m.guard]){last.guard=m.guard;toast(guards[m.guard].name+' on püsti · '+guards[m.guard].text.toLowerCase())}
  if(m.forced!==undefined)last.forced=m.forced
}
farm.hear.push(receive)

// A shot near a set's boars sends them off (they run; nobody is hurt).
onSetup(()=>w.events.addEventListener('deed',e=>{
  if(e.detail?.kind!=='crime'||e.detail.crime!==crimes.shooting||!root?.visible||!farm.view)return
  const q=local(p),t=farm.now()
  for(let i=0;i<sets;i++){
    const f=fieldMiddle(i)
    if(boarsAt(evOf(i),t)&&Math.hypot(q.x-f.x,q.z-f.z)<=shotReach)return farm.send({chase:i,shot:true})
  }
}))

onFrame(487.65,dt=>{
  const base=farm.root
  if(!base?.visible)return seldom
  if(!root){root=group(base,0,0,0);root.name='Talulood'}
  const t=farm.now()
  animate(Math.min(dt||.016,.1),t)
  if(performance.now()-settled>1000){settled=performance.now();settle();drawGuards()}
})
onPrompt(259.585,()=>{
  if(!free()||!root||!farm.view||distance(middle)>30)return false
  const q=local(p),t=farm.now()
  for(let i=0;i<sets;i++){
    const f=fieldMiddle(i)
    if(boarsAt(evOf(i),t)&&Math.hypot(q.x-f.x,q.z-f.z)<=chaseReach)return ask('E','Peleta metssead minema',()=>farm.send({chase:i}))
  }
  return false
})

const step=o=>testObject().farm.send(o) // farm.js's test step: no wait for the last answer
// Test hooks: the field of a set, the events as the client has them, the steps without the menus, a forced night
// (test servers) and the sky set to the farm's clock for a picture.
testApi({farmEvents:{
  field:i=>{const f=fieldMiddle(i);return world(f.x,f.z)},bed:(i,k)=>{const b=bedAt(i,k);return world(b.x,b.z)},ev:i=>evOf(i),
  boars:()=>[...herds.entries()].map(([i,h])=>({set:i,run:h.run>0,at:h.boars.map(o=>({x:+o.position.x.toFixed(1),z:+o.position.z.toFixed(1)}))})),
  at:i=>boarsAt(evOf(i),farm.now()),get last(){return last},prompt:()=>G.action?.label,
  force:kind=>net.send({farm:{test:{night:kind}}}),chase:i=>step({chase:i}),steal:(i,k)=>step({steal:[i,k]}),
  guard:k=>step({guard:k}),poria:a=>step({poria:a}),form:()=>poriaForm(),
  sample:{kartulid:12,lehm:'Ta ei räägi sellest',eesmark:'Kana psühholoog',ilm:'Märg',juhend:true,allkiri:'Mari Maasikas'},
  get cash(){return stats.money},
  sky(){net.epoch=(net.epoch??cityEpoch)-(farm.now()-net.now())}, // the city clock shows the farm's (skipped) time
  beds:i=>(farm.view?.sets?.[i]?.beds||[]).slice(0,fieldBeds).map(q=>q&&{k:q.k,cut:q.cut||0,gone:q.gone||0})}})
